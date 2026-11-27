using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TripLanka.Domain.Entities;

namespace TripLanka.Infrastructure.Persistence;

public class ApplicationDbContext : IdentityDbContext<IdentityUser<Guid>, IdentityRole<Guid>, Guid>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Listing> Listings => Set<Listing>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<CityActivity> CityActivities => Set<CityActivity>();
    public DbSet<AgencyPackage> AgencyPackages => Set<AgencyPackage>();
    public DbSet<TripDestination> TripDestinations => Set<TripDestination>();
    public DbSet<TripDraft> TripDrafts => Set<TripDraft>();
    public DbSet<ItineraryItem> ItineraryItems => Set<ItineraryItem>();
    public DbSet<Quote> Quotes => Set<Quote>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<PaymentLedger> PaymentLedgers => Set<PaymentLedger>();
    public DbSet<Voucher> Vouchers => Set<Voucher>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<PartnerAgreement> PartnerAgreements => Set<PartnerAgreement>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Unique business & idempotency constraints
        builder.Entity<Supplier>().HasIndex(s => s.SupplierCode).IsUnique();
        builder.Entity<TripDraft>().HasIndex(t => t.ReferenceCode).IsUnique();
        builder.Entity<Booking>().HasIndex(b => b.BookingReference).IsUnique();
        builder.Entity<Voucher>().HasIndex(v => v.VoucherCode).IsUnique();
        builder.Entity<Listing>().Property(l => l.Description).HasMaxLength(2000);
        builder.Entity<City>().HasIndex(c => c.Name).IsUnique();
        builder.Entity<CityActivity>().HasIndex(a => new { a.CityId, a.Name }).IsUnique();
        builder.Entity<TripDestination>().HasIndex(d => new { d.TripDraftId, d.CityId }).IsUnique();
        builder.Entity<AgencyPackage>().HasOne(p => p.Supplier).WithMany().HasForeignKey(p => p.SupplierId).OnDelete(DeleteBehavior.Restrict);

        // Guard against duplicate payment gateway callbacks
        builder.Entity<PaymentLedger>()
            .HasIndex(p => new { p.GatewayProvider, p.GatewayTransactionRef })
            .IsUnique();

        // Precision for financial columns (USD / LKR)
        foreach (var property in builder.Model.GetEntityTypes()
            .SelectMany(t => t.GetProperties())
            .Where(p => p.ClrType == typeof(decimal) || p.ClrType == typeof(decimal?)))
        {
            property.SetPrecision(18);
            property.SetScale(2);
        }

        // Prevent accidental cascade deletion of financial & audit records
        builder.Entity<Booking>()
            .HasOne(b => b.TripDraft)
            .WithMany()
            .HasForeignKey(b => b.TripDraftId)
            .OnDelete(DeleteBehavior.Restrict);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var auditEntries = new List<AuditLog>();

        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAtUtc = DateTime.UtcNow;
            }

            if (entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            {
                auditEntries.Add(new AuditLog
                {
                    Action = entry.State.ToString(),
                    EntityName = entry.Entity.GetType().Name,
                    EntityId = entry.Entity.Id.ToString(),
                    BeforeJson = entry.State == EntityState.Added
                        ? null
                        : JsonSerializer.Serialize(entry.OriginalValues.ToObject()),
                    AfterJson = entry.State == EntityState.Deleted
                        ? null
                        : JsonSerializer.Serialize(entry.CurrentValues.ToObject())
                });
            }
        }

        if (auditEntries.Count > 0)
        {
            await AuditLogs.AddRangeAsync(auditEntries, cancellationToken);
        }

        return await base.SaveChangesAsync(cancellationToken);
    }
}
