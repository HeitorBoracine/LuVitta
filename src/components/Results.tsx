import { useState } from "react";
import type { Patient, TemplateId } from "../types";
import { TEMPLATES, TEMPLATE_BY_ID } from "../data/templates";
import { Avatar, Card, inputCls, Sheet } from "./ui";
import { Icon } from "./Icon";
import { activeFilterCount, EMPTY_FILTERS, entryTitle, highlight, type EntryHit, type Filters, type PatientHit } from "../lib/search";
import { fmtDate, isoDaysAgo, patientLine } from "../lib/format";
import { todayISO } from "../lib/db";

export function Hl({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {highlight(text, terms).map((p, i) =>
        p.hit ? <mark key={i} className="rounded bg-accent/40 px-0.5 text-ink">{p.t}</mark> : <span key={i}>{p.t}</span>
      )}
    </>
  );
}

export function EntryResult({ hit, terms, showPatient = true, i = 0, onClick }: {
  hit: EntryHit; terms: string[]; showPatient?: boolean; i?: number; onClick: () => void;
}) {
  const e = hit.entry;
  const t = TEMPLATE_BY_ID[e.templateId];
  const meta = [showPatient ? hit.patient?.nome ?? "Sem paciente" : "", entryTitle(e) === t.nome ? "" : t.nome, fmtDate(e.date) + (e.templateId === "sessao" && e.values.num ? ` · sessão ${e.values.num}` : "")].filter(Boolean);
  return (
    <Card i={i} onClick={onClick} className="flex items-start gap-3 !p-3.5">
      <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-ink"><Icon name={t.icone} /></div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink"><Hl text={entryTitle(e)} terms={terms} /></p>
        <p className="truncate text-xs text-muted">
          {showPatient && <span className="font-semibold text-ink/80"><Hl text={meta[0]} terms={terms} /></span>}
          {showPatient && " · "}{meta.slice(showPatient ? 1 : 0).join(" · ")}
        </p>
        {hit.snippet && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-muted">
            <span className="font-semibold text-accent-ink">{hit.snippet.label}: </span>
            <Hl text={hit.snippet.text} terms={terms} />
          </p>
        )}
      </div>
    </Card>
  );
}

export function PatientResult({ hit, terms, docs, last, i = 0, onClick }: {
  hit: PatientHit; terms: string[]; docs?: number; last?: string; i?: number; onClick: () => void;
}) {
  const p = hit.patient;
  return (
    <Card i={i} onClick={onClick} className="flex items-center gap-3 !p-3.5">
      <Avatar name={p.nome} photo={p.photo} size={52} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink"><Hl text={p.nome} terms={terms} /></p>
        {hit.snippet ? (
          <p className="line-clamp-2 text-[13px] leading-snug text-muted">
            <span className="font-semibold text-accent-ink">{hit.snippet.label}: </span><Hl text={hit.snippet.text} terms={terms} />
          </p>
        ) : (
          <p className="truncate text-xs text-muted">{patientLine(p)}</p>
        )}
        {docs !== undefined && (
          <p className="mt-0.5 text-[11px] text-muted">{docs} documento{docs === 1 ? "" : "s"}{last ? ` · último em ${fmtDate(last)}` : ""}</p>
        )}
      </div>
      <Icon name="chevron" size={18} className="text-muted" />
    </Card>
  );
}

/* ------------------------------ Barra de filtros ------------------------------ */
type Open = null | "tipo" | "paciente" | "periodo" | "ordem";

const rangeLabel = (f: Filters) => {
  const s = (d: string) => fmtDate(d).slice(0, 5);
  if (f.from && f.to) return f.from === f.to ? s(f.from) : `${s(f.from)} – ${s(f.to)}`;
  return f.from ? `desde ${s(f.from)}` : f.to ? `até ${s(f.to)}` : "Período";
};

export function FilterBar({ f, setF, patients, hidePatient, count, right }: {
  f: Filters; setF: (f: Filters) => void; patients: Patient[]; hidePatient?: boolean; count: number; right?: React.ReactNode;
}) {
  const [open, setOpen] = useState<Open>(null);
  const [pq, setPq] = useState("");
  const set = (p: Partial<Filters>) => setF({ ...f, ...p });
  const close = () => setOpen(null);
  const patientName = f.patient === "none" ? "Sem paciente" : patients.find((p) => p.id === f.patient)?.nome;

  const chip = (id: Open & string, label: string, active: boolean) => (
    <button key={id} onClick={() => setOpen(id)}
      className={`flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${active ? "border-accent bg-accent/20 text-accent-ink" : "border-line bg-surface text-muted"}`}>
      <span className="max-w-[9rem] truncate">{label}</span><span className="text-[9px] opacity-70">▼</span>
    </button>
  );
  const preset = (label: string, from: string, to: string) => (
    <button key={label} onClick={() => { set({ from, to }); close(); }}
      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${f.from === from && f.to === to ? "border-accent bg-accent/20 text-accent-ink" : "border-line bg-surface2/60 text-ink"}`}>{label}</button>
  );
  const monthStart = todayISO().slice(0, 8) + "01";

  return (
    <>
      <div className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {chip("tipo", f.types.length === 0 ? "Tipo" : f.types.length === 1 ? TEMPLATE_BY_ID[f.types[0]].nome : `${f.types.length} tipos`, f.types.length > 0)}
        {!hidePatient && chip("paciente", patientName ?? "Paciente", !!f.patient)}
        {chip("periodo", rangeLabel(f), !!(f.from || f.to))}
        {chip("ordem", f.sort === "novos" ? "Recentes" : "Antigos", f.sort !== "novos")}
        {activeFilterCount(f) - (hidePatient && f.patient ? 1 : 0) > 0 && (
          <button onClick={() => setF({ ...EMPTY_FILTERS, q: f.q, group: f.group, patient: hidePatient ? f.patient : null })}
            className="flex shrink-0 items-center gap-1 rounded-full border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger"><Icon name="x" size={12} stroke={2.4} />Limpar</button>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted">{count} documento{count === 1 ? "" : "s"}</p>
        <div className="flex items-center gap-2">
          {!hidePatient && (
            <button onClick={() => set({ group: !f.group })} className={`rounded-full border px-3 py-1 text-xs font-semibold ${f.group ? "border-accent bg-accent/20 text-accent-ink" : "border-line text-muted"}`}>Agrupar por paciente</button>
          )}
          {right}
        </div>
      </div>

      <Sheet open={open === "tipo"} onClose={close} title="Tipo de documento">
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => {
            const on = f.types.includes(t.id);
            return (
              <button key={t.id} onClick={() => set({ types: on ? f.types.filter((x: TemplateId) => x !== t.id) : [...f.types, t.id] })}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium ${on ? "border-accent bg-accent/20 text-accent-ink" : "border-line bg-surface2/60 text-ink"}`}>
                <Icon name={t.icone} size={16} />{t.nome}
              </button>
            );
          })}
        </div>
        <button onClick={() => { set({ types: [] }); close(); }} className="mt-4 text-sm font-semibold text-muted">Mostrar todos os tipos</button>
      </Sheet>

      <Sheet open={open === "paciente"} onClose={close} title="Paciente">
        <input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Buscar paciente" className={inputCls + " mb-3"} />
        <div className="space-y-2">
          {[{ id: null, nome: "Todos os pacientes" }, { id: "none", nome: "Sem paciente (notas soltas)" }].map((o) => (
            <button key={String(o.id)} onClick={() => { set({ patient: o.id as Filters["patient"] }); close(); }}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${f.patient === o.id ? "border-accent bg-accent/15" : "border-line bg-surface2/60"}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-muted"><Icon name={o.id ? "note" : "users"} size={20} /></span>
              <span className="font-semibold text-ink">{o.nome}</span>
            </button>
          ))}
          {patients.filter((p) => !pq || p.nome.toLowerCase().includes(pq.toLowerCase())).map((p) => (
            <button key={p.id} onClick={() => { set({ patient: p.id }); close(); }}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${f.patient === p.id ? "border-accent bg-accent/15" : "border-line bg-surface2/60"}`}>
              <Avatar name={p.nome} photo={p.photo} size={40} /><span className="truncate font-semibold text-ink">{p.nome}</span>
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={open === "periodo"} onClose={close} title="Período">
        <div className="grid grid-cols-2 gap-2">
          {preset("Todo o período", "", "")}
          {preset("Hoje", todayISO(), todayISO())}
          {preset("Últimos 7 dias", isoDaysAgo(6), todayISO())}
          {preset("Últimos 30 dias", isoDaysAgo(29), todayISO())}
          {preset("Este mês", monthStart, todayISO())}
        </div>
        <p className="mb-2 mt-4 text-xs font-semibold text-muted">Ou escolha as datas</p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="mb-1 block text-xs text-muted">De</label><input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} className={inputCls} /></div>
          <div><label className="mb-1 block text-xs text-muted">Até</label><input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} className={inputCls} /></div>
        </div>
      </Sheet>

      <Sheet open={open === "ordem"} onClose={close} title="Ordenar por data">
        <div className="space-y-2">
          {([["novos", "Mais recentes primeiro"], ["antigos", "Mais antigos primeiro"]] as const).map(([id, l]) => (
            <button key={id} onClick={() => { set({ sort: id }); close(); }}
              className={`w-full rounded-2xl border p-3.5 text-left font-semibold text-ink ${f.sort === id ? "border-accent bg-accent/15" : "border-line bg-surface2/60"}`}>{l}</button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
