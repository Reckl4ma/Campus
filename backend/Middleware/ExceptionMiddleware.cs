using Npgsql;

namespace Campus.Api.Middleware;

public sealed class RequestError(string message, int status = 400) : Exception(message)
{
    public int Status { get; } = status;
}

public sealed class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex) when (!context.Response.HasStarted)
        {
            var (status, error) = ex switch
            {
                RequestError request => (request.Status, request.Message),
                PostgresException pg => Describe(pg),
                BadHttpRequestException bad => (bad.StatusCode, "Некорректный запрос."),
                _ => (500, "Ошибка сервера. Повторите попытку позже.")
            };
            if (status >= 500)
                logger.LogError(ex, "Ошибка при выполнении {Path}", context.Request.Path);
            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(new { error });
        }
    }

    private static (int, string) Describe(PostgresException e) => e.SqlState switch
    {
        "P1001" or "P1003" or "P1004" or "P1005" or "P1006" or "P1007" => (400, e.MessageText),
        "P1002" => (400, "Пароль должен содержать минимум 8 символов и занимать до 72 байт."),
        "P1008" => (400, "Для сборки нужен хотя бы один накопитель (SSD или HDD)."),
        "23503" => (409, "Запись связана с другими данными. Проверьте связи."),
        "23505" => (409, "Такая запись уже существует."),
        "23502" => (400, "Заполните все обязательные поля."),
        "23514" or "22003" => (400, "Значение выходит за допустимые пределы."),
        "22001" => (400, "Превышена допустимая длина поля."),
        "22P02" or "22007" or "22008" => (400, "Некорректное значение."),
        "42501" => (403, "Недостаточно прав."),
        "40P01" or "40001" => (409, "Данные были изменены. Повторите операцию."),
        _ => (500, "Не удалось выполнить операцию с базой данных.")
    };
}
