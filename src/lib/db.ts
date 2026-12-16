import { createStore, del, get, set, values, clear } from "idb-keyval";
import type { Entry, Patient, Professional } from "../types";

const patientStore = createStore("fisio-patients", "kv");
const entryStore = createStore("fisio-entries", "kv");
const metaStore = createStore("fisio-meta", "kv");

const listeners = new Set<() => void>();
export const emitChange = () => listeners.forEach((l) => l());
export function subscribe(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const todayISO = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export async function listPatients(): Promise<Patient[]> {
  const all = await values<Patient>(patientStore);
  return all.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
export const getPatient = (id: string) => get<Patient>(id, patientStore);
export const savePatient = async (p: Patient) => { await set(p.id, { ...p, updatedAt: Date.now() }, patientStore); emitChange(); };

export async function deletePatient(id: string) {
  const es = await listEntries();
  await Promise.all(es.filter((e) => e.patientId === id).map((e) => del(e.id, entryStore)));
  await del(id, patientStore);
  emitChange();
}

export async function listEntries(): Promise<Entry[]> {
  const all = await values<Entry>(entryStore);
  return all.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
export const getEntry = (id: string) => get<Entry>(id, entryStore);
export const saveEntry = async (e: Entry) => { await set(e.id, { ...e, updatedAt: Date.now() }, entryStore); emitChange(); };
export const deleteEntry = async (id: string) => { await del(id, entryStore); emitChange(); };

export const EMPTY_PROFESSIONAL: Professional = { nome: "", registro: "", clinica: "", telefone: "", endereco: "" };
export async function getProfessional(): Promise<Professional> {
  return { ...EMPTY_PROFESSIONAL, ...((await get<Professional>("professional", metaStore)) ?? {}) };
}
export const saveProfessional = (p: Professional) => set("professional", p, metaStore);

// ---- Backup ----
export async function exportBackup(): Promise<string> {
  const [patients, entries, professional] = await Promise.all([
    values<Patient>(patientStore),
    values<Entry>(entryStore),
    getProfessional(),
  ]);
  return JSON.stringify({ app: "luvitta", version: 1, exportedAt: new Date().toISOString(), professional, patients, entries });
}

export async function importBackup(json: string): Promise<{ patients: number; entries: number }> {
  const data = JSON.parse(json);
  if (data?.app !== "luvitta" && data?.app !== "fisio" || !Array.isArray(data.patients) || !Array.isArray(data.entries))
    throw new Error("Arquivo de backup inválido.");
  await Promise.all([clear(patientStore), clear(entryStore)]);
  await Promise.all(data.patients.map((p: Patient) => set(p.id, p, patientStore)));
  await Promise.all(data.entries.map((e: Entry) => set(e.id, e, entryStore)));
  if (data.professional) await saveProfessional(data.professional);
  emitChange();
  return { patients: data.patients.length, entries: data.entries.length };
}

export function newPatient(): Patient {
  const now = Date.now();
  return { id: uid(), createdAt: now, updatedAt: now, nome: "", status: "ativo" };
}
