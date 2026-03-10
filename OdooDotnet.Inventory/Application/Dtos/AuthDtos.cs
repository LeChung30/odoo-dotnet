using OdooDotnet.Inventory.Domain.Enums;

namespace OdooDotnet.Inventory.Application.Dtos;

public record LoginRequest(string Username, string Password);

public record LoginResponse(string AccessToken, string Username, string DisplayName, UserRole Role, DateTime ExpiresAtUtc);

public record UserResponse(int Id, string Username, string DisplayName, UserRole Role, bool IsActive, DateTime CreatedAtUtc);

public record CreateUserRequest(string Username, string DisplayName, string Password, UserRole Role);

public record UpdateUserRequest(string DisplayName, UserRole Role, bool IsActive);

public record ResetPasswordRequest(string NewPassword);

public record PasswordResetLinkResponse(string Url, DateTime ExpiresAtUtc);

public record ResetPasswordWithTokenRequest(string Token, string NewPassword);

public record SqlPreferenceResponse(string PreferredEngine, string[] AvailableEngines);

public record UpdateSqlPreferenceRequest(string PreferredEngine);
