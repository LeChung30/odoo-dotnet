using OdooDotnet.Inventory.Domain.Entities;

namespace OdooDotnet.Inventory.Application.Interfaces;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAtUtc) GenerateToken(AppUser user);
}
