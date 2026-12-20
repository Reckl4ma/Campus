using System.Text.Json;
using Campus.Api.Models;
using Npgsql;

namespace Campus.Api.Data;

// Одно соединение на запрос API. Пул общий для всех экземпляров Database.
public sealed class Database(NpgsqlDataSource pool) : IAsyncDisposable
{
    private NpgsqlConnection? connection;

    public async Task<NpgsqlTransaction> BeginAsync(User user)
    {
        connection ??= await pool.OpenConnectionAsync();
        var tx = await connection.BeginTransactionAsync();
        await ExecuteAsync(user.Role == User.Admin
            ? "SET LOCAL ROLE campus_admin"
            : "SET LOCAL ROLE campus_reader");
        await ExecuteAsync("SELECT set_config('campus.login', $1, true)", user.Login);
        return tx;
    }

    private async Task<NpgsqlCommand> CommandAsync(string sql, object?[] values)
    {
        connection ??= await pool.OpenConnectionAsync();
        var command = new NpgsqlCommand(sql, connection);
        foreach (var value in values)
            command.Parameters.Add(new NpgsqlParameter { Value = value ?? DBNull.Value });
        return command;
    }

    public async Task<int> ExecuteAsync(string sql, params object?[] values)
    {
        await using var cmd = await CommandAsync(sql, values);
        return await cmd.ExecuteNonQueryAsync();
    }

    public async Task<int> InsertAsync(string sql, params object?[] values)
    {
        await using var cmd = await CommandAsync(sql, values);
        return (int)(await cmd.ExecuteScalarAsync())!;
    }

    public async Task<List<T>> ReadAsync<T>(string sql, Func<NpgsqlDataReader, T> map,
                                            params object?[] values)
    {
        await using var cmd = await CommandAsync(sql, values);
        await using var reader = await cmd.ExecuteReaderAsync();
        var rows = new List<T>();
        while (await reader.ReadAsync())
            rows.Add(map(reader));
        return rows;
    }

    // У отчётов и справочников разные наборы полей. PostgreSQL сохраняет
    // имена столбцов, числа и вложенные JSONB при преобразовании строки.
    public Task<List<JsonElement>> RowsAsync(string sql, params object?[] values) =>
        ReadAsync($"SELECT to_jsonb(item) FROM ({sql}) AS item",
            reader => reader.GetFieldValue<JsonElement>(0), values);

    public ValueTask DisposeAsync() => connection?.DisposeAsync() ?? ValueTask.CompletedTask;
}
