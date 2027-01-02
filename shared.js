// Gemeinsame Logik: Konfiguration, Datenzugriff (Supabase oder lokaler Demo-Modus)
const CONFIG = Object.assign({
  SUPABASE_URL: "",       // z. B. https://abcd.supabase.co
  SUPABASE_ANON_KEY: "",  // anon public key
  START: "2026-12-27",
}, window.APP_CONFIG || {});

const PEOPLE = [
  { n: "Lennart" }, { n: "Jule" }, { n: "Marco" }, { n: "Sophie" }, { n: "Tim" },
  { n: "Jenny" }, { n: "Juli" }, { n: "Mitty" },
  { n: "Esther", from: "2026-12-30T20:00" }, { n: "Martin", from: "2026-12-30T20:00" },
  { n: "Ida", kid: true }, { n: "Michel", kid: true }, { n: "Milo", kid: true },
  { n: "Carla", kid: true }, { n: "Till", kid: true },
];

// Personenbezogene Kategorien (Person wählen + Begründung)
const CATEGORIES = [
  { id: "paddel", need: true, ph: "Was ist passiert? Erzähl die Geschichte…", emoji: "🤦", name: "Paddel des Tages", hint: "Peinlichster / dümmster Moment", bad: true },
  { id: "held", need: true, ph: "Was hat er/sie Heldenhaftes getan?", emoji: "🦸", name: "Held/in des Tages", hint: "Rettung, gute Tat, Glanzleistung" },
  { id: "spass", need: true, ph: "Was war der Spaß / der Witz?", emoji: "🃏", name: "Witzbold des Tages", hint: "Hat für Lacher und gute Laune gesorgt" },
  { id: "schlaf", emoji: "😴", name: "Schlafmütze", hint: "Zuletzt aufgestanden / zuerst eingeschlafen" },
  { id: "spiel", emoji: "🎲", name: "Spielegott/-göttin", hint: "Brettspiel- und Kartenglück" },
  { id: "spruch", need: true, ph: "Das Zitat im Wortlaut…", emoji: "🗯️", name: "Spruch des Tages", hint: "Zitat festhalten" },
];
// Tagesbezogene Kategorien (keine Person)
const DAYCATS = [
  { id: "highlight", need: true, ph: "Was war heute das Highlight?", emoji: "✨", name: "Highlight des Tages", hint: "Das Beste heute" },
  { id: "lowlight", need: true, ph: "Was war heute das Lowlight?", emoji: "🌧️", name: "Lowlight des Tages", hint: "Das Blödeste heute", bad: true },
  { id: "essen", emoji: "🍽️", name: "Essen des Tages", hint: "Sterne + was gab's / welche Gruppe", stars: true },
];

const RATINGS = [
  { id: "r_haus", emoji: "🏠", name: "Haus", hint: "Gesamtnote für den ganzen Urlaub – jederzeit neu bewertbar, es zählt deine letzte." },
  { id: "r_wetter", emoji: "🌦️", name: "Wetter", daily: true, hint: "Für heute – pro Tag zählt deine letzte Bewertung." },
  { id: "r_ausflug", emoji: "🚗", name: "Ausflug / Tag", daily: true, hint: "Für heute – pro Tag zählt deine letzte Bewertung." },
];
const INFO = {
  1: "Wer war heute Paddel, Held …? (Ein Tag endet um 21 Uhr, danach zählt alles zum nächsten Tag.) So oft du willst – jede Stimme zählt für den heutigen Tag und fließt in die Gesamtwertung ein (max. 30 Stimmen pro Tag und Gerät).",
  2: "Highlight/Lowlight gern mehrmals, Essen bei jeder Mahlzeit einmal (es kochen ja verschiedene Gruppen). Wetter & Ausflug: pro Tag zählt deine letzte Bewertung.",
  3: "🏠 Das hier gilt NICHT für heute, sondern für den ganzen Urlaub. Jederzeit änderbar – es zählt deine letzte Bewertung.",
};

// Tagesgrenze 21 Uhr: alles ab 21:00 zählt zum nächsten Kalendertag
const CUTOFF_H = 21;
const dayOf = (d = new Date()) => {
  // Sonderfall: am 31.12.2026 läuft die Abstimmung bis 21:30
  const pad = n => String(n).padStart(2, "0"), cut = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` === "2026-12-31" ? CUTOFF_H + 0.5 : CUTOFF_H;
  d = new Date(d.getTime() + (24 - cut) * 36e5);
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const isAvailable = p => !p.from || new Date() >= new Date(p.from);

const demo = !CONFIG.SUPABASE_URL;
const hdr = () => ({ apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: "Bearer " + CONFIG.SUPABASE_ANON_KEY, "Content-Type": "application/json" });

const API = {
  demo,
  async insert(row) {
    if (demo) {
      const all = JSON.parse(localStorage.getItem("demo_votes") || "[]");
      all.push({ id: Date.now() + Math.random(), ts: new Date().toISOString(), ...row });
      localStorage.setItem("demo_votes", JSON.stringify(all));
      return;
    }
    const r = await fetch(CONFIG.SUPABASE_URL + "/rest/v1/votes", {
      method: "POST", headers: { ...hdr(), Prefer: "return=minimal" }, body: JSON.stringify(row),
    });
    if (!r.ok) throw new Error(await r.text());
  },
  async list() {
    if (demo) return JSON.parse(localStorage.getItem("demo_votes") || "[]");
    const r = await fetch(CONFIG.SUPABASE_URL + "/rest/v1/votes?select=*&order=ts.desc&limit=5000", { headers: hdr() });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
};

// Textausgabe nie als HTML: immer textContent nutzen
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  kids.flat().forEach(c => e.append(c));
  return e;
};
const deviceId = () => {
  let d = localStorage.getItem("dev"); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem("dev", d); }
  return d;
};

// Sanfter Schneefall (Deko)
document.addEventListener("DOMContentLoaded", () => {
  const w = el("div", { id: "snow" });
  for (let i = 0; i < 22; i++) w.append(el("span", { style: `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 14}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:-${Math.random() * 15}s` }, "❄"));
  document.body.prepend(w);
});
