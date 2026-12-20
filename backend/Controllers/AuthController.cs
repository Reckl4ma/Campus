using System.Security.Claims;
using Campus.Api.DTOs;
using Campus.Api.Middleware;
using Campus.Api.Models;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/auth")]
public sealed class AuthController(UserRepository users, Sessions sessions, SessionEvents session) : ControllerBase
{
    [HttpPost("login"), AllowAnonymous]
    public async Task<User> Login(Credentials credentials)
    {
        var user = await users.LoginAsync(credentials)
            ?? throw new RequestError("Неверный логин или пароль", 401);
        sessions.End(User);
        var identity = new ClaimsIdentity(CookieAuthenticationDefaults.AuthenticationScheme);
        identity.AddClaim(new Claim("sid", sessions.Create(user.IdUser)));
        await HttpContext.SignInAsync(new ClaimsPrincipal(identity));
        return user;
    }

    [HttpGet("session")]
    public User GetSession() => session.Current;

    [HttpPost("logout"), AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        sessions.End(User);
        await HttpContext.SignOutAsync();
        return NoContent();
    }
}
