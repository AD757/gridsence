using GridSense.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace GridSense.Api.Controllers;

[ApiController]
[Route("api/prices")]
public class PricesController : ControllerBase
{
    private static readonly string[] ValidAreas = ["SE1", "SE2", "SE3", "SE4"];
    private readonly PriceQueryService _query;

    public PricesController(PriceQueryService query) => _query = query;

    // GET /api/prices/current?area=SE3
    [HttpGet("current")]
    public async Task<IActionResult> GetCurrent([FromQuery] string area = "SE3", CancellationToken ct = default)
    {
        if (!ValidArea(area)) return BadRequest(Error("Invalid area. Use SE1–SE4."));
        var result = await _query.GetCurrentPriceAsync(area.ToUpper(), ct);
        if (result == null) return ServiceUnavailable("Current price unavailable.");
        return Ok(result);
    }

    // GET /api/prices/hourly?area=SE3&date=2024-12-15
    [HttpGet("hourly")]
    public async Task<IActionResult> GetHourly(
        [FromQuery] string area = "SE3",
        [FromQuery] string? date = null,
        CancellationToken ct = default)
    {
        if (!ValidArea(area)) return BadRequest(Error("Invalid area. Use SE1–SE4."));
        var d = ParseDate(date);
        var prices = await _query.GetHourlyPricesAsync(area.ToUpper(), d, ct);
        return Ok(new { area = area.ToUpper(), date = d, prices });
    }

    // GET /api/prices/summary?area=SE3&date=today
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(
        [FromQuery] string area = "SE3",
        [FromQuery] string? date = null,
        CancellationToken ct = default)
    {
        if (!ValidArea(area)) return BadRequest(Error("Invalid area. Use SE1–SE4."));

        bool isTomorrow = date?.ToLower() == "tomorrow";
        var d = isTomorrow
            ? DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1))
            : ParseDate(date);

        var summary = await _query.GetDaySummaryAsync(area.ToUpper(), d, isTomorrow, ct);
        if (summary == null) return NotFound(Error("Summary unavailable."));
        return Ok(summary);
    }

    // GET /api/prices/history?area=SE3&from=2024-12-01&to=2024-12-15
    [HttpGet("history")]
    public async Task<IActionResult> GetHistory(
        [FromQuery] string area = "SE3",
        [FromQuery] string? from = null,
        [FromQuery] string? to = null,
        CancellationToken ct = default)
    {
        if (!ValidArea(area)) return BadRequest(Error("Invalid area. Use SE1–SE4."));

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var fromDate = from != null ? DateOnly.Parse(from) : today.AddDays(-7);
        var toDate = to != null ? DateOnly.Parse(to) : today;

        if (toDate < fromDate) return BadRequest(Error("'to' must be >= 'from'."));
        if ((toDate.DayNumber - fromDate.DayNumber) > 90)
            return BadRequest(Error("Maximum range is 90 days."));

        var history = await _query.GetHistoryAsync(area.ToUpper(), fromDate, toDate, ct);
        return Ok(new { area = area.ToUpper(), from = fromDate, to = toDate, days = history });
    }

    // GET /api/prices/areas/comparison
    [HttpGet("areas/comparison")]
    public async Task<IActionResult> GetComparison(CancellationToken ct = default)
    {
        var comparison = await _query.GetAreaComparisonAsync(ct);
        return Ok(comparison);
    }

    private static bool ValidArea(string area) =>
        ValidAreas.Contains(area.ToUpper());

    private static DateOnly ParseDate(string? date) =>
        date != null && date.ToLower() != "today"
            ? DateOnly.Parse(date)
            : DateOnly.FromDateTime(DateTime.UtcNow);

    private static object Error(string message) => new { error = message };

    private ObjectResult ServiceUnavailable(string message) =>
        StatusCode(503, Error(message));
}
