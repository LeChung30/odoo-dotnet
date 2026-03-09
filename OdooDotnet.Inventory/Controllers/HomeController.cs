using Microsoft.AspNetCore.Mvc;
using OdooDotnet.Inventory.Presentation.ViewModels;

namespace OdooDotnet.Inventory.Controllers;

public class HomeController : Controller
{
    [HttpGet("/")]
    public IActionResult Index()
    {
        var model = new ShellConfigViewModel
        {
            ApiBase = "/api",
            DefaultLanguage = "vi"
        };

        return View(model);
    }
}
