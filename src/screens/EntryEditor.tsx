import { useEffect, useMemo, useRef, useState } from "react";
import type { Entry, FieldValue, Patient, TemplateId } from "../types";
import { TEMPLATE_BY_ID, TITLED } from "../data/templates";
import { Avatar, btnGhost, btnPrimary, ConfirmModal, FieldInput, inputCls, Label, ScreenHeader, SectionLabel, Sheet } from "../components/ui";
import { Icon } from "../components/Icon";
import { ExportSheet } from "../components/ExportSheet";
import { deleteEntry, getProfessional, saveEntry, todayISO, uid } from "../lib/db";
import { buildEntryDoc } from "../lib/docmodel";

export function newEntry(templateId: TemplateId, patientId: string | null, sessionCount = 0): Entry {
  const t = TEMPLATE_BY_ID[templateId];
  const values: Record<string, FieldValue> = {};
  t.sections.forEach((s) => s.fields.forEach((f) => { if (f.default !== undefined) values[f.id] = f.default; }));
  if (templateId === "sessao") values.num = String(sessionCount + 1);
  const now = Date.now();
  return { id: uid(), patientId, templateId, date: todayISO(), title: "", values, createdAt: now, updatedAt: now };
}

// "Impressão digital" do conteúdo: serve para saber se o usuário mudou algo.
const fingerprint = (e: Entry) => JSON.stringify([e.patientId, e.date, e.title, e.values]);

export function EntryEditor({ initial, isNew, patients, onClose }: { initial: Entry; isNew: boolean; patients: Patient[]; onClose: () => void }) {
  const t = TEMPLATE_BY_ID[initial.templateId];
  const [e, setE] = useState<Entry>(initial);
  const savedFp = useRef(fingerprint(initial));
  const everSaved = useRef(false);
  const [state, setState] = useState<"limpo" | "pendente" | "salvo">("limpo");
  const [exporting, setExporting] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [pickPatient, setPickPatient] = useState(false);
  const [pq, setPq] = useState("");
  const [exists, setExists] = useState(false); // gravado nesta sessão de edição

  const patient = useMemo(() => patients.find((p) => p.id === e.patientId) ?? null, [patients, e.patientId]);
  const titled = TITLED.includes(e.templateId);

  const edit = (fn: (x: Entry) => Entry) => { setE(fn); setState("pendente"); };
  const setValue = (id: string, v: FieldValue) => edit((x) => ({ ...x, values: { ...x.values, [id]: v } }));

  async function flush(cur: Entry) {
    // Não cria documento vazio: só grava se algo mudou ou se ele já existia.
    if (fingerprint(cur) === savedFp.current) return;
    await saveEntry(cur);
    savedFp.current = fingerprint(cur);
    everSaved.current = true;
    setExists(true);
  }

  // Salvamento automático: ~1s depois da última digitação.
  useEffect(() => {
    if (state !== "pendente") return;
    const id = setTimeout(async () => { await flush(e); setState("salvo"); }, 900);
    return () => clearTimeout(id);
  }, [e, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const back = async () => { await flush(e); onClose(); };
  const ensureSaved = async () => { await flush(e); setState((s) => (s === "pendente" ? "salvo" : s)); };

  const hint = state === "pendente" ? "Salvando…" : state === "salvo" ? "Salvo ✓" : "";

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title={t.nome} subtitle={patient?.nome ?? "Sem paciente"} onBack={back}
        right={<span className="mr-1 text-xs font-semibold text-muted">{hint}</span>} />
      <div className="hide-scrollbar flex-1 overflow-y-auto px-4 pb-32 pt-4">
        <div className="mx-auto max-w-lg space-y-3">
          <button onClick={() => setPickPatient(true)}
            className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left active:scale-[0.98] transition-transform ${patient ? "border border-line bg-surface" : "border border-dashed border-accent/60 bg-accent/10"}`}>
            {patient ? <Avatar name={patient.nome} photo={patient.photo} size={44} /> :
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/20 text-accent-ink"><Icon name="user" /></span>}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink">{patient ? patient.nome : "Associar a um paciente"}</p>
              <p className="text-xs text-muted">{patient ? "Toque para trocar de paciente" : "Opcional — guarde na ficha de um paciente"}</p>
            </div>
            <Icon name="chevron" size={18} className="text-muted" />
          </button>

          <div className={`grid gap-3 ${titled ? "grid-cols-1" : "grid-cols-1 min-[380px]:grid-cols-2"}`}>
            {titled && (
              <div><Label>Título</Label>
                <input value={e.title} onChange={(ev) => edit((x) => ({ ...x, title: ev.target.value }))} className={inputCls} placeholder="Ex.: Dor no joelho — observações" /></div>
            )}
            <div><Label>Data</Label>
              <input type="date" value={e.date} onChange={(ev) => edit((x) => ({ ...x, date: ev.target.value }))} className={inputCls} /></div>
          </div>

          {t.sections.map((s) => (
            <div key={s.title}>
              {(t.sections.length > 1) && <SectionLabel>{s.title}</SectionLabel>}
              <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
                {s.fields.map((f) => (
                  <div key={f.id} className={f.half ? "col-span-1 min-w-0" : "col-span-2"}>
                    <Label>{f.label}</Label>
                    <FieldInput f={f} value={e.values[f.id]} onChange={(v) => setValue(f.id, v)} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          {(!isNew || exists) && (
            <button onClick={() => setConfirmDel(true)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger/10 py-3 text-sm font-semibold text-danger">
              <Icon name="trash" size={18} />Excluir documento
            </button>
          )}
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-lg gap-3">
          <button onClick={async () => { await ensureSaved(); setExporting(true); }} className={btnGhost}><Icon name="share" size={18} />Exportar</button>
          <button onClick={back} className={btnPrimary + " flex-1"}>Concluir</button>
        </div>
      </div>

      <Sheet open={pickPatient} onClose={() => setPickPatient(false)} title="Associar a um paciente">
        <input value={pq} onChange={(ev) => setPq(ev.target.value)} placeholder="Buscar paciente" className={inputCls + " mb-3"} />
        <div className="space-y-2">
          {e.patientId && (
            <button onClick={() => { edit((x) => ({ ...x, patientId: null })); setPickPatient(false); }}
              className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-line p-3 text-left font-semibold text-muted">Remover associação (deixar sem paciente)</button>
          )}
          {patients.filter((p) => !pq || p.nome.toLowerCase().includes(pq.toLowerCase())).map((p) => (
            <button key={p.id} onClick={() => { edit((x) => ({ ...x, patientId: p.id })); setPickPatient(false); }}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${p.id === e.patientId ? "border-accent bg-accent/15" : "border-line bg-surface2/60"}`}>
              <Avatar name={p.nome} photo={p.photo} size={44} /><span className="truncate font-semibold text-ink">{p.nome}</span>
            </button>
          ))}
          {patients.length === 0 && <p className="text-center text-sm text-muted">Nenhum paciente cadastrado ainda.</p>}
        </div>
      </Sheet>

      <ExportSheet open={exporting} onClose={() => setExporting(false)} title={`${t.nome}${patient ? " — " + patient.nome : ""}`}
        baseName={`${t.nome}_${patient?.nome ?? "sem-paciente"}_${e.date}`}
        getDocs={async () => [buildEntryDoc(e, patient, await getProfessional())]} />
      <ConfirmModal open={confirmDel} title="Excluir documento?" message="Esta ação não pode ser desfeita."
        onConfirm={async () => { await deleteEntry(e.id); savedFp.current = fingerprint(e); onClose(); }} onCancel={() => setConfirmDel(false)} />
    </div>
  );
}
