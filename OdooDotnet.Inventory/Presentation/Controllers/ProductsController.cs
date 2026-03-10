using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/products")]
[Authorize]
public class ProductsController(InventoryDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var data = await dbContext.Products
            .AsNoTracking()
            .OrderBy(x => x.Sku)
            .Select(x => new ProductResponse(x.Id, x.Sku, x.Name, x.Unit))
            .ToListAsync(cancellationToken);

        return Ok(data);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> Create(CreateProductRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Sku) || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Sku and Name are required.");
        }

        var exists = await dbContext.Products.AnyAsync(x => x.Sku == request.Sku.Trim(), cancellationToken);
        if (exists)
        {
            return BadRequest("Sku already exists.");
        }

        var product = new Product
        {
            Sku = request.Sku.Trim(),
            Name = request.Name.Trim(),
            Unit = string.IsNullOrWhiteSpace(request.Unit) ? "pcs" : request.Unit.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.Products.Add(product);
        await dbContext.SaveChangesAsync(cancellationToken);

        var response = new ProductResponse(product.Id, product.Sku, product.Name, product.Unit);
        return CreatedAtAction(nameof(GetAll), new { id = product.Id }, response);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> Update(int id, UpdateProductRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Sku) || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Sku and Name are required.");
        }

        var product = await dbContext.Products.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (product is null)
        {
            return NotFound();
        }

        var sku = request.Sku.Trim();
        var duplicate = await dbContext.Products.AnyAsync(x => x.Id != id && x.Sku == sku, cancellationToken);
        if (duplicate)
        {
            return BadRequest("Sku already exists.");
        }

        product.Sku = sku;
        product.Name = request.Name.Trim();
        product.Unit = string.IsNullOrWhiteSpace(request.Unit) ? "pcs" : request.Unit.Trim();

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new ProductResponse(product.Id, product.Sku, product.Name, product.Unit));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var used = await dbContext.StockTransactions.AnyAsync(x => x.ProductId == id, cancellationToken);
        if (used)
        {
            return BadRequest("Product is used in transactions.");
        }

        var product = await dbContext.Products.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (product is null)
        {
            return NotFound();
        }

        dbContext.Products.Remove(product);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
