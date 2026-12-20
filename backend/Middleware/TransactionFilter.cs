using Campus.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Campus.Api.Middleware;

public sealed class TransactionFilter(Database database, SessionEvents session) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (context.ActionDescriptor.EndpointMetadata.OfType<IAllowAnonymous>().Any())
        {
            await next();
            return;
        }

        // При исключении DisposeAsync откатывает транзакцию. COMMIT выполняется
        // до отправки ответа, чтобы перехватить ошибки отложенных триггеров.
        await using var tx = await database.BeginAsync(session.Current);
        var result = await next();
        if (result.Exception == null && !result.Canceled)
            await tx.CommitAsync();
    }
}
