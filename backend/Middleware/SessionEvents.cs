using System.Security.Claims;
using Campus.Api.Models;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.Caching.Memory;

namespace Campus.Api.Middleware;

// Сеанс привязан к пользователю. Смена пароля отзывает сразу все его сеансы.
public sealed class Sessions(IMemoryCache cache)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(8);
    private record Session(int UserId, Guid Version);

    public string Create(int userId)
    {
        var key = Guid.NewGuid().ToString("N");
        var version = cache.GetOrCreate(userId, item =>
        {
            item.SetSlidingExpiration(Lifetime);
            return Guid.NewGuid();
        });
        cache.Set(key, new Session(userId, version), Lifetime);
        return key;
    }

    public int? Find(ClaimsPrincipal? principal)
    {
        var key = principal?.FindFirstValue("sid");
        if (key == null || cache.Get(key) is not Session session)
            return null;
        return cache.Get<Guid>(session.UserId) == session.Version ? session.UserId : null;
    }

    public void End(ClaimsPrincipal principal)
    {
        if (principal.FindFirstValue("sid") is { } key) cache.Remove(key);
    }

    public void Revoke(int userId) => cache.Remove(userId);
}

public sealed class SessionEvents(Sessions sessions, UserRepository users) : CookieAuthenticationEvents
{
    public User Current { get; private set; } = null!;

    public override async Task ValidatePrincipal(CookieValidatePrincipalContext context)
    {
        var id = sessions.Find(context.Principal);
        var user = id.HasValue ? await users.FindAsync(id.Value) : null;
        if (user == null)
        {
            context.RejectPrincipal();
            return;
        }

        Current = user;
        var identity = (ClaimsIdentity)context.Principal!.Identity!;
        identity.AddClaim(new Claim(ClaimTypes.Role, user.Role));
    }

    public override Task RedirectToLogin(Microsoft.AspNetCore.Authentication.RedirectContext<CookieAuthenticationOptions> context)
    {
        context.Response.StatusCode = 401;
        return context.Response.WriteAsJsonAsync(new { error = "Войдите в систему" });
    }

    public override Task RedirectToAccessDenied(Microsoft.AspNetCore.Authentication.RedirectContext<CookieAuthenticationOptions> context)
    {
        context.Response.StatusCode = 403;
        return context.Response.WriteAsJsonAsync(new { error = "Недостаточно прав" });
    }
}
