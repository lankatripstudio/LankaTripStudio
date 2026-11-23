using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BookingsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public BookingsController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost("checkout")]
    public async Task<ActionResult<BookingResponse>> Checkout([FromBody] CreateBookingRequest request)
    {
        var draft = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .ThenInclude(i => i.Listing)
            .FirstOrDefaultAsync(d => d.Id == request.TripDraftId);

        if (draft is null)
            return NotFound(new { message = "Trip draft not found." });

        var quote = await _dbContext.Quotes
            .FirstOrDefaultAsync(q => q.Id == request.QuoteId && q.TripDraftId == draft.Id);

        if (quote is null)
            return BadRequest(new { message = "Invalid quote for this trip draft." });

        // Prevent duplicate bookings for the same draft
        var existingBooking = await _dbContext.Bookings
            .FirstOrDefaultAsync(b => b.TripDraftId == draft.Id);
        if (existingBooking is not null)
        {
            return Ok(await BuildBookingResponseAsync(existingBooking.Id));
        }

        var isDeposit = request.PaymentOption.Equals("Deposit", StringComparison.OrdinalIgnoreCase)
                        && quote.EligibleDepositUsd.HasValue;

        var chargeAmount = isDeposit ? quote.EligibleDepositUsd!.Value : quote.TotalUsd;
        var paymentStatus = isDeposit ? PaymentStatus.DepositPaid : PaymentStatus.PaidInFull;
        var entryType = isDeposit ? "Deposit" : "Charge";

        var gateway = string.IsNullOrWhiteSpace(request.GatewayProvider) ? "Stripe" : request.GatewayProvider.Trim();
        var txRef = $"{gateway.ToUpperInvariant()}-{Guid.NewGuid().ToString("N")[..12].ToUpperInvariant()}";

        quote.IsAccepted = true;
        draft.Status = TripStatus.Confirmed;
        draft.UpdatedAtUtc = DateTime.UtcNow;

        var booking = new Booking
        {
            Id = Guid.NewGuid(),
            BookingReference = draft.ReferenceCode,
            TripDraftId = draft.Id,
            QuoteId = quote.Id,
            OperationalStatus = TripStatus.Confirmed,
            PaymentStatus = paymentStatus,
            TotalAmountUsd = quote.TotalUsd,
            PaidAmountUsd = chargeAmount,
            Currency = "USD"
        };

        var ledgerEntry = new PaymentLedger
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            GatewayProvider = gateway,
            GatewayTransactionRef = txRef,
            EntryType = entryType,
            Amount = chargeAmount,
            Currency = "USD",
            GatewayFee = Math.Round(chargeAmount * 0.029m, 2),
            IsSettled = true,
            MaskedCardLast4 = string.IsNullOrWhiteSpace(request.MaskedCardLast4) ? "4242" : request.MaskedCardLast4.Trim()
        };

        var orderedItems = draft.Items.OrderBy(i => i.DayNumber).ThenBy(i => i.SortOrder).ToList();
        var vouchers = new List<Voucher>();

        for (var idx = 0; idx < orderedItems.Count; idx++)
        {
            var item = orderedItems[idx];
            item.SupplierStatus = SupplierConfirmationStatus.Confirmed;
            item.ConfirmedPriceUsd = item.EstimatedPriceUsd;

            vouchers.Add(new Voucher
            {
                Id = Guid.NewGuid(),
                VoucherCode = $"{booking.BookingReference}-A{idx + 1}",
                BookingId = booking.Id,
                ItineraryItemId = item.Id,
                SupplierConfirmationRef = $"SUP-{Random.Shared.Next(100000, 999999)}",
                PdfStoragePath = $"/vouchers/{booking.BookingReference}-A{idx + 1}.pdf",
                IssuedAtUtc = DateTime.UtcNow
            });
        }

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "guest";
        var audit = new AuditLog
        {
            ActorUserId = actorId,
            ActorRole = User.FindFirstValue(ClaimTypes.Role) ?? "Traveler",
            Action = "BookingConfirmedAndPaid",
            EntityName = nameof(Booking),
            EntityId = booking.Id.ToString(),
            AfterJson = $"{{\"reference\":\"{booking.BookingReference}\",\"paid\":{chargeAmount},\"gateway\":\"{gateway}\"}}",
            Source = "API"
        };

        _dbContext.Bookings.Add(booking);
        _dbContext.PaymentLedgers.Add(ledgerEntry);
        _dbContext.Vouchers.AddRange(vouchers);
        _dbContext.AuditLogs.Add(audit);

        await _dbContext.SaveChangesAsync();

        return Ok(await BuildBookingResponseAsync(booking.Id));
    }

    [HttpGet("{reference}")]
    public async Task<ActionResult<BookingResponse>> GetByReference(string reference)
    {
        var booking = await _dbContext.Bookings
            .FirstOrDefaultAsync(b => b.BookingReference.ToLower() == reference.Trim().ToLower());

        if (booking is null)
            return NotFound(new { message = "Booking not found." });

        return Ok(await BuildBookingResponseAsync(booking.Id));
    }

    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<BookingResponse>>> GetMyBookings()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out var userId))
            return Unauthorized(new { message = "Sign in to view your bookings." });

        var bookingIds = await _dbContext.Bookings
            .Include(b => b.TripDraft)
            .Where(b => b.TripDraft.TravelerUserId == userId)
            .OrderByDescending(b => b.CreatedAtUtc)
            .Select(b => b.Id)
            .ToListAsync();

        var results = new List<BookingResponse>();
        foreach (var id in bookingIds)
        {
            var resp = await BuildBookingResponseAsync(id);
            if (resp is not null) results.Add(resp);
        }

        return Ok(results);
    }

    private async Task<BookingResponse?> BuildBookingResponseAsync(Guid bookingId)
    {
        var booking = await _dbContext.Bookings
            .Include(b => b.Payments)
            .Include(b => b.Vouchers)
            .Include(b => b.TripDraft)
            .ThenInclude(d => d.Items)
            .ThenInclude(i => i.Listing)
            .FirstOrDefaultAsync(b => b.Id == bookingId);

        if (booking is null) return null;

        var itemLookup = booking.TripDraft.Items.ToDictionary(i => i.Id);

        var payments = booking.Payments
            .OrderByDescending(p => p.CreatedAtUtc)
            .Select(p => new PaymentLedgerDto(
                p.Id,
                p.GatewayProvider,
                p.GatewayTransactionRef,
                p.EntryType,
                p.Amount,
                p.Currency,
                p.IsSettled,
                p.MaskedCardLast4,
                p.CreatedAtUtc
            ))
            .ToList();

        var vouchers = booking.Vouchers
            .OrderBy(v => v.VoucherCode)
            .Select(v =>
            {
                itemLookup.TryGetValue(v.ItineraryItemId, out var item);
                return new VoucherDto(
                    v.Id,
                    v.VoucherCode,
                    v.ItineraryItemId,
                    item?.Listing?.Title ?? item?.CustomTitle ?? "Confirmed Service",
                    item?.Listing?.Destination ?? "Sri Lanka",
                    item?.ServiceDate ?? DateOnly.FromDateTime(DateTime.UtcNow),
                    item?.Quantity ?? 1,
                    item?.SupplierStatus.ToString() ?? "Confirmed",
                    v.SupplierConfirmationRef,
                    v.IssuedAtUtc
                );
            })
            .ToList();

        return new BookingResponse(
            booking.Id,
            booking.BookingReference,
            booking.TripDraftId,
            booking.QuoteId,
            booking.OperationalStatus.ToString(),
            booking.PaymentStatus.ToString(),
            booking.TotalAmountUsd,
            booking.PaidAmountUsd,
            Math.Max(0, booking.TotalAmountUsd - booking.PaidAmountUsd),
            booking.Currency,
            payments,
            vouchers,
            booking.TripDraft.LeadFullName,
            booking.TripDraft.LeadEmail,
            booking.TripDraft.LeadPhone,
            booking.TripDraft.DestinationsCsv,
            booking.TripDraft.Nights,
            booking.TripDraft.Adults
        );
    }
}
