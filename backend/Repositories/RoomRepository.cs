using System.Text.Json;
using Campus.Api.Data;

namespace Campus.Api.Repositories;

public sealed class RoomRepository(Database db, Queries queries)
{
    public Task<List<JsonElement>> InRoomAsync(int id) => db.RowsAsync(queries[4], id);
}
