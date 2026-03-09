namespace OdooDotnet.Inventory.Dtos;

public record CreateWarehouseRequest(string Code, string Name);

public record UpdateWarehouseRequest(string Code, string Name);

public record WarehouseResponse(int Id, string Code, string Name);
