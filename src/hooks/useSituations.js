import { useCallback, useState } from "react";

// Private practice situations (a doctor's visit, a call, …): imported from a
// file and kept only on this device, never part of the app itself.
const KEY = "german_sit_data_v1";
const SEL_KEY = "german_sit_sel_v1";

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

export function validateSituation(o) {
  if (!o || typeof o !== "object") return "Das ist keine Situationsdatei (JSON-Objekt erwartet).";
  if (!o.id || !o.title) return "Es fehlen „id“ oder „title“.";
  if (!Array.isArray(o.parts) || !o.parts.length) return "Es fehlen die Abschnitte („parts“).";
  for (const p of o.parts) {
    if (!Array.isArray(p.lines) || !p.lines.every((l) => l && typeof l.de === "string")) return `Abschnitt „${p.title || "?"}“ ist unvollständig.`;
  }
  return null;
}

export function useSituations() {
  const [list, setList] = useState(() => read(KEY, []));
  const [sel, setSel] = useState(() => read(SEL_KEY, null));

  const select = useCallback((id) => { setSel(id); write(SEL_KEY, id); }, []);

  // A file with the same id replaces the old version; a new one goes to the front.
  const add = useCallback((obj) => {
    setList((prev) => {
      const next = [obj, ...prev.filter((s) => s.id !== obj.id)];
      write(KEY, next);
      return next;
    });
    select(obj.id);
  }, [select]);

  const remove = useCallback((id) => {
    setList((prev) => {
      const next = prev.filter((s) => s.id !== id);
      write(KEY, next);
      return next;
    });
  }, []);

  return { list, current: list.find((s) => s.id === sel) || list[0] || null, select, add, remove };
}
