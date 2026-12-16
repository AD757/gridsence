using System.Net;
using System.Text.Json;
using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace GridSense.Infrastructure.Providers;

public class SpotwattsElectricityPriceProvider : IElectricityPriceProvider
{
    public string ProviderName => "spotwatts";

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IMemoryCache _cache;
    private readonly ILogger<SpotwattsElectricityPriceProvider> _logger;
    private readonly int _cacheMinutes;

    public SpotwattsElectricityPriceProvider(
        IHttpClientFactory httpClientFactory,
        IMemoryCache cache,
        ILogger<SpotwattsElectricityPriceProvider> logger,
        int cacheMinutes = 55)
    {
        _httpClientFactory = httpClientFactory;
        _cache = cache;
        _logger = logger;
        _cacheMinutes = cacheMinutes;
    }

    public Task<SpotwattsDayResponse?> GetTodayAsync(string area, CancellationToken ct = default)
        => GetDayCachedAsync(area.ToLower(), "today", ct);

    public Task<SpotwattsDayResponse?> GetTomorrowAsync(string area, CancellationToken ct = default)
        => GetDayCachedAsync(area.ToLower(), "tomorrow", ct);

    public Task<SpotwattsDayResponse?> GetDayPricesAsync(string area, DateOnly date, CancellationToken ct = default)
        => GetDayCachedAsync(area.ToLower(), date.ToString("yyyy-MM-dd"), ct);

    public async Task<SpotwattsNowResponse?> GetCurrentPriceAsync(string area, CancellationToken ct = default)
    {
        var cacheKey = $"spotwatts:now:{area.ToLower()}";

        if (_cache.TryGetValue<SpotwattsNowResponse>(cacheKey, out var cached))
            return cached;

        var client = _httpClientFactory.CreateClient("spotwatts");
        var path = $"{area.ToLower()}/now.json";

        try
        {
            var response = await client.GetAsync(path, ct);
            response.EnsureSuccessStatusCode();

            var content = await response.Content.ReadAsStringAsync(ct);
            var result = JsonSerializer.Deserialize<SpotwattsNowResponse>(content, JsonOpts);

            if (result != null)
                _cache.Set(cacheKey, result, TimeSpan.FromMinutes(5));

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to fetch now.json for {Area}", area);
            return null;
        }
    }

    private async Task<SpotwattsDayResponse?> GetDayCachedAsync(
        string areaLower, string segment, CancellationToken ct)
    {
        var cacheKey = $"spotwatts:{areaLower}:{segment}";
        bool isTomorrow = segment == "tomorrow";

        if (_cache.TryGetValue<SpotwattsDayResponse>(cacheKey, out var cached))
            return cached;

        var client = _httpClientFactory.CreateClient("spotwatts");
        var path = $"{areaLower}/{segment}.json";

        try
        {
            var response = await client.GetAsync(path, ct);

            if (response.StatusCode == HttpStatusCode.NotFound && isTomorrow)
            {
                _logger.LogDebug("Tomorrow's prices not yet published for {Area}", areaLower);
                return null;
            }

            response.EnsureSuccessStatusCode();

            var content = await response.Content.ReadAsStringAsync(ct);
            var result = JsonSerializer.Deserialize<SpotwattsDayResponse>(content, JsonOpts);

            if (result != null)
            {
                // Cache today for 55 min, historical for 24h, tomorrow for 10 min
                var ttl = segment == "today"
                    ? TimeSpan.FromMinutes(_cacheMinutes)
                    : segment == "tomorrow"
                        ? TimeSpan.FromMinutes(10)
                        : TimeSpan.FromHours(24);

                _cache.Set(cacheKey, result, ttl);
            }

            return result;
        }
        catch (HttpRequestException ex) when (ex.StatusCode == HttpStatusCode.NotFound && isTomorrow)
        {
            _logger.LogDebug("Tomorrow not published for {Area}", areaLower);
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to fetch {Path} from Spotwatts", path);
            return null;
        }
    }
}
