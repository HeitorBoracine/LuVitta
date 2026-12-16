import { TEMPLATE_BY_ID, TITLED } from "../data/templates";
import type { Entry, FieldDef, FieldValue, Patient, Professional } from "../types";
import { age, fmtDate } from "./format";

export interface Row { label: string; value: string }
export interface DocSection { title: string; rows: Row[] }
export interface DocModel {
  sheetName: string;
  title: string;
  header: string[]; // linhas do cabeçalho (clínica / profissional)
  dateLine: string;
  photo?: string;
  patientRows: Row[];
  sections: DocSection[];
  signature?: { nome: string; registro: string };
}

/** Campo curto (uma linha, valor pequeno): pode dividir a linha com outros campos curtos (até 3 por linha). */
export const isShort = (r: Row) => r.value.length <= 26 && r.label.length <= 26 && !r.value.includes("\n");

/** Agrupa linhas consecutivas curtas em grupos de até 3 colunas; as longas ficam sozinhas, em largura total. */
export function layoutRows(rows: Row[], perLine = 3): Row[][] {
  const out: Row[][] = [];
  let cur: Row[] = [];
  const flush = () => { if (cur.length) { out.push(cur); cur = []; } };
  for (const r of rows) {
    if (isShort(r)) { cur.push(r); if (cur.length === perLine) flush(); }
    else { flush(); out.push([r]); }
  }
  flush();
  return out;
}

function formatValue(f: FieldDef, v: FieldValue | undefined): string {
  if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) return "";
  if (Array.isArray(v)) return v.join(", ");
  if (f.type === "date") return fmtDate(v);
  if (f.type === "scale") return `${v}/10`;
  return v;
}

function headerLines(p: Professional): string[] {
  return [
    p.clinica,
    [p.nome, p.registro && `CREFITO: ${p.registro}`].filter(Boolean).join(" · "),
    [p.telefone, p.endereco].filter(Boolean).join(" · "),
  ].filter(Boolean);
}

export function patientRows(p: Patient): Row[] {
  const a = age(p.nascimento);
  const r: Row[] = [
    { label: "Paciente", value: p.nome },
    { label: "Nascimento", value: p.nascimento ? `${fmtDate(p.nascimento)}${a !== null ? ` (${a} anos)` : ""}` : "" },
    { label: "Sexo", value: p.sexo ?? "" },
    { label: "Estado civil", value: p.estadoCivil ?? "" },
    { label: "CPF", value: p.cpf ?? "" },
    { label: "RG", value: p.rg ?? "" },
    { label: "Telefone", value: p.telefone ?? "" },
    { label: "E-mail", value: p.email ?? "" },
    { label: "Endereço", value: [p.endereco, p.cidade && p.uf ? `${p.cidade}/${p.uf}` : p.cidade, p.cep].filter(Boolean).join(" – ") },
    { label: "Profissão", value: p.profissao ?? "" },
    { label: "Escolaridade", value: p.escolaridade ?? "" },
    { label: "Contato de emergência", value: [p.contatoEmergenciaNome, p.contatoEmergenciaTel].filter(Boolean).join(" – ") },
    { label: "Convênio", value: [p.convenio, p.carteirinha && `Carteirinha ${p.carteirinha}`].filter(Boolean).join(" – ") },
    { label: "Médico encaminhador", value: p.medicoEncaminhador ?? "" },
    { label: "Diagnóstico médico", value: [p.diagnosticoClinico, p.cid && `CID ${p.cid}`].filter(Boolean).join(" – ") },
  ];
  return r.filter((x) => x.value);
}

const safeSheet = (s: string) => s.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Documento";

/** Ficha cadastral completa do paciente. */
export function buildPatientSheet(p: Patient, prof: Professional): DocModel {
  const sections: DocSection[] = [];
  const clin = [
    { label: "Queixa principal", value: p.queixaPrincipal ?? "" },
    { label: "Observações", value: p.observacoes ?? "" },
    { label: "Situação", value: p.status === "alta" ? "Alta" : "Em tratamento" },
  ].filter((r) => r.value);
  if (clin.length) sections.push({ title: "Informações clínicas", rows: clin });
  return {
    sheetName: safeSheet("Ficha " + p.nome),
    title: "FICHA CADASTRAL DO PACIENTE",
    header: headerLines(prof),
    dateLine: `Cadastrado em ${fmtDate(new Date(p.createdAt).toISOString().slice(0, 10))}`,
    photo: p.photo,
    patientRows: patientRows(p),
    sections,
    signature: { nome: prof.nome, registro: prof.registro },
  };
}

export function buildEntryDoc(e: Entry, p: Patient | null, prof: Professional): DocModel {
  const t = TEMPLATE_BY_ID[e.templateId];
  const sections: DocSection[] = [];
  for (const s of t.sections) {
    const rows: Row[] = [];
    for (const f of s.fields) {
      const value = formatValue(f, e.values[f.id]);
      if (value) rows.push({ label: f.label, value });
    }
    if (rows.length) sections.push({ title: s.title, rows });
  }
  const title = TITLED.includes(e.templateId) && e.title ? e.title.toUpperCase() : t.tituloOficial;
  return {
    sheetName: safeSheet(`${t.nome} ${fmtDate(e.date)}`.replace(/\//g, "-")),
    title,
    header: headerLines(prof),
    dateLine: `Data: ${fmtDate(e.date)}`,
    photo: p?.photo,
    patientRows: p ? patientRows(p).filter((r) => ["Paciente", "Nascimento", "Sexo", "Profissão", "CPF", "Telefone"].includes(r.label)) : [],
    sections,
    signature: t.assinatura ? { nome: prof.nome, registro: prof.registro } : undefined,
  };
}

export function toText(docs: DocModel[]): string {
  return docs
    .map((d) => {
      const out: string[] = [];
      out.push(...d.header, "");
      out.push(d.title, "=".repeat(Math.min(d.title.length, 60)), d.dateLine, "");
      if (d.patientRows.length) {
        out.push("IDENTIFICAÇÃO");
        d.patientRows.forEach((r) => out.push(`${r.label}: ${r.value}`));
        out.push("");
      }
      d.sections.forEach((s) => {
        out.push(s.title.toUpperCase());
        s.rows.forEach((r) => out.push(`${r.label}: ${r.value}`));
        out.push("");
      });
      if (d.signature) {
        out.push("", "______________________________");
        out.push(d.signature.nome || "Fisioterapeuta");
        if (d.signature.registro) out.push(`CREFITO: ${d.signature.registro}`);
      }
      return out.join("\n");
    })
    .join("\n\n" + "-".repeat(40) + "\n\n");
}
