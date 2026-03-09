using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class ProductsModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
