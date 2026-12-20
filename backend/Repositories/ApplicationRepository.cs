using System.Text.Json;
using Campus.Api.Data;

namespace Campus.Api.Repositories;

public sealed class ApplicationRepository(Database db, Queries queries)
{
    public Task<List<JsonElement>> SearchAsync(string? text) => db.RowsAsync(queries[1], text ?? "");
}
