import { useCallback, useEffect, useMemo, useState } from "react";
import { TabBar, type TabId } from "./components/TabBar";
import { useData } from "./lib/useData";
import { applyTheme, getTheme } from "./lib/theme";
import { newPatient } from "./lib/db";
import { EMPTY_FILTERS, type Filters } from "./lib/search";
import type { Entry, Patient, TemplateId, ThemeId } from "./types";
import { HomeTab, PatientsTab, RecordsTab, TemplatesTab, type Nav } from "./screens/Tabs";
import { SettingsTab } from "./screens/Settings";
import { PatientForm } from "./screens/PatientForm";
import { PatientFolder } from "./screens/PatientFolder";
import { EntryEditor, newEntry } from "./screens/EntryEditor";

type Screen =
  | { k: "patientForm"; id: string; patient: Patient; isNew: boolean }
  | { k: "folder"; id: string; pid: string }
  | { k: "entry"; id: string; entry: Entry; isNew: boolean };

let screenSeq = 0;
const sid = () => `s${++screenSeq}`;

export default function App() {
  const { patients, entries, loaded } = useData();
  const [tab, setTab] = useState<TabId>("inicio");
  const [stack, setStack] = useState<Screen[]>([]);
  const [theme, setTheme] = useState<ThemeId>(getTheme());
  // A busca dos Registros vive aqui para não ser perdida ao abrir um documento e voltar.
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const push = useCallback((s: Screen) => setStack((st) => [...st, s]), []);
  const pop = useCallback(() => setStack((st) => st.slice(0, -1)), []);

  // Botão voltar do Android: fecha a tela de cima; sem telas abertas, volta ao Início ou sai.
  useEffect(() => {
    let remove: (() => void) | undefined;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;
        const { App: CapApp } = await import("@capacitor/app");
        const h = await CapApp.addListener("backButton", () => {
          setStack((st) => {
            if (st.length) return st.slice(0, -1);
            setTab((t) => { if (t !== "inicio") return "inicio"; CapApp.exitApp(); return t; });
            return st;
          });
        });
        remove = () => h.remove();
      } catch {}
    })();
    return () => remove?.();
  }, []);

  const nav: Nav = useMemo(() => ({
    openPatient: (id) => push({ k: "folder", id: sid(), pid: id }),
    newPatient: () => { const p = newPatient(); push({ k: "patientForm", id: sid(), patient: p, isNew: true }); },
    openEntry: (e) => push({ k: "entry", id: sid(), entry: e, isNew: false }),
    newEntry: (t: TemplateId, patientId) => {
      const count = patientId ? entries.filter((e) => e.patientId === patientId && e.templateId === "sessao").length : 0;
      push({ k: "entry", id: sid(), entry: newEntry(t, patientId, count), isNew: true });
    },
    goTab: (t) => { setStack([]); setTab(t); },
    search: (q) => { setFilters({ ...EMPTY_FILTERS, q }); setStack([]); setTab("registros"); },
  }), [push, entries]);

  const byId = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  function renderScreen(s: Screen) {
    if (s.k === "patientForm")
      return <PatientForm key={s.id} initial={s.patient} isNew={s.isNew} docCount={entries.filter((e) => e.patientId === s.patient.id).length} onClose={pop} onDeleted={() => setStack([])}
        onSaved={(p) => setStack((st) => (s.isNew ? [...st.slice(0, -1), { k: "folder", id: sid(), pid: p.id }] : st.slice(0, -1)))} />;
    if (s.k === "folder") {
      const p = byId.get(s.pid);
      if (!p) return loaded ? <Gone key={s.id} onBack={pop} /> : null;
      return <PatientFolder key={s.id} patient={p} entries={entries.filter((e) => e.patientId === p.id)} onBack={pop}
        onEdit={() => push({ k: "patientForm", id: sid(), patient: p, isNew: false })}
        onOpenEntry={(e) => push({ k: "entry", id: sid(), entry: e, isNew: false })}
        onNewEntry={(t) => nav.newEntry(t, p.id)}
        onDeleted={() => setStack([])} />;
    }
    return <EntryEditor key={s.id} initial={s.entry} isNew={s.isNew} patients={patients} onClose={pop} />;
  }

  return (
    <div className="app-fade-in flex h-full flex-col bg-bg">
      <main className="hide-scrollbar app-top-inset flex-1 overflow-y-auto px-4 pb-8">
        {tab === "inicio" && <HomeTab patients={patients} entries={entries} nav={nav} />}
        {tab === "pacientes" && <PatientsTab patients={patients} entries={entries} nav={nav} />}
        {tab === "registros" && <RecordsTab patients={patients} entries={entries} nav={nav} filters={filters} setFilters={setFilters} />}
        {tab === "modelos" && <TemplatesTab patients={patients} nav={nav} />}
        {tab === "config" && <SettingsTab theme={theme} onTheme={setTheme} />}
      </main>
      <TabBar active={tab} onChange={(t) => { setStack([]); setTab(t); }} />
      {/* Todas as telas abertas ficam montadas, uma sobre a outra: voltar não perde buscas nem rascunhos. */}
      {stack.map((s, i) => (
        <div key={s.id} className="pane-in fixed inset-0 bg-bg" style={{ zIndex: 50 + i }}>{renderScreen(s)}</div>
      ))}
    </div>
  );
}

function Gone({ onBack }: { onBack: () => void }) {
  useEffect(() => { onBack(); }, [onBack]);
  return null;
}
