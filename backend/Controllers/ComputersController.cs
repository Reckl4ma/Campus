using System.Text.Json;
using Campus.Api.DTOs;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/computers")]
public sealed class ComputersController(ComputerRepository repository) : ControllerBase
{
    [HttpPost("search")]
    public Task<List<JsonElement>> Search(ComputerFilter filter) => repository.SearchAsync(filter);

    [HttpGet("{id:int:min(1)}")]
    public Task<JsonElement> Get(int id) => repository.CardAsync(id);

    [HttpPost, Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Create(ComputerInput input) =>
        Ok(new { id = await repository.SaveAsync(null, input) });

    [HttpPut("{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Update(int id, ComputerInput input) =>
        Ok(new { id = await repository.SaveAsync(id, input) });

    [HttpDelete("{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        await repository.DeleteAsync(id);
        return NoContent();
    }
}
