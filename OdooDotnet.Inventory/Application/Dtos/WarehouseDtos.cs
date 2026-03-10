namespace OdooDotnet.Inventory.Application.Dtos;

public record CreateWarehouseRequest(string Code, string Name, string City = "", string District = "", string Address = "");

public record UpdateWarehouseRequest(string Code, string Name, string City = "", string District = "", string Address = "");

public record WarehouseResponse(int Id, string Code, string Name, string City, string District, string Address);
