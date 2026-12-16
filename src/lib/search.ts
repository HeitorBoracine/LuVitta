import { TEMPLATE_BY_ID, TITLED } from "../data/templates";
import type { Entry, Patient, TemplateId } from "../types";
import { fmtDate } from "./format";

/* ---------- normalização (sem acento, minúsculas) com mapa de posições ---------- */
const strip = (c: string) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const norm = (s: string) => strip(s);
export const termsOf = (q: string) => norm(q).split(/\s+/).filter(Boolean);

/** Termo casa no INÍCIO de uma palavra ("no" não casa dentro de "anos"); números casam em qualquer ponto (CPF, telefone). */
function findTerm(n: string, t: string, from: number): number {
  let i = n.indexOf(t, from);
  if (/^\d+$/.test(t)) return i;
  while (i > 0 && /[a-z0-9]/.test(n[i - 1])) i = n.indexOf(t, i + 1);
  return i;
}
const hasTerm = (n: string, t: string) => findTerm(n, t, 0) >= 0;

function nmap(text: string) {
  let n = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = strip(text[i]);
    for (let k = 0; k < c.length; k++) { n += c[k]; map.push(i); }
  }
  return { n, map };
}

export type Part = { t: string; hit: boolean };

/** Divide o texto em trechos, marcando onde algum termo da busca aparece. */
export function highlight(text: string, ts: string[]): Part[] {
  if (!text || !ts.length) return [{ t: text, hit: false }];
  const { n, map } = nmap(text);
  const mark = new Array<boolean>(text.length).fill(false);
  for (const t of ts) {
    let i = findTerm(n, t, 0);
    while (i !== -1) {
      for (let k = i; k < i + t.length; k++) mark[map[k]] = true;
      i = findTerm(n, t, i + t.length);
    }
  }
  const out: Part[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.hit === mark[i]) last.t += text[i];
    else out.push({ t: text[i], hit: mark[i] });
  }
  return out;
}

function snippetOf(text: string, ts: string[], radius = 55): string | null {
  const { n, map } = nmap(text);
  let best = -1;
  for (const t of ts) {
    const i = findTerm(n, t, 0);
    if (i !== -1 && (best === -1 || i < best)) best = i;
  }
  if (best === -1) return null;
  const at = map[best];
  const start = Math.max(0, at - radius);
  const end = Math.min(text.length, at + radius);
  return (start > 0 ? "…" : "") + text.slice(start, end).replace(/\s+/g, " ").trim() + (end < text.length ? "…" : "");
}

/** Escolhe o campo que contém MAIS termos da busca (empate: o primeiro) e recorta o trecho. */
function bestSnippet(fields: { label: string; text: string }[], ts: string[]): { label: string; text: string } | undefined {
  let best: { label: string; text: string } | undefined;
  let bestScore = 0;
  for (const fl of fields) {
    const n = norm(fl.text);
    const score = ts.filter((t) => hasTerm(n, t)).length;
    if (score > bestScore) {
      const text = snippetOf(fl.text, ts);
      if (text) { best = { label: fl.label, text }; bestScore = score; }
    }
  }
  return best;
}

/* ---------- documentos ---------- */

export function entryTitle(e: Entry): string {
  const t = TEMPLATE_BY_ID[e.templateId];
  if (TITLED.includes(e.templateId)) {
    if (e.title) return e.title;
    const first = (typeof e.values.texto === "string" ? e.values.texto : "").trim().split("\n")[0];
    if (first) return first.length > 48 ? first.slice(0, 48) + "…" : first;
  }
  return t.nome;
}

interface Field { label: string; text: string }

function entryFields(e: Entry): Field[] {
  const out: Field[] = [];
  if (e.title) out.push({ label: "Título", text: e.title });
  for (const s of TEMPLATE_BY_ID[e.templateId].sections)
    for (const f of s.fields) {
      const v = e.values[f.id];
      const text = Array.isArray(v) ? v.join(", ") : v ?? "";
      if (text) out.push({ label: f.label, text });
    }
  return out;
}

export interface Filters {
  q: string;
  types: TemplateId[];
  patient: string | "none" | null; // id, "none" = sem paciente, null = todos
  from: string;
  to: string;
  sort: "novos" | "antigos";
  group: boolean;
}

export const EMPTY_FILTERS: Filters = { q: "", types: [], patient: null, from: "", to: "", sort: "novos", group: true };

export const activeFilterCount = (f: Filters) =>
  (f.types.length ? 1 : 0) + (f.patient ? 1 : 0) + (f.from || f.to ? 1 : 0);

export interface EntryHit {
  entry: Entry;
  patient?: Patient;
  snippet?: { label: string; text: string };
}

export function filterEntries(entries: Entry[], byId: Map<string, Patient>, f: Filters): EntryHit[] {
  const ts = termsOf(f.q);
  const hits: EntryHit[] = [];
  for (const e of entries) {
    if (f.types.length && !f.types.includes(e.templateId)) continue;
    if (f.patient === "none" ? e.patientId : f.patient && e.patientId !== f.patient) continue;
    if (f.from && e.date < f.from) continue;
    if (f.to && e.date > f.to) continue;
    const p = e.patientId ? byId.get(e.patientId) : undefined;
    let snippet: EntryHit["snippet"];
    if (ts.length) {
      const fields = entryFields(e);
      const hay = norm(
        [TEMPLATE_BY_ID[e.templateId].nome, p?.nome ?? "", fmtDate(e.date), e.date, ...fields.map((x) => x.text)].join(" \n ")
      );
      if (!ts.every((t) => hasTerm(hay, t))) continue;
      snippet = bestSnippet(fields, ts);
    }
    hits.push({ entry: e, patient: p, snippet });
  }
  const dir = f.sort === "novos" ? -1 : 1;
  hits.sort((a, b) => dir * (a.entry.date.localeCompare(b.entry.date) || a.entry.createdAt - b.entry.createdAt));
  return hits;
}

/* ---------- pacientes ---------- */
export interface PatientHit { patient: Patient; snippet?: { label: string; text: string } }

const PATIENT_FIELDS: [keyof Patient, string][] = [
  ["cpf", "CPF"], ["telefone", "Telefone"], ["email", "E-mail"], ["cidade", "Cidade"], ["convenio", "Convênio"],
  ["medicoEncaminhador", "Médico encaminhador"], ["diagnosticoClinico", "Diagnóstico médico"], ["cid", "CID"],
  ["queixaPrincipal", "Queixa principal"], ["observacoes", "Observações"], ["profissao", "Profissão"],
];

export function searchPatients(patients: Patient[], q: string): PatientHit[] {
  const ts = termsOf(q);
  if (!ts.length) return patients.map((patient) => ({ patient }));
  const out: PatientHit[] = [];
  for (const p of patients) {
    const fields = PATIENT_FIELDS.map(([k, label]) => ({ label, text: String(p[k] ?? "") })).filter((x) => x.text);
    const hay = norm([p.nome, ...fields.map((x) => x.text)].join(" \n "));
    if (!ts.every((t) => hasTerm(hay, t))) continue;
    let snippet: PatientHit["snippet"];
    if (!ts.some((t) => hasTerm(norm(p.nome), t)) || fields.some((x) => ts.every((t) => hasTerm(norm(x.text), t)))) {
      snippet = bestSnippet(fields, ts);
    }
    out.push({ patient: p, snippet });
  }
  return out;
}
