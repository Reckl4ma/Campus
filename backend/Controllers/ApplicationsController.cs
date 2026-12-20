using System.Text.Json;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/applications")]
public sealed class ApplicationsController(ApplicationRepository repository) : ControllerBase
{
    [HttpGet]
    public Task<List<JsonElement>> Search([FromQuery] string? text) => repository.SearchAsync(text);
}
