namespace OdooDotnet.Inventory.Application.Dtos;

public record CreateProductRequest(string Sku, string Name, string Unit = "pcs");

public record UpdateProductRequest(string Sku, string Name, string Unit = "pcs");

public record ProductResponse(int Id, string Sku, string Name, string Unit);
