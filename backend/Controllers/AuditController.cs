using System.Text.Json;
using Campus.Api.DTOs;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/audit")]
public sealed class AuditController(AuditRepository repository) : ControllerBase
{
    [HttpPost("search"), Microsoft.AspNetCore.Authorization.Authorize(Roles = Models.User.Admin)]
    public Task<List<JsonElement>> Search(AuditFilter filter) => repository.SearchAsync(filter);
}
