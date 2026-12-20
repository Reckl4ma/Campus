using System.Text.Json;
using Campus.Api.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace Campus.Api.Controllers;

[ApiController, Route("api/rooms")]
public sealed class RoomsController(RoomRepository repository) : ControllerBase
{
    [HttpGet("{id:int:min(1)}/computers")]
    public Task<List<JsonElement>> Computers(int id) => repository.InRoomAsync(id);
}
