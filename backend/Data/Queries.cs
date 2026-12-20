namespace Campus.Api.Data;

public sealed class Queries
{
    private readonly Dictionary<int, string> statements = new();

    public Queries()
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Data", "Queries.sql");
        foreach (var block in File.ReadAllText(path).Split("-- @").Skip(1))
        {
            var number = int.Parse(block[..block.IndexOf(' ')]);
            statements.Add(number, block[(block.IndexOf('\n') + 1)..].Trim().TrimEnd(';'));
        }
        if (!Enumerable.Range(1, 10).All(statements.ContainsKey))
            throw new InvalidDataException("Проверьте нумерацию запросов в Queries.sql.");
    }

    public string this[int number] => statements[number];
}
