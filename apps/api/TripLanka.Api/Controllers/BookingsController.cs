using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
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
        if (draft.Items.Count == 0 || quote.TotalUsd != CurrentTotal(draft.Items))
            return BadRequest(new { message = "The basket changed. Refresh the quote before paying." });

        var existingBooking = await _dbContext.Bookings
            .Include(b => b.Vouchers).FirstOrDefaultAsync(b => b.TripDraftId == draft.Id);
        if (existingBooking is not null)
        {
            if (existingBooking.PaidAmountUsd >= quote.TotalUsd)
                return Ok(await BuildBookingResponseAsync(existingBooking.Id));

            var remaining = quote.TotalUsd - existingBooking.PaidAmountUsd;
            var depositRequested = request.PaymentOption.Equals("Deposit", StringComparison.OrdinalIgnoreCase) && quote.EligibleDepositUsd.HasValue;
            var additionalCharge = depositRequested ? Math.Min(remaining, quote.EligibleDepositUsd!.Value) : remaining;
            var gatewayName = string.IsNullOrWhiteSpace(request.GatewayProvider) ? "Stripe" : request.GatewayProvider.Trim();
            existingBooking.TotalAmountUsd = quote.TotalUsd;
            existingBooking.QuoteId = quote.Id;
            existingBooking.PaidAmountUsd += additionalCharge;
            existingBooking.PaymentStatus = existingBooking.PaidAmountUsd >= quote.TotalUsd
                ? PaymentStatus.PaidInFull : PaymentStatus.PartiallyPaid;
            _dbContext.PaymentLedgers.Add(new PaymentLedger
            {
                BookingId = existingBooking.Id, GatewayProvider = gatewayName,
                GatewayTransactionRef = $"{gatewayName.ToUpperInvariant()}-{Guid.NewGuid():N}",
                EntryType = depositRequested ? "Deposit" : "Charge", Amount = additionalCharge,
                Currency = "USD", GatewayFee = Math.Round(additionalCharge * 0.029m, 2), IsSettled = true,
                MaskedCardLast4 = request.MaskedCardLast4
            });
            var unpaidItems = draft.Items.Where(item => existingBooking.Vouchers.All(v => v.ItineraryItemId != item.Id))
                .OrderBy(item => item.DayNumber).ThenBy(item => item.SortOrder).ToList();
            var nextVoucherNumber = existingBooking.Vouchers.Count + 1;
            foreach (var item in unpaidItems)
            {
                item.SupplierStatus = SupplierConfirmationStatus.Confirmed;
                item.ConfirmedPriceUsd = item.EstimatedPriceUsd;
                var voucher = new Voucher
                {
                    BookingId = existingBooking.Id, ItineraryItemId = item.Id,
                    VoucherCode = $"{existingBooking.BookingReference}-A{nextVoucherNumber}",
                    SupplierConfirmationRef = $"SUP-{Random.Shared.Next(100000, 999999)}",
                    PdfStoragePath = $"/vouchers/{existingBooking.BookingReference}-A{nextVoucherNumber}.pdf"
                };
                _dbContext.Vouchers.Add(voucher);
                nextVoucherNumber++;
            }
            quote.IsAccepted = true;
            draft.Status = TripStatus.Confirmed;
            await _dbContext.SaveChangesAsync();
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

    [HttpPost("checkout-item")]
    public async Task<ActionResult<BookingResponse>> CheckoutItem([FromBody] CreateItemBookingRequest request)
    {
        var draft = await _dbContext.TripDrafts.Include(d => d.Items)
            .FirstOrDefaultAsync(d => d.Id == request.TripDraftId);
        if (draft is null) return NotFound(new { message = "Trip draft not found." });
        var item = draft.Items.FirstOrDefault(i => i.Id == request.ItineraryItemId);
        if (item is null) return BadRequest(new { message = "Selected basket item does not exist." });
        var quote = await _dbContext.Quotes.FirstOrDefaultAsync(q => q.Id == request.QuoteId && q.TripDraftId == draft.Id);
        if (quote is null || quote.TotalUsd != CurrentTotal(draft.Items))
            return BadRequest(new { message = "The basket changed. Refresh the quote before paying." });

        var booking = await _dbContext.Bookings.Include(b => b.Vouchers)
            .FirstOrDefaultAsync(b => b.TripDraftId == draft.Id);
        if (booking?.Vouchers.Any(v => v.ItineraryItemId == item.Id) == true)
            return Ok(await BuildBookingResponseAsync(booking.Id));

        var charge = Math.Min(Math.Round((item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) *
            item.Quantity * 1.13m, 2), quote.TotalUsd - (booking?.PaidAmountUsd ?? 0));
        if (charge <= 0) return BadRequest(new { message = "This basket has no balance left to pay." });
        var gateway = string.IsNullOrWhiteSpace(request.GatewayProvider) ? "Stripe" : request.GatewayProvider.Trim();
        if (booking is null)
        {
            booking = new Booking
            {
                BookingReference = draft.ReferenceCode, TripDraftId = draft.Id, QuoteId = quote.Id,
                OperationalStatus = TripStatus.Confirmed, PaymentStatus = PaymentStatus.PartiallyPaid,
                TotalAmountUsd = quote.TotalUsd, Currency = "USD"
            };
            _dbContext.Bookings.Add(booking);
        }
        booking.TotalAmountUsd = quote.TotalUsd;
        booking.QuoteId = quote.Id;
        booking.PaidAmountUsd += charge;
        booking.PaymentStatus = booking.PaidAmountUsd >= quote.TotalUsd ? PaymentStatus.PaidInFull : PaymentStatus.PartiallyPaid;
        _dbContext.PaymentLedgers.Add(new PaymentLedger
        {
            BookingId = booking.Id, ItineraryItemId = item.Id, GatewayProvider = gateway,
            GatewayTransactionRef = $"{gateway.ToUpperInvariant()}-{Guid.NewGuid():N}",
            EntryType = "ItemCharge", Amount = charge, Currency = "USD",
            GatewayFee = Math.Round(charge * 0.029m, 2), IsSettled = true,
            MaskedCardLast4 = request.MaskedCardLast4
        });
        var voucherNumber = booking.Vouchers.Count + 1;
        _dbContext.Vouchers.Add(new Voucher
        {
            BookingId = booking.Id, ItineraryItemId = item.Id,
            VoucherCode = $"{booking.BookingReference}-A{voucherNumber}",
            SupplierConfirmationRef = $"SUP-{Random.Shared.Next(100000, 999999)}",
            PdfStoragePath = $"/vouchers/{booking.BookingReference}-A{voucherNumber}.pdf"
        });
        item.SupplierStatus = SupplierConfirmationStatus.Confirmed;
        item.ConfirmedPriceUsd = item.EstimatedPriceUsd;
        draft.Status = TripStatus.Confirmed;
        quote.IsAccepted = true;
        await _dbContext.SaveChangesAsync();
        return Ok(await BuildBookingResponseAsync(booking.Id));
    }

    private static decimal CurrentTotal(IEnumerable<ItineraryItem> items)
    {
        var subtotal = items.Sum(i => (i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd) * i.Quantity);
        return subtotal + Math.Round(subtotal * 0.10m, 2) + Math.Round(subtotal * 0.03m, 2);
    }

    [Authorize]
    [HttpPost("{reference}/items/{itemId:guid}/request-cancellation")]
    public async Task<IActionResult> RequestItemCancellation(string reference, Guid itemId)
    {
        var booking = await _dbContext.Bookings.Include(b => b.TripDraft).Include(b => b.Vouchers)
            .FirstOrDefaultAsync(b => b.BookingReference == reference.Trim());
        if (booking is null || booking.Vouchers.All(v => v.ItineraryItemId != itemId))
            return NotFound(new { message = "Paid booking item not found." });

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.FindFirstValue("email");
        var ownsDraft = Guid.TryParse(userId, out var parsedUserId) &&
            (booking.TripDraft.TravelerUserId == parsedUserId ||
             booking.TripDraft.TravelerUserId is null &&
             string.Equals(booking.TripDraft.LeadEmail, email, StringComparison.OrdinalIgnoreCase));
        if (!ownsDraft) return Forbid();

        var item = await _dbContext.ItineraryItems.FirstOrDefaultAsync(i => i.Id == itemId && i.TripDraftId == booking.TripDraftId);
        if (item is null) return NotFound(new { message = "Booking item not found." });
        var alreadyRequested = await _dbContext.AuditLogs.AnyAsync(a => a.Action == "ItemCancellationRequested" &&
            a.EntityName == nameof(ItineraryItem) && a.EntityId == itemId.ToString());
        if (!alreadyRequested)
        {
            _dbContext.AuditLogs.Add(new AuditLog
            {
                ActorUserId = userId!, ActorRole = User.FindFirstValue(ClaimTypes.Role) ?? "Traveler",
                Action = "ItemCancellationRequested", EntityName = nameof(ItineraryItem),
                EntityId = itemId.ToString(),
                AfterJson = JsonSerializer.Serialize(new { booking.BookingReference, itemId, item.PolicySnapshot }),
                Source = "Basket"
            });
            await _dbContext.SaveChangesAsync();
        }
        return Accepted(new { message = "Cancellation request recorded. The booking team will review the item's policy and any refund." });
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
                p.ItineraryItemId,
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

        var voucherItemIds = booking.Vouchers.Select(v => v.ItineraryItemId.ToString()).ToList();
        var requestedItemIds = await _dbContext.AuditLogs
            .Where(a => a.Action == "ItemCancellationRequested" && a.EntityName == nameof(ItineraryItem) &&
                voucherItemIds.Contains(a.EntityId))
            .Select(a => a.EntityId).ToListAsync();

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
            booking.TripDraft.Adults,
            requestedItemIds
        );
    }
}
