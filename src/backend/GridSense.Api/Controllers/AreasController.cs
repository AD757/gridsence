using Microsoft.AspNetCore.Mvc;

namespace GridSense.Api.Controllers;

[ApiController]
[Route("api/areas")]
public class AreasController : ControllerBase
{
    private static readonly object[] Areas =
    [
        new { code = "SE1", name = "Luleå", country = "SE", timezone = "Europe/Stockholm" },
        new { code = "SE2", name = "Sundsvall", country = "SE", timezone = "Europe/Stockholm" },
        new { code = "SE3", name = "Stockholm", country = "SE", timezone = "Europe/Stockholm" },
        new { code = "SE4", name = "Malmö", country = "SE", timezone = "Europe/Stockholm" }
    ];

    [HttpGet]
    public IActionResult GetAreas() => Ok(Areas);
}
