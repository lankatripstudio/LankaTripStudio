using Microsoft.AspNetCore.Mvc;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "success",
            message = "Lanka Trip Studio API is running",
            version = "1.0"
        });
    }
}