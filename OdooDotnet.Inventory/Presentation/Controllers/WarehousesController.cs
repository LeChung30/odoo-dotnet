using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/warehouses")]
[Authorize]
public class WarehousesController(InventoryDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<WarehouseResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var data = await dbContext.Warehouses
            .AsNoTracking()
            .OrderBy(x => x.Code)
            .Select(x => new WarehouseResponse(x.Id, x.Code, x.Name, x.City, x.District, x.Address))
            .ToListAsync(cancellationToken);

        return Ok(data);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<WarehouseResponse>> Create(CreateWarehouseRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Code) || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Code and Name are required.");
        }

        var exists = await dbContext.Warehouses.AnyAsync(x => x.Code == request.Code.Trim(), cancellationToken);
        if (exists)
        {
            return BadRequest("Warehouse code already exists.");
        }

        var warehouse = new Warehouse
        {
            Code = request.Code.Trim(),
            Name = request.Name.Trim(),
            City = request.City?.Trim() ?? "",
            District = request.District?.Trim() ?? "",
            Address = request.Address?.Trim() ?? ""
        };

        dbContext.Warehouses.Add(warehouse);
        await dbContext.SaveChangesAsync(cancellationToken);

        var response = new WarehouseResponse(warehouse.Id, warehouse.Code, warehouse.Name, warehouse.City, warehouse.District, warehouse.Address);
        return CreatedAtAction(nameof(GetAll), new { id = warehouse.Id }, response);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<WarehouseResponse>> Update(int id, UpdateWarehouseRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Code) || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Code and Name are required.");
        }

        var warehouse = await dbContext.Warehouses.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (warehouse is null)
        {
            return NotFound();
        }

        var code = request.Code.Trim();
        var duplicate = await dbContext.Warehouses.AnyAsync(x => x.Id != id && x.Code == code, cancellationToken);
        if (duplicate)
        {
            return BadRequest("Warehouse code already exists.");
        }

        warehouse.Code = code;
        warehouse.Name = request.Name.Trim();
        warehouse.City = request.City?.Trim() ?? "";
        warehouse.District = request.District?.Trim() ?? "";
        warehouse.Address = request.Address?.Trim() ?? "";

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new WarehouseResponse(warehouse.Id, warehouse.Code, warehouse.Name, warehouse.City, warehouse.District, warehouse.Address));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var used = await dbContext.StockTransactions.AnyAsync(x => x.WarehouseId == id, cancellationToken);
        if (used)
        {
            return BadRequest("Warehouse is used in transactions.");
        }

        var warehouse = await dbContext.Warehouses.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (warehouse is null)
        {
            return NotFound();
        }

        dbContext.Warehouses.Remove(warehouse);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
