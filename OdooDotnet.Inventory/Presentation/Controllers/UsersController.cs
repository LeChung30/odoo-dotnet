using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Application.Services;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Domain.Enums;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = "Admin")]
public class UsersController(InventoryDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var users = await dbContext.Users
            .AsNoTracking()
            .OrderBy(x => x.Username)
            .Select(x => new UserResponse(x.Id, x.Username, x.DisplayName, x.Role, x.IsActive, x.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        return Ok(users);
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create(CreateUserRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest("Username and password are required.");
        }

        var username = request.Username.Trim();
        var exists = await dbContext.Users.AnyAsync(x => x.Username == username, cancellationToken);
        if (exists)
        {
            return BadRequest("Username already exists.");
        }

        var user = new AppUser
        {
            Username = username,
            DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? username : request.DisplayName.Trim(),
            PasswordHash = PasswordHasher.Hash(request.Password),
            Role = request.Role,
            IsActive = true,
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new UserResponse(user.Id, user.Username, user.DisplayName, user.Role, user.IsActive, user.CreatedAtUtc));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserResponse>> Update(int id, UpdateUserRequest request, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (user is null)
        {
            return NotFound();
        }

        user.DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? user.DisplayName : request.DisplayName.Trim();
        user.Role = request.Role;
        user.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new UserResponse(user.Id, user.Username, user.DisplayName, user.Role, user.IsActive, user.CreatedAtUtc));
    }

    [HttpPost("{id:int}/reset-link")]
    public async Task<ActionResult<PasswordResetLinkResponse>> GenerateResetPasswordLink(int id, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (user is null)
        {
            return NotFound();
        }

        var now = DateTime.UtcNow;
        var oldTokens = await dbContext.PasswordResetTokens
            .Where(x => x.UserId == id && !x.IsUsed && x.ExpiresAtUtc > now)
            .ToListAsync(cancellationToken);

        foreach (var token in oldTokens)
        {
            token.IsUsed = true;
        }

        var plainToken = ResetTokenService.GenerateToken();
        var tokenHash = ResetTokenService.HashToken(plainToken);
        var expiresAtUtc = now.AddMinutes(5);

        dbContext.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = id,
            TokenHash = tokenHash,
            ExpiresAtUtc = expiresAtUtc,
            IsUsed = false,
            CreatedAtUtc = now
        });

        await dbContext.SaveChangesAsync(cancellationToken);

        var resetUrl = $"{Request.Scheme}://{Request.Host}/?token={Uri.EscapeDataString(plainToken)}";
        return Ok(new PasswordResetLinkResponse(resetUrl, expiresAtUtc));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (user is null)
        {
            return NotFound();
        }

        if (string.Equals(user.Username, "admin", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Default admin user cannot be deleted.");
        }

        dbContext.Users.Remove(user);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
