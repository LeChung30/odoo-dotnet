using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Application.Interfaces;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Domain.Enums;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Application.Services;

public class TransactionService(InventoryDbContext dbContext) : ITransactionService
{
    public async Task<StockTransactionResponse> CreateTransactionAsync(CreateStockTransactionRequest request, CancellationToken cancellationToken)
    {
        await ValidateTransactionInputAsync(request.ProductId, request.WarehouseId, request.TransactionType, request.Quantity, request.Stage, null, cancellationToken);

        var transaction = new StockTransaction
        {
            ProductId = request.ProductId,
            WarehouseId = request.WarehouseId,
            TransactionType = request.TransactionType,
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            ReferenceNo = request.ReferenceNo,
            Note = request.Note,
            Stage = request.Stage,
            TransactionDateUtc = request.TransactionDateUtc ?? DateTime.UtcNow,
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.StockTransactions.Add(transaction);
        await dbContext.SaveChangesAsync(cancellationToken);

        return await BuildTransactionResponseAsync(transaction.Id, cancellationToken);
    }

    public async Task<StockTransactionResponse> UpdateTransactionAsync(int transactionId, UpdateStockTransactionRequest request, CancellationToken cancellationToken)
    {
        var existing = await dbContext.StockTransactions.FirstOrDefaultAsync(x => x.Id == transactionId, cancellationToken)
            ?? throw new InvalidOperationException("Transaction not found.");

        await ValidateTransactionInputAsync(request.ProductId, request.WarehouseId, request.TransactionType, request.Quantity, request.Stage, transactionId, cancellationToken);

        existing.ProductId = request.ProductId;
        existing.WarehouseId = request.WarehouseId;
        existing.TransactionType = request.TransactionType;
        existing.Quantity = request.Quantity;
        existing.UnitPrice = request.UnitPrice;
        existing.ReferenceNo = request.ReferenceNo;
        existing.Note = request.Note;
        existing.Stage = request.Stage;
        existing.TransactionDateUtc = request.TransactionDateUtc ?? existing.TransactionDateUtc;

        await dbContext.SaveChangesAsync(cancellationToken);
        return await BuildTransactionResponseAsync(existing.Id, cancellationToken);
    }

    public async Task<StockTransactionResponse> UpdateTransactionStageAsync(int transactionId, UpdateTransactionStageRequest request, CancellationToken cancellationToken)
    {
        var existing = await dbContext.StockTransactions.FirstOrDefaultAsync(x => x.Id == transactionId, cancellationToken)
            ?? throw new InvalidOperationException("Transaction not found.");

        await ValidateTransactionInputAsync(
            existing.ProductId,
            existing.WarehouseId,
            existing.TransactionType,
            existing.Quantity,
            request.Stage,
            transactionId,
            cancellationToken
        );

        existing.Stage = request.Stage;
        await dbContext.SaveChangesAsync(cancellationToken);
        return await BuildTransactionResponseAsync(existing.Id, cancellationToken);
    }

    public async Task DeleteTransactionAsync(int transactionId, CancellationToken cancellationToken)
    {
        var transaction = await dbContext.StockTransactions.FirstOrDefaultAsync(x => x.Id == transactionId, cancellationToken)
            ?? throw new InvalidOperationException("Transaction not found.");

        if (transaction.TransactionType == TransactionType.Import && transaction.Stage == TransactionStage.Done)
        {
            var balance = await GetCurrentBalanceAsync(transaction.ProductId, transaction.WarehouseId, cancellationToken);
            if (balance < transaction.Quantity)
            {
                throw new InvalidOperationException("Cannot delete this import transaction because it would make stock negative.");
            }
        }

        dbContext.StockTransactions.Remove(transaction);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<StockBalanceResponse>> GetBalancesAsync(int? productId, int? warehouseId, CancellationToken cancellationToken)
    {
        var query = dbContext.StockTransactions
            .AsNoTracking()
            .AsQueryable();

        if (productId.HasValue)
        {
            query = query.Where(x => x.ProductId == productId.Value);
        }

        if (warehouseId.HasValue)
        {
            query = query.Where(x => x.WarehouseId == warehouseId.Value);
        }

        var rows = await query
            .Where(x => x.Stage == TransactionStage.Done)
            .Select(x => new
            {
                x.ProductId,
                ProductSku = x.Product!.Sku,
                ProductName = x.Product.Name,
                x.WarehouseId,
                WarehouseCode = x.Warehouse!.Code,
                WarehouseName = x.Warehouse.Name,
                x.TransactionType,
                x.Quantity
            })
            .ToListAsync(cancellationToken);

        var result = rows
            .GroupBy(x => new
            {
                x.ProductId,
                x.ProductSku,
                x.ProductName,
                x.WarehouseId,
                x.WarehouseCode,
                x.WarehouseName
            })
            .Select(g => new StockBalanceResponse(
                g.Key.ProductId,
                g.Key.ProductSku,
                g.Key.ProductName,
                g.Key.WarehouseId,
                g.Key.WarehouseCode,
                g.Key.WarehouseName,
                g.Sum(x => x.TransactionType == TransactionType.Import ? x.Quantity : -x.Quantity)
            ))
            .OrderBy(x => x.ProductSku)
            .ThenBy(x => x.WarehouseCode)
            .ToList();

        return result;
    }

    public async Task<IReadOnlyList<StockTransactionResponse>> GetLedgerAsync(
        int? productId,
        int? warehouseId,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken
    )
    {
        var query = dbContext.StockTransactions
            .AsNoTracking()
            .Include(x => x.Product)
            .Include(x => x.Warehouse)
            .AsQueryable();

        if (productId.HasValue)
        {
            query = query.Where(x => x.ProductId == productId.Value);
        }

        if (warehouseId.HasValue)
        {
            query = query.Where(x => x.WarehouseId == warehouseId.Value);
        }

        if (fromUtc.HasValue)
        {
            query = query.Where(x => x.TransactionDateUtc >= fromUtc.Value);
        }

        if (toUtc.HasValue)
        {
            query = query.Where(x => x.TransactionDateUtc <= toUtc.Value);
        }

        return await query
            .OrderByDescending(x => x.TransactionDateUtc)
            .ThenByDescending(x => x.Id)
            .Select(x => new StockTransactionResponse(
                x.Id,
                x.ProductId,
                x.Product!.Sku,
                x.Product.Name,
                x.WarehouseId,
                x.Warehouse!.Code,
                x.Warehouse.Name,
                x.TransactionType,
                x.Quantity,
                x.UnitPrice,
                x.ReferenceNo,
                x.Note,
                x.Stage,
                x.TransactionDateUtc,
                x.CreatedAtUtc
            ))
            .ToListAsync(cancellationToken);
    }

    private async Task<decimal> GetCurrentBalanceAsync(int productId, int warehouseId, CancellationToken cancellationToken)
    {
        var balance = await dbContext.StockTransactions
            .AsNoTracking()
            .Where(x => x.Stage == TransactionStage.Done)
            .Where(x => x.ProductId == productId && x.WarehouseId == warehouseId)
            .SumAsync(x => x.TransactionType == TransactionType.Import ? x.Quantity : -x.Quantity, cancellationToken);

        return balance;
    }

    private async Task ValidateTransactionInputAsync(
        int productId,
        int warehouseId,
        TransactionType transactionType,
        decimal quantity,
        TransactionStage stage,
        int? excludeTransactionId,
        CancellationToken cancellationToken
    )
    {
        if (quantity <= 0)
        {
            throw new InvalidOperationException("Quantity must be greater than 0.");
        }

        var productExists = await dbContext.Products.AnyAsync(x => x.Id == productId, cancellationToken);
        if (!productExists)
        {
            throw new InvalidOperationException("Product not found.");
        }

        var warehouseExists = await dbContext.Warehouses.AnyAsync(x => x.Id == warehouseId, cancellationToken);
        if (!warehouseExists)
        {
            throw new InvalidOperationException("Warehouse not found.");
        }

        if (stage != TransactionStage.Done || transactionType != TransactionType.Export)
        {
            return;
        }

        var query = dbContext.StockTransactions
            .AsNoTracking()
            .Where(x => x.Stage == TransactionStage.Done)
            .Where(x => x.ProductId == productId && x.WarehouseId == warehouseId);

        if (excludeTransactionId.HasValue)
        {
            query = query.Where(x => x.Id != excludeTransactionId.Value);
        }

        var balance = await query.SumAsync(x => x.TransactionType == TransactionType.Import ? x.Quantity : -x.Quantity, cancellationToken);
        if (balance < quantity)
        {
            throw new InvalidOperationException($"Not enough stock. Current balance is {balance}.");
        }
    }

    private async Task<StockTransactionResponse> BuildTransactionResponseAsync(int transactionId, CancellationToken cancellationToken)
    {
        var item = await dbContext.StockTransactions
            .AsNoTracking()
            .Include(x => x.Product)
            .Include(x => x.Warehouse)
            .FirstAsync(x => x.Id == transactionId, cancellationToken);

        return new StockTransactionResponse(
            item.Id,
            item.ProductId,
            item.Product!.Sku,
            item.Product.Name,
            item.WarehouseId,
            item.Warehouse!.Code,
            item.Warehouse.Name,
            item.TransactionType,
            item.Quantity,
            item.UnitPrice,
            item.ReferenceNo,
            item.Note,
            item.Stage,
            item.TransactionDateUtc,
            item.CreatedAtUtc
        );
    }
}
