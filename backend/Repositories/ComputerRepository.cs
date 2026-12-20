using System.Text.Json;
using Campus.Api.Data;
using Campus.Api.DTOs;
using Campus.Api.Middleware;
using Campus.Api.Models;

namespace Campus.Api.Repositories;

public sealed class ComputerRepository(Database db, Queries queries)
{
    public async Task<List<JsonElement>> SearchAsync(ComputerFilter filter)
    {
        if (filter.From > filter.To || filter.Min > filter.Max)
            throw new RequestError("Проверьте диапазон дат и объёма оперативной памяти.");

        int[]? ids = null;
        if (filter.Mode == "empty" || filter.Apps?.Length > 0)
        {
            var matches = await db.ReadAsync(queries[7], r => r.GetInt32(0),
                                             filter.Mode ?? "any", filter.Apps ?? []);
            ids = matches.ToArray();
        }
        return await db.RowsAsync(queries[6], filter.Room, filter.Employee, filter.Cpu, filter.Os,
            filter.Min, filter.Max, filter.Memory, filter.Type, filter.Capacity,
            filter.From, filter.To, filter.Text ?? "", ids);
    }

    public async Task<JsonElement> CardAsync(int id)
    {
        var rows = await db.ReadAsync("CALL computer.get_computer_card($1,NULL)",
            reader => reader.GetFieldValue<JsonElement>(0), id);
        return rows.Single();
    }

    public async Task<int> SaveAsync(int? id, ComputerInput data)
    {
        if (id is null)
        {
            id = await db.InsertAsync("""
                INSERT INTO computer.computer(id_assembly, id_operating_system, id_room, id_employee)
                VALUES ($1,$2,$3,$4) RETURNING id_computer
                """, data.IdAssembly, data.IdOperatingSystem, data.IdRoom, data.IdEmployee);
        }
        else
        {
            var previous = await db.ReadAsync("""
                SELECT id_assembly, id_operating_system, id_room, id_employee
                FROM computer.computer WHERE id_computer=$1 FOR UPDATE
                """, r => new Computer(r.GetInt32(0), r.GetInt32(1), r.GetInt32(2), r.GetInt32(3)), id);
            var old = previous.SingleOrDefault() ?? throw new RequestError("Компьютер не найден.", 404);
            if (old.IdRoom != data.IdRoom)
                await db.ExecuteAsync("CALL computer.move_computer($1,$2)", id, data.IdRoom);
            if (old.IdAssembly != data.IdAssembly || old.IdEmployee != data.IdEmployee ||
                old.IdOperatingSystem != data.IdOperatingSystem)
                await db.ExecuteAsync("""
                    UPDATE computer.computer
                    SET id_assembly=$2, id_operating_system=$3, id_employee=$4
                    WHERE id_computer=$1
                    """, id, data.IdAssembly, data.IdOperatingSystem, data.IdEmployee);
        }

        // Не создаём лишних записей аудита для неизменившихся установок.
        await db.ExecuteAsync("""
            DELETE FROM computer.installed_applications
            WHERE id_computer=$1 AND NOT (id_application=ANY($2::int[]))
            """, id, data.Apps);
        await db.ExecuteAsync("""
            INSERT INTO computer.installed_applications(id_computer,id_application)
            SELECT $1, unnest($2::int[]) ON CONFLICT DO NOTHING
            """, id, data.Apps);
        return id.Value;
    }

    public Task<int> DeleteAsync(int id) => db.ExecuteAsync("CALL computer.delete_computer($1)", id);
}
