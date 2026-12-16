import { useEffect, useState } from "react";
import { listEntries, listPatients, subscribe } from "./db";
import type { Entry, Patient } from "../types";

export function useData() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () =>
      Promise.all([listPatients(), listEntries()]).then(([p, e]) => {
        if (!alive) return;
        setPatients(p); setEntries(e); setLoaded(true);
      });
    load();
    const off = subscribe(load);
    return () => { alive = false; off(); };
  }, []);
  return { patients, entries, loaded };
}
