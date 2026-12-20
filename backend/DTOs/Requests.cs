using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations;
using Campus.Api.Models;

namespace Campus.Api.DTOs;

public record Credentials(string Login, string Password);
public record Account(string? Login, string Role, string? Password);
public record ComputerInput(int IdAssembly, int IdOperatingSystem, int IdRoom, int IdEmployee, int[] Apps);
public record AssemblyInput(int IdProcessor, int IdGraphicsAdapter, int IdRam,
                            [property: JsonRequired] decimal Price,
                            [property: JsonRequired] DateOnly PurchaseDate, Drive[] Disks);

public record ComputerFilter(
    int? Room, int? Employee, int? Cpu, int? Os, int? Min, int? Max,
    string? Memory, string? Type, int? Capacity, DateOnly? From, DateOnly? To,
    string? Text, int[]? Apps, string? Mode);

public record ReportOptions(int? Employee, int? Min, int[]? Cpus, int? Low,
                            int? Start, int? End, DateOnly? From, DateOnly? To);

public record AuditFilter(string? Table, string? Op, DateOnly? From, DateOnly? To,
                          [Range(0, 1000000)] int Page = 0);
