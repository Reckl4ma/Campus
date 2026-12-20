using System.Text.Json;
using Campus.Api.Data;
using Campus.Api.DTOs;
using Campus.Api.Middleware;

namespace Campus.Api.Repositories;

public sealed class AuditRepository(Database db)
{
    public Task<List<JsonElement>> SearchAsync(AuditFilter filter)
    {
        if (filter.From > filter.To) throw new RequestError("Проверьте диапазон дат.");
        return db.RowsAsync("""
            SELECT * FROM system.audit_log
            WHERE ($1::text IS NULL OR table_name=$1) AND ($2::text IS NULL OR operation=$2)
              AND ($3::date IS NULL OR event_time >= $3::date)
              AND ($4::date IS NULL OR event_time < $4::date + 1)
            ORDER BY id_entry DESC LIMIT 51 OFFSET $5
            """, filter.Table, filter.Op, filter.From, filter.To, filter.Page * 50);
    }
}
