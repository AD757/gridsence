using GridSense.Application.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GridSense.Infrastructure.Services;

/// <summary>
/// Scheduled background service. Syncs all 4 Swedish areas:
/// - On startup
/// - Every 60 minutes thereafter
/// - Checks for tomorrow's prices after 13:00 Stockholm time
/// </summary>
public class PriceSyncBackgroundService : BackgroundService
{
    private static readonly TimeZoneInfo StockholmTz =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Stockholm");

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<PriceSyncBackgroundService> _logger;
    private static readonly TimeSpan SyncInterval = TimeSpan.FromMinutes(60);

    public PriceSyncBackgroundService(
        IServiceScopeFactory scopeFactory,
        ILogger<PriceSyncBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Initial sync on startup
        await SyncAsync(stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(SyncInterval, stoppingToken);
            await SyncAsync(stoppingToken);
        }
    }

    private async Task SyncAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var syncService = scope.ServiceProvider.GetRequiredService<ElectricityPriceSyncService>();
            await syncService.SyncAllAreasAsync(ct);
        }
        catch (OperationCanceledException)
        {
            // Normal shutdown
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Background sync failed");
        }
    }
}
