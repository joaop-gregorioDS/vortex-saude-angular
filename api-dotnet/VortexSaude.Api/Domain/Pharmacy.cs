using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Domain;

public sealed record ReqLine(string ItemId, int Qty, string? Note);

/// <summary>Central de Medicamentos: dispensação FEFO, competências, requisições, compras, abastecimento e relatórios da Portaria 344.</summary>
public static class Pharmacy
{
    public static bool ValidMonth(string month) => Regex.IsMatch(month, @"^\d{4}-(0[1-9]|1[0-2])$");

    public static async Task<string?> CompetenceBlockAsync(SaudeDb db)
    {
        var month = Format.Now.Month();
        return await db.StockCompetences.AnyAsync(c => c.Month == month && c.Status == "FECHADA") ? $"A competência {month} de estoque está fechada: movimentações não são permitidas." : null;
    }

    /// <summary>Saldo utilizável (não bloqueado e não vencido).</summary>
    public static async Task<int> BalanceAsync(SaudeDb db, string itemId, string unitId)
    {
        var now = Format.Now;
        return await db.StockLots.Where(l => l.ItemId == itemId && l.UnitId == unitId && !l.Blocked && l.Expiry > now).SumAsync(l => (int?)l.Qty) ?? 0;
    }

    private static async Task<List<StockLot>> FefoAsync(SaudeDb db, string itemId, string unitId)
    {
        var now = Format.Now;
        return await db.StockLots.Where(l => l.ItemId == itemId && l.UnitId == unitId && !l.Blocked && l.Qty > 0 && l.Expiry > now).OrderBy(l => l.Expiry).ToListAsync();
    }

    private static StockMovement Movement(string type, string itemId, string? lotId, string unitId, int qty, string userName) =>
        new() { Id = SaudeDb.NewId(), Type = type, ItemId = itemId, LotId = lotId, UnitId = unitId, Qty = qty, UserName = userName, At = Format.Now };

    private static async Task<string?> EarlyWarningAsync(SaudeDb db, string patientId, string itemId)
    {
        var dose = await db.DailyDoses.AsNoTracking().FirstOrDefaultAsync(d => d.PatientId == patientId && d.ItemId == itemId);
        if (dose is null) return null;
        var last = await db.StockMovements.AsNoTracking().Where(m => m.PatientId == patientId && m.ItemId == itemId && m.Type == "SAIDA").OrderByDescending(m => m.At).Take(20).ToListAsync();
        if (last.Count == 0) return null;
        var day = last[0].At.Date;
        var qty = last.Where(m => m.At.Date == day).Sum(m => m.Qty);
        var until = day.AddDays(Math.Floor(qty / dose.DailyQty));
        return Format.Now.Date < until ? $"Dispensação antecipada: a última entrega cobre o consumo diário até {until:dd'/'MM'/'yyyy}." : null;
    }

    public static async Task<(string? Error, string? Message, string? Warn)> DispenseAsync(SaudeDb db, string itemId, string unitId, int qty, string? patientId, string? prescription, string userName, string? costCenterId)
    {
        var item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == itemId);
        if (item is null) return ("Item não encontrado.", null, null);
        if (await CompetenceBlockAsync(db) is { } closed) return (closed, null, null);
        if (!string.IsNullOrEmpty(costCenterId) && !await db.CostCenters.AnyAsync(c => c.Id == costCenterId && c.Active)) return ("Centro de custo inexistente ou inativo.", null, null);
        var early = string.IsNullOrEmpty(patientId) ? null : await EarlyWarningAsync(db, patientId, itemId);
        var lots = await FefoAsync(db, itemId, unitId);
        var total = lots.Sum(l => l.Qty);
        if (total < qty) return ($"Saldo insuficiente de {item.Name} neste local (disponível {total}, solicitado {qty}).", null, null);
        var left = qty;
        foreach (var lot in lots)
        {
            if (left <= 0) break;
            var take = Math.Min(lot.Qty, left);
            lot.Qty -= take;
            var m = Movement("SAIDA", itemId, lot.Id, unitId, take, userName);
            m.PatientId = patientId;
            m.PrescriptionNumber = prescription;
            m.CostCenterId = costCenterId;
            db.Add(m);
            left -= take;
        }
        await db.SaveChangesAsync();
        var after = await BalanceAsync(db, itemId, unitId);
        var warn = string.Join(' ', new[] { after <= item.MinStock ? $"Atenção: {item.Name} abaixo do estoque mínimo ({after}/{item.MinStock})." : null, early }.Where(x => x is not null));
        return (null, $"{item.Name}: {qty} dispensado(s).", Format.Blank(warn));
    }

    public static async Task<List<object>> CostCenterReportAsync(SaudeDb db, DateTime from, DateTime to, string? unitId)
    {
        var (start, end) = (from.Date, to.Date.AddDays(1));
        var query = db.StockMovements.AsNoTracking().Include(m => m.Lot).Include(m => m.Item)
            .Where(m => m.CostCenterId != null && (m.Type == "SAIDA" || m.Type == "TRANSFERENCIA") && m.At >= start && m.At < end);
        if (unitId is not null) query = query.Where(m => m.UnitId == unitId);
        var movements = await query.ToListAsync();
        var centers = await db.CostCenters.AsNoTracking().ToDictionaryAsync(c => c.Id);
        return [.. movements.Where(m => centers.ContainsKey(m.CostCenterId!)).GroupBy(m => m.CostCenterId!)
            .Select(g => new { Center = centers[g.Key], Rows = g.ToList() })
            .OrderBy(g => g.Center.Code, StringComparer.Create(PtBr, false))
            .Select(g => (object)new
            {
                g.Center.Code, g.Center.Name, qty = g.Rows.Sum(m => m.Qty), value = Round2(g.Rows.Sum(m => m.Qty * (m.Lot?.Cost ?? 0))),
                items = g.Rows.GroupBy(m => m.Item.Name).Select(i => new { item = i.Key, qty = i.Sum(m => m.Qty) }),
            })];
    }

    public static async Task<(string? Error, object? Snapshot)> CloseCompetenceAsync(SaudeDb db, string month, string by)
    {
        if (!ValidMonth(month)) return ("Competência inválida (AAAA-MM).", null);
        if (string.CompareOrdinal(month, Format.Now.Month()) > 0) return ("Não é possível fechar uma competência futura.", null);
        var competence = await db.StockCompetences.FirstOrDefaultAsync(c => c.Month == month);
        if (competence?.Status == "FECHADA") return ("A competência já está fechada.", null);
        var lots = await db.StockLots.AsNoTracking().ToListAsync();
        var snapshot = new { qty = lots.Sum(l => l.Qty), value = Round2(lots.Sum(l => l.Qty * l.Cost)), lots = lots.Count };
        if (competence is null) { competence = new StockCompetence { Id = SaudeDb.NewId(), Month = month }; db.Add(competence); }
        competence.Status = "FECHADA";
        competence.ClosedAt = Format.Now;
        competence.ClosedBy = by;
        competence.Snapshot = System.Text.Json.JsonSerializer.Serialize(snapshot);
        await db.SaveChangesAsync();
        return (null, snapshot);
    }

    public static async Task OpenCompetenceAsync(SaudeDb db, string month)
    {
        var competence = await db.StockCompetences.FirstOrDefaultAsync(c => c.Month == month);
        if (competence is null) { competence = new StockCompetence { Id = SaudeDb.NewId(), Month = month }; db.Add(competence); }
        competence.Status = "ABERTA";
        competence.ClosedAt = null;
        competence.ClosedBy = null;
        await db.SaveChangesAsync();
    }

    // ---- abastecimento e previsão ----
    private static async Task<double> ConsumptionAsync(SaudeDb db, string itemId, string unitId, int days)
    {
        var now = Format.Now;
        var since = now.AddDays(-days);
        var total = await db.StockMovements.Where(m => m.ItemId == itemId && m.UnitId == unitId && m.Type == "SAIDA" && m.At >= since && m.At <= now).SumAsync(m => (int?)m.Qty) ?? 0;
        return (double)total / days;
    }

    public static async Task<object> SupplyReportAsync(SaudeDb db, string? unitId, int days)
    {
        var now = Format.Now;
        var query = db.StockLots.AsNoTracking().Include(l => l.Item).Include(l => l.Unit).Where(l => !l.Blocked && l.Expiry > now);
        if (unitId is not null) query = query.Where(l => l.UnitId == unitId);
        var rows = new List<(string ItemId, string UnitId, string Item, string Unit, int Balance, double Consumption, double Daily, int? Coverage)>();
        foreach (var g in (await query.ToListAsync()).GroupBy(l => (l.ItemId, l.UnitId)))
        {
            var balance = g.Sum(l => l.Qty);
            var daily = await ConsumptionAsync(db, g.Key.ItemId, g.Key.UnitId, days);
            rows.Add((g.Key.ItemId, g.Key.UnitId, g.First().Item.Name, g.First().Unit.Name, balance, Round2(daily * days), Round2(daily), daily > 0 ? (int)Math.Floor(balance / daily) : null));
        }
        return new
        {
            ok = true, days,
            rows = rows.OrderBy(r => r.Coverage ?? 1_000_000_000).ThenBy(r => r.Item, StringComparer.Create(PtBr, false))
                .Select(r => new { itemId = r.ItemId, unitId = r.UnitId, item = r.Item, unit = r.Unit, balance = r.Balance, consumption = r.Consumption, daily = r.Daily, coverageDays = r.Coverage }),
        };
    }

    public sealed record Pending(string Number, int Qty, string? ExpectedDate);
    public sealed record Forecast(int Balance, double Daily, int? CoverageDays, string? DepletionDate, List<Pending> Pending);

    public static async Task<Forecast> ForecastAsync(SaudeDb db, string itemId, string unitId)
    {
        var balance = await BalanceAsync(db, itemId, unitId);
        var daily = await ConsumptionAsync(db, itemId, unitId, 30);
        var pending = await db.PurchaseLines.AsNoTracking().Include(l => l.Request)
            .Where(l => l.ItemId == itemId && l.Request.UnitId == unitId && (l.Request.Status == "ABERTA" || l.Request.Status == "ENVIADA")).ToListAsync();
        int? coverage = daily > 0 ? (int)Math.Floor(balance / daily) : null;
        return new(balance, Round2(daily), coverage, coverage is { } c ? Format.Now.AddDays(c).Ymd() : null,
            [.. pending.Select(l => new Pending(l.Request.Number, l.Qty - l.ReceivedQty, l.Request.ExpectedDate?.Ymd())).Where(p => p.Qty > 0)]);
    }

    // ---- compras ----
    public sealed record Suggestion(string ItemId, string Item, int Balance, int Min, int Qty);

    /// <summary>Itens abaixo do mínimo no local, repondo até o dobro do mínimo.</summary>
    public static async Task<List<Suggestion>> SuggestPurchaseAsync(SaudeDb db, string unitId)
    {
        var result = new List<Suggestion>();
        foreach (var item in await db.Items.AsNoTracking().ToListAsync())
        {
            var balance = await BalanceAsync(db, item.Id, unitId);
            if (balance <= item.MinStock && await db.StockLots.AnyAsync(l => l.ItemId == item.Id && l.UnitId == unitId))
                result.Add(new(item.Id, item.Name, balance, item.MinStock, Math.Max(1, item.MinStock * 2 - balance)));
        }
        return result;
    }

    public static async Task<(string? Error, PurchaseRequest? Request)> CreatePurchaseAsync(SaudeDb db, string unitId, DateTime? expected, string by)
    {
        if (!await db.Units.AnyAsync(u => u.Id == unitId)) return ("Unidade inexistente.", null);
        var lines = await SuggestPurchaseAsync(db, unitId);
        if (lines.Count == 0) return ("Nenhum item para a requisição de compra.", null);
        var request = new PurchaseRequest
        {
            Id = SaudeDb.NewId(), Number = $"RC-{await db.PurchaseRequests.CountAsync() + 1:000000}", UnitId = unitId, ExpectedDate = expected, CreatedBy = by, CreatedAt = Format.Now, Status = "ABERTA",
        };
        foreach (var l in lines) request.PurchaseLines.Add(new PurchaseLine { Id = SaudeDb.NewId(), RequestId = request.Id, ItemId = l.ItemId, Qty = l.Qty });
        db.Add(request);
        await db.SaveChangesAsync();
        return (null, request);
    }

    private static double JsNumber(string? s) =>
        string.IsNullOrWhiteSpace(s) ? 0 : double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) ? n : double.NaN;

    /// <summary>Importa linhas "item;lote;validade;quantidade;custo" como entradas de estoque no local da requisição de compra.</summary>
    public static async Task<(string? Error, object? Result)> ImportPurchaseAsync(SaudeDb db, string requestId, string csv, string by, DateTime? from, DateTime? to)
    {
        var request = await db.PurchaseRequests.FirstOrDefaultAsync(r => r.Id == requestId);
        if (request is null) return ("Requisição inexistente.", null);
        if (request.Status is "RECEBIDA" or "CANCELADA") return ($"Requisição já {request.Status.ToLowerInvariant()}.", null);
        var lines = await db.PurchaseLines.Where(l => l.RequestId == requestId).ToListAsync();
        if (await CompetenceBlockAsync(db) is { } blocked) return (blocked, null);
        if (from is not null && to is not null && to < from) return ("Período de importação inválido: a data final é anterior à inicial.", null);
        var all = Regex.Split(csv, "\r?\n").Select(x => x.Trim()).Where(x => x.Length > 0).Select(x => x.Split(';').Select(c => c.Trim()).ToArray()).ToList();
        if (all.Count == 0) return ("Arquivo sem linhas para importar.", null);
        bool InPeriod(string[] r)
        {
            if (r.Length < 6 || r[5].Length == 0 || (from is null && to is null) || Format.Noon(r[5]) is not { } d) return true;
            return (from is null || d >= from) && (to is null || d <= to.Value.AddMilliseconds(86_399_000));
        }
        var rows = all.Where(InPeriod).ToList();
        if (rows.Count == 0) return ("Nenhuma linha dentro do período de importação informado.", null);
        var items = await db.Items.AsNoTracking().ToListAsync();
        var parsed = new List<(Item Item, PurchaseLine Line, string Lot, DateTime Expiry, int Qty, double Cost)>();
        for (var i = 0; i < rows.Count; i++)
        {
            string? Col(int n) => n < rows[i].Length ? rows[i][n] : null;
            var name = Col(0) ?? "";
            var item = items.FirstOrDefault(x => x.Name.ToLowerInvariant() == name.ToLowerInvariant());
            var line = item is null ? null : lines.FirstOrDefault(l => l.ItemId == item.Id);
            var lot = Col(1);
            var expiry = Format.Noon(Col(2));
            var qty = JsNumber(Col(3));
            var cost = JsNumber((Col(4) ?? "0").Replace(',', '.'));
            if (item is null) return ($"Linha {i + 1}: item \"{name}\" não cadastrado.", null);
            if (line is null) return ($"Linha {i + 1}: o item {item.Name} não consta na requisição {request.Number}.", null);
            if (string.IsNullOrEmpty(lot)) return ($"Linha {i + 1}: informe o lote.", null);
            if (expiry is null) return ($"Linha {i + 1}: validade inválida.", null);
            if (double.IsNaN(qty) || qty != Math.Floor(qty) || qty < 1) return ($"Linha {i + 1}: quantidade inválida.", null);
            if (!(cost >= 0)) return ($"Linha {i + 1}: custo inválido.", null);
            parsed.Add((item, line, lot, expiry.Value, (int)qty, cost));
        }
        foreach (var p in parsed)
        {
            var lot = new StockLot { Id = SaudeDb.NewId(), ItemId = p.Item.Id, UnitId = request.UnitId, Lot = p.Lot, Expiry = p.Expiry, Qty = p.Qty, Cost = p.Cost };
            db.Add(lot);
            var m = Movement("ENTRADA", p.Item.Id, lot.Id, request.UnitId, p.Qty, by);
            m.Reason = $"Compra {request.Number}";
            db.Add(m);
            p.Line.ReceivedQty += p.Qty;
        }
        request.Status = lines.All(l => l.ReceivedQty >= l.Qty) ? "RECEBIDA" : "ENVIADA";
        await db.SaveChangesAsync();
        return (null, new { ok = true, imported = parsed.Count, ignored = all.Count - rows.Count, status = request.Status });
    }

    // ---- requisições entre locais ----
    public static async Task<(string? Error, StockRequisition? Requisition)> CreateRequisitionAsync(SaudeDb db, string fromUnit, string toUnit, List<ReqLine> lines, string? costCenterId, string by)
    {
        if (fromUnit == toUnit) return ("O local solicitante e o de estoque devem ser diferentes.", null);
        foreach (var u in new[] { fromUnit, toUnit }) if (!await db.Units.AnyAsync(x => x.Id == u)) return ("Unidade inexistente.", null);
        if (!string.IsNullOrEmpty(costCenterId) && !await db.CostCenters.AnyAsync(c => c.Id == costCenterId)) return ("Centro de custo inexistente.", null);
        foreach (var l in lines)
        {
            if (l.Qty < 1) return ("Quantidade inválida.", null);
            if (!await db.Items.AnyAsync(i => i.Id == l.ItemId)) return ("Item inexistente.", null);
        }
        var requisition = new StockRequisition
        {
            Id = SaudeDb.NewId(), Number = $"RQ-{await db.StockRequisitions.CountAsync() + 1:000000}", FromUnitId = fromUnit, ToUnitId = toUnit, CostCenterId = costCenterId, CreatedBy = by, CreatedAt = Format.Now, Status = "PENDENTE",
        };
        db.Add(requisition);
        foreach (var l in lines) db.Add(new RequisitionLine { Id = SaudeDb.NewId(), RequisitionId = requisition.Id, ItemId = l.ItemId, Qty = l.Qty, Note = Format.Blank(l.Note?.Trim()) });
        await db.SaveChangesAsync();
        return (null, requisition);
    }

    public sealed record ViewLine(string LineId, string Item, int Qty, int ServedQty, string? Note, int DestBalance, List<Pending> Pending, bool Enough);
    public sealed record View(string Id, string Number, string Status, string From, string To, DateTime CreatedAt, DateTime? ServedAt, List<ViewLine> Lines);

    public static async Task<View?> RequisitionViewAsync(SaudeDb db, string id)
    {
        var r = await db.StockRequisitions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (r is null) return null;
        var lines = await db.RequisitionLines.AsNoTracking().Where(l => l.RequisitionId == id).ToListAsync();
        var itemIds = lines.Select(l => l.ItemId).ToList();
        var items = await db.Items.AsNoTracking().Where(i => itemIds.Contains(i.Id)).ToDictionaryAsync(i => i.Id, i => i.Name);
        var units = await db.UnitNamesAsync();
        var view = new List<ViewLine>();
        foreach (var l in lines)
        {
            var f = await ForecastAsync(db, l.ItemId, r.ToUnitId);
            view.Add(new(l.Id, items.Name(l.ItemId), l.Qty, l.ServedQty, l.Note, f.Balance, f.Pending, f.Balance >= l.Qty - l.ServedQty));
        }
        return new(r.Id, r.Number, r.Status, units.Name(r.FromUnitId), units.Name(r.ToUnitId), r.CreatedAt, r.ServedAt, view);
    }

    /// <summary>Atende a requisição transferindo os lotes (FEFO) do local de estoque para o solicitante.</summary>
    public static async Task<(string? Error, string? Status)> ServeAsync(SaudeDb db, string id, string by)
    {
        var r = await db.StockRequisitions.FirstOrDefaultAsync(x => x.Id == id);
        if (r is null) return ("Requisição inexistente.", null);
        if (r.Status is "ATENDIDA" or "CANCELADA") return ($"Requisição já {r.Status.ToLowerInvariant()}.", null);
        if (await CompetenceBlockAsync(db) is { } blocked) return (blocked, null);
        var lines = await db.RequisitionLines.Where(l => l.RequisitionId == id).ToListAsync();
        foreach (var line in lines)
        {
            var left = line.Qty - line.ServedQty;
            foreach (var lot in await FefoAsync(db, line.ItemId, r.ToUnitId))
            {
                if (left <= 0) break;
                var take = Math.Min(lot.Qty, left);
                lot.Qty -= take;
                var dest = await db.StockLots.FirstOrDefaultAsync(x => x.ItemId == line.ItemId && x.UnitId == r.FromUnitId && x.Lot == lot.Lot);
                if (dest is not null) dest.Qty += take;
                else db.Add(new StockLot { Id = SaudeDb.NewId(), ItemId = line.ItemId, UnitId = r.FromUnitId, Lot = lot.Lot, Expiry = lot.Expiry, Qty = take, Cost = lot.Cost });
                var m = Movement("TRANSFERENCIA", line.ItemId, lot.Id, r.ToUnitId, take, by);
                m.ToUnitId = r.FromUnitId;
                m.CostCenterId = r.CostCenterId;
                m.RequisitionId = r.Id;
                m.Reason = $"Requisição {r.Number}";
                db.Add(m);
                left -= take;
                await db.SaveChangesAsync();
            }
            line.ServedQty = line.Qty - left;
        }
        var all = lines.All(l => l.ServedQty >= l.Qty);
        r.Status = all ? "ATENDIDA" : lines.All(l => l.ServedQty == 0) ? "PENDENTE" : "PARCIAL";
        r.ServedAt = all ? Format.Now : null;
        r.ServedBy = all ? by : null;
        await db.SaveChangesAsync();
        return (null, r.Status);
    }

    // ---- declaração e Portaria 344 ----
    public static async Task<(string? Error, object? Result)> PickupDeclarationAsync(SaudeDb db, string patientId, DateTime? date)
    {
        var p = await db.Patients.AsNoTracking().FirstOrDefaultAsync(x => x.Id == patientId);
        if (p is null) return ("Paciente não encontrado.", null);
        var day = (date ?? Format.Now).Date;
        var next = day.AddDays(1);
        var movements = await db.StockMovements.AsNoTracking().Include(m => m.Item).Where(m => m.PatientId == patientId && m.Type == "SAIDA" && m.At >= day && m.At < next).OrderBy(m => m.At).ToListAsync();
        if (movements.Count == 0) return ("Não há retirada de medicamentos do paciente na data informada.", null);
        var unitId = movements[0].UnitId;
        var unit = await db.Units.Where(u => u.Id == unitId).Select(u => u.Name).FirstOrDefaultAsync();
        return (null, new { ok = true, patient = p.Name, p.Cns, unit = unit ?? "—", date = day.Ymd(), from = movements[0].At, to = movements[^1].At, items = movements.Select(m => new { item = m.Item.Name, qty = m.Qty }) });
    }

    private static int Delta(StockMovement m, string? unitId) => m.Type switch
    {
        "ENTRADA" or "DEVOLUCAO" => unitId is null || m.UnitId == unitId ? m.Qty : 0,
        "SAIDA" or "AJUSTE" => unitId is null || m.UnitId == unitId ? -m.Qty : 0,
        "TRANSFERENCIA" => unitId is null ? 0 : m.UnitId == unitId ? -m.Qty : m.ToUnitId == unitId ? m.Qty : 0,
        _ => 0,
    };

    private static async Task<(int Initial, int Final, List<StockMovement> InPeriod)> AnchoredAsync(SaudeDb db, string itemId, DateTime from, DateTime to, string? unitId)
    {
        var lots = db.StockLots.Where(l => l.ItemId == itemId);
        if (unitId is not null) lots = lots.Where(l => l.UnitId == unitId);
        var current = await lots.SumAsync(l => (int?)l.Qty) ?? 0;
        var end = to.AddDays(1).AddMilliseconds(-1);
        var query = db.StockMovements.AsNoTracking().Where(m => m.ItemId == itemId && m.At > from);
        if (unitId is not null) query = query.Where(m => m.UnitId == unitId || m.ToUnitId == unitId);
        var movements = await query.OrderBy(m => m.At).ToListAsync();
        var after = movements.Where(m => m.At > end).Sum(m => Delta(m, unitId));
        var inPeriod = movements.Where(m => m.At >= from && m.At <= end).ToList();
        var final = current - after;
        return (final - inPeriod.Sum(m => Delta(m, unitId)), final, inPeriod);
    }

    public static (DateTime From, DateTime To) Period(string kind, int year, int quarter) => kind == "ANUAL"
        ? (new DateTime(year, 1, 1), new DateTime(year, 12, 31))
        : (new DateTime(year, (quarter - 1) * 3 + 1, 1), new DateTime(year, (quarter - 1) * 3 + 1, 1).AddMonths(3).AddDays(-1));

    public static async Task<List<object>> BmpoAsync(SaudeDb db, DateTime from, DateTime to, string? unitId)
    {
        var rows = new List<object>();
        foreach (var item in await db.Items.AsNoTracking().Where(i => i.Controlled).OrderBy(i => i.Name).ToListAsync())
        {
            var b = await AnchoredAsync(db, item.Id, from, to, unitId);
            int Sum(params string[] types) => b.InPeriod.Where(m => types.Contains(m.Type)).Sum(m => Math.Abs(Delta(m, unitId)));
            var transferIn = unitId is null ? 0 : b.InPeriod.Where(m => m.Type == "TRANSFERENCIA" && m.ToUnitId == unitId).Sum(m => m.Qty);
            var transferOut = unitId is null ? 0 : b.InPeriod.Where(m => m.Type == "TRANSFERENCIA" && m.UnitId == unitId).Sum(m => m.Qty);
            rows.Add(new { item = item.Name, list = item.List344 ?? "—", initial = b.Initial, entries = Sum("ENTRADA", "DEVOLUCAO") + transferIn, outputs = Sum("SAIDA") + transferOut, losses = Sum("AJUSTE"), final = b.Final });
        }
        return rows;
    }

    public static async Task<object> RmnraAsync(SaudeDb db, string month, string? unitId)
    {
        var from = new DateTime(int.Parse(month[..4]), int.Parse(month[5..]), 1);
        var to = from.AddMonths(1);
        var query = db.StockMovements.AsNoTracking().Include(m => m.Item).Include(m => m.Patient).Where(m => m.Type == "SAIDA" && m.At >= from && m.At < to && m.Item.List344!.StartsWith("A"));
        if (unitId is not null) query = query.Where(m => m.UnitId == unitId);
        var rows = (await query.OrderBy(m => m.At).ToListAsync())
            .Select(x => new { date = x.At.Ymd(), notification = x.PrescriptionNumber ?? "—", patient = x.Patient?.Name ?? "—", item = x.Item.Name, list = x.Item.List344, qty = x.Qty }).ToList();
        return new { ok = true, month, rows, totals = rows.GroupBy(r => r.item).Select(g => new { item = g.Key, qty = g.Sum(r => r.qty) }) };
    }

    public static async Task<(string? Error, object? Result)> RegisterBookAsync(SaudeDb db, string itemId, DateTime from, DateTime to, string? unitId)
    {
        var item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == itemId);
        if (item is null) return ("Item inexistente.", null);
        if (!item.Controlled) return ("O livro de registro é gerado apenas para medicamentos de controle especial.", null);
        var b = await AnchoredAsync(db, itemId, from, to, unitId);
        var patients = await db.PatientNamesAsync(b.InPeriod.Select(m => m.PatientId ?? ""));
        var run = b.Initial;
        var entries = new List<object>();
        foreach (var m in b.InPeriod)
        {
            var d = Delta(m, unitId);
            if (d == 0) continue;
            run += d;
            entries.Add(new { date = m.At.Ymd(), kind = m.Type, document = m.PrescriptionNumber ?? m.Reason ?? "—", patient = patients.Name(m.PatientId), entry = d > 0 ? d : 0, output = d < 0 ? -d : 0, balance = run });
        }
        return (null, new { ok = true, item = item.Name, list = item.List344, initial = b.Initial, entries, final = b.Final });
    }
}
