using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Interfaces;
using OdooDotnet.Inventory.Application.Services;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? "Server=(localdb)\\MSSQLLocalDB;Database=OdooDotnetInventoryDb;Trusted_Connection=True;TrustServerCertificate=True;";

        services.AddDbContext<InventoryDbContext>(options => options.UseSqlServer(connectionString));
        services.AddScoped<ITransactionService, TransactionService>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();

        return services;
    }
}
