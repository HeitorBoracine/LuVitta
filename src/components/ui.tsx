import { createPortal } from "react-dom";
import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { initials } from "../lib/format";
import type { FieldDef, FieldValue } from "../types";

export const btnPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 font-display text-sm font-semibold uppercase tracking-wide leading-none text-on-accent shadow-lg shadow-accent/20 active:scale-95 transition-transform disabled:opacity-50";
export const btnGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface2 px-5 font-display text-sm font-semibold uppercase tracking-wide leading-none text-ink active:scale-95 transition-transform";
export const inputCls =
  "field-focus w-full rounded-xl border border-line bg-surface2/60 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/60 outline-none";

/** Campo de texto longo que cresce com o conteúdo (também ao abrir um documento já preenchido). */
export function AutoTextarea({ value, onChange, className, minRows = 3, placeholder }: { value: string; onChange: (v: string) => void; className?: string; minRows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const t = ref.current; if (!t) return;
    t.style.height = "auto"; t.style.height = t.scrollHeight + "px";
  }, [value]);
  return <textarea ref={ref} rows={minRows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={className} />;
}

export function Avatar({ name, photo, size = 48 }: { name: string; photo?: string; size?: number }) {
  return photo ? (
    <img src={photo} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-2xl object-cover" />
  ) : (
    <div style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-accent/15 font-display font-bold text-accent-ink">
      {initials(name)}
    </div>
  );
}

/** Cabeçalho de tela interna, com botão voltar. */
export function ScreenHeader({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="app-top-inset sticky top-0 z-30 border-b border-line bg-bg/95 px-3 pb-3 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center gap-2">
        {onBack && (
          <button onClick={onBack} aria-label="Voltar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink active:scale-90 transition-transform">
            <Icon name="back" size={24} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-bold leading-tight text-ink">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}

export function TabTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Card({ children, className = "", i = 0, onClick }: { children: ReactNode; className?: string; i?: number; onClick?: () => void }) {
  const cls = `card-in rounded-2xl border border-line bg-surface p-4 ${onClick ? "w-full text-left active:scale-[0.98] transition-transform" : ""} ${className}`;
  const style = { "--i": Math.min(i, 12) } as React.CSSProperties;
  return onClick ? (
    <button onClick={onClick} className={cls} style={style}>{children}</button>
  ) : (
    <div className={cls} style={style}>{children}</div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-5 font-display text-sm font-semibold uppercase tracking-wider text-accent-ink">{children}</h2>;
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1 block text-xs font-semibold text-muted">{children}</label>;
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-surface2 text-accent-ink shadow-lg">
        <Icon name={icon} size={38} stroke={1.6} />
      </div>
      <h2 className="mb-2 font-display text-2xl font-bold text-ink">{title}</h2>
      <p className="mb-5 max-w-xs text-sm leading-relaxed text-muted">{text}</p>
      {action}
    </div>
  );
}

/** Campo genérico dirigido por FieldDef (usado nos modelos de documento). */
export function FieldInput({ f, value, onChange }: { f: FieldDef; value: FieldValue | undefined; onChange: (v: FieldValue) => void }) {
  const str = typeof value === "string" ? value : "";
  switch (f.type) {
    case "textarea":
      return <AutoTextarea minRows={f.rows ?? 3} value={str} placeholder={f.placeholder} onChange={onChange} className={inputCls + " resize-none overflow-hidden" + (f.rows && f.rows > 4 ? " min-h-[220px]" : " min-h-[88px]")} />;
    case "select":
      return (
        <div className="flex flex-wrap gap-2">
          {f.options!.map((o) => (
            <button key={o} type="button" onClick={() => onChange(str === o ? "" : o)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${str === o ? "border-accent bg-accent text-on-accent" : "border-line bg-surface2/60 text-ink"}`}>{o}</button>
          ))}
        </div>
      );
    case "chips": {
      const arr = Array.isArray(value) ? value : [];
      return (
        <div className="flex flex-wrap gap-2">
          {f.options!.map((o) => {
            const on = arr.includes(o);
            return (
              <button key={o} type="button" onClick={() => onChange(on ? arr.filter((x) => x !== o) : [...arr, o])}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${on ? "border-accent bg-accent/20 text-accent-ink" : "border-line bg-surface2/60 text-muted"}`}>
                {on && "✓ "}{o}
              </button>
            );
          })}
        </div>
      );
    }
    case "scale": {
      const n = str === "" ? null : Number(str);
      return (
        <div>
          <div className="flex gap-1">
            {Array.from({ length: 11 }, (_, k) => (
              <button key={k} type="button" onClick={() => onChange(n === k ? "" : String(k))}
                className={`h-9 flex-1 rounded-lg border text-sm font-bold transition-colors ${n === k ? "border-accent bg-accent text-on-accent" : "border-line bg-surface2/60 text-muted"}`}>{k}</button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted"><span>sem dor</span><span>pior dor</span></div>
        </div>
      );
    }
    case "text":
      // uma linha que quebra para a seguinte quando o texto é longo (não corta); Enter não cria parágrafo
      return <AutoTextarea minRows={1} value={str} placeholder={f.placeholder} onChange={(v) => onChange(v.replace(/\n/g, " "))} className={inputCls + " resize-none overflow-hidden"} />;
    default:
      return <input type={f.type === "number" ? "number" : f.type} inputMode={f.type === "number" ? "decimal" : undefined} value={str}
        placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
  }
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="pane-in-up max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
        style={{ animation: "sheet-up 250ms cubic-bezier(0,0,.2,1) both" }} onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
          <button onClick={onClose} aria-label="Fechar" className="text-muted"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = "Excluir", onConfirm, onCancel }: {
  open: boolean; title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void;
}) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-danger/30 bg-danger/15 text-danger"><Icon name="trash" size={20} stroke={2} /></div>
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
        </div>
        <p className="mb-5 text-sm leading-relaxed text-muted">{message}</p>
        <div className="flex justify-end gap-2.5">
          <button onClick={onCancel} className="rounded-xl border border-line bg-surface2 px-4 py-2.5 text-xs font-semibold text-muted active:scale-95">Cancelar</button>
          <button onClick={() => { onConfirm(); onCancel(); }} className="rounded-xl bg-danger px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white active:scale-95">{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
