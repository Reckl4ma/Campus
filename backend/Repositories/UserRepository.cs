using Campus.Api.DTOs;
using Campus.Api.Middleware;
using Campus.Api.Models;
using Npgsql;
using System.Text;

namespace Campus.Api.Repositories;

public sealed class UserRepository(Data.Database db)
{
    private static User Map(NpgsqlDataReader reader) =>
        new(reader.GetInt32(0), reader.GetString(1), reader.GetString(2));

    public async Task<User?> LoginAsync(Credentials args) =>
        (await db.ReadAsync("""
            SELECT id_user, $1::text, role::text
            FROM system.check_login($1::varchar, $2)
            """, Map, args.Login.Trim(), args.Password)).SingleOrDefault();

    public async Task<User?> FindAsync(int id) =>
        (await db.ReadAsync("SELECT id_user, login, role::text FROM system.app_user WHERE id_user=$1",
                             Map, id)).SingleOrDefault();

    public Task<List<User>> ListAsync() =>
        db.ReadAsync("SELECT id_user, login, role::text FROM system.app_user ORDER BY id_user", Map);

    public Task<int> CreateAsync(Account account) =>
        db.ExecuteAsync("CALL system.create_user($1::varchar, $2::text, $3::system.user_role)",
                        account.Login?.Trim(), account.Password, account.Role);

    public Task<int> UpdateAsync(int id, Account account)
    {
        if (string.IsNullOrEmpty(account.Password))
            return db.ExecuteAsync("UPDATE system.app_user SET role=$2::system.user_role WHERE id_user=$1",
                                   id, account.Role);

        if (account.Password.EnumerateRunes().Count() < 8 || Encoding.UTF8.GetByteCount(account.Password) > 72)
            throw new RequestError("Пароль должен содержать минимум 8 символов и занимать до 72 байт.");
        return db.ExecuteAsync("""
            UPDATE system.app_user
            SET role=$2::system.user_role, password_hash=public.crypt($3, public.gen_salt('bf', 12))
            WHERE id_user=$1
            """, id, account.Role, account.Password);
    }

    public Task<int> DeleteAsync(int id) =>
        db.ExecuteAsync("DELETE FROM system.app_user WHERE id_user=$1", id);
}
