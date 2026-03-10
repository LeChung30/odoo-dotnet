using OdooDotnet.Inventory.Application;
using OdooDotnet.Inventory.Infrastructure;
using OdooDotnet.Inventory.Infrastructure.Persistence;
using OdooDotnet.Inventory.Presentation;
using Microsoft.AspNetCore.Diagnostics;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddPresentation(builder.Configuration);

var app = builder.Build();

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exception = context.Features.Get<IExceptionHandlerPathFeature>()?.Error;
        var isApi = context.Request.Path.StartsWithSegments("/api");

        context.Response.StatusCode = StatusCodes.Status500InternalServerError;

        if (isApi)
        {
            context.Response.ContentType = "text/plain; charset=utf-8";
            var message = app.Environment.IsDevelopment()
                ? exception?.ToString() ?? "Unexpected error"
                : "Operation failed";
            await context.Response.WriteAsync(message);
            return;
        }

        context.Response.ContentType = "text/html; charset=utf-8";
        await context.Response.WriteAsync("<h2>Unexpected error</h2><p>Please try again.</p>");
    });
});

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<InventoryDbContext>();
    await DatabaseInitializer.InitializeAsync(dbContext);
}

app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
