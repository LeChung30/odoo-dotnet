using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/system")]
[Authorize(Roles = "Admin")]
public class SystemController(InventoryDbContext dbContext) : ControllerBase
{
    private static readonly string[] AvailableEngines = ["SqlServer", "PostgreSql", "MySql"];

    [HttpGet("sql-preference")]
    public async Task<ActionResult<SqlPreferenceResponse>> GetSqlPreference(CancellationToken cancellationToken)
    {
        var value = await dbContext.SystemSettings
            .Where(x => x.Key == "PreferredSqlEngine")
            .Select(x => x.Value)
            .FirstOrDefaultAsync(cancellationToken) ?? "SqlServer";

        return Ok(new SqlPreferenceResponse(value, AvailableEngines));
    }

    [HttpPut("sql-preference")]
    public async Task<ActionResult<SqlPreferenceResponse>> UpdateSqlPreference(UpdateSqlPreferenceRequest request, CancellationToken cancellationToken)
    {
        if (!AvailableEngines.Contains(request.PreferredEngine))
        {
            return BadRequest("Unsupported SQL engine.");
        }

        var setting = await dbContext.SystemSettings.FirstOrDefaultAsync(x => x.Key == "PreferredSqlEngine", cancellationToken);
        if (setting is null)
        {
            setting = new SystemSetting { Key = "PreferredSqlEngine", Value = request.PreferredEngine };
            dbContext.SystemSettings.Add(setting);
        }
        else
        {
            setting.Value = request.PreferredEngine;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new SqlPreferenceResponse(setting.Value, AvailableEngines));
    }
}
