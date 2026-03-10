using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using OdooDotnet.Inventory.Application.Interfaces;
using OdooDotnet.Inventory.Domain.Entities;
using OdooDotnet.Inventory.Domain.Enums;

namespace OdooDotnet.Inventory.Application.Services;

public class JwtTokenService(IConfiguration configuration) : IJwtTokenService
{
    public (string Token, DateTime ExpiresAtUtc) GenerateToken(AppUser user)
    {
        var secret = configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt secret is missing.");
        var issuer = configuration["Jwt:Issuer"] ?? "OdooDotnet.Inventory";
        var audience = configuration["Jwt:Audience"] ?? "OdooDotnet.Inventory.Client";

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddHours(12);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Username),
            new(ClaimTypes.Role, user.Role.ToString()),
            new("displayName", user.DisplayName)
        };

        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            expires: expires,
            signingCredentials: creds
        );

        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
