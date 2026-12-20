using System.Text.Json;
using Campus.Api.Data;
using Campus.Api.Middleware;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration.GetSection("Database");
var connection = new NpgsqlConnectionStringBuilder
{
    Host = config["Host"],
    Port = config.GetValue<int>("Port"),
    Database = "campus",
    Username = "campus_api",
    Password = config["Password"] ?? throw new InvalidOperationException("Не задан пароль campus_api."),
    // Внутренний сервер PostgreSQL использует пароль SCRAM без Kerberos.
    GssEncryptionMode = GssEncryptionMode.Disable,
    MaxPoolSize = 20,
    CommandTimeout = 15
};

var services = builder.Services;
services.AddSingleton(_ => NpgsqlDataSource.Create(connection.ConnectionString));
services.AddSingleton<Queries>();
services.AddScoped<Database>();
services.AddScoped<ComputerRepository>();
services.AddScoped<AssemblyRepository>();
services.AddScoped<RoomRepository>();
services.AddScoped<ApplicationRepository>();
services.AddScoped<CatalogRepository>();
services.AddScoped<ReportRepository>();
services.AddScoped<UserRepository>();
services.AddScoped<AuditRepository>();

// Сеансы и ключи их cookie живут до перезапуска единственного экземпляра API.
services.AddDataProtection().UseEphemeralDataProtectionProvider();
services.AddMemoryCache();
services.AddSingleton<Sessions>();
services.AddScoped<SessionEvents>();
services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.Cookie.Name = "campus";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.ExpireTimeSpan = Sessions.Lifetime;
    options.SlidingExpiration = false;
    options.EventsType = typeof(SessionEvents);
});
services.AddAuthorization();
services.AddControllers(o => o.Filters.Add<TransactionFilter>())
    .AddJsonOptions(o => o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower)
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = _ =>
        new BadRequestObjectResult(new { error = "Проверьте значения и формат заполненных полей." }));

var app = builder.Build();
app.UseMiddleware<ExceptionMiddleware>();
// Порт API доступен только внутри Docker. Прокси перезаписывает этот заголовок.
app.Use(async (context, next) =>
{
    if (context.Request.Headers["X-Forwarded-Proto"] == "https")
        context.Request.Scheme = "https";
    context.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers().RequireAuthorization();
app.Run();
