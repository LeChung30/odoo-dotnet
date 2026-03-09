using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class StocksModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
