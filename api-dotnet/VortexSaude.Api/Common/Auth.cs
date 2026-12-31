using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using VortexSaude.Api.Data;

namespace VortexSaude.Api.Common;

public sealed record AuthUser(string Id, string Name, string Role, string? UnitId);

public static class Roles
{
    /// <summary>Perfis com acesso a cada módulo.</summary>
    public static readonly IReadOnlyList<(string Module, string[] Allowed)> Modules =
    [
        ("agenda", ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "DENTISTA", "RECEPCAO", "REGULADOR"]),
        ("farmacia", ["ADMIN", "GESTOR", "FARMACEUTICO"]),
        ("pacientes", ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "DENTISTA", "RECEPCAO", "REGULADOR"]),
        ("pronto", ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "RECEPCAO"]),
        ("regulacao", ["ADMIN", "GESTOR", "REGULADOR", "RECEPCAO", "MEDICO", "ENFERMEIRO"]),
        ("dashboards", ["ADMIN", "GESTOR", "REGULADOR", "FARMACEUTICO", "MEDICO", "ENFERMEIRO"]),
    ];
    public static readonly string[] Managers = ["ADMIN", "GESTOR", "REGULADOR"];
    public static string[] ModulesOf(string role) => [.. Modules.Where(m => m.Allowed.Contains(role)).Select(m => m.Module)];
}

public sealed class Tokens(string secret)
{
    // o HMAC já completa chaves curtas com zeros; o preenchimento atende ao mínimo de 32 bytes da biblioteca sem mudar a assinatura
    private readonly SymmetricSecurityKey _key = new(Pad(Encoding.UTF8.GetBytes(secret)));

    private static byte[] Pad(byte[] key) { if (key.Length < 32) Array.Resize(ref key, 32); return key; }
    private readonly JsonWebTokenHandler _handler = new();

    public string Issue(AuthUser user) => _handler.CreateToken(new SecurityTokenDescriptor
    {
        Claims = new Dictionary<string, object> { ["id"] = user.Id, ["name"] = user.Name, ["role"] = user.Role },
        Expires = DateTime.UtcNow.AddHours(8),
        SigningCredentials = new SigningCredentials(_key, SecurityAlgorithms.HmacSha256),
    });

    /// <summary>Passe curto entre a senha e o código: não tem a claim "id", então não vale como sessão.</summary>
    public string IssueChallenge(string userId) => _handler.CreateToken(new SecurityTokenDescriptor
    {
        Claims = new Dictionary<string, object> { ["mfa"] = userId },
        Expires = DateTime.UtcNow.AddMinutes(5),
        SigningCredentials = new SigningCredentials(_key, SecurityAlgorithms.HmacSha256),
    });

    public Task<string?> UserIdAsync(string token) => ClaimAsync(token, "id");
    public Task<string?> ChallengeUserIdAsync(string token) => ClaimAsync(token, "mfa");

    /// <summary>Segredo do autenticador simulado, derivado do segredo do servidor (nada a guardar no banco).</summary>
    public byte[] MfaKey(string userId) => HMACSHA256.HashData(_key.Key, Encoding.UTF8.GetBytes("mfa:" + userId));

    private async Task<string?> ClaimAsync(string token, string claim)
    {
        var result = await _handler.ValidateTokenAsync(token, new TokenValidationParameters
        {
            IssuerSigningKey = _key, ValidateIssuer = false, ValidateAudience = false, ClockSkew = TimeSpan.Zero,
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        });
        return result.IsValid && result.Claims.TryGetValue(claim, out var id) ? id?.ToString() : null;
    }
}

public static class Guards
{
    public static AuthUser CurrentUser(this HttpContext http) => (AuthUser)http.Items["user"]!;

    private static async ValueTask<object?> Authenticate(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next, string? module)
    {
        var http = ctx.HttpContext;
        var header = http.Request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ")) return ApiError.Of(401, "Sessão ausente. Faça login.");
        var id = await http.RequestServices.GetRequiredService<Tokens>().UserIdAsync(header[7..]);
        if (id is null) return ApiError.Of(401, "Sessão expirada. Faça login novamente.");
        var db = http.RequestServices.GetRequiredService<SaudeDb>();
        var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (u is null || !u.Active) return ApiError.Of(401, "Usuário inativo.");
        if (module is not null && !Roles.Modules.First(m => m.Module == module).Allowed.Contains(u.Role))
            return ApiError.Of(403, "Seu perfil não tem acesso a este módulo.");
        http.Items["user"] = new AuthUser(u.Id, u.Name, u.Role, u.UnitId);
        return await next(ctx);
    }

    /// <summary>Exige sessão válida e, opcionalmente, acesso ao módulo.</summary>
    public static TBuilder RequireSession<TBuilder>(this TBuilder builder, string? module = null) where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter((ctx, next) => Authenticate(ctx, next, module));

    public static TBuilder RequireRoles<TBuilder>(this TBuilder builder, string[] roles) where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter(async (ctx, next) => roles.Contains(ctx.HttpContext.CurrentUser().Role)
            ? await next(ctx)
            : ApiError.Of(403, "Operação restrita a perfis de gestão."));
}
