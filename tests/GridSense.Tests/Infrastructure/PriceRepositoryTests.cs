using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using GridSense.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace GridSense.Tests.Infrastructure;

public class PriceRepositoryTests
{
    private static GridSenseDbContext CreateDb()
    {
        var opts = new DbContextOptionsBuilder<GridSenseDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new GridSenseDbContext(opts);
    }

    private static ElectricityPrice MakePrice(string area, DateTime startUtc, PriceResolution res = PriceResolution.Hourly)
    {
        return new ElectricityPrice
        {
            Area = area,
            StartUtc = startUtc,
            EndUtc = startUtc.AddHours(1),
            Price = 1.5m,
            PriceVat = 1.875m,
            EurMwh = 133.0m,
            Resolution = res,
            Source = "spotwatts",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    [Fact]
    public async Task UpsertPricesAsync_InsertsNewPrices()
    {
        await using var db = CreateDb();
        var repo = new PriceRepository(db);

        var prices = new[]
        {
            MakePrice("SE3", new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc)),
            MakePrice("SE3", new DateTime(2024, 12, 15, 1, 0, 0, DateTimeKind.Utc)),
        };

        var inserted = await repo.UpsertPricesAsync(prices);

        Assert.Equal(2, inserted);
        Assert.Equal(2, await db.ElectricityPrices.CountAsync());
    }

    [Fact]
    public async Task UpsertPricesAsync_DoesNotDuplicate()
    {
        await using var db = CreateDb();
        var repo = new PriceRepository(db);

        var price = MakePrice("SE3", new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc));

        await repo.UpsertPricesAsync(new[] { price });
        // Insert same timestamp again — should update, not duplicate
        var price2 = MakePrice("SE3", new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc));
        price2.Price = 2.0m;
        await repo.UpsertPricesAsync(new[] { price2 });

        Assert.Equal(1, await db.ElectricityPrices.CountAsync());
        // Updated price
        var stored = await db.ElectricityPrices.SingleAsync();
        Assert.Equal(2.0m, stored.Price);
    }

    [Fact]
    public async Task HasPricesForDayAsync_ReturnsTrueWhenDataExists()
    {
        await using var db = CreateDb();
        var repo = new PriceRepository(db);

        var date = new DateOnly(2024, 12, 15);
        var price = MakePrice("SE3", new DateTime(2024, 12, 15, 10, 0, 0, DateTimeKind.Utc));
        await repo.UpsertPricesAsync(new[] { price });

        var has = await repo.HasPricesForDayAsync("SE3", date, PriceResolution.Hourly);
        Assert.True(has);
    }

    [Fact]
    public async Task HasPricesForDayAsync_ReturnsFalseWhenNoData()
    {
        await using var db = CreateDb();
        var repo = new PriceRepository(db);

        var has = await repo.HasPricesForDayAsync("SE3", new DateOnly(2024, 12, 15), PriceResolution.Hourly);
        Assert.False(has);
    }

    [Fact]
    public async Task GetHourlyPricesAsync_ReturnsCorrectArea()
    {
        await using var db = CreateDb();
        var repo = new PriceRepository(db);

        var date = new DateOnly(2024, 12, 15);
        await repo.UpsertPricesAsync(new[]
        {
            MakePrice("SE3", new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc)),
            MakePrice("SE1", new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc)), // different area
        });

        var prices = await repo.GetHourlyPricesAsync("SE3", date);
        Assert.Single(prices);
        Assert.Equal("SE3", prices[0].Area);
    }
}
