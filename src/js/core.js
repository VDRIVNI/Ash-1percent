/* core: storage, defaults, helpers */
const KEY = "ash1p.v1";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let _idn = 0;
const uid = p => p + Date.now().toString(36) + (_idn++).toString(36) + Math.random().toString(36).slice(2, 5);

const LAYOUTS = {
  bubble: { name: "Bubble Pop", theme: "#FFE3F1" },
  focus: { name: "Focus Mode", theme: "#4A1C33" },
  journal: { name: "Journal", theme: "#F4EEE3" }
};

function ex(n, m) { return { id: uid("e"), n, m }; }
function defaults() {
  return {
    v: 1,
    cfg: { layout: "bubble", autoRest: true, restSec: 90, sound: true },
    plan: {
      warmup: [ex("Warm-up", "5 min")],
      abs: { rounds: 3, ex: [ex("Tuck-ins", "10 reps")] },
      cardio: [ex("StairMaster", "20 min")],
      workouts: [
        { id: "w1", name: "Glutes & Quads", ex: [ex("Hip thrusts", "4 × 12"), ex("Bulgarian split squats", "4 × 8"), ex("Leg extension", "4 × 12"), ex("Goblet squats", "3 × 12")] },
        { id: "w2", name: "Back & Biceps", ex: [ex("Lat pulldowns", "4 × 12"), ex("Assisted pull-ups", "3 × 10"), ex("Close grip rows", "3 × 8"), ex("Bicep curls", "3 × 8"), ex("Hammer curls", "3 × 8")] },
        { id: "w3", name: "Glutes & Hammies", ex: [ex("Hip thrusts", "4 × 12"), ex("RDLs", "4 × 12"), ex("Leg curls", "3 × 8"), ex("Kickbacks", "3 × 12"), ex("Step ups", "3 × 12")] },
        { id: "w4", name: "Shoulders & Triceps", ex: [ex("Shoulder press", "3 × 8"), ex("Tricep pulls", "3 × 12"), ex("Upright rows", "3 × 12"), ex("Lateral raises", "3 × 12")] }
      ]
    },
    hiit: [
      { id: "h1", name: "Sprints", work: 30, rest: 30, rounds: 10 },
      { id: "h2", name: "Tabata", work: 20, rest: 10, rounds: 8 },
      { id: "h3", name: "StairMaster", work: 60, rest: 30, rounds: 6 }
    ],
    hiitCur: { work: 30, rest: 30, rounds: 10, name: "Sprints" },
    days: {}
  };
}

let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.plan) S = defaults();
  const d = defaults();
  S.cfg = Object.assign(d.cfg, S.cfg || {});
  S.hiit = S.hiit || d.hiit; S.hiitCur = S.hiitCur || d.hiitCur; S.days = S.days || {};
}
let _saveT;
function save(now) {
  clearTimeout(_saveT);
  const w = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Couldn’t save — storage full?"); } };
  now ? w() : (_saveT = setTimeout(w, 120));
}
window.addEventListener("pagehide", () => save(true));

/* dates */
const pad = n => String(n).padStart(2, "0");
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function fromKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }

/* today helpers */
const today = () => S.days[dkey()];
function workoutById(id) { return S.plan.workouts.find(w => w.id === id); }
function dayWorkoutName(day) {
  if (!day) return "";
  if (day.w === "custom") return day.cname || "My workout";
  const w = workoutById(day.w); return w ? w.name : "Workout";
}
/* sections for a day: [{key,title,items,tag,note}] */
function sections(day) {
  const P = S.plan, out = [];
  if (P.warmup.length) out.push({ key: "warmup", title: "Warm-up", tag: "WARM-UP", items: P.warmup });
  if (P.abs.ex.length) out.push({ key: "abs", title: "Ab circuit", tag: "ABS", items: P.abs.ex, note: P.abs.rounds > 1 ? `${P.abs.rounds} rounds` : "" });
  const w = day.w === "custom" ? null : workoutById(day.w);
  out.push({ key: "main", title: dayWorkoutName(day), tag: "MAIN", main: true, items: [...(w ? w.ex : []), ...(day.extra || [])] });
  if (P.cardio.length) out.push({ key: "cardio", title: "Cardio", tag: "CARDIO", items: P.cardio });
  return out;
}
function allItems(day) { return sections(day).flatMap(s => s.items.map(it => ({ it, sec: s }))); }
function stat(day) {
  const a = allItems(day); let d = 0, s = 0;
  a.forEach(({ it }) => { const v = day.st[it.id]; if (v === "d") d++; else if (v === "s") s++; });
  return { total: a.length, done: d, skip: s, left: a.length - d - s };
}
function setsOf(it, sec) {
  if (sec && sec.key === "abs") return Math.max(1, S.plan.abs.rounds | 0);
  const m = /^\s*(\d+)\s*[x×*]/i.exec(it.m || ""); return m ? Math.min(12, +m[1]) : 0;
}
function shownM(it, sec) {
  if (sec && sec.key === "abs" && S.plan.abs.rounds > 1) {
    const r = /^(\d+)\s*reps?$/i.exec(it.m || ""); if (r) return `${S.plan.abs.rounds} × ${r[1]}`;
  }
  return it.m || "";
}

/* toast */
let _tt;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove("on"), 2200); }

/* icons */
const IC = {
  cog: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  chk: (s = 12, c = "#fff") => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  sw: (s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M10 2.5h4M18.5 6.5l1.5-1.5"/></svg>`,
  play: (s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pause: (s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>`,
  skip: (s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5.5v13l9-6.5z"/><rect x="16" y="5.5" width="3" height="13" rx="1"/></svg>`,
  redo: (s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/></svg>`
};
