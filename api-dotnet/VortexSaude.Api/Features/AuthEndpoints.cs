using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;

namespace VortexSaude.Api.Features;

public static class AuthEndpoints
{
    private const int MaxAttempts = 5, LockMinutes = 5;

    public static void MapAuth(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/login", async (HttpContext http, SaudeDb db, Tokens tokens) =>
        {
            var body = await Input.ReadAsync(http);
            var name = body.Str("username", required: true, min: 1);
            var password = body.Str("password", required: true, min: 1);
            if (body.Result is { } invalid) return invalid;

            var username = name!.Trim().ToLowerInvariant();
            var u = await db.Users.FirstOrDefaultAsync(x => x.Username == username);
            if (u is null || !u.Active) return ApiError.Of(401, "Usuário ou senha inválidos.");
            if (Locked(u) is { } locked) return locked;
            if (!BCrypt.Net.BCrypt.Verify(password, u.PasswordHash)) return await FailAsync(db, u, "Senha inválida", "Usuário ou senha inválidos.");

            // Demonstração: não há aplicativo autenticador, então o código atual volta junto para ser mostrado na tela.
            // As tentativas erradas só zeram depois do código, para que ele não possa ser adivinhado repetindo a senha.
            return Results.Ok(new { mfaRequired = true, mfaToken = tokens.IssueChallenge(u.Id), demoCode = Totp.Code(tokens.MfaKey(u.Id), DateTimeOffset.UtcNow) });
        });

        app.MapPost("/api/auth/mfa", async (HttpContext http, SaudeDb db, Tokens tokens) =>
        {
            var body = await Input.ReadAsync(http);
            var challenge = body.Str("mfaToken", required: true, min: 1);
            var code = body.Str("code", required: true, min: 1);
            if (body.Result is { } invalid) return invalid;

            var id = await tokens.ChallengeUserIdAsync(challenge!);
            var u = id is null ? null : await db.Users.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null || !u.Active) return ApiError.Of(401, "Verificação expirada. Entre novamente.");
            if (Locked(u) is { } locked) return locked;
            if (!Totp.Verify(tokens.MfaKey(u.Id), code!.Trim(), DateTimeOffset.UtcNow)) return await FailAsync(db, u, "Código de verificação inválido", "Código de verificação inválido.");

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

    private static IResult? Locked(User u) => u.LockedUntil is { } until && until > Format.Now
        ? ApiError.Of(423, $"Conta bloqueada por tentativas inválidas. Tente novamente após {until:HH:mm:ss}.")
        : null;

    /// <summary>Conta a tentativa errada (senha ou código), bloqueia na quinta e registra na auditoria.</summary>
    private static async Task<IResult> FailAsync(SaudeDb db, User u, string evento, string message)
    {
        var attempt = u.FailedAttempts + 1;
        if (attempt >= MaxAttempts) { u.FailedAttempts = 0; u.LockedUntil = Format.Now.AddMinutes(LockMinutes); }
        else u.FailedAttempts = attempt;
        await db.SaveChangesAsync();
        await db.WriteAsync(u.Id, u.Name, "User", u.Id, "SECURITY", after: new { evento, tentativa = attempt });
        return ApiError.Of(401, attempt >= MaxAttempts ? $"Conta bloqueada por {LockMinutes} minutos." : message);
    }
}
