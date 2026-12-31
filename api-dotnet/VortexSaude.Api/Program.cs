using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Domain;
using VortexSaude.Api.Features;

namespace VortexSaude.Api;

public static class Server
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        var config = builder.Configuration;
        var secret = config["JWT_SECRET"];
        if (string.IsNullOrEmpty(secret))
        {
            if (builder.Environment.IsProduction()) throw new InvalidOperationException("Defina JWT_SECRET para executar em produção.");
            secret = "somente-desenvolvimento-local-nao-usar-em-producao";
        }
        var readOnly = config["READ_ONLY"] == "true";
        var origins = (config["CORS_ORIGIN"] ?? "http://localhost:4200,http://127.0.0.1:4200").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var connection = config.GetConnectionString("Saude") ?? throw new InvalidOperationException("Defina ConnectionStrings__Saude.");

        builder.Services.AddDbContext<SaudeDb>(o => o.UseNpgsql(connection));
        builder.Services.AddSingleton(new Tokens(secret));
        builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).AllowAnyHeader().WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")));
        builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new UtcDateConverter()));

        var app = builder.Build();

        app.Use(async (http, next) =>
        {
            var headers = http.Response.Headers;
            headers.XContentTypeOptions = "nosniff";
            headers.XFrameOptions = "DENY";
            headers["Referrer-Policy"] = "no-referrer";
            headers.CacheControl = "no-store";
            try { await next(); }
            catch (BadHttpRequestException) { await ApiError.Of(400, "corpo: formato inválido.").ExecuteAsync(http); }
            catch (Exception ex)
            {
                app.Logger.LogError(ex, "Falha ao atender {Path}", http.Request.Path);
                await ApiError.Of(500, "Erro interno do servidor.").ExecuteAsync(http);
            }
        });
        app.UseCors();

        // Demonstração somente leitura: só consultas, login e as validações em tempo real.
        string[] readOnlyPosts = ["/api/auth/login", "/api/auth/mfa", "/api/agenda/validate", "/api/pacientes/verificar"];
        app.Use(async (http, next) =>
        {
            var method = http.Request.Method;
            var safe = HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method);
            if (readOnly && !safe && !readOnlyPosts.Contains(http.Request.Path.Value))
                await Results.Json(new { error = "Ambiente de demonstração somente leitura: alterações estão desativadas.", readOnly = true }, statusCode: 403).ExecuteAsync(http);
            else await next();
        });

        app.MapGet("/api/health", () => new { ok = true, readOnly, at = DateTime.UtcNow });
        app.MapAuth();
        app.MapRef();
        app.MapPacientes();
        app.MapAgenda();
        app.MapFarmacia();
        app.MapDashboards();
        app.MapRegulacao();
        app.MapPronto();

        // Prepara o banco: esquema, dados fictícios na primeira subida (ou `seed` para recarregar) e situações da fila.
        await using (var scope = app.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<SaudeDb>();
            await db.Database.EnsureCreatedAsync();
            if (args.Contains("seed") || (config["SEED_ON_START"] == "true" && !await db.Users.AnyAsync())) await Seed.RunAsync(db);
            if (args.Contains("seed")) return;
            await Waitlist.EnsureSituationsAsync(db);
        }

        await app.RunAsync();
    }
}
