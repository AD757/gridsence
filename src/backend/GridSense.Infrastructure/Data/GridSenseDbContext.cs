using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace GridSense.Infrastructure.Data;

public class GridSenseDbContext : DbContext
{
    public GridSenseDbContext(DbContextOptions<GridSenseDbContext> options) : base(options) { }

    public DbSet<ElectricityPrice> ElectricityPrices => Set<ElectricityPrice>();
    public DbSet<PriceSynchronization> PriceSynchronizations => Set<PriceSynchronization>();
    public DbSet<PriceAlert> PriceAlerts => Set<PriceAlert>();
    public DbSet<PriceAlertEvent> PriceAlertEvents => Set<PriceAlertEvent>();
    public DbSet<SmartShiftActivity> SmartShiftActivities => Set<SmartShiftActivity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ElectricityPrice>(e =>
        {
            e.ToTable("electricity_prices");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityColumn();
            e.Property(x => x.Area).HasMaxLength(10).IsRequired();
            e.Property(x => x.Source).HasMaxLength(50).IsRequired();
            e.Property(x => x.Price).HasPrecision(10, 6);
            e.Property(x => x.PriceVat).HasPrecision(10, 6);
            e.Property(x => x.EurMwh).HasPrecision(10, 4);
            e.Property(x => x.Resolution).HasConversion<string>();
            e.HasIndex(x => new { x.Area, x.StartUtc, x.Resolution, x.Source }).IsUnique();
            e.HasIndex(x => new { x.Area, x.StartUtc });
        });

        modelBuilder.Entity<PriceSynchronization>(e =>
        {
            e.ToTable("price_synchronizations");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityColumn();
            e.Property(x => x.Area).HasMaxLength(10).IsRequired();
            e.Property(x => x.Source).HasMaxLength(50).IsRequired();
            e.Property(x => x.Status).HasConversion<string>();
            e.HasIndex(x => new { x.Area, x.Date, x.Source });
        });

        modelBuilder.Entity<PriceAlert>(e =>
        {
            e.ToTable("price_alerts");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityColumn();
            e.Property(x => x.Area).HasMaxLength(10).IsRequired();
            e.Property(x => x.ThresholdOre).HasPrecision(10, 2);
            e.Property(x => x.Label).HasMaxLength(100);
            e.HasMany(x => x.Events).WithOne(x => x.Alert).HasForeignKey(x => x.PriceAlertId);
        });

        modelBuilder.Entity<PriceAlertEvent>(e =>
        {
            e.ToTable("price_alert_events");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityColumn();
            e.Property(x => x.TriggeredPriceOre).HasPrecision(10, 2);
        });

        modelBuilder.Entity<SmartShiftActivity>(e =>
        {
            e.ToTable("smart_shift_activities");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityColumn();
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.Property(x => x.Area).HasMaxLength(10).IsRequired();
            e.Property(x => x.EnergyKwh).HasPrecision(10, 3);
            e.Property(x => x.EstimatedCostSek).HasPrecision(10, 4);
            e.Property(x => x.ImmediateCostSek).HasPrecision(10, 4);
            e.Property(x => x.EstimatedSavingsSek).HasPrecision(10, 4);
        });
    }
}
