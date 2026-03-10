namespace OdooDotnet.Inventory.Presentation.ViewModels;

public sealed class ShellConfigViewModel
{
    public required string ApiBase { get; init; }

    public required string DefaultLanguage { get; init; }

    public required string CurrentRoute { get; init; }

    public bool IsDebug { get; init; }
}
