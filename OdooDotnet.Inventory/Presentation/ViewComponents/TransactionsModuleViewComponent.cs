using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class TransactionsModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
