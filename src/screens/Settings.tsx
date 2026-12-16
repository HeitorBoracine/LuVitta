import { useEffect, useRef, useState } from "react";
import type { Professional, ThemeId } from "../types";
import { THEMES } from "../lib/theme";
import { Card, inputCls, Label, SectionLabel, TabTitle, btnGhost, btnPrimary } from "../components/ui";
import { Icon } from "../components/Icon";
import { EMPTY_PROFESSIONAL, exportBackup, getProfessional, importBackup, saveProfessional } from "../lib/db";
import { deliver } from "../lib/exporter";
import { maskPhone } from "../lib/format";

export function ThemePreview({ t, on, onPick }: { t: (typeof THEMES)[number]; on: boolean; onPick: () => void }) {
  return (
    <button onClick={onPick} className={`rounded-2xl border-2 p-2 text-left transition-all active:scale-95 ${on ? "border-accent shadow-lg shadow-accent/20" : "border-line"}`}>
      <div className="overflow-hidden rounded-xl border border-black/10" style={{ background: t.bg }}>
        <div className="space-y-1.5 p-2.5">
          <div className="h-2 w-1/2 rounded-full" style={{ background: t.ink, opacity: 0.8 }} />
          <div className="rounded-lg p-1.5" style={{ background: t.surface }}>
            <div className="h-1.5 w-3/4 rounded-full" style={{ background: t.ink, opacity: 0.3 }} />
          </div>
          <div className="h-4 rounded-md" style={{ background: t.accent }} />
        </div>
      </div>
      <p className="mt-2 flex items-center justify-between px-1 text-[13px] font-semibold text-ink">{t.nome}{on && <span className="text-accent-ink">✓</span>}</p>
    </button>
  );
}

export function SettingsTab({ theme, onTheme }: { theme: ThemeId; onTheme: (t: ThemeId) => void }) {
  const [prof, setProf] = useState<Professional>(EMPTY_PROFESSIONAL);
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [ver, setVer] = useState("");
  useEffect(() => { getProfessional().then(setProf); }, []);
  useEffect(() => {
    // versão real do app instalado (Android); no navegador não há, então fica sem número
    import("@capacitor/app").then(({ App }) => App.getInfo()).then((i) => setVer(i.version)).catch(() => {});
  }, []);

  const field = (k: keyof Professional, label: string, ph?: string, mask?: (v: string) => string) => (
    <div><Label>{label}</Label>
      <input className={inputCls} placeholder={ph} value={prof[k]} onChange={(e) => { setProf({ ...prof, [k]: mask ? mask(e.target.value) : e.target.value }); setSaved(false); }} /></div>
  );

  async function backup() {
    try {
      const blob = new Blob([await exportBackup()], { type: "application/json" });
      await deliver(blob, `luvitta-backup-${new Date().toISOString().slice(0, 10)}.json`, "Backup LuVitta");
    } catch (e: any) { setMsg("Falha ao gerar backup: " + e.message); }
  }
  async function restore(f?: File) {
    if (!f) return;
    if (!confirm("Restaurar o backup substitui TODOS os dados atuais. Continuar?")) return;
    try {
      const r = await importBackup(await f.text());
      setMsg(`Backup restaurado: ${r.patients} paciente(s), ${r.entries} documento(s).`);
      setProf(await getProfessional());
    } catch (e: any) { setMsg(e.message); }
  }

  return (
    <div className="mx-auto max-w-lg">
      <TabTitle title="Ajustes" subtitle="Aparência, seus dados e backup" />

      <SectionLabel>Tema</SectionLabel>
      <div className="grid grid-cols-2 gap-3">
        {THEMES.map((t) => <ThemePreview key={t.id} t={t} on={theme === t.id} onPick={() => onTheme(t.id)} />)}
      </div>
      <p className="mt-2 text-xs text-muted">O ícone do app na tela inicial muda para a cor do tema quando você fecha o app.</p>

      <SectionLabel>Profissional</SectionLabel>
      <Card className="space-y-3">
        <p className="text-xs text-muted">Aparece no cabeçalho e na assinatura de todos os documentos exportados.</p>
        {field("nome", "Nome do fisioterapeuta")}
        {field("registro", "CREFITO", "Ex.: 12345-F")}
        {field("clinica", "Clínica / consultório")}
        {field("telefone", "Telefone", "(00) 00000-0000", maskPhone)}
        {field("endereco", "Endereço")}
        <button className={btnPrimary + " w-full"} onClick={async () => { await saveProfessional(prof); setSaved(true); }}>{saved ? "Salvo ✓" : "Salvar dados"}</button>
      </Card>

      <SectionLabel>Backup</SectionLabel>
      <Card className="space-y-3">
        <p className="text-xs text-muted">Seus dados ficam apenas neste aparelho. Gere backups com frequência e guarde no Drive ou envie para si mesmo.</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={backup} className={btnGhost}><Icon name="download" size={18} />Exportar</button>
          <button onClick={() => fileRef.current?.click()} className={btnGhost}><Icon name="upload" size={18} />Restaurar</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ""; }} />
        {msg && <p className="text-sm text-accent-ink">{msg}</p>}
      </Card>
      <p className="mt-6 text-center text-xs text-muted">LuVitta{ver ? ` · v${ver}` : ""}</p>
    </div>
  );
}
