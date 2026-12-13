import { useState } from "react";
import { pill } from "../components/sprechenUi";
import JsonImport from "../components/JsonImport";
import RepeatCountControl from "../components/RepeatCountControl";
import { validateSituation } from "../hooks/useSituations";

const ACCENT = "#0f766e";
const SOFT = "#ccfbf1";
const ES_KEY = "german_sit_es_v1";

// What the voice reads, where the written form would come out wrong.
const spoken = (t) => t
  .replace(/\bca\.\s/g, "circa ")
  .replace(/z\.\s?B\./g, "zum Beispiel")
  .replace(/(\d)\s?–\s?(\d)/g, "$1 bis $2")
  .replace(/(\d{2,3})\/(\d{2,3})/g, "$1 zu $2")
  .replace(/[„“"«»]/g, "");

// The translation switch also covers the player.
const toItem = (l, es) => ({ text: l.de, say: l.say || spoken(l.de), subtitle: es ? l.es : undefined });

const playBtn = (on) => ({ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: on ? ACCENT : "#999", padding: "2px 4px", flexShrink: 0 });

export default function Situationen({ situations, speech }) {
  const { list, current, select, add, remove } = situations;
  const [es, setEs] = useState(() => {
    try { return localStorage.getItem(ES_KEY) !== "0"; } catch { return true; }
  });
  function toggleEs() {
    setEs(!es);
    try { localStorage.setItem(ES_KEY, es ? "0" : "1"); } catch { /* storage unavailable */ }
  }

  const importer = <JsonImport validate={validateSituation} onImport={add} accent={ACCENT} okText={(o) => `„${o.title}“ wurde importiert.`} />;

  if (!current) {
    return (
      <div style={{ padding: "20px 16px 24px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 4px" }}>💬 Situationen</h1>
        <p style={{ fontSize: 12.5, color: "#666", lineHeight: 1.6, margin: "0 0 14px" }}>
          Übe, was du in einer bestimmten Situation sagen willst: hören, nachsprechen, mit Übersetzung.
          Das Material wird <b>nur auf deinem Gerät</b> gespeichert, nicht im Internet.
        </p>
        {importer}
      </div>
    );
  }

  const all = current.parts.flatMap((p) => p.lines.map((l) => toItem(l, es)));
  // "Nachsprechen": each sentence, then silence to say it; repeated as often as 1×/2×/3× says.
  const echo = (items, id) => (speech.speaking === id
    ? speech.stopAll()
    : speech.echoAll(items.flatMap((it) => Array(speech.repeatCount).fill(it)), 1.5, id));
  const play = (items, id) => (speech.speaking === id ? speech.stopAll() : speech.playAll(items, id));

  const base = `sit-${current.id}`;
  const big = (on) => ({ ...pill(on, ACCENT, SOFT), padding: "9px 14px", fontSize: 14, fontWeight: 600 });

  return (
    <div style={{ padding: "20px 16px 24px" }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 10px" }}>💬 Situationen</h1>

      {list.length > 1 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          {list.map((s) => (
            <button key={s.id} onClick={() => { speech.stopAll(); select(s.id); }} style={pill(s.id === current.id, ACCENT, SOFT)}>{s.title}</button>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 2px", color: ACCENT }}>{current.title}</h2>
      {current.date && <p style={{ fontSize: 12, color: "#888", margin: 0 }}>{new Date(`${current.date}T00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</p>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 8px" }}>
        <button onClick={() => play(all, `${base}-all`)} style={big(speech.speaking === `${base}-all`)}>{speech.speaking === `${base}-all` ? "⏹ Stop" : "▶ Alles anhören"}</button>
        <button onClick={() => echo(all, `${base}-echo`)} style={big(speech.speaking === `${base}-echo`)}>{speech.speaking === `${base}-echo` ? "⏹ Stop" : "🔁 Nachsprechen"}</button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", paddingBottom: 10, borderBottom: "1px solid #eee" }}>
        <button onClick={toggleEs} style={pill(es, "#7a4f00", "#fdf4e7")}>🇪🇸 Übersetzung</button>
        <RepeatCountControl repeatCount={speech.repeatCount} setRepeatCount={speech.setRepeatCount} />
      </div>

      {current.parts.map((p, i) => {
        const items = p.lines.map((l) => toItem(l, es));
        const pid = `${base}-p${i}`;
        return (
          <section key={i}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "18px 0 6px" }}>
              <h3 style={{ flex: 1, fontSize: 11.5, fontWeight: 700, color: "#777", letterSpacing: 0.8, textTransform: "uppercase", margin: 0 }}>{p.title}</h3>
              <button onClick={() => play(items, pid)} aria-label="Abschnitt anhören" style={playBtn(speech.speaking === pid)}>{speech.speaking === pid ? "⏹" : "▶"}</button>
              <button onClick={() => echo(items, `${pid}-echo`)} aria-label="Abschnitt nachsprechen" style={playBtn(speech.speaking === `${pid}-echo`)}>{speech.speaking === `${pid}-echo` ? "⏹" : "🔁"}</button>
            </div>
            {p.lines.map((l, j) => {
              const id = `${pid}-${j}`;
              return (
                <div key={j} style={{ display: "flex", gap: 6, alignItems: "flex-start", border: "1px solid #e5e5e5", borderRadius: 12, padding: "9px 8px 9px 12px", marginBottom: 6 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, lineHeight: 1.5 }}>{l.de}</div>
                    {es && l.es && <div style={{ fontSize: 13, color: "#7a4f00", fontStyle: "italic", lineHeight: 1.45, marginTop: 3 }}>{l.es}</div>}
                  </div>
                  <button onClick={() => play([items[j]], id)} aria-label="Satz anhören" style={playBtn(speech.speaking === id)}>{speech.speaking === id ? "⏹" : "▶"}</button>
                </div>
              );
            })}
          </section>
        );
      })}

      {current.note && <p style={{ fontSize: 13, lineHeight: 1.5, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "9px 12px", margin: "16px 0 0" }}>📎 {current.note}</p>}

      <details style={{ marginTop: 24 }}>
        <summary style={{ fontSize: 12.5, color: "#888", cursor: "pointer" }}>Situation importieren oder löschen</summary>
        <div style={{ marginTop: 10 }}>{importer}</div>
        <button
          onClick={() => { if (window.confirm(`„${current.title}“ von diesem Gerät löschen?`)) { speech.stopAll(); remove(current.id); } }}
          style={{ ...pill(false), color: "#b91c1c", marginTop: 14 }}
        >
          🗑 „{current.title}“ löschen
        </button>
      </details>
    </div>
  );
}
