using OdooDotnet.Inventory.Domain.Enums;

namespace OdooDotnet.Inventory.Domain.Entities;

public class StockTransaction
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public int WarehouseId { get; set; }
    public TransactionType TransactionType { get; set; }
    public decimal Quantity { get; set; }
    public decimal? UnitPrice { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Note { get; set; }
    public TransactionStage Stage { get; set; } = TransactionStage.Backlog;
    public DateTime TransactionDateUtc { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public Product? Product { get; set; }
    public Warehouse? Warehouse { get; set; }
}
