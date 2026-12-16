import { useRef, useState } from "react";
import type { Patient } from "../types";
import { AutoTextarea, Avatar, ConfirmModal, ScreenHeader, Label, inputCls, btnPrimary, SectionLabel } from "../components/ui";
import { Icon } from "../components/Icon";
import { maskCEP, maskCPF, maskPhone, resizeImage } from "../lib/format";
import { deletePatient, savePatient } from "../lib/db";

const SEXOS = ["Feminino", "Masculino", "Outro"];
const CIVIS = ["Solteiro(a)", "Casado(a)", "União estável", "Divorciado(a)", "Viúvo(a)"];

export function PatientForm({ initial, isNew, docCount = 0, onClose, onSaved, onDeleted }: {
  initial: Patient; isNew: boolean; docCount?: number; onClose: () => void; onSaved: (p: Patient) => void; onDeleted?: () => void;
}) {
  const [del, setDel] = useState(false);
  const [p, setP] = useState<Patient>(initial);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Patient>(k: K, v: Patient[K]) => setP((x) => ({ ...x, [k]: v }));

  async function pick(f: File | undefined) {
    if (!f) return;
    try { set("photo", await resizeImage(f)); } catch { setErr("Não foi possível carregar a foto."); }
  }

  async function save() {
    if (!p.nome.trim()) { setErr("Informe o nome do paciente."); return; }
    setSaving(true);
    const out = { ...p, nome: p.nome.trim() };
    await savePatient(out);
    onSaved(out);
  }

  const txt = (k: keyof Patient, label: string, opts: { type?: string; mask?: (v: string) => string; ph?: string; mode?: "numeric" | "tel" | "email" } = {}) => (
    <div className="min-w-0">
      <Label>{label}</Label>
      <input type={opts.type ?? "text"} inputMode={opts.mode} placeholder={opts.ph} className={inputCls} value={(p[k] as string) ?? ""}
        onChange={(e) => set(k, (opts.mask ? opts.mask(e.target.value) : e.target.value) as never)} />
    </div>
  );
  const area = (k: keyof Patient, label: string) => (
    <div>
      <Label>{label}</Label>
      <AutoTextarea minRows={3} className={inputCls + " resize-none overflow-hidden min-h-[84px]"} value={(p[k] as string) ?? ""} onChange={(v) => set(k, v as never)} />
    </div>
  );
  const chips = (k: "sexo" | "estadoCivil", label: string, opts: string[]) => (
    <div>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <button key={o} type="button" onClick={() => set(k, p[k] === o ? undefined : o)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${p[k] === o ? "border-accent bg-accent text-on-accent" : "border-line bg-surface2/60 text-ink"}`}>{o}</button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title={isNew ? "Novo paciente" : "Editar ficha"} onBack={onClose} />
      <div className="hide-scrollbar flex-1 overflow-y-auto px-4 pb-32 pt-4">
        <div className="mx-auto max-w-lg space-y-3">
          <div className="flex flex-col items-center gap-3 py-2">
            <Avatar name={p.nome || "Novo"} photo={p.photo} size={112} />
            <div className="flex gap-2">
              <button type="button" onClick={() => camRef.current?.click()} className="flex items-center gap-1.5 rounded-xl border border-line bg-surface2 px-3.5 py-2 text-xs font-semibold text-ink active:scale-95"><Icon name="camera" size={16} />Tirar foto</button>
              <button type="button" onClick={() => galRef.current?.click()} className="flex items-center gap-1.5 rounded-xl border border-line bg-surface2 px-3.5 py-2 text-xs font-semibold text-ink active:scale-95"><Icon name="image" size={16} />Galeria</button>
              {p.photo && <button type="button" onClick={() => set("photo", undefined)} className="rounded-xl px-3 py-2 text-xs font-semibold text-danger">Remover</button>}
            </div>
            <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            <input ref={galRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </div>

          <SectionLabel>Dados pessoais</SectionLabel>
          {txt("nome", "Nome completo *", { ph: "Nome do paciente" })}
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            {txt("nascimento", "Nascimento", { type: "date" })}
            {txt("cpf", "CPF", { mask: maskCPF, mode: "numeric", ph: "000.000.000-00" })}
          </div>
          {chips("sexo", "Sexo", SEXOS)}
          {chips("estadoCivil", "Estado civil", CIVIS)}
          <div className="grid grid-cols-2 gap-3">
            {txt("rg", "RG")}
            {txt("profissao", "Profissão")}
          </div>
          {txt("escolaridade", "Escolaridade")}

          <SectionLabel>Contato e endereço</SectionLabel>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            {txt("telefone", "Telefone", { mask: maskPhone, mode: "tel", ph: "(00) 00000-0000" })}
            {txt("email", "E-mail", { type: "email", mode: "email" })}
          </div>
          {txt("endereco", "Endereço", { ph: "Rua, número, bairro" })}
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            {txt("cidade", "Cidade")}
            {txt("uf", "UF", { mask: (v) => v.toUpperCase().slice(0, 2) })}
          </div>
          {txt("cep", "CEP", { mask: maskCEP, mode: "numeric" })}
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            {txt("contatoEmergenciaNome", "Contato de emergência")}
            {txt("contatoEmergenciaTel", "Telefone do contato", { mask: maskPhone, mode: "tel" })}
          </div>

          <SectionLabel>Convênio e encaminhamento</SectionLabel>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            {txt("convenio", "Convênio")}
            {txt("carteirinha", "Nº da carteirinha")}
          </div>
          {txt("medicoEncaminhador", "Médico encaminhador")}

          <SectionLabel>Clínico</SectionLabel>
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            {txt("diagnosticoClinico", "Diagnóstico médico")}
            {txt("cid", "CID")}
          </div>
          {area("queixaPrincipal", "Queixa principal")}
          {area("observacoes", "Observações")}
          <div>
            <Label>Situação</Label>
            <div className="flex gap-2">
              {(["ativo", "alta"] as const).map((s) => (
                <button key={s} type="button" onClick={() => set("status", s)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${p.status === s ? "border-accent bg-accent text-on-accent" : "border-line bg-surface2/60 text-ink"}`}>
                  {s === "ativo" ? "Em tratamento" : "Alta"}
                </button>
              ))}
            </div>
          </div>
          {err && <p className="text-sm text-danger">{err}</p>}
          {!isNew && onDeleted && (
            <button type="button" onClick={() => setDel(true)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger/10 py-3 text-sm font-semibold text-danger">
              <Icon name="trash" size={18} />Excluir paciente e documentos
            </button>
          )}
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-lg"><button onClick={save} disabled={saving} className={btnPrimary + " w-full"}>{isNew ? "Criar ficha" : "Salvar alterações"}</button></div>
      </div>
      <ConfirmModal open={del} title="Excluir paciente?" message={`A ficha de ${initial.nome} e todos os ${docCount} documento(s) serão apagados permanentemente.`}
        onConfirm={async () => { await deletePatient(initial.id); onDeleted?.(); }} onCancel={() => setDel(false)} />
    </div>
  );
}
