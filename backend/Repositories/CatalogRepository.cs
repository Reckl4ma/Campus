using System.Text.Json;
using Campus.Api.Data;
using Campus.Api.Middleware;

namespace Campus.Api.Repositories;

public sealed class CatalogRepository(Database db)
{
    // Только перечисленные таблицы и поля могут попасть в текст SQL.
    private static readonly Dictionary<string, string[]> Fields = new()
    {
        ["employee"] = ["last_name", "first_name", "patronymic"],
        ["manufacturer"] = ["name"],
        ["model"] = ["id_manufacturer", "model"],
        ["processor"] = ["id_model", "core_count", "thread_count", "base_frequency"],
        ["ram"] = ["id_model", "memory_type", "module_count", "module_capacity"],
        ["graphics_adapter"] = ["id_model", "graphics_adapter_type", "video_memory"],
        ["storage_drive"] = ["id_model", "storage_type", "capacity"],
        ["operating_system"] = ["name", "version", "edition", "build_number", "architecture"],
        ["application"] = ["name", "version"]
    };

    private static string Target(string kind)
    {
        if (kind == "room") throw new RequestError("План этажа и номера аудиторий фиксированы.", 403);
        if (!Fields.ContainsKey(kind)) throw new RequestError("Справочник не найден.", 404);
        // INSERT, UPDATE и DELETE для моделей обрабатываются правилами представления.
        return kind == "model" ? "computer.manufacturer_models" : $"computer.{kind}";
    }

    public async Task<Dictionary<string, List<JsonElement>>> ListAsync()
    {
        var result = new Dictionary<string, List<JsonElement>>();
        foreach (var kind in Fields.Keys)
            result[kind] = await db.RowsAsync($"SELECT * FROM {Target(kind)} ORDER BY id_{kind}");
        result["room"] = await db.RowsAsync("SELECT * FROM computer.room ORDER BY room_number");
        result["rooms"] = await db.RowsAsync("SELECT * FROM computer.room_report ORDER BY room_number");
        result["assembly"] = await db.RowsAsync("SELECT * FROM computer.assembly ORDER BY id_assembly");
        result["disks"] = await db.RowsAsync("SELECT * FROM computer.assembly_storage ORDER BY id_storage_drive");
        return result;
    }

    private static string Parameter(string field, int index)
    {
        var type = field switch
        {
            "memory_type" or "graphics_adapter_type" or "storage_type" => $"computer.{field}",
            "base_frequency" => "numeric",
            "core_count" or "thread_count" or "module_count" => "smallint",
            "capacity" or "module_capacity" or "video_memory" or "id_model" or "id_manufacturer" => "integer",
            _ => "varchar"
        };
        return $"${index}::{type}";
    }

    public async Task SaveAsync(string kind, int? id, Dictionary<string, JsonElement> input)
    {
        var table = Target(kind);
        var columns = Fields[kind];
        var parameters = new List<object?>();
        var expression = new List<string>();
        foreach (var column in columns)
        {
            if (!input.TryGetValue(column, out var value) ||
                value.ValueKind is not (JsonValueKind.String or JsonValueKind.Number) ||
                string.IsNullOrWhiteSpace(value.ToString()))
                throw new RequestError("Заполните все обязательные поля.");
            parameters.Add(value.ToString().Trim());
            expression.Add(Parameter(column, parameters.Count));
        }

        if (id == null)
        {
            await db.ExecuteAsync($"INSERT INTO {table} ({string.Join(", ", columns)}) VALUES ({string.Join(", ", expression)})",
                                  parameters.ToArray());
            return;
        }

        parameters.Add(id);
        var assignments = columns.Zip(expression, (name, value) => $"{name}={value}");
        var changed = await db.ExecuteAsync(
            $"UPDATE {table} SET {string.Join(", ", assignments)} WHERE id_{kind}=${parameters.Count}",
            parameters.ToArray());
        if (changed == 0) throw new RequestError("Запись не найдена.", 404);
    }

    public async Task DeleteAsync(string kind, int id)
    {
        var target = Target(kind);
        if (await db.ExecuteAsync($"DELETE FROM {target} WHERE id_{kind}=$1", id) == 0)
            throw new RequestError("Запись не найдена.", 404);
    }
}
