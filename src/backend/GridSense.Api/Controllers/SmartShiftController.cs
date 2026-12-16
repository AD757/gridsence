using GridSense.Application.DTOs;
using GridSense.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace GridSense.Api.Controllers;

[ApiController]
[Route("api/smart-shift")]
public class SmartShiftController : ControllerBase
{
    private static readonly string[] ValidAreas = ["SE1", "SE2", "SE3", "SE4"];
    private readonly SmartShiftService _service;

    public SmartShiftController(SmartShiftService service) => _service = service;

    // POST /api/smart-shift/recommendations
    [HttpPost("recommendations")]
    public async Task<IActionResult> GetRecommendation(
        [FromBody] SmartShiftRequestDto request,
        CancellationToken ct = default)
    {
        if (!ValidAreas.Contains(request.Area.ToUpper()))
            return BadRequest(new { error = "Invalid area. Use SE1–SE4." });

        if (request.EnergyKwh <= 0)
            return BadRequest(new { error = "Energy must be > 0 kWh." });

        if (request.DurationMinutes < 15)
            return BadRequest(new { error = "Duration must be at least 15 minutes." });

        if (request.LatestEnd <= request.EarliestStart)
            return BadRequest(new { error = "LatestEnd must be after EarliestStart." });

        var window = request.LatestEnd - request.EarliestStart;
        if (window.TotalMinutes < request.DurationMinutes)
            return BadRequest(new { error = "Time window is shorter than the activity duration." });

        var normalized = request with { Area = request.Area.ToUpper() };
        var result = await _service.RecommendAsync(normalized, ct);

        if (result == null)
            return UnprocessableEntity(new { error = "No prices available for the requested window." });

        return Ok(result);
    }
}
