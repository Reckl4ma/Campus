using System.Text.Json;
using Campus.Api.DTOs;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/reports")]
public sealed class ReportsController(ReportRepository repository) : ControllerBase
{
    [HttpPost("{number:int}")]
    public Task<List<JsonElement>> Run(int number, ReportOptions options) =>
        repository.RunAsync(number, options);
}
