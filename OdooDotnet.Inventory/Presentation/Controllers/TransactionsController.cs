using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Application.Interfaces;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/inventory")]
[Authorize]
public class TransactionsController(ITransactionService inventoryService) : ControllerBase
{
    [HttpPost("transactions")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<StockTransactionResponse>> CreateTransaction(
        CreateStockTransactionRequest request,
        CancellationToken cancellationToken
    )
    {
        try
        {
            var result = await inventoryService.CreateTransactionAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetLedger), new { productId = request.ProductId }, result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPut("transactions/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<StockTransactionResponse>> UpdateTransaction(
        int id,
        UpdateStockTransactionRequest request,
        CancellationToken cancellationToken
    )
    {
        try
        {
            var result = await inventoryService.UpdateTransactionAsync(id, request, cancellationToken);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpDelete("transactions/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteTransaction(int id, CancellationToken cancellationToken)
    {
        try
        {
            await inventoryService.DeleteTransactionAsync(id, cancellationToken);
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPut("transactions/{id:int}/stage")]
    [Authorize]
    public async Task<ActionResult<StockTransactionResponse>> UpdateTransactionStage(
        int id,
        UpdateTransactionStageRequest request,
        CancellationToken cancellationToken
    )
    {
        try
        {
            var result = await inventoryService.UpdateTransactionStageAsync(id, request, cancellationToken);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("stocks")]
    public async Task<ActionResult<IReadOnlyList<StockBalanceResponse>>> GetStocks(
        [FromQuery] int? productId,
        [FromQuery] int? warehouseId,
        CancellationToken cancellationToken
    )
    {
        var data = await inventoryService.GetBalancesAsync(productId, warehouseId, cancellationToken);
        return Ok(data);
    }

    [HttpGet("ledger")]
    public async Task<ActionResult<IReadOnlyList<StockTransactionResponse>>> GetLedger(
        [FromQuery] int? productId,
        [FromQuery] int? warehouseId,
        [FromQuery] DateTime? fromUtc,
        [FromQuery] DateTime? toUtc,
        CancellationToken cancellationToken
    )
    {
        var data = await inventoryService.GetLedgerAsync(productId, warehouseId, fromUtc, toUtc, cancellationToken);
        return Ok(data);
    }
}
