using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class LedgerModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
