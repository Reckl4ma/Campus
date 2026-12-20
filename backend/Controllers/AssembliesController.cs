using Campus.Api.DTOs;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/assemblies")]
public sealed class AssembliesController(AssemblyRepository repository) : ControllerBase
{
    [HttpPost, Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Create(AssemblyInput input) =>
        Ok(new { id = await repository.SaveAsync(null, input) });

    [HttpPut("{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Update(int id, AssemblyInput input) =>
        Ok(new { id = await repository.SaveAsync(id, input) });

    [HttpDelete("{id:int:min(1)}"), Authorize(Roles = Models.User.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        await repository.DeleteAsync(id);
        return NoContent();
    }
}
