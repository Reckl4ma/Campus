using Campus.Api.DTOs;
using Campus.Api.Middleware;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/users"), Authorize(Roles = Models.User.Admin)]
public sealed class UsersController(UserRepository users, Sessions sessions, SessionEvents session) : ControllerBase
{
    [HttpGet]
    public Task<List<Models.User>> List() => users.ListAsync();

    [HttpPost]
    public async Task<IActionResult> Create(Account input)
    {
        await users.CreateAsync(input);
        return NoContent();
    }

    [HttpPut("{id:int:min(1)}")]
    public async Task<IActionResult> Update(int id, Account input)
    {
        if (id == session.Current.IdUser && input.Role != session.Current.Role)
            throw new RequestError("Нельзя сменить собственную роль.");
        if (await users.UpdateAsync(id, input) == 0) return NotFound();
        if (!string.IsNullOrEmpty(input.Password)) sessions.Revoke(id);
        return NoContent();
    }

    [HttpDelete("{id:int:min(1)}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (id == session.Current.IdUser) throw new RequestError("Нельзя удалить свою учётную запись.");
        if (await users.DeleteAsync(id) == 0) return NotFound();
        sessions.Revoke(id);
        return NoContent();
    }
}
