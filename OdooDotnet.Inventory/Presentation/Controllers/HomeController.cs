using Microsoft.AspNetCore.Mvc;
using OdooDotnet.Inventory.Presentation.ViewModels;

namespace OdooDotnet.Inventory.Presentation.Controllers;

public class HomeController : Controller
{
    [HttpGet("/login")]
    public IActionResult Login() => RenderShell("/login");

    [HttpGet("/")]
    public IActionResult Index() => RenderShell("/");

    private IActionResult RenderShell(string route)
    {
        var model = new ShellConfigViewModel
        {
            ApiBase = "/api",
            DefaultLanguage = "vi",
            CurrentRoute = route,
            IsDebug = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment()
        };

        // Render the single shell view for both "/" and "/login" routes.
        return View("Index", model);
    }
}
