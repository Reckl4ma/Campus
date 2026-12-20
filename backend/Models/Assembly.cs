namespace Campus.Api.Models;

public sealed record Assembly(int IdProcessor, int IdGraphicsAdapter, int IdRam,
                              decimal Price, DateOnly PurchaseDate);
public sealed record Drive(int IdStorageDrive, int Quantity);
