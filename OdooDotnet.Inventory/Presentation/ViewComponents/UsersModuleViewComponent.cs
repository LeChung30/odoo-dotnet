using Microsoft.AspNetCore.Mvc;

namespace OdooDotnet.Inventory.Presentation.ViewComponents;

public class UsersModuleViewComponent : ViewComponent
{
    public IViewComponentResult Invoke() => View();
}
