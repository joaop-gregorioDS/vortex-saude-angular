using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using VortexSaude.Api.Domain;

namespace VortexSaude.Api;

/// <summary>Dados 100% fictícios (município, unidades, pessoas e estoques inventados) para demonstração.</summary>
public static class Seed
{
    private const string Password = "Demo@2026";

    public static async Task RunAsync(SaudeDb db)
    {
        // gerador determinístico (mulberry32): os mesmos cadastros a cada carga
        var state = 20260101;
        double Rand()
        {
            unchecked
            {
                state += 0x6d2b79f5;
                var t = (state ^ (int)((uint)state >> 15)) * (1 | state);
                t = (t + (t ^ (int)((uint)t >> 7)) * (61 | t)) ^ t;
                return (uint)(t ^ (int)((uint)t >> 14)) / 4294967296d;
            }
        }
        T Pick<T>(IReadOnlyList<T> a) => a[(int)Math.Floor(Rand() * a.Count)];
        int Int(int n) => (int)Math.Floor(Rand() * n);
        var today = Format.Now.Date;
        DateTime AddDays(int n) => today.AddDays(n).AddHours(12);

        await db.PanelCalls.ExecuteDeleteAsync();
        await db.Encounters.ExecuteDeleteAsync();
        await db.WaitlistStages.ExecuteDeleteAsync();
        await db.WaitlistEntries.ExecuteDeleteAsync();
        await db.StockMovements.ExecuteDeleteAsync();
        await db.StockLots.ExecuteDeleteAsync();
        await db.AppointmentEvents.ExecuteDeleteAsync();
        await db.Appointments.ExecuteDeleteAsync();
        await db.SlotRules.ExecuteDeleteAsync();
        await db.AgendaReserves.ExecuteDeleteAsync();
        await db.AgendaBlocks.ExecuteDeleteAsync();
        await db.Agenda.ExecuteDeleteAsync();
        await db.Holidays.ExecuteDeleteAsync();
        await db.Items.ExecuteDeleteAsync();
        await db.Patients.ExecuteDeleteAsync();
        await db.Professionals.ExecuteDeleteAsync();
        await db.Specialties.ExecuteDeleteAsync();
        await db.Sessions.ExecuteDeleteAsync();
        await db.Users.ExecuteDeleteAsync();
        await db.Units.ExecuteDeleteAsync();
        await db.Procedures.ExecuteDeleteAsync();
        await db.ReserveReasons.ExecuteDeleteAsync();
        await db.VisitReasons.ExecuteDeleteAsync();
        await db.CostCenters.ExecuteDeleteAsync();
        await db.Settings.ExecuteDeleteAsync();

        Unit MkUnit(string name, string type, string cnes, int? population = null)
        {
            var u = new Unit { Id = SaudeDb.NewId(), Name = name, Type = type, Cnes = cnes, Population = population };
            db.Add(u);
            return u;
        }
        var ubs1 = MkUnit("UBS Centro", "UBS", "0000101", 4200);
        var ubs2 = MkUnit("UBS Jardim das Flores", "UBS", "0000102", 3100);
        var pa = MkUnit("Pronto Atendimento Municipal", "PA", "0000103");
        var farm = MkUnit("Farmácia Central", "FARMACIA", "0000104");
        var almox = MkUnit("Almoxarifado Central", "ALMOXARIFADO", "0000105");
        var cent = MkUnit("Central de Agendamentos", "ADMIN", "0000106");
        await db.SaveChangesAsync();

        var hash = BCrypt.Net.BCrypt.HashPassword(Password, 10);
        (string Username, string Name, string Role, string UnitId)[] users =
        [
            ("admin", "Ana Administradora", "ADMIN", cent.Id), ("gestor", "Gustavo Gestor", "GESTOR", cent.Id), ("recepcao", "Rita Recepção", "RECEPCAO", ubs1.Id),
            ("regulador", "Dr. Renato Regulador", "REGULADOR", cent.Id), ("farmaceutico", "Fabiana Farmacêutica", "FARMACEUTICO", farm.Id),
            ("medico", "Dra. Marta Médica", "MEDICO", ubs1.Id), ("enfermeiro", "Enf. Eduardo Enfermeiro", "ENFERMEIRO", pa.Id),
        ];
        for (var i = 0; i < users.Length; i++)
        {
            var u = users[i];
            db.Add(new User { Id = SaudeDb.NewId(), Username = u.Username, Name = u.Name, Role = u.Role, UnitId = u.UnitId, PasswordHash = hash, Cpf = GenCpf(i + 7), Email = $"{u.Username}@vortex.demo", CreatedAt = Format.Now });
        }

        var specs = new[] { ("Clínica Geral", "225125"), ("Pediatria", "225124"), ("Cardiologia", "225120"), ("Ginecologia", "225250"), ("Nutrição", "223710"), ("Psicologia", "251510"), ("Ortopedia", "225270") }
            .Select(s => new Specialty { Id = SaudeDb.NewId(), Name = s.Item1, Cbo = s.Item2, CarenciaDays = 30, ValidityDays = 30 }).ToList();
        db.AddRange(specs);
        await db.SaveChangesAsync();
        string[] profNames = ["Dr. Paulo Almeida", "Dra. Helena Costa", "Dr. Marcos Pinto", "Dra. Beatriz Lima", "Nut. Carla Souza", "Psi. Daniel Rocha", "Dr. Eduardo Freitas", "Dra. Sofia Ribeiro"];
        var profs = profNames.Select((name, i) => new Professional
        {
            Id = SaudeDb.NewId(), Name = name, SpecialtyId = specs[i % specs.Count].Id, UnitId = i % 2 == 1 ? ubs2.Id : ubs1.Id, Cbo = specs[i % specs.Count].Cbo, Council = $"CRM-XX {1000 + i}",
        }).ToList();
        db.AddRange(profs);
        await db.SaveChangesAsync();

        string[] first = ["Maria", "José", "Ana", "João", "Antônio", "Francisca", "Carlos", "Luiza", "Pedro", "Mariana", "Lucas", "Juliana", "Marcos", "Patrícia", "Rafael", "Camila", "Bruno", "Aline", "Felipe", "Vanessa"];
        string[] last = ["Silva", "Santos", "Oliveira", "Souza", "Pereira", "Lima", "Carvalho", "Ferreira", "Rodrigues", "Almeida", "Nascimento", "Araújo", "Ribeiro", "Martins", "Barbosa"];
        var pats = new List<Patient>();
        for (var i = 0; i < 80; i++)
        {
            var name = $"{Pick(first)} {Pick(last)} {Pick(last)}";
            var (year, month, day) = (1940 + Int(75), Int(12), 1 + Int(27));
            var sex = Rand() > 0.5 ? "F" : "M";
            var mother = $"{Pick(first)} {Pick(last)}";
            pats.Add(new Patient
            {
                Id = SaudeDb.NewId(), Name = name, NameKey = $"{name}{i}".ToUpperInvariant().Replace(" ", ""), BirthDate = new DateTime(year, month + 1, day), Sex = sex, MotherName = mother,
                Cpf = GenCpf(100 + i), City = "Município Exemplo", Phone = $"4499{(1000000 + i * 137).ToString()[..7]}", CreatedAt = Format.Now,
            });
        }
        db.AddRange(pats);

        foreach (var (code, name, kind, value) in new[]
        {
            ("0301010072", "Consulta médica em atenção básica", "CONSULTA", 10d), ("0202020380", "Hemograma completo", "EXAME", 4.11), ("0202010473", "Glicemia", "EXAME", 1.85), ("0202010295", "Colesterol total", "EXAME", 1.85),
            ("0204030153", "Mamografia bilateral", "EXAME", 45d), ("0211020036", "Eletrocardiograma", "EXAME", 5.15), ("0401010023", "Curativo", "PROCEDIMENTO", 2.4),
        }) db.Add(new Procedure { Code = code, Name = name, Kind = kind, Value = value });
        foreach (var (month, day, description) in new[]
        {
            (1, 1, "Confraternização Universal"), (4, 21, "Tiradentes"), (5, 1, "Dia do Trabalho"), (9, 7, "Independência"), (10, 12, "Nossa Senhora Aparecida"), (11, 2, "Finados"), (11, 15, "Proclamação da República"), (12, 25, "Natal"),
        }) db.Add(new Holiday { Id = SaudeDb.NewId(), Month = month, Day = day, Description = description, Scope = "AMBOS" });
        foreach (var (name, color) in new[] { ("Reserva técnica", "#E11D48"), ("Gestantes", "#0EA5E9"), ("Idosos", "#16A34A") }) db.Add(new ReserveReason { Id = SaudeDb.NewId(), Name = name, Color = color });
        foreach (var name in new[] { "Primeira consulta", "Retorno de exame", "Acompanhamento crônico" }) db.Add(new VisitReason { Id = SaudeDb.NewId(), Name = name });
        await db.SaveChangesAsync();

        // agendas: 120 dias passados e 21 futuros, dias úteis, com ocupação variável
        string[] statusPast = ["ATENDIDO", "ATENDIDO", "ATENDIDO", "FALTOU", "CANCELADO"];
        var proto = 0;
        var slotTimes = Rules.SlotTimes("08:00", 11, 20);
        for (var off = -120; off <= 21; off++)
        {
            var date = AddDays(off);
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
            for (var pi = 0; pi < profs.Count; pi++)
            {
                if ((off + pi) % 3 == 2) continue;
                var p = profs[pi];
                var a = new Agendum { Id = SaudeDb.NewId(), ProfessionalId = p.Id, SpecialtyId = p.SpecialtyId!, UnitId = p.UnitId!, Date = date, StartTime = "08:00", IntervalMin = 20, Slots = 12, Reserved = 1, Room = $"Sala {1 + pi % 3}", Status = "ATIVA" };
                db.Add(a);
                var used = Int(11);
                foreach (var time in Shuffle(slotTimes, Rand).Take(used))
                {
                    var pat = Pick(pats);
                    proto++;
                    var status = off < 0 ? Pick(statusPast) : "AGENDADO";
                    db.Add(new Appointment
                    {
                        Id = SaudeDb.NewId(), AgendaId = a.Id, PatientId = pat.Id, UnitId = a.UnitId, SpecialtyId = a.SpecialtyId, ProcedureCode = "0301010072", Kind = "CONSULTA", Date = date, Time = time,
                        Status = status, Priority = 3, Notes = $"PROTO-{proto:000000}", OriginUnitId = Pick(new[] { ubs1.Id, ubs2.Id }), CreatedAt = Format.Now,
                    });
                }
            }
        }
        await db.SaveChangesAsync();

        // pronto atendimento: histórico finalizado (90 dias) para os indicadores clínicos e uma fila de hoje
        string[] cids = ["I10", "E11", "J06.9", "J11", "R51", "R50.9", "A09", "M54.5", "N39.0", "K29.7"];
        for (var i = 0; i < 260; i++)
        {
            var day = AddDays(-Int(90)).Date;
            var hour = 7 + Int(12);
            var at = day.AddHours(hour).AddMinutes(Int(60));
            var risk = 1 + Int(5);
            var wait = 5 + Int(90);
            var patientId = Pick(pats).Id;
            var type = Rand() > 0.35 ? "PA" : "CONSULTA";
            var ended = at.AddMinutes(wait + 10 + Int(30));
            var cid = Pick(cids);
            var professional = Pick(profNames);
            var complaint = Pick(new[] { "Febre", "Dor de cabeça", "Dor abdominal", "Tosse", "Pressão alta", "Dor lombar" });
            db.Add(new Encounter { Id = SaudeDb.NewId(), PatientId = patientId, Type = type, UnitId = pa.Id, Status = "FINALIZADO", ArrivedAt = at, StartedAt = at.AddMinutes(wait), EndedAt = ended, RiskLevel = risk, Cid = cid, ProfessionalName = professional, Complaint = complaint });
        }
        var vitals = JsonSerializer.Serialize(new { pa = "130x85", fc = "88", temp = "37.8", sat = "97", dor = "4" }, new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
        foreach (var (risk, ago, complaint) in new (int?, int, string)[] { (null, 4, "Dor de garganta"), (3, 75, "Febre há 2 dias"), (2, 14, "Dor torácica"), (4, 80, "Torção no tornozelo"), (null, 12, "Tontura") })
            db.Add(new Encounter
            {
                Id = SaudeDb.NewId(), PatientId = Pick(pats).Id, Type = "PA", UnitId = pa.Id, Status = risk is null ? "AGUARDANDO" : "TRIAGEM", ArrivedAt = Format.Now.AddMinutes(-ago), RiskLevel = risk, Complaint = complaint,
                TriagedAt = risk is null ? null : Format.Now.AddMinutes(-(ago - 3)), Vitals = risk is null ? null : vitals,
            });
        await db.SaveChangesAsync();
        await Waitlist.EnsureSituationsAsync(db);

        // listas de espera (consultas e exames) com etapas, para os dashboards de regulação
        string[] situations = ["Solicitada", "Em análise", "Regulada", "Agendada"];
        for (var i = 0; i < 90; i++)
        {
            var exam = i % 3 == 0;
            var at = AddDays(-Int(110));
            var status = Pick(new[] { "AGUARDANDO", "AGUARDANDO", "AGUARDANDO", "AGENDADO", "CANCELADO" });
            var stages = 1 + Int(3);
            var patientId = Pick(pats).Id;
            var specialtyId = exam ? null : Pick(specs).Id;
            var code = exam ? Pick(new[] { "0202020380", "0202010473", "0204030153", "0211020036" }) : null;
            var priority = 1 + Int(4);
            var origin = Pick(new[] { ubs1.Id, ubs2.Id });
            var entry = new WaitlistEntry
            {
                Id = SaudeDb.NewId(), PatientId = patientId, SpecialtyId = specialtyId, ProcedureCode = code, Kind = exam ? "EXAME" : "CONSULTA", Priority = priority, Status = status,
                OriginUnit = origin, RequestedAt = at, Situation = situations[Math.Min(stages - 1, 3)], UpdatedAt = AddDays(-Int(5)),
            };
            db.Add(entry);
            for (var k = 0; k < stages; k++)
                db.Add(new WaitlistStage { Id = SaudeDb.NewId(), EntryId = entry.Id, Situation = situations[k], At = at.AddDays(k * (1 + Int(6))), Responsible = "Ana Administradora", Priority = priority });
        }
        await db.SaveChangesAsync();

        // farmácia: itens, lotes e consumo dos últimos 60 dias
        (string Name, string Group, string? Ingredient, int Min, bool Controlled, string? List)[] items =
        [
            ("Dipirona 500 mg", "Analgésicos", "dipirona", 200, false, null), ("Paracetamol 750 mg", "Analgésicos", "paracetamol", 200, false, null), ("Amoxicilina 500 mg", "Antibióticos", "amoxicilina", 150, false, null),
            ("Losartana 50 mg", "Anti-hipertensivos", "losartana", 300, false, null), ("Metformina 850 mg", "Antidiabéticos", "metformina", 300, false, null), ("Omeprazol 20 mg", "Gastroprotetores", "omeprazol", 120, false, null),
            ("Insulina NPH", "Antidiabéticos", "insulina", 40, false, null), ("Gaze estéril", "Materiais", null, 100, false, null), ("Seringa 5 mL", "Materiais", null, 100, false, null),
            ("Morfina 10 mg", "Controlados", "morfina", 20, true, "A1"), ("Diazepam 10 mg", "Controlados", "diazepam", 40, true, "B1"), ("Clonazepam 2 mg", "Controlados", "clonazepam", 40, true, "B1"),
        ];
        db.Add(new CostCenter { Id = SaudeDb.NewId(), Code = "APS-01", Name = "Atenção Primária", UnitId = ubs1.Id });
        for (var idx = 0; idx < items.Length; idx++)
        {
            var (name, groupName, ingredient, min, controlled, list) = items[idx];
            var kind = groupName == "Materiais" ? "MATERIAL" : "MEDICAMENTO";
            var item = new Item { Id = SaudeDb.NewId(), Name = name, Kind = kind, GroupName = groupName, ActiveIngredient = ingredient, Controlled = controlled, List344 = list, MinStock = min };
            db.Add(item);
            var consumed = new List<(DateTime At, int Qty, string PatientId)>();
            if (kind == "MEDICAMENTO")
                for (var d = 60; d >= 1; d -= 1 + Int(4))
                    consumed.Add((AddDays(-d), 2 + Int(controlled ? 4 : 14), Pick(pats).Id));
            var output = consumed.Sum(c => c.Qty);
            var initial = min * 3 + output;
            var cost = Rules.JsRound((0.4 + Rand() * 6) * 100) / 100;
            var lotNumber = $"L{1000 + Int(8999)}";
            var expiry = AddDays(90 + Int(500));
            var lot = new StockLot { Id = SaudeDb.NewId(), ItemId = item.Id, UnitId = farm.Id, Lot = lotNumber, Expiry = expiry, Qty = idx == 6 ? 4 : Math.Max(min * 2, (int)Rules.JsRound(initial * 0.6) - output), Cost = cost };
            db.Add(lot);
            var otherNumber = $"A{1000 + Int(8999)}";
            var otherExpiry = AddDays(40 + Int(400));
            db.Add(new StockLot { Id = SaudeDb.NewId(), ItemId = item.Id, UnitId = almox.Id, Lot = otherNumber, Expiry = otherExpiry, Qty = (int)Rules.JsRound(initial * 0.4) + 20, Cost = cost });
            db.Add(new StockMovement { Id = SaudeDb.NewId(), Type = "ENTRADA", ItemId = item.Id, LotId = lot.Id, UnitId = farm.Id, Qty = initial, At = AddDays(-70), Reason = "Compra", UserName = "Seed" });
            foreach (var c in consumed)
                db.Add(new StockMovement
                {
                    Id = SaudeDb.NewId(), Type = "SAIDA", ItemId = item.Id, LotId = lot.Id, UnitId = farm.Id, Qty = c.Qty, PatientId = c.PatientId, At = c.At,
                    PrescriptionNumber = controlled ? $"NR-{Int(90000) + 10000}" : null, UserName = "Seed",
                });
        }
        await db.SaveChangesAsync();
        Console.WriteLine($"Seed concluído: {pats.Count} pacientes, {profs.Count} profissionais, {proto} agendamentos, {items.Length} itens. Logins: admin, gestor, recepcao, regulador, farmaceutico, medico, enfermeiro.");
    }

    /// <summary>CPF fictício com dígitos verificadores válidos.</summary>
    private static string GenCpf(int n)
    {
        var digits = (100000000 + (long)n * 7919 % 899999999).ToString()[..9];
        foreach (var length in new[] { 9, 10 })
        {
            var sum = digits.Take(length).Select((c, i) => (c - '0') * (length + 1 - i)).Sum();
            var check = sum * 10 % 11;
            digits += check == 10 ? 0 : check;
        }
        return digits;
    }

    /// <summary>Equivale ao `.sort(() => rand() - 0.5)` do V8 (inserção binária), consumindo o gerador na mesma ordem.</summary>
    private static List<string> Shuffle(List<string> source, Func<double> rand)
    {
        var a = source.ToList();
        double Compare() => rand() - 0.5;
        var run = 2;
        var descending = Compare() < 0;
        for (var i = 2; i < a.Count; i++)
        {
            var order = Compare();
            if (descending ? order >= 0 : order < 0) break;
            run++;
        }
        if (descending) a.Reverse(0, run);
        for (var start = run; start < a.Count; start++)
        {
            var pivot = a[start];
            var (left, right) = (0, start);
            while (left < right)
            {
                var mid = left + ((right - left) >> 1);
                if (Compare() < 0) right = mid; else left = mid + 1;
            }
            a.RemoveAt(start);
            a.Insert(left, pivot);
        }
        return a;
    }
}
