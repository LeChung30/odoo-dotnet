using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Services;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Domain.Enums;

namespace OdooDotnet.Inventory.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(InventoryDbContext dbContext)
    {
        const int maxRetries = 10;
        for (var attempt = 1; attempt <= maxRetries; attempt++)
        {
            try
            {
                await dbContext.Database.EnsureCreatedAsync();
                break;
            }
            catch when (attempt < maxRetries)
            {
                // SQL Server container may still be booting during initial startup.
                await Task.Delay(TimeSpan.FromSeconds(3));
            }
        }

        var schemaCompatible = true;
        try
        {
            _ = await dbContext.Users.AsNoTracking().AnyAsync();
            _ = await dbContext.SystemSettings.AsNoTracking().AnyAsync();
            _ = await dbContext.PasswordResetTokens.AsNoTracking().AnyAsync();
            _ = await dbContext.StockTransactions.AsNoTracking().Select(x => x.Stage).FirstOrDefaultAsync();
        }
        catch
        {
            schemaCompatible = false;
        }

        if (!schemaCompatible)
        {
            await dbContext.Database.EnsureDeletedAsync();
            await dbContext.Database.EnsureCreatedAsync();
        }

        if (!await dbContext.Products.AnyAsync())
        {
            dbContext.Products.AddRange(
                new Product { Sku = "SP001", Name = "Steel Bolt M8", Unit = "pcs", CreatedAtUtc = DateTime.UtcNow },
                new Product { Sku = "SP002", Name = "Packing Tape", Unit = "roll", CreatedAtUtc = DateTime.UtcNow }
            );
        }

        if (!await dbContext.Warehouses.AnyAsync())
        {
            dbContext.Warehouses.AddRange(
                new Warehouse { Code = "WH-HCM", Name = "Kho HCM" },
                new Warehouse { Code = "WH-HN", Name = "Kho HN" }
            );
        }

        await dbContext.SaveChangesAsync();

        if (!await dbContext.StockTransactions.AnyAsync())
        {
            var product1 = await dbContext.Products.FirstOrDefaultAsync(x => x.Sku == "SP001");
            var warehouse1 = await dbContext.Warehouses.FirstOrDefaultAsync();

            if (product1 != null && warehouse1 != null)
            {
                dbContext.StockTransactions.Add(new StockTransaction
                {
                    ProductId = product1.Id,
                    WarehouseId = warehouse1.Id,
                    TransactionType = TransactionType.Import,
                    Stage = TransactionStage.Done,
                    Quantity = 150,
                    UnitPrice = 2500,
                    ReferenceNo = "SEED-IMPORT-001",
                    Note = "Initial stock",
                    TransactionDateUtc = DateTime.UtcNow,
                    CreatedAtUtc = DateTime.UtcNow
                });

                await dbContext.SaveChangesAsync();
            }
        }

        if (!await dbContext.Users.AnyAsync())
        {
            dbContext.Users.AddRange(
                new AppUser
                {
                    Username = "admin",
                    DisplayName = "System Administrator",
                    PasswordHash = PasswordHasher.Hash("admin123"),
                    Role = UserRole.Admin,
                    IsActive = true,
                    CreatedAtUtc = DateTime.UtcNow
                },
                new AppUser
                {
                    Username = "staff",
                    DisplayName = "Warehouse Staff",
                    PasswordHash = PasswordHasher.Hash("staff123"),
                    Role = UserRole.User,
                    IsActive = true,
                    CreatedAtUtc = DateTime.UtcNow
                }
            );
        }

        if (!await dbContext.SystemSettings.AnyAsync(x => x.Key == "PreferredSqlEngine"))
        {
            dbContext.SystemSettings.Add(new SystemSetting { Key = "PreferredSqlEngine", Value = "SqlServer" });
        }

        await dbContext.SaveChangesAsync();
    }
}
