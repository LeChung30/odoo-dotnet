using OdooDotnet.Inventory.Domain.Enums;

namespace OdooDotnet.Inventory.Application.Dtos;

public record CreateStockTransactionRequest(
    int ProductId,
    int WarehouseId,
    TransactionType TransactionType,
    decimal Quantity,
    decimal? UnitPrice,
    string? ReferenceNo,
    string? Note,
    TransactionStage Stage,
    DateTime? TransactionDateUtc
);

public record UpdateStockTransactionRequest(
    int ProductId,
    int WarehouseId,
    TransactionType TransactionType,
    decimal Quantity,
    decimal? UnitPrice,
    string? ReferenceNo,
    string? Note,
    TransactionStage Stage,
    DateTime? TransactionDateUtc
);

public record UpdateTransactionStageRequest(TransactionStage Stage);

public record StockTransactionResponse(
    int Id,
    int ProductId,
    string ProductSku,
    string ProductName,
    int WarehouseId,
    string WarehouseCode,
    string WarehouseName,
    TransactionType TransactionType,
    decimal Quantity,
    decimal? UnitPrice,
    string? ReferenceNo,
    string? Note,
    TransactionStage Stage,
    DateTime TransactionDateUtc,
    DateTime CreatedAtUtc
);

public record StockBalanceResponse(
    int ProductId,
    string ProductSku,
    string ProductName,
    int WarehouseId,
    string WarehouseCode,
    string WarehouseName,
    decimal QuantityOnHand
);
