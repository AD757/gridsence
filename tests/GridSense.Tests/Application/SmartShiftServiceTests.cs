using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using GridSense.Application.Services;
using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace GridSense.Tests.Application;

public class SmartShiftServiceTests
{
    private static readonly string Area = "SE3";
    private static readonly TimeZoneInfo StockholmTz =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Stockholm");

    private static ElectricityPrice MakeHour(DateTime startUtc, decimal priceSek)
    {
        return new ElectricityPrice
        {
            Area = Area,
            StartUtc = startUtc,
            EndUtc = startUtc.AddHours(1),
            Price = priceSek,
            PriceVat = priceSek * 1.25m,
            EurMwh = priceSek * 100 / 11m,
            Resolution = PriceResolution.Hourly,
            Source = "spotwatts"
        };
    }

    [Fact]
    public async Task RecommendAsync_ReturnsNull_WhenNoPrices()
    {
        var repo = new Mock<IPriceRepository>();
        repo.Setup(r => r.GetHourlyPricesAsync(It.IsAny<string>(), It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ElectricityPrice>());

        var provider = new Mock<IElectricityPriceProvider>();
        provider.Setup(p => p.GetDayPricesAsync(It.IsAny<string>(), It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((SpotwattsDayResponse?)null);

        var service = new SmartShiftService(repo.Object, provider.Object, NullLogger<SmartShiftService>.Instance);

        var req = new SmartShiftRequestDto(
            Area: Area,
            ActivityName: "Washing machine",
            EnergyKwh: 1.0m,
            DurationMinutes: 60,
            EarliestStart: DateTime.UtcNow,
            LatestEnd: DateTime.UtcNow.AddHours(6)
        );

        var result = await service.RecommendAsync(req);
        Assert.Null(result);
    }

    [Fact]
    public async Task RecommendAsync_FindsCheapestWindow_FromDbPrices()
    {
        // Prices in SEK/kWh: hours 0-5 are cheap (0.5), hours 6-11 are expensive (2.0)
        var baseTime = new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc);
        var prices = Enumerable.Range(0, 24).Select(i =>
            MakeHour(baseTime.AddHours(i), i < 6 ? 0.5m : 2.0m)
        ).ToList();

        var repo = new Mock<IPriceRepository>();
        repo.Setup(r => r.GetHourlyPricesAsync(Area, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(prices);

        var provider = new Mock<IElectricityPriceProvider>();
        var service = new SmartShiftService(repo.Object, provider.Object, NullLogger<SmartShiftService>.Instance);

        var req = new SmartShiftRequestDto(
            Area: Area,
            ActivityName: "EV Charging",
            EnergyKwh: 10m,
            DurationMinutes: 120, // 2 hours
            EarliestStart: baseTime,
            LatestEnd: baseTime.AddHours(23)
        );

        var result = await service.RecommendAsync(req);

        Assert.NotNull(result);
        // Cheapest 2 consecutive hours should be 00:00–02:00 (price 0.5)
        Assert.Equal(baseTime, result.RecommendedStartUtc);
        Assert.Equal(baseTime.AddHours(2), result.RecommendedEndUtc);
        // Cost = 10 kWh × 0.5 SEK/kWh = 5.00 SEK
        Assert.Equal(5.00m, result.EstimatedCostSek);
        // Savings relative to running during expensive hours
        Assert.True(result.EstimatedSavingsSek >= 0);
    }

    [Fact]
    public async Task RecommendAsync_HandlesSingleHour_Duration45Minutes()
    {
        var baseTime = new DateTime(2024, 12, 15, 8, 0, 0, DateTimeKind.Utc);
        var prices = new List<ElectricityPrice>
        {
            MakeHour(baseTime, 1.5m),
            MakeHour(baseTime.AddHours(1), 1.0m),
            MakeHour(baseTime.AddHours(2), 1.8m),
        };

        var repo = new Mock<IPriceRepository>();
        repo.Setup(r => r.GetHourlyPricesAsync(Area, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(prices);

        var provider = new Mock<IElectricityPriceProvider>();
        var service = new SmartShiftService(repo.Object, provider.Object, NullLogger<SmartShiftService>.Instance);

        var req = new SmartShiftRequestDto(
            Area: Area,
            ActivityName: "Dishwasher",
            EnergyKwh: 1.2m,
            DurationMinutes: 45,
            EarliestStart: baseTime,
            LatestEnd: baseTime.AddHours(3)
        );

        var result = await service.RecommendAsync(req);

        Assert.NotNull(result);
        // The cheapest single hour is 09:00 (1.0 SEK/kWh)
        Assert.Equal(baseTime.AddHours(1), result.RecommendedStartUtc);
    }

    [Fact]
    public async Task RecommendAsync_RespectsTimeConstraint()
    {
        var baseTime = new DateTime(2024, 12, 15, 0, 0, 0, DateTimeKind.Utc);
        // Hour 2 is cheapest overall, but constrained to hours 10-14
        var prices = Enumerable.Range(0, 24).Select(i =>
            MakeHour(baseTime.AddHours(i), i == 2 ? 0.1m : i >= 10 && i <= 14 ? 1.0m : 2.0m)
        ).ToList();

        var repo = new Mock<IPriceRepository>();
        repo.Setup(r => r.GetHourlyPricesAsync(Area, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(prices);

        var provider = new Mock<IElectricityPriceProvider>();
        var service = new SmartShiftService(repo.Object, provider.Object, NullLogger<SmartShiftService>.Instance);

        var req = new SmartShiftRequestDto(
            Area: Area,
            ActivityName: "Test",
            EnergyKwh: 1m,
            DurationMinutes: 60,
            EarliestStart: baseTime.AddHours(10), // constrained to 10-14
            LatestEnd: baseTime.AddHours(14)
        );

        var result = await service.RecommendAsync(req);

        Assert.NotNull(result);
        // Should respect constraints — hour 2 is NOT in the window
        Assert.True(result.RecommendedStartUtc >= baseTime.AddHours(10));
        Assert.True(result.RecommendedEndUtc <= baseTime.AddHours(14));
    }
}
