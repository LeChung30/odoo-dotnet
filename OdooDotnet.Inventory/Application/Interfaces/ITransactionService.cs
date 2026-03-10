using OdooDotnet.Inventory.Application.Dtos;

namespace OdooDotnet.Inventory.Application.Interfaces;

public interface ITransactionService
{
    Task<StockTransactionResponse> CreateTransactionAsync(CreateStockTransactionRequest request, CancellationToken cancellationToken);
    Task<StockTransactionResponse> UpdateTransactionAsync(int transactionId, UpdateStockTransactionRequest request, CancellationToken cancellationToken);
    Task<StockTransactionResponse> UpdateTransactionStageAsync(int transactionId, UpdateTransactionStageRequest request, CancellationToken cancellationToken);
    Task DeleteTransactionAsync(int transactionId, CancellationToken cancellationToken);
    Task<IReadOnlyList<StockBalanceResponse>> GetBalancesAsync(int? productId, int? warehouseId, CancellationToken cancellationToken);
    Task<IReadOnlyList<StockTransactionResponse>> GetLedgerAsync(
        int? productId,
        int? warehouseId,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken
    );
}
