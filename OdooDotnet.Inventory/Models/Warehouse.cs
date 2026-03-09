namespace OdooDotnet.Inventory.Models;

public class Warehouse
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    public ICollection<StockTransaction> Transactions { get; set; } = new List<StockTransaction>();
}
