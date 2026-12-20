namespace Campus.Api.Models;

public sealed record User(int IdUser, string Login, string Role)
{
    public const string Admin = "администратор";
    public const string Reader = "пользователь";
}
