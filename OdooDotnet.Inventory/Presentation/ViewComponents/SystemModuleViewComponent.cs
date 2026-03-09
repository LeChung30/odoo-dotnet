using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class SystemModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
