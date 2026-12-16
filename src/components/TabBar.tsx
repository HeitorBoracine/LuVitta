import { Icon } from "./Icon";

export type TabId = "pacientes" | "registros" | "inicio" | "modelos" | "config";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "pacientes", label: "Pacientes", icon: "users" },
  { id: "registros", label: "Registros", icon: "list" },
  { id: "inicio", label: "Início", icon: "home" },
  { id: "modelos", label: "Modelos", icon: "layout" },
  { id: "config", label: "Ajustes", icon: "settings" },
];

export function TabBar({ active, onChange }: { active: TabId; onChange: (t: TabId) => void }) {
  return (
    <nav className="z-40 w-full shrink-0">
      <div className="bg-[rgb(var(--nav))] shadow-[0_-4px_20px_rgba(0,0,0,0.12)]">
        <div className="h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
        <div className="mx-auto flex max-w-lg items-end justify-around px-1 pb-1">
          {TABS.map((t) => {
            const on = t.id === active;
            if (t.id === "inicio")
              return (
                <button key={t.id} onClick={() => onChange(t.id)} aria-current={on ? "page" : undefined} className="group relative -mt-6 flex flex-col items-center outline-none">
                  <div className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg transition-all duration-300 ${on ? "scale-105 bg-accent text-on-accent shadow-accent/30" : "bg-surface2 text-muted shadow-black/20 group-active:scale-95"}`}>
                    <Icon name="home" size={27} stroke={on ? 2.2 : 1.8} />
                  </div>
                  <span className={`mt-1 text-[10px] min-[360px]:text-[11px] font-bold tracking-normal min-[360px]:tracking-wide ${on ? "text-accent-ink" : "text-muted/80"}`}>{t.label}</span>
                </button>
              );
            return (
              <button key={t.id} onClick={() => onChange(t.id)} aria-current={on ? "page" : undefined} className="group relative flex flex-1 flex-col items-center gap-1 pb-2 pt-3 outline-none">
                <div className={`absolute left-1/2 top-0 h-[3px] w-9 -translate-x-1/2 rounded-full transition-all duration-300 ${on ? "scale-x-100 bg-accent opacity-100" : "scale-x-0 bg-transparent opacity-0"}`} />
                <span className={`transition-all duration-200 ${on ? "scale-110 text-accent-ink" : "text-muted group-active:scale-90"}`}><Icon name={t.icon} size={25} stroke={on ? 2.2 : 1.8} /></span>
                <span className={`text-[11.5px] tracking-wide ${on ? "font-bold text-accent-ink" : "font-semibold text-muted/80"}`}>{t.label}</span>
              </button>
            );
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </nav>
  );
}
