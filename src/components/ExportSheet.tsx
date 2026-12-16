import { useState } from "react";
import { Sheet } from "./ui";
import { Icon } from "./Icon";
import type { DocModel } from "../lib/docmodel";
import { buildFile, deliver, FORMATS, safeFileName, type ExportFormat } from "../lib/exporter";

const DESC: Record<ExportFormat, string> = {
  pdf: "Pronto para imprimir ou enviar",
  docx: "Editável no Word",
  xlsx: "Planilha para Excel",
  txt: "Texto simples",
};
const ICON: Record<ExportFormat, string> = { pdf: "file", docx: "note", xlsx: "layout", txt: "list" };

export function ExportSheet({ open, onClose, title, baseName, getDocs }: {
  open: boolean; onClose: () => void; title: string; baseName: string; getDocs: () => Promise<DocModel[]>;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState("");

  async function run(f: ExportFormat) {
    setBusy(f); setError("");
    try {
      const docs = await getDocs();
      const blob = await buildFile(f, docs);
      const meta = FORMATS.find((x) => x.id === f)!;
      await deliver(blob, `${safeFileName(baseName)}.${meta.ext}`, title);
      onClose();
    } catch (e: any) {
      if (e?.message?.toLowerCase?.().includes("cancel")) { onClose(); return; }
      setError("Não foi possível gerar o arquivo. " + (e?.message ?? ""));
    } finally { setBusy(null); }
  }

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} title="Exportar">
      <p className="mb-4 -mt-2 text-sm text-muted">{title}</p>
      <div className="grid grid-cols-2 gap-3">
        {FORMATS.map((f) => (
          <button key={f.id} disabled={!!busy} onClick={() => run(f.id)}
            className="flex flex-col items-start gap-1 rounded-2xl border border-line bg-surface2/60 p-4 text-left active:scale-95 transition-transform disabled:opacity-60">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-ink">
              {busy === f.id ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent-ink border-t-transparent" /> : <Icon name={ICON[f.id]} />}
            </span>
            <span className="mt-1 font-display text-lg font-bold text-ink">{f.nome}</span>
            <span className="text-xs text-muted">{DESC[f.id]}</span>
          </button>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <p className="mt-4 text-xs text-muted">Depois de gerar, escolha o aplicativo de destino (WhatsApp, e-mail, Drive, impressão…).</p>
      <p className="mt-2 text-xs text-muted">Para abrir Word e Excel é preciso um app como Word, Documentos ou Planilhas (ou abra no computador). O PDF abre em qualquer celular.</p>
    </Sheet>
  );
}
