import { useMemo, useState } from "react";
import type { Entry, Patient, TemplateId } from "../types";
import { TEMPLATES, TEMPLATE_BY_ID } from "../data/templates";
import { Avatar, Card, Empty, inputCls, SectionLabel, Sheet, TabTitle, btnPrimary } from "../components/ui";
import { Icon } from "../components/Icon";
import { LogoMark, Wordmark } from "../components/Logo";
import { EntryResult, FilterBar, PatientResult } from "../components/Results";
import { buildEntryDoc } from "../lib/docmodel";
import { ExportSheet } from "../components/ExportSheet";
import { getProfessional, todayISO } from "../lib/db";
import { activeFilterCount, EMPTY_FILTERS, filterEntries, searchPatients, termsOf, type Filters } from "../lib/search";

export interface Nav {
  openPatient: (id: string) => void;
  newPatient: () => void;
  openEntry: (e: Entry) => void;
  newEntry: (t: TemplateId, patientId: string | null) => void;
  goTab: (t: "pacientes" | "registros" | "modelos") => void;
  search: (q: string) => void;
}

/* ------------------------------ Início ------------------------------ */
export function HomeTab({ patients, entries, nav }: { patients: Patient[]; entries: Entry[]; nav: Nav }) {
  const [q, setQ] = useState("");
  const ativos = patients.filter((p) => p.status === "ativo").length;
  const hoje = entries.filter((e) => e.date === todayISO()).length;
  const byId = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const recent = entries.slice(0, 5);

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center gap-3">
        <LogoMark size={64} />
        <div>
          <h1><Wordmark className="text-5xl" /></h1>
          <p className="mt-1 text-sm text-muted">Fichas de pacientes, evoluções e documentos.</p>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav.search(q.trim()); }} className="relative mb-4">
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" placeholder="Buscar em tudo: paciente, dor, conduta…" className={inputCls + " !pl-10"} />
      </form>

      <div className="grid grid-cols-3 gap-3">
        {[[patients.length, "Pacientes"], [ativos, "Em tratamento"], [hoje, "Registros hoje"]].map(([n, l], i) => (
          <Card key={l as string} i={i} className="!p-3 text-center">
            <p className="font-display text-3xl font-bold text-accent-ink">{n}</p>
            <p className="text-[10px] min-[360px]:text-[11px] font-semibold uppercase tracking-normal min-[360px]:tracking-wide text-muted">{l}</p>
          </Card>
        ))}
      </div>

      <button onClick={() => nav.newEntry("nota", null)} className={btnPrimary + " mt-4 h-14 w-full !text-base"}><Icon name="pen" size={20} stroke={2.2} />Nova nota rápida</button>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button onClick={nav.newPatient} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-display text-base font-semibold uppercase tracking-wide text-ink active:scale-95 transition-transform"><Icon name="plus" size={18} stroke={2.4} />Paciente</button>
        <button onClick={() => nav.goTab("modelos")} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-display text-base font-semibold uppercase tracking-wide text-ink active:scale-95 transition-transform"><Icon name="layout" size={18} />Modelos</button>
      </div>

      <SectionLabel>Últimos registros</SectionLabel>
      {recent.length === 0 ? (
        <Card className="text-center text-sm text-muted">Nada por aqui ainda. Cadastre um paciente ou comece por uma nota rápida.</Card>
      ) : (
        <div className="space-y-2.5">{recent.map((e, i) => (
          <EntryResult key={e.id} hit={{ entry: e, patient: e.patientId ? byId.get(e.patientId) : undefined }} terms={[]} i={i} onClick={() => nav.openEntry(e)} />
        ))}</div>
      )}
    </div>
  );
}

/* ----------------------------- Pacientes ----------------------------- */
export function PatientsTab({ patients, entries, nav }: { patients: Patient[]; entries: Entry[]; nav: Nav }) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"todos" | "ativo" | "alta">("todos");
  const stats = useMemo(() => {
    const m = new Map<string, { n: number; last: string }>();
    for (const e of entries) if (e.patientId) {
      const s = m.get(e.patientId) ?? { n: 0, last: "" };
      s.n++; if (e.date > s.last) s.last = e.date;
      m.set(e.patientId, s);
    }
    return m;
  }, [entries]);
  const terms = termsOf(q);
  const list = searchPatients(patients, q).filter((h) => st === "todos" || h.patient.status === st);

  return (
    <div className="mx-auto max-w-lg">
      <TabTitle title="Pacientes" subtitle={`${patients.length} cadastrado(s)`}
        right={patients.length === 0 ? undefined : <button onClick={nav.newPatient} aria-label="Novo paciente" className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-on-accent shadow-lg shadow-accent/25 active:scale-90 transition-transform"><Icon name="plus" size={24} stroke={2.4} /></button>} />
      {patients.length === 0 ? (
        <Empty icon="users" title="Nenhum paciente" text="Crie a ficha do primeiro paciente: dados pessoais, foto e todos os documentos."
          action={<button onClick={nav.newPatient} className={btnPrimary}>Cadastrar paciente</button>} />
      ) : (
        <>
          <div className="relative">
            <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, CPF, diagnóstico, queixa, telefone…" className={inputCls + " !pl-10"} />
          </div>
          <div className="mt-3 flex gap-2">
            {([["todos", "Todos"], ["ativo", "Em tratamento"], ["alta", "Alta"]] as const).map(([id, l]) => (
              <button key={id} onClick={() => setSt(id)} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${st === id ? "border-accent bg-accent/20 text-accent-ink" : "border-line text-muted"}`}>{l}</button>
            ))}
          </div>
          <div className="mt-4 space-y-2.5">
            {list.map((h, i) => (
              <PatientResult key={h.patient.id} hit={h} terms={terms} i={i} docs={stats.get(h.patient.id)?.n ?? 0} last={stats.get(h.patient.id)?.last} onClick={() => nav.openPatient(h.patient.id)} />
            ))}
            {list.length === 0 && <p className="py-8 text-center text-sm text-muted">Nenhum paciente encontrado.</p>}
          </div>
        </>
      )}
    </div>
  );
}

/* ----------------------------- Registros (busca) ----------------------------- */
export function RecordsTab({ patients, entries, nav, filters: f, setFilters: setF }: {
  patients: Patient[]; entries: Entry[]; nav: Nav; filters: Filters; setFilters: (f: Filters) => void;
}) {
  const [exp, setExp] = useState(false);
  const byId = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const terms = termsOf(f.q);
  const hits = useMemo(() => filterEntries(entries, byId, f), [entries, byId, f]);
  const patientHits = useMemo(() => (terms.length && !f.patient ? searchPatients(patients, f.q).slice(0, 4) : []), [patients, f.q, f.patient]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtering = activeFilterCount(f) > 0 || !!f.q;

  // Agrupado por paciente (padrão): sem busca/filtro lista TODOS os pacientes, mesmo os sem documento; "Sem paciente" por último.
  const groups = useMemo(() => {
    if (!f.group) return null;
    const m = new Map<string, typeof hits>();
    for (const h of hits) { const k = h.entry.patientId ?? "none"; m.set(k, [...(m.get(k) ?? []), h]); }
    if (!filtering) for (const p of patients) if (!m.has(p.id)) m.set(p.id, []);
    const all = [...m.entries()];
    return [...all.filter(([k]) => k !== "none"), ...all.filter(([k]) => k === "none")];
  }, [hits, f.group, filtering, patients]);

  const asc = () => [...hits].map((h) => h.entry).sort((x, y) => x.date.localeCompare(y.date) || x.createdAt - y.createdAt);

  return (
    <div className="mx-auto max-w-lg">
      <TabTitle title="Registros" subtitle="Busque dentro de todas as anotações" />
      <div className="relative">
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Ex.: dor joelho, TENS, lombalgia…" className={inputCls + " !px-10"} />
        {f.q && <button onClick={() => setF({ ...f, q: "" })} aria-label="Limpar busca" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"><Icon name="x" size={18} /></button>}
      </div>
      <div className="mt-3">
        <FilterBar f={f} setF={setF} patients={patients} count={hits.length}
          right={filtering && hits.length > 0 ? (
            <button onClick={() => setExp(true)} className="flex items-center gap-1 rounded-full border border-accent bg-accent/15 px-3 py-1 text-xs font-semibold text-accent-ink"><Icon name="share" size={13} />Exportar {hits.length}</button>
          ) : undefined} />
      </div>

      {patientHits.length > 0 && (
        <>
          <SectionLabel>Pacientes</SectionLabel>
          <div className="space-y-2.5">{patientHits.map((h, i) => <PatientResult key={h.patient.id} hit={h} terms={terms} i={i} onClick={() => nav.openPatient(h.patient.id)} />)}</div>
        </>
      )}

      {patientHits.length > 0 && <SectionLabel>Documentos</SectionLabel>}
      <div className={`${patientHits.length ? "" : "mt-4"} space-y-2.5`}>
        {(groups ? groups.length === 0 : hits.length === 0) ? (
          <Empty icon="search" title={entries.length === 0 ? "Sem registros" : "Nada encontrado"}
            text={entries.length === 0 ? "Os documentos e notas criados aparecem aqui." : "Tente outras palavras ou limpe os filtros."} />
        ) : groups ? groups.map(([k, list]) => {
          const p = k === "none" ? undefined : byId.get(k);
          return (
            <div key={k} className="space-y-2.5">
              <div onClick={p ? () => nav.openPatient(p.id) : undefined} className={`flex items-center gap-2 pt-2 ${p ? "cursor-pointer" : ""}`}>
                {p ? <Avatar name={p.nome} photo={p.photo} size={28} /> : <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface2 text-muted"><Icon name="note" size={15} /></span>}
                <h3 className="font-display text-lg font-bold text-ink">{p?.nome ?? "Sem paciente"}</h3>
                <span className="text-xs text-muted">{list.length === 1 ? "1 documento" : `${list.length} documentos`}</span>
              </div>
              {list.length === 0 && <p className="pb-1 pl-9 text-sm text-muted">Nenhum documento ainda.</p>}
              {list.map((h, i) => <EntryResult key={h.entry.id} hit={h} terms={terms} showPatient={false} i={i} onClick={() => nav.openEntry(h.entry)} />)}
            </div>
          );
        }) : hits.map((h, i) => <EntryResult key={h.entry.id} hit={h} terms={terms} i={i} onClick={() => nav.openEntry(h.entry)} />)}
      </div>

      <ExportSheet open={exp} onClose={() => setExp(false)} title={`${hits.length} documento(s) filtrados`} baseName="Relatorio_LuVitta"
        getDocs={async () => {
          const prof = await getProfessional();
          return asc().map((e) => buildEntryDoc(e, e.patientId ? byId.get(e.patientId) ?? null : null, prof));
        }} />
    </div>
  );
}

export { EMPTY_FILTERS };

/* ------------------------------ Modelos ------------------------------ */
export function TemplatesTab({ patients, nav }: { patients: Patient[]; nav: Nav }) {
  const [sel, setSel] = useState<TemplateId | null>(null);
  return (
    <div className="mx-auto max-w-lg">
      <TabTitle title="Modelos" subtitle="Fichas prontas para preencher e exportar" />
      <div className="space-y-2.5">
        {TEMPLATES.map((t, i) => (
          <Card key={t.id} i={i} onClick={() => setSel(t.id)} className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-ink"><Icon name={t.icone} size={24} /></div>
            <div className="min-w-0 flex-1"><p className="font-semibold text-ink">{t.nome}</p><p className="text-xs text-muted">{t.descricao}</p></div>
            <Icon name="chevron" size={18} className="text-muted" />
          </Card>
        ))}
      </div>
      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel ? TEMPLATE_BY_ID[sel].nome : ""}>
        <p className="mb-3 text-sm text-muted">Para qual paciente é este documento?</p>
        <button onClick={() => { const t = sel!; setSel(null); nav.newEntry(t, null); }} className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-line p-3 text-left active:scale-[0.98] transition-transform">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface2 text-muted"><Icon name="note" /></span>
          <span className="font-semibold text-ink">Preencher sem paciente (associo depois)</span>
        </button>
        <div className="space-y-2">
          {patients.map((p) => (
            <button key={p.id} onClick={() => { const t = sel!; setSel(null); nav.newEntry(t, p.id); }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface2/60 p-3 text-left active:scale-[0.98] transition-transform">
              <Avatar name={p.nome} photo={p.photo} size={44} /><span className="truncate font-semibold text-ink">{p.nome}</span>
            </button>
          ))}
          {patients.length === 0 && <p className="text-center text-sm text-muted">Nenhum paciente cadastrado ainda.</p>}
        </div>
      </Sheet>
    </div>
  );
}
