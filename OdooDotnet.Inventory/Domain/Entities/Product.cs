namespace OdooDotnet.Inventory.Domain.Entities;

public class Product
{
    public int Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Unit { get; set; } = "pcs";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<StockTransaction> Transactions { get; set; } = new List<StockTransaction>();
}
