using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OdooDotnet.Inventory.Application.Dtos;
using OdooDotnet.Inventory.Application.Interfaces;
using OdooDotnet.Inventory.Application.Services;
using OdooDotnet.Inventory.Infrastructure.Persistence;

namespace OdooDotnet.Inventory.Presentation.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(InventoryDbContext dbContext, IJwtTokenService jwtTokenService) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var username = request.Username.Trim();
        var user = await dbContext.Users.FirstOrDefaultAsync(x => x.Username == username, cancellationToken);
        if (user is null || !user.IsActive || !PasswordHasher.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized("Invalid credentials.");
        }

        var (token, expiresAtUtc) = jwtTokenService.GenerateToken(user);
        return Ok(new LoginResponse(token, user.Username, user.DisplayName, user.Role, expiresAtUtc));
    }

    [HttpPost("reset-password-with-token")]
    public async Task<IActionResult> ResetPasswordWithToken(ResetPasswordWithTokenRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
        {
            return BadRequest("Password must be at least 6 characters.");
        }

        var tokenHash = ResetTokenService.HashToken(request.Token);
        var now = DateTime.UtcNow;

        var resetToken = await dbContext.PasswordResetTokens
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.TokenHash == tokenHash && !x.IsUsed && x.ExpiresAtUtc > now, cancellationToken);

        if (resetToken is null || resetToken.User is null)
        {
            return BadRequest("Reset link is invalid or expired.");
        }

        resetToken.User.PasswordHash = PasswordHasher.Hash(request.NewPassword);
        resetToken.IsUsed = true;

        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
