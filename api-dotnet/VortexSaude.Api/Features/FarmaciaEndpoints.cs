using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using VortexSaude.Api.Domain;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Features;

/// <summary>Central de Medicamentos: estoque, dispensação, requisições, compras, competências, centros de custo e Portaria 344.</summary>
public static class FarmaciaEndpoints
{
    private static readonly string[] PharmacyManagers = ["ADMIN", "GESTOR", "FARMACEUTICO"];
    private const string BadMonth = "Competência inválida (AAAA-MM).";
    private static string? Q(HttpContext http, string name) => Format.Blank(http.Request.Query[name].ToString());

    /// <summary>Tipo, ano e trimestre dos relatórios da Portaria 344.</summary>
    private static (DateTime From, DateTime To, IResult? Invalid) Period(HttpContext http)
    {
        var q = Input.Query(http);
        var kind = q.OneOf("tipo", ["TRIMESTRAL", "ANUAL"]) ?? "TRIMESTRAL";
        var year = q.Coerce("ano", min: 1, max: 9998) ?? Format.Now.Year;
        var quarter = q.Coerce("tri", min: 1, max: 4) ?? 1;
        if (q.Result is { } invalid) return (default, default, invalid);
        var (from, to) = Pharmacy.Period(kind, year, quarter);
        return (from, to, null);
    }

    public static void MapFarmacia(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/farmacia").RequireSession("farmacia");

        group.MapGet("/overview", async (SaudeDb db) =>
        {
            var lots = await db.StockLots.AsNoTracking().Where(l => l.Qty > 0).OrderBy(l => l.Expiry).ToListAsync();
            var items = await db.Items.AsNoTracking().ToDictionaryAsync(i => i.Id);
            var units = await db.UnitNamesAsync();
            var now = Format.Now;
            var soon = lots.Where(l => l.Expiry > now && l.Expiry < now.AddDays(60)).ToList();
            var low = lots.Where(l => !l.Blocked && l.Expiry > now).GroupBy(l => (l.ItemId, l.UnitId))
                .Select(g => new { item = items[g.Key.ItemId].Name, itemId = g.Key.ItemId, unit = units.Name(g.Key.UnitId), unitId = g.Key.UnitId, qty = g.Sum(l => l.Qty), min = items[g.Key.ItemId].MinStock })
                .Where(e => e.qty <= e.min).ToList();
            return Results.Ok(new
            {
                items = items.Count, lots = lots.Count,
                soon = soon.Take(15).Select(l => new { l.Id, item = items[l.ItemId].Name, unit = units.Name(l.UnitId), l.Lot, l.Expiry, l.Qty }),
                soonCount = soon.Count, expiredCount = lots.Count(l => l.Expiry <= now), low = low.Take(20), lowCount = low.Count,
            });
        });

        group.MapGet("/items", async (SaudeDb db) =>
            await db.Items.OrderBy(i => i.Name).Select(i => new { i.Id, i.Name, i.Kind, i.GroupName, i.ActiveIngredient, i.Controlled, i.List344, i.MinStock }).ToListAsync());

        group.MapGet("/lots", async (HttpContext http, SaudeDb db) =>
        {
            var query = db.StockLots.AsNoTracking().Where(l => l.Qty > 0);
            if (Q(http, "unitId") is { } unitId) query = query.Where(l => l.UnitId == unitId);
            if (Q(http, "itemId") is { } itemId) query = query.Where(l => l.ItemId == itemId);
            var lots = await query.OrderBy(l => l.Expiry).Take(200).ToListAsync();
            var items = await db.Items.AsNoTracking().ToDictionaryAsync(i => i.Id, i => i.Name);
            var units = await db.UnitNamesAsync();
            return Results.Ok(lots.Select(l => new { l.Id, item = items.Name(l.ItemId), l.ItemId, unit = units.Name(l.UnitId), l.UnitId, l.Lot, l.Expiry, l.Qty, l.Cost, l.Blocked }));
        });

        group.MapPost("/dispense", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (itemId, unitId) = (b.Str("itemId", required: true), b.Str("unitId", required: true));
            var qty = b.Int("qty", required: true, min: 1);
            var (patientId, prescription, costCenterId) = (b.Str("patientId", nullable: true), b.Str("prescriptionNumber", nullable: true), b.Str("costCenterId", nullable: true));
            if (b.Result is { } invalid) return invalid;
            var item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == itemId);
            if (item is { Controlled: true } && string.IsNullOrEmpty(prescription)) return ApiError.Invalid("Medicamento controlado (Portaria 344): informe o número da receita.");
            var user = http.CurrentUser();
            var (error, message, warn) = await Pharmacy.DispenseAsync(db, itemId!, unitId!, qty!.Value, patientId, prescription, user.Name, costCenterId);
            if (error is not null) return ApiError.Invalid(error);
            await db.WriteAsync(user.Id, user.Name, "StockMovement", null, "INSERT", after: new { evento = "Dispensação", item = item?.Name, qty });
            return Results.Ok(new { message, warn });
        });

        group.MapPost("/entries", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (itemId, unitId) = (b.Str("itemId", required: true), b.Str("unitId", required: true));
            var lotName = b.Str("lot", required: true, min: 1);
            var expiry = b.Str("expiry", required: true);
            var qty = b.Int("qty", required: true, min: 1);
            var cost = b.Num("cost", min: 0) ?? 0;
            var origin = b.Str("origin");
            if (b.Result is { } invalid) return invalid;
            if (await Pharmacy.CompetenceBlockAsync(db) is { } blocked) return ApiError.Invalid(blocked);
            if (Format.Noon(expiry) is not { } date) return ApiError.Invalid("Validade inválida.");
            var user = http.CurrentUser();
            var lot = new StockLot { Id = SaudeDb.NewId(), ItemId = itemId!, UnitId = unitId!, Lot = lotName!, Expiry = date, Qty = qty!.Value, Cost = cost };
            db.Add(lot);
            db.Add(new StockMovement { Id = SaudeDb.NewId(), Type = "ENTRADA", ItemId = itemId!, LotId = lot.Id, UnitId = unitId!, Qty = qty.Value, Reason = Format.Blank(origin) ?? "Compra", UserName = user.Name, At = Format.Now });
            await db.SaveChangesAsync();
            var row = db.Scalars(lot);
            await db.WriteAsync(user.Id, user.Name, "StockLot", lot.Id, "INSERT", after: row);
            return Results.Json(row, statusCode: 201);
        }).RequireRoles(PharmacyManagers);

        // ---- centros de custo e competências ----
        group.MapGet("/cost-centers", async (SaudeDb db) => (await db.CostCenters.AsNoTracking().OrderBy(c => c.Code).ToListAsync()).Select(c => db.Scalars(c)));

        group.MapPost("/cost-centers", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (code, name, unitId) = (b.Str("code", required: true), b.Str("name", required: true), b.Str("unitId"));
            if (b.Result is { } invalid) return invalid;
            code = code!.Trim().ToUpperInvariant();
            if (!Regex.IsMatch(code, "^[A-Z0-9.-]{2,20}$")) return ApiError.Invalid("Código inválido (2 a 20 letras, números, ponto ou hífen).");
            if (name!.Trim().Length == 0) return ApiError.Invalid("Informe o nome do centro de custo.");
            if (await db.CostCenters.AnyAsync(c => c.Code == code)) return ApiError.Invalid("Já existe um centro de custo com este código.");
            if (!string.IsNullOrEmpty(unitId) && !await db.Units.AnyAsync(u => u.Id == unitId)) return ApiError.Invalid("Unidade inexistente.");
            var center = new CostCenter { Id = SaudeDb.NewId(), Code = code, Name = name.Trim(), UnitId = unitId, Active = true };
            db.Add(center);
            await db.SaveChangesAsync();
            return Results.Json(db.Scalars(center), statusCode: 201);
        }).RequireRoles(PharmacyManagers);

        group.MapGet("/cost-centers/report", async (HttpContext http, SaudeDb db) =>
        {
            var from = Q(http, "from") is { } f ? Day(f) : Format.Now.AddDays(-30);
            var to = Q(http, "to") is { } t ? Day(t) : Format.Now;
            return Results.Ok(await Pharmacy.CostCenterReportAsync(db, from, to, Q(http, "unitId")));
        });

        group.MapGet("/competences", async (SaudeDb db) => (await db.StockCompetences.AsNoTracking().OrderByDescending(c => c.Month).Take(12).ToListAsync()).Select(c => db.Scalars(c)));

        group.MapPost("/competences/close", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var month = b.Matching("month", @"^\d{4}-(0[1-9]|1[0-2])$", BadMonth, required: true);
            if (b.Result is { } invalid) return invalid;
            var (error, snapshot) = await Pharmacy.CloseCompetenceAsync(db, month!, http.CurrentUser().Name);
            return error is null ? Results.Ok(new { ok = true, snapshot }) : ApiError.Invalid(error);
        }).RequireRoles(PharmacyManagers);

        group.MapPost("/competences/open", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var month = b.Matching("month", @"^\d{4}-(0[1-9]|1[0-2])$", BadMonth, required: true);
            if (b.Result is { } invalid) return invalid;
            await Pharmacy.OpenCompetenceAsync(db, month!);
            return Results.Ok(new { ok = true });
        }).RequireRoles(PharmacyManagers);

        // ---- requisições entre locais ----
        group.MapGet("/requisitions", async (SaudeDb db) =>
        {
            var rows = await db.StockRequisitions.AsNoTracking().OrderByDescending(r => r.CreatedAt).Take(40)
                .Select(r => new { r.Id, r.Number, r.FromUnitId, r.ToUnitId, r.Status, Lines = r.RequisitionLines.Count, r.CreatedAt }).ToListAsync();
            var units = await db.UnitNamesAsync();
            return Results.Ok(rows.Select(r => new { r.Id, r.Number, from = units.GetValueOrDefault(r.FromUnitId), to = units.GetValueOrDefault(r.ToUnitId), r.Status, r.Lines, r.CreatedAt }));
        });

        group.MapPost("/requisitions", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (from, to, costCenterId) = (b.Str("fromUnitId", required: true), b.Str("toUnitId", required: true), b.Str("costCenterId"));
            var lines = b.Items("lines", 1, l => new ReqLine(l.Str("itemId", required: true) ?? "", l.Int("qty", required: true) ?? 0, l.Str("note")));
            if (b.Result is { } invalid) return invalid;
            var (error, requisition) = await Pharmacy.CreateRequisitionAsync(db, from!, to!, lines!, costCenterId, http.CurrentUser().Name);
            return error is null ? Results.Json(db.Scalars(requisition!), statusCode: 201) : ApiError.Invalid(error);
        });

        group.MapGet("/requisitions/{id}", async (string id, SaudeDb db) =>
            await Pharmacy.RequisitionViewAsync(db, id) is { } v ? Results.Ok(v) : ApiError.NotFound("Requisição inexistente."));

        group.MapPost("/requisitions/{id}/serve", async (string id, HttpContext http, SaudeDb db) =>
        {
            var (error, status) = await Pharmacy.ServeAsync(db, id, http.CurrentUser().Name);
            return error is null ? Results.Ok(new { ok = true, status }) : ApiError.Invalid(error);
        }).RequireRoles(PharmacyManagers);

        group.MapGet("/requisitions/{id}/voucher", async (string id, HttpContext http, SaudeDb db) =>
        {
            var v = await Pharmacy.RequisitionViewAsync(db, id);
            if (v is null) return ApiError.NotFound("Requisição inexistente.");
            var request = Q(http, "tipo") != "REQUISICAO";
            return Results.Ok(new
            {
                title = request ? "Comprovante de Solicitação de Material" : "Comprovante de Requisição de Materiais",
                v.Id, v.Number, v.Status, v.From, v.To, v.CreatedAt, v.ServedAt,
                lines = v.Lines.Select(l => new { item = l.Item, qty = request ? l.Qty : l.ServedQty, note = l.Note }),
            });
        });

        // ---- compras ----
        group.MapGet("/purchase/suggest", async (HttpContext http, SaudeDb db) => await Pharmacy.SuggestPurchaseAsync(db, Q(http, "unitId") ?? ""));

        group.MapGet("/purchase", async (SaudeDb db) =>
            await db.PurchaseRequests.OrderByDescending(r => r.CreatedAt).Take(30).Select(r => new { r.Id, r.Number, r.Status, r.ExpectedDate, lines = r.PurchaseLines.Count, r.CreatedAt }).ToListAsync());

        group.MapPost("/purchase", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (unitId, expected) = (b.Str("unitId", required: true), b.Str("expectedDate"));
            if (b.Result is { } invalid) return invalid;
            var (error, request) = await Pharmacy.CreatePurchaseAsync(db, unitId!, string.IsNullOrEmpty(expected) ? null : Day(expected), http.CurrentUser().Name);
            if (error is not null) return ApiError.Invalid(error);
            var row = db.Scalars(request!);
            row["lines"] = request!.PurchaseLines.Select(l => db.Scalars(l));
            return Results.Json(row, statusCode: 201);
        }).RequireRoles(PharmacyManagers);

        group.MapPost("/purchase/{id}/import", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (csv, from, to) = (b.Str("csv", required: true), b.Str("from"), b.Str("to"));
            if (b.Result is { } invalid) return invalid;
            var (error, result) = await Pharmacy.ImportPurchaseAsync(db, id, csv!, http.CurrentUser().Name, string.IsNullOrEmpty(from) ? null : Day(from), string.IsNullOrEmpty(to) ? null : Day(to));
            return error is null ? Results.Ok(result) : ApiError.Invalid(error);
        }).RequireRoles(PharmacyManagers);

        // ---- relatórios ----
        group.MapGet("/reports/supply", async (HttpContext http, SaudeDb db) =>
        {
            var q = Input.Query(http);
            var days = q.Coerce("days") ?? 30;
            if (q.Result is { } invalid) return invalid;
            return days is < 1 or > 365 ? ApiError.Invalid("Período inválido (1 a 365 dias).") : Results.Ok(await Pharmacy.SupplyReportAsync(db, Q(http, "unitId"), days));
        });

        group.MapGet("/reports/forecast", async (HttpContext http, SaudeDb db) =>
        {
            var q = Input.Query(http);
            var (itemId, unitId) = (q.Str("itemId", required: true), q.Str("unitId", required: true));
            return q.Result ?? Results.Ok(await Pharmacy.ForecastAsync(db, itemId!, unitId!));
        });

        group.MapGet("/reports/bmpo", async (HttpContext http, SaudeDb db) =>
        {
            var (from, to, invalid) = Period(http);
            return invalid ?? Results.Ok(await Pharmacy.BmpoAsync(db, from, to, Q(http, "unitId")));
        });

        group.MapGet("/reports/rmnra", async (HttpContext http, SaudeDb db) =>
        {
            var q = Input.Query(http);
            var month = q.Matching("mes", @"^\d{4}-(0[1-9]|1[0-2])$", BadMonth, required: true);
            return q.Result ?? Results.Ok(await Pharmacy.RmnraAsync(db, month!, Q(http, "unitId")));
        });

        group.MapGet("/reports/livro/{itemId}", async (string itemId, HttpContext http, SaudeDb db) =>
        {
            var (from, to, invalid) = Period(http);
            if (invalid is not null) return invalid;
            var (error, result) = await Pharmacy.RegisterBookAsync(db, itemId, from, to, Q(http, "unitId"));
            return error is null ? Results.Ok(result) : ApiError.Invalid(error);
        });

        group.MapGet("/reports/consolidated/{itemId}", async (string itemId, SaudeDb db) =>
        {
            var lots = await db.StockLots.AsNoTracking().Include(l => l.Unit).Where(l => l.ItemId == itemId && l.Qty > 0).OrderBy(l => l.Expiry).ToListAsync();
            var now = Format.Now;
            return Results.Ok(new
            {
                total = lots.Sum(l => l.Qty),
                units = lots.GroupBy(l => l.UnitId).Select(g => new { unit = g.First().Unit.Name, type = g.First().Unit.Type, qty = g.Sum(l => l.Qty) }).OrderBy(x => x.unit, StringComparer.Create(PtBr, false)),
                lots = lots.Select(l => new { lotId = l.Id, l.Lot, unit = l.Unit.Name, expiry = l.Expiry.Ymd(), l.Qty, l.Blocked, expired = l.Expiry <= now }),
            });
        });

        group.MapGet("/declaration", async (HttpContext http, SaudeDb db) =>
        {
            var q = Input.Query(http);
            var patientId = q.Str("patientId", required: true);
            if (q.Result is { } invalid) return invalid;
            var (error, result) = await Pharmacy.PickupDeclarationAsync(db, patientId!, Q(http, "date") is { } d ? Day(d) : null);
            return error is null ? Results.Ok(result) : ApiError.Invalid(error);
        });
    }
}
