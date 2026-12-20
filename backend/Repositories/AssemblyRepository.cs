using Campus.Api.Data;
using Campus.Api.DTOs;
using Campus.Api.Middleware;
using Campus.Api.Models;

namespace Campus.Api.Repositories;

public sealed class AssemblyRepository(Database db)
{
    public async Task<int> SaveAsync(int? id, AssemblyInput input)
    {
        if (input.Disks.Length == 0 || input.Disks.Any(x => x is null || x.IdStorageDrive < 1))
            throw new RequestError("Для сборки нужен хотя бы один накопитель (SSD или HDD).");
        if (input.Disks.Any(x => x.Quantity is < 1 or > short.MaxValue))
            throw new RequestError("Проверьте количество накопителей.");

        var ids = input.Disks.Select(x => x.IdStorageDrive).ToArray();
        if (ids.Distinct().Count() != ids.Length)
            throw new RequestError("Укажите количество одинаковых накопителей в одной строке.");

        var assembly = new Assembly(input.IdProcessor, input.IdGraphicsAdapter, input.IdRam,
                                    input.Price, input.PurchaseDate);
        if (id == null)
            id = await db.InsertAsync("""
                INSERT INTO computer.assembly(id_processor,id_graphics_adapter,id_ram,price,purchase_date)
                VALUES ($1,$2,$3,$4,$5) RETURNING id_assembly
                """, assembly.IdProcessor, assembly.IdGraphicsAdapter, assembly.IdRam,
                assembly.Price, assembly.PurchaseDate);
        else if (await db.ExecuteAsync("""
                UPDATE computer.assembly SET id_processor=$2, id_graphics_adapter=$3, id_ram=$4,
                    price=$5, purchase_date=$6 WHERE id_assembly=$1
                """, id, assembly.IdProcessor, assembly.IdGraphicsAdapter, assembly.IdRam,
                assembly.Price, assembly.PurchaseDate) == 0)
            throw new RequestError("Сборка не найдена.", 404);

        // Перезапись неизменившихся дисков вызвала бы запрет изменения используемой сборки.
        var existing = await db.ReadAsync("""
            SELECT id_storage_drive, quantity FROM computer.assembly_storage WHERE id_assembly=$1
            """, r => new Drive(r.GetInt32(0), r.GetInt16(1)), id);

        await db.ExecuteAsync("""
            DELETE FROM computer.assembly_storage
            WHERE id_assembly=$1 AND NOT (id_storage_drive=ANY($2::int[]))
            """, id, ids);

        foreach (var disk in input.Disks)
        {
            var old = existing.SingleOrDefault(d => d.IdStorageDrive == disk.IdStorageDrive);
            if (old == null)
                await db.ExecuteAsync("""
                    INSERT INTO computer.assembly_storage(id_assembly,id_storage_drive,quantity)
                    VALUES ($1,$2,$3)
                    """, id, disk.IdStorageDrive, disk.Quantity);
            else if (old.Quantity != disk.Quantity)
                await db.ExecuteAsync("""
                    UPDATE computer.assembly_storage SET quantity=$3
                    WHERE id_assembly=$1 AND id_storage_drive=$2
                    """, id, disk.IdStorageDrive, disk.Quantity);
        }
        return id.Value;
    }

    public async Task DeleteAsync(int id)
    {
        await db.ExecuteAsync("DELETE FROM computer.assembly_storage WHERE id_assembly=$1", id);
        if (await db.ExecuteAsync("DELETE FROM computer.assembly WHERE id_assembly=$1", id) == 0)
            throw new RequestError("Сборка не найдена.", 404);
    }
}
