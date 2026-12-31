-- Dados extras para a comparação: exercitam regras e indicadores que o seed de demonstração deixa vazios.
-- Aplicar sobre o banco já semeado, ANTES de clonar para as duas APIs.
\set ON_ERROR_STOP on
set timezone = 'UTC';

insert into "Quota"(id, "specialtyId", "originUnit", month, "limitQty", "usedQty", "limitValue", "usedValue", "weeklyLimit", label, "professionalId")
select 'fx-quota-' || row_number() over (order by s.name), s.id, u.id, to_char(now() + interval '7 days', 'YYYY-MM'), case when s.name = 'Pediatria' then 2 else 100 end, case when s.name = 'Pediatria' then 2 else 95 end, 50, 45, case when s.name = 'Cardiologia' then 1 end, case when s.name = 'Pediatria' then 'Cota de pediatria' end, null
from "Specialty" s, "Unit" u where u.cnes = '0000101' and s.name in ('Pediatria', 'Cardiologia', 'Clínica Geral');

insert into "Agreement"(id, name) values ('fx-ag1', 'Consórcio Regional'), ('fx-ag2', 'Convênio Estadual');
insert into "AgreementProcedure"(id, "agreementId", "procedureCode", value, "isDefault") values ('fx-ap1', 'fx-ag1', '0301010072', 12.5, false), ('fx-ap2', 'fx-ag2', '0202020380', 5.5, true);

insert into "Contract"(id, provider, "validUntil", "limitValue", "limitQty", "usedValue", "usedQty", covenant, "fundSource") values ('fx-c1', 'Laboratório Exemplo', now() + interval '200 days', 1000, 100, 990, 100, 'SUS', 'MAC');
insert into "ContractItem"(id, "contractId", code, value) values ('fx-ci1', 'fx-c1', '0301010072', 10);
insert into "SpendLimit"(id, "unitId", year, month, "valueLimit", "qtyLimit", "usedQty") select 'fx-sl1', id, extract(year from now() + interval '7 days')::int, extract(month from now() + interval '7 days')::int, 100, 5, 5 from "Unit" where cnes = '0000102';
insert into "Ppi"(id, year, month, "destCity", "procedureCode", qty, value, "usedQty") values ('fx-ppi1', extract(year from now() + interval '7 days')::int, extract(month from now() + interval '7 days')::int, 'Cidade Vizinha', '0301010072', 3, 30, 3);

-- regras de horário, reserva e bloqueio em agendas futuras
create temp table fx_ag as select id, "professionalId", "unitId", row_number() over (order by date, "startTime", id) n from "Agenda" where date > now() + interval '1 day';
insert into "AgendaReserve"(id, "agendaId", time, "reasonId", roles) select 'fx-res' || n, id, '10:40', (select id from "ReserveReason" where name = 'Gestantes'), case when n = 2 then 'ADMIN,MEDICO' end from fx_ag where n in (1, 2);
insert into "AgendaBlock"(id, "agendaId", "dateFrom", "dateTo", "timeFrom", "timeTo", reason) select 'fx-blk', id, date_trunc('day', now()), date_trunc('day', now()) + interval '60 days', '09:00', '09:40', 'Reunião de equipe' from fx_ag where n = 3;
insert into "SlotRule"(id, "agendaId", time, turn, "procedureCodes", access, roles, "reasonId") select 'fx-rule1', id, '11:00', null, '0202020380', 'INTERNO', 'MEDICO,ADMIN', (select id from "VisitReason" where name = 'Primeira consulta') from fx_ag where n = 1;
insert into "ScheduleRecommendation"(id, kind, text, complement) values ('fx-rec1', 'CONSULTA', 'Trazer documento com foto', 'e cartão SUS');
insert into "AttachmentRule"(id, "procedureCode", "docType") values ('fx-att1', '0204030153', 'Pedido médico');

insert into "AccessProtocol"(id, name, "specialtyIds", keywords, "cidRequired") select 'fx-prot', 'Protocolo de Cardiologia', id, 'dor no peito', true from "Specialty" where name = 'Cardiologia';
insert into "ProtocolQuestion"(id, "protocolId", "order", text) values ('fx-pq1', 'fx-prot', 1, 'Há dor torácica?');
insert into "ProtocolPosition"(id, "protocolId", name, priority, "order") values ('fx-pp1', 'fx-prot', 'Posição A', 1, 1), ('fx-pp2', 'fx-prot', 'Posição B', 3, 2);

-- indicadores: programas, território, faturas, odontologia, vacinas, exames e acessos
create temp table fx_pat as select id, row_number() over (order by name, id) n from "Patient";
insert into "Program"(id, code, name, template) values ('fx-pg1', 'HIP', 'Hiperdia', 'HIPERDIA'), ('fx-pg2', 'PRE', 'Pré-natal', 'SISPRENATAL');
insert into "ProgramEnrollment"(id, "programId", "patientId", "enrolledAt", "exitedAt") select 'fx-pe' || n, case when n % 3 = 0 then 'fx-pg2' else 'fx-pg1' end, id, now() - (n || ' days')::interval, case when n % 5 = 0 then now() end from fx_pat where n <= 25;
insert into "Area"(id, code, name) values ('fx-area', '01', 'Área Central');
insert into "Microarea"(id, "areaId", code, name) values ('fx-mic', 'fx-area', '01', 'Microárea Um');
insert into "Team"(id, ine, name, "areaId", "unitId") select 'fx-team', '0000000001', 'Equipe Azul', 'fx-area', id from "Unit" where cnes = '0000101';
insert into "Dwelling"(id, street, district, "microareaId") values ('fx-dw1', 'Rua A', 'Centro', 'fx-mic'), ('fx-dw2', 'Rua B', null, null);
insert into "Family"(id, "dwellingId", "responsibleId") select 'fx-fam' || n, case when n % 2 = 0 then 'fx-dw1' else 'fx-dw2' end, id from fx_pat where n <= 7;
insert into "BillingInvoice"(id, number, competence, "contractId", "unitId", kind, gross, taxes, total, lines) select 'fx-inv' || g, 'F-' || g, to_char(now() - (g || ' months')::interval, 'YYYY-MM'), case when g < 3 then 'fx-c1' end, u.id, case when g = 3 then 'OUTRO' else 'PRESTADOR' end, 100 * g + 0.55, 10, 100 * g - 9.45, '[]' from generate_series(1, 3) g, "Unit" u where u.cnes = '0000103';
insert into "DentalEntry"(id, "patientId", tooth, kind, situation, "createdAt") select 'fx-de' || n || '-' || t, id, (10 + t)::text, 'DIAGNOSTICO', (array['CARIE', 'AUSENTE', 'RESTAURADO', 'HIGIDO'])[1 + (n + t) % 4], now() - interval '3 days' from fx_pat, generate_series(1, 4) t where n <= 9;
insert into "Vaccine"(id, name) values ('fx-v1', 'Influenza'), ('fx-v2', 'Hepatite B');
insert into "VaccineApplication"(id, "patientId", "vaccineId", dose, "groupName", "unitId", date) select 'fx-va' || n, id, case when n % 2 = 0 then 'fx-v1' else 'fx-v2' end, '1ª', (array['Gestante', 'Puérpera', 'Viajante', null])[1 + n % 4], (select id from "Unit" where cnes = '0000101'), now() - (n || ' days')::interval from fx_pat where n <= 30;
insert into "ExamRequest"(id, "encounterId", "procedureCode", status, "createdAt") select 'fx-ex' || row_number() over (order by "arrivedAt", id), id, '0202020380', case when row_number() over (order by "arrivedAt", id) % 2 = 0 then 'RESULTADO' else 'SOLICITADO' end, "arrivedAt" from "Encounter" order by "arrivedAt", id limit 20;
insert into "LoginLog"(id, identifier, success, at) select 'fx-log' || g, case when g % 2 = 0 then 'admin' else 'recepcao' end, g % 5 <> 0, now() - (g || ' hours')::interval from generate_series(1, 20) g;
-- lote vencido (alerta da farmácia)
insert into "StockLot"(id, "itemId", "unitId", lot, expiry, qty, cost) select 'fx-lot', i.id, u.id, 'VENCIDO', date_trunc('day', now()) - interval '10 days' + interval '12 hours', 7, 1 from "Item" i, "Unit" u where i.name = 'Dipirona 500 mg' and u.cnes = '0000104';
