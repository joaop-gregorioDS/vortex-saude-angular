using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;

namespace VortexSaude.Api.Features;

public static class AuthEndpoints
{
    private const int MaxAttempts = 5, LockMinutes = 5;
    public sealed record Login(string? Username, string? Password);

    public static void MapAuth(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/login", async (Login body, SaudeDb db, Tokens tokens) =>
        {
            var invalid = new Validation()
                .Check(!string.IsNullOrEmpty(body.Username), "username", "Required")
                .Check(!string.IsNullOrEmpty(body.Password), "password", "Required").Result;
            if (invalid is not null) return invalid;

            var username = body.Username!.Trim().ToLowerInvariant();
            var u = await db.Users.FirstOrDefaultAsync(x => x.Username == username);
            if (u is null || !u.Active) return ApiError.Of(401, "Usuário ou senha inválidos.");
            if (u.LockedUntil is { } until && until > Format.Now)
                return ApiError.Of(423, $"Conta bloqueada por tentativas inválidas. Tente novamente após {until:HH:mm:ss}.");
            if (!BCrypt.Net.BCrypt.Verify(body.Password, u.PasswordHash))
            {
                var attempt = u.FailedAttempts + 1;
                if (attempt >= MaxAttempts) { u.FailedAttempts = 0; u.LockedUntil = Format.Now.AddMinutes(LockMinutes); }
                else u.FailedAttempts = attempt;
                await db.SaveChangesAsync();
                await db.WriteAsync(u.Id, u.Name, "User", u.Id, "SECURITY", after: new { evento = "Senha inválida", tentativa = attempt });
                return ApiError.Of(401, attempt >= MaxAttempts ? $"Conta bloqueada por {LockMinutes} minutos." : "Usuário ou senha inválidos.");
            }
            u.FailedAttempts = 0;
            u.LockedUntil = null;
            await db.SaveChangesAsync();
            await db.WriteAsync(u.Id, u.Name, "User", u.Id, "LOGIN");
            var user = new AuthUser(u.Id, u.Name, u.Role, u.UnitId);
            return Results.Ok(new { token = tokens.Issue(user), user, modules = Roles.ModulesOf(u.Role) });
        });

        app.MapGet("/api/auth/me", async (HttpContext http, SaudeDb db) =>
        {
            var user = http.CurrentUser();
            var unit = user.UnitId is null ? null : await db.Units.Where(x => x.Id == user.UnitId).Select(x => x.Name).FirstOrDefaultAsync();
            return Results.Ok(new { user, unit, modules = Roles.ModulesOf(user.Role) });
        }).RequireSession();
    }
}
