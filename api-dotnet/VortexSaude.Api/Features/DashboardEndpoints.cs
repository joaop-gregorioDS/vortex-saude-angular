using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Domain;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Features;

/// <summary>Dashboards: motor de gráficos declarativo executado no servidor, com permissão por perfil.</summary>
public static class DashboardEndpoints
{
    private static string? Q(HttpContext http, string name) => Format.Blank(http.Request.Query[name].ToString());

    public static void MapDashboards(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/dashboards").RequireSession("dashboards");

        group.MapGet("/", async (HttpContext http, SaudeDb db) =>
        {
            var user = http.CurrentUser();
            var ids = await Charts.DashesForAsync(db, user);
            var allowed = Charts.Catalog.Groups.Where(d => ids.Contains(d.Id)).ToList();
            var dashboards = new List<object>();
            foreach (var d in allowed) dashboards.Add(new { d.Id, d.Title, d.Menu, charts = (await Charts.ChartsForAsync(db, user, d.Id)).Count });
            var groups = allowed.GroupBy(d => d.Menu).Select(g => new { menu = g.Key, items = g.Select(d => new { d.Id, d.Title }) });
            return Results.Ok(new { dashboards, groups });
        });

        group.MapGet("/{id}/charts", async (string id, HttpContext http, SaudeDb db, ILoggerFactory logs) =>
        {
            var user = http.CurrentUser();
            if (!(await Charts.DashesForAsync(db, user)).Contains(id)) return ApiError.Of(403, "Seu perfil não tem acesso a este dashboard.");
            var to = Q(http, "to") is { } t ? Day(t) : Format.Now;
            var from = Q(http, "from") is { } f ? Day(f) : to.AddDays(-90);
            if (from > to) return ApiError.Invalid("Período inválido: a data inicial é posterior à final.");
            var filter = new ChartFilter(from, to, Q(http, "unitId"), Q(http, "specialtyId"));
            var charts = new List<object>();
            foreach (var spec in await Charts.ChartsForAsync(db, user, id))
            {
                try { charts.Add(await Charts.RunAsync(db, spec, filter)); }
                catch (Exception ex)
                {
                    logs.CreateLogger("Dashboards").LogError(ex, "Falha no gráfico {Chart}", spec.Id);
                    charts.Add(new { spec.Id, spec.Title, error = "Não foi possível calcular este gráfico." });
                }
            }
            return Results.Ok(new { id, title = Charts.Catalog.Groups.FirstOrDefault(d => d.Id == id)?.Title ?? id, from, to, charts });
        });
    }
}
