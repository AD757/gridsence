using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using GridSense.Application.Services;
using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace GridSense.Tests.Application;

public class ElectricityPriceSyncServiceTests
{
    private static SpotwattsDayResponse MakeDayResponse(string zone = "SE3")
    {
        var date = "2024-12-15";
        var hours = Enumerable.Range(0, 24).Select(h => new SpotwattsInterval
        {
            Start = DateTimeOffset.Parse($"{date}T{h:00}:00:00+01:00"),
            End = DateTimeOffset.Parse($"{date}T{h:00}:00:00+01:00").AddHours(1),
            Price = 1.5m,
            PriceVat = 1.875m,
            EurMwh = 133.0m
        }).ToList();

        return new SpotwattsDayResponse
        {
            Zone = zone,
            Date = date,
            Timezone = "Europe/Stockholm",
            Currency = "SEK",
            Unit = "SEK/kWh",
            VatRate = 25.0m,
            Resolution = 15,
            Average = new SpotwattsPricePoint { Price = 1.5m, PriceVat = 1.875m, EurMwh = 133.0m },
            Hours = hours,
            Intervals = hours, // simplified
            Attribution = new SpotwattsAttribution
            {
                Text = "Prices: Spotwatts",
                Url = "https://spotwatts.com/se/se3",
                Html = "<a href=\"https://spotwatts.com/se/se3\">Prices: Spotwatts</a>"
            }
        };
    }

    [Fact]
    public async Task SyncDayAsync_InsertsHourlyPrices()
    {
        var provider = new Mock<IElectricityPriceProvider>();
        provider.SetupGet(p => p.ProviderName).Returns("spotwatts");
        provider.Setup(p => p.GetTodayAsync("SE3", It.IsAny<CancellationToken>()))
            .ReturnsAsync(MakeDayResponse("SE3"));

        var priceRepo = new Mock<IPriceRepository>();
        priceRepo.Setup(r => r.HasPricesForDayAsync(It.IsAny<string>(), It.IsAny<DateOnly>(),
                It.IsAny<PriceResolution>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        priceRepo.Setup(r => r.UpsertPricesAsync(It.IsAny<IEnumerable<ElectricityPrice>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(24);

        var syncRepo = new Mock<ISyncRepository>();
        var sync = new PriceSynchronization { Id = 1, Area = "SE3", Date = new DateOnly(2024, 12, 15) };
        syncRepo.Setup(r => r.CreateAsync(It.IsAny<PriceSynchronization>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(sync);
        syncRepo.Setup(r => r.UpdateAsync(It.IsAny<PriceSynchronization>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var service = new ElectricityPriceSyncService(
            provider.Object, priceRepo.Object, syncRepo.Object,
            NullLogger<ElectricityPriceSyncService>.Instance);

        await service.SyncDayAsync("SE3", new DateOnly(2024, 12, 15), false);

        priceRepo.Verify(r => r.UpsertPricesAsync(
            It.Is<IEnumerable<ElectricityPrice>>(prices => prices.Any()),
            It.IsAny<CancellationToken>()), Times.Once);

        syncRepo.Verify(r => r.UpdateAsync(
            It.Is<PriceSynchronization>(s => s.Status == SyncStatus.Completed),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SyncDayAsync_HandlesTomorrowUnavailable()
    {
        var provider = new Mock<IElectricityPriceProvider>();
        provider.SetupGet(p => p.ProviderName).Returns("spotwatts");
        provider.Setup(p => p.GetTomorrowAsync("SE3", It.IsAny<CancellationToken>()))
            .ReturnsAsync((SpotwattsDayResponse?)null);

        var priceRepo = new Mock<IPriceRepository>();
        var syncRepo = new Mock<ISyncRepository>();
        var sync = new PriceSynchronization { Id = 1, Area = "SE3", Date = new DateOnly(2024, 12, 16) };
        syncRepo.Setup(r => r.CreateAsync(It.IsAny<PriceSynchronization>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(sync);
        syncRepo.Setup(r => r.UpdateAsync(It.IsAny<PriceSynchronization>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var service = new ElectricityPriceSyncService(
            provider.Object, priceRepo.Object, syncRepo.Object,
            NullLogger<ElectricityPriceSyncService>.Instance);

        await service.SyncDayAsync("SE3", new DateOnly(2024, 12, 16), isTomorrow: true);

        // Should record TomorrowUnavailable, not Failed
        syncRepo.Verify(r => r.UpdateAsync(
            It.Is<PriceSynchronization>(s => s.Status == SyncStatus.TomorrowUnavailable),
            It.IsAny<CancellationToken>()), Times.Once);

        // Should not try to insert any prices
        priceRepo.Verify(r => r.UpsertPricesAsync(It.IsAny<IEnumerable<ElectricityPrice>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SyncDayAsync_SkipsWhenAlreadySynced()
    {
        var provider = new Mock<IElectricityPriceProvider>();
        provider.SetupGet(p => p.ProviderName).Returns("spotwatts");

        var priceRepo = new Mock<IPriceRepository>();
        // Already has data
        priceRepo.Setup(r => r.HasPricesForDayAsync("SE3", It.IsAny<DateOnly>(),
                PriceResolution.Hourly, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var syncRepo = new Mock<ISyncRepository>();
        syncRepo.Setup(r => r.GetLatestAsync("SE3", It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PriceSynchronization
            {
                Status = SyncStatus.Completed,
                Area = "SE3",
                Date = new DateOnly(2024, 12, 15)
            });

        var service = new ElectricityPriceSyncService(
            provider.Object, priceRepo.Object, syncRepo.Object,
            NullLogger<ElectricityPriceSyncService>.Instance);

        await service.SyncDayAsync("SE3", new DateOnly(2024, 12, 15), isTomorrow: false);

        // Should not fetch from provider
        provider.Verify(p => p.GetTodayAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
