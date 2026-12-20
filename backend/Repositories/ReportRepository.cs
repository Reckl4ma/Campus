using System.Text.Json;
using Campus.Api.Data;
using Campus.Api.DTOs;
using Campus.Api.Middleware;

namespace Campus.Api.Repositories;

public sealed class ReportRepository(Database db, Queries queries)
{
    public Task<List<JsonElement>> RunAsync(int number, ReportOptions options)
    {
        return number switch
        {
            0 => db.RowsAsync("SELECT * FROM computer.room_report ORDER BY room_number"),
            2 => db.RowsAsync(queries[2]),
            3 when options.From > options.To => throw new RequestError("Проверьте период."),
            3 => db.RowsAsync(queries[3], options.From, options.To),
            5 => db.RowsAsync(queries[5], options.Employee),
            8 when options.Min >= 1 => db.RowsAsync(queries[8], options.Min, options.Cpus ?? []),
            9 when options.Low >= 0 => db.RowsAsync(queries[9], options.Low),
            10 when options.Start >= 1900 && options.Start <= options.End && options.End <= 2100 =>
                db.RowsAsync(queries[10], options.Start, options.End),
            _ => throw new RequestError("Проверьте параметры отчёта.")
        };
    }
}
