using System.Text.Json;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/catalogs")]
public sealed class CatalogsController(CatalogRepository repository) : ControllerBase
{
    [HttpGet]
    public Task<Dictionary<string, List<JsonElement>>> List() => repository.ListAsync();

    [HttpPost("{kind}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Create(string kind, Dictionary<string, JsonElement> input)
    {
        await repository.SaveAsync(kind, null, input);
        return NoContent();
    }

    [HttpPut("{kind}/{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Update(string kind, int id, Dictionary<string, JsonElement> input)
    {
        await repository.SaveAsync(kind, id, input);
        return NoContent();
    }

    [HttpDelete("{kind}/{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Delete(string kind, int id)
    {
        await repository.DeleteAsync(kind, id);
        return NoContent();
    }
}
