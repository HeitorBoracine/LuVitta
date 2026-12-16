import { useMemo, useState } from "react";
import type { Entry, Patient, TemplateId } from "../types";
import { TEMPLATES } from "../data/templates";
import { Avatar, Card, ConfirmModal, Empty, inputCls, ScreenHeader, Sheet } from "../components/ui";
import { Icon } from "../components/Icon";
import { ExportSheet } from "../components/ExportSheet";
import { EntryResult, FilterBar } from "../components/Results";
import { age, fmtDate } from "../lib/format";
import { buildEntryDoc, buildPatientSheet } from "../lib/docmodel";
import { deletePatient, getProfessional } from "../lib/db";
import { activeFilterCount, EMPTY_FILTERS, filterEntries, termsOf, type Filters } from "../lib/search";

type Tab = "docs" | "ficha";

export function PatientFolder({ patient, entries, onBack, onEdit, onOpenEntry, onNewEntry, onDeleted }: {
  patient: Patient; entries: Entry[]; onBack: () => void; onEdit: () => void;
  onOpenEntry: (e: Entry) => void; onNewEntry: (t: TemplateId) => void; onDeleted: () => void;
}) {
  const [tab, setTab] = useState<Tab>("docs");
  const [f, setF] = useState<Filters>({ ...EMPTY_FILTERS, patient: patient.id });
  const [picker, setPicker] = useState(false);
  const [exp, setExp] = useState<null | "pasta" | "filtro">(null);
  const [del, setDel] = useState(false);
  const a = age(patient.nascimento);

  const byId = useMemo(() => new Map([[patient.id, patient]]), [patient]);
  const hits = useMemo(() => filterEntries(entries, byId, { ...f, patient: patient.id }), [entries, byId, f, patient.id]);
  const terms = termsOf(f.q);
  const filtering = activeFilterCount({ ...f, patient: null }) > 0 || !!f.q;

  const info: [string, string | undefined][] = [
    ["Nascimento", patient.nascimento ? `${fmtDate(patient.nascimento)}${a !== null ? ` · ${a} anos` : ""}` : undefined],
    ["Sexo", patient.sexo], ["Estado civil", patient.estadoCivil], ["CPF", patient.cpf], ["RG", patient.rg],
    ["Telefone", patient.telefone], ["E-mail", patient.email],
    ["Endereço", [patient.endereco, patient.cidade && patient.uf ? `${patient.cidade}/${patient.uf}` : patient.cidade, patient.cep].filter(Boolean).join(" – ") || undefined],
    ["Profissão", patient.profissao], ["Escolaridade", patient.escolaridade],
    ["Contato de emergência", [patient.contatoEmergenciaNome, patient.contatoEmergenciaTel].filter(Boolean).join(" – ") || undefined],
    ["Convênio", [patient.convenio, patient.carteirinha && `Nº ${patient.carteirinha}`].filter(Boolean).join(" – ") || undefined],
    ["Médico encaminhador", patient.medicoEncaminhador],
    ["Diagnóstico médico", [patient.diagnosticoClinico, patient.cid && `CID ${patient.cid}`].filter(Boolean).join(" – ") || undefined],
    ["Queixa principal", patient.queixaPrincipal], ["Observações", patient.observacoes],
  ];

  const asc = (list: Entry[]) => [...list].sort((x, y) => x.date.localeCompare(y.date) || x.createdAt - y.createdAt);

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Ficha do paciente" onBack={onBack}
        right={<div className="flex gap-1">
          <button onClick={() => setExp("pasta")} aria-label="Exportar ficha completa" className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-ink active:scale-90"><Icon name="share" size={20} /></button>
          <button onClick={onEdit} aria-label="Editar" className="flex h-10 w-10 items-center justify-center rounded-xl text-ink active:scale-90"><Icon name="edit" size={20} /></button>
          <button onClick={() => setDel(true)} aria-label="Excluir paciente" className="flex h-10 w-10 items-center justify-center rounded-xl text-danger active:scale-90"><Icon name="trash" size={20} /></button>
        </div>} />
      <div className="hide-scrollbar flex-1 overflow-y-auto px-4 pb-36 pt-4">
        <div className="mx-auto max-w-lg">
          <Card className="flex items-center gap-4">
            <Avatar name={patient.nome} photo={patient.photo} size={84} />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl font-bold leading-tight text-ink">{patient.nome}</h2>
              <p className="text-sm text-muted">{[a !== null && `${a} anos`, patient.sexo].filter(Boolean).join(" · ")}</p>
              <span className={`mt-1.5 inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${patient.status === "ativo" ? "border-accent/40 bg-accent/15 text-accent-ink" : "border-line bg-surface2 text-muted"}`}>
                {patient.status === "ativo" ? "Em tratamento" : "Alta"}
              </span>
            </div>
          </Card>

          <div className="mt-4 flex rounded-xl border border-line bg-surface2/60 p-1">
            {([["docs", `Documentos (${entries.length})`], ["ficha", "Ficha"]] as const).map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex-1 rounded-lg py-2 text-center font-display text-sm font-bold uppercase tracking-wide transition-all ${tab === id ? "bg-accent text-on-accent shadow" : "text-muted"}`}>{label}</button>
            ))}
          </div>

          {tab === "docs" ? (
            <div className="mt-4 space-y-3">
              {entries.length > 0 && (
                <>
                  <div className="relative">
                    <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Buscar nas anotações desta ficha" className={inputCls + " !pl-10"} />
                  </div>
                  <FilterBar f={f} setF={setF} patients={[patient]} hidePatient count={hits.length}
                    right={filtering && hits.length > 0 ? (
                      <button onClick={() => setExp("filtro")} className="flex items-center gap-1 rounded-full border border-accent bg-accent/15 px-3 py-1 text-xs font-semibold text-accent-ink"><Icon name="share" size={13} />Exportar {hits.length}</button>
                    ) : undefined} />
                </>
              )}
              <div className="space-y-2.5">
                {entries.length === 0 ? (
                  <Empty icon="folder" title="Ficha vazia" text="Adicione anamnese, avaliação, evoluções de sessão, relatórios e notas." />
                ) : hits.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted">Nenhum documento encontrado com esses filtros.</p>
                ) : hits.map((h, i) => (
                  <EntryResult key={h.entry.id} hit={h} terms={terms} showPatient={false} i={i} onClick={() => onOpenEntry(h.entry)} />
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <Card className="divide-y divide-line !p-0">
                {info.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="px-4 py-3"><p className="text-xs font-semibold text-muted">{k}</p><p className="whitespace-pre-wrap text-[15px] text-ink">{v}</p></div>
                ))}
                {info.every(([, v]) => !v) && <p className="p-4 text-sm text-muted">Nenhuma informação adicional cadastrada.</p>}
              </Card>
            </div>
          )}
        </div>
      </div>

      <button onClick={() => setPicker(true)} aria-label="Novo documento"
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-40 flex h-14 items-center gap-2 rounded-2xl bg-accent px-5 font-display text-base font-bold uppercase tracking-wide text-on-accent shadow-xl shadow-accent/30 active:scale-95 transition-transform">
        <Icon name="plus" size={22} stroke={2.4} />Documento
      </button>

      <Sheet open={picker} onClose={() => setPicker(false)} title="Novo documento">
        <div className="space-y-2">
          {TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => { setPicker(false); onNewEntry(t.id); }}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface2/60 p-3 text-left active:scale-[0.98] transition-transform">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-ink"><Icon name={t.icone} /></span>
              <span className="min-w-0"><span className="block font-semibold text-ink">{t.nome}</span><span className="block text-xs text-muted">{t.descricao}</span></span>
            </button>
          ))}
        </div>
      </Sheet>

      <ExportSheet open={exp === "pasta"} onClose={() => setExp(null)} title={`Ficha completa — ${patient.nome}`} baseName={`Ficha_${patient.nome}`}
        getDocs={async () => {
          const prof = await getProfessional();
          return [buildPatientSheet(patient, prof), ...asc(entries).map((e) => buildEntryDoc(e, patient, prof))];
        }} />
      <ExportSheet open={exp === "filtro"} onClose={() => setExp(null)} title={`${hits.length} documento(s) filtrados — ${patient.nome}`} baseName={`Relatorio_${patient.nome}`}
        getDocs={async () => {
          const prof = await getProfessional();
          return asc(hits.map((h) => h.entry)).map((e) => buildEntryDoc(e, patient, prof));
        }} />
      <ConfirmModal open={del} title="Excluir paciente?" message={`A ficha de ${patient.nome} e todos os ${entries.length} documento(s) serão apagados permanentemente.`}
        onConfirm={async () => { await deletePatient(patient.id); onDeleted(); }} onCancel={() => setDel(false)} />
    </div>
  );
}
