using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class WarehousesModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
