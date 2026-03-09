namespace OdooDotnet.Inventory.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Reserved for application-layer services (use cases, validators, pipeline behaviors).
        return services;
    }
}
