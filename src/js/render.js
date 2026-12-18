/* render: start screen + workout screen for each layout */
const TILE_COL = ["#FF5FA2", "#9D7BFF", "#FF9A5C", "#3CC9C0", "#F5B82E", "#5BA8FF"];

function applyLayout() {
  const L = S.cfg.layout;
  document.body.className = "lay-" + L;
  const m = $('meta[name="theme-color"]'); if (m) m.content = LAYOUTS[L].theme;
  const fx = $("#bgfx");
  fx.innerHTML = L === "bubble"
    ? '<div class="blob" style="width:240px;height:240px;background:#FFB3D6;left:-70px;top:-50px;opacity:.6"></div><div class="blob" style="width:220px;height:220px;background:#B9E8FF;right:-80px;bottom:60px;opacity:.6"></div>'
    : L === "focus" ? '<div class="blob" style="width:380px;height:380px;background:#FF5A36;left:10%;top:22%;opacity:.4;filter:blur(90px)"></div>' : "";
}

function hdr() {
  const n = new Date(), L = S.cfg.layout;
  const d = L === "bubble" ? `${DAYS[n.getDay()].slice(0, 3)} · ${MON[n.getMonth()].slice(0, 3)} ${n.getDate()}`
    : L === "focus" ? `${MON[n.getMonth()].slice(0, 3).toUpperCase()} ${n.getDate()}` : `${MON[n.getMonth()]} ${n.getDate()}`;
  const day = DAYS[n.getDay()] + (L === "bubble" ? "!" : "");
  const left = L === "journal" ? `<div style="display:flex;flex-direction:column"><div class="day">${day}</div><div class="d">${d}</div></div>` : `<div><div class="d">${d}</div><div class="day">${day}</div></div>`;
  return { left, cog: `<button class="cog" data-a="settings" aria-label="Settings">${IC.cog}</button>` };
}

function render() {
  const app = $("#app"), day = today();
  if (!day) { app.innerHTML = startHTML(); updTimerBtn(); return; }
  const L = S.cfg.layout;
  app.innerHTML = L === "focus" ? focusHTML(day) : L === "journal" ? journalHTML(day) : bubbleHTML(day);
  bindSwipes(app);
  updTimerBtn();
}

/* ---------- start ---------- */
function startHTML() {
  const h = hdr(), L = S.cfg.layout;
  const q = L === "journal" ? "What are we training today?" : L === "focus" ? "What are we<br>training today?" : "What are we training today?";
  const sub = L === "journal" ? "Choose one to begin." : L === "focus" ? "Pick one to start" : "Tap a workout to start";
  const roman = ["i.", "ii.", "iii.", "iv.", "v.", "vi.", "vii.", "viii."];
  const tiles = S.plan.workouts.map((w, i) => `<button class="tile" data-a="pick" data-id="${w.id}" style="animation-delay:${.08 * i}s">
    <i style="background:${TILE_COL[i % TILE_COL.length]}">${L === "journal" ? (roman[i] || i + 1 + ".") : i + 1}</i>
    <div><b>${esc(w.name)}</b><span>${L === "focus" ? `0${i + 1} · ` : ""}${w.ex.length} exercises${L === "journal" ? " →" : ""}</span></div><em>→</em></button>`).join("");
  return `<div class="hdr">${h.left}${h.cog}</div>
  <div class="ask"><h2>${q}</h2><p>${sub}</p></div>
  <div class="tiles">${tiles || '<div class="empty">No workouts yet — add one in settings ⚙︎</div>'}</div>
  <button class="own" data-a="own">＋ Build my own today</button>`;
}

/* ---------- shared bits ---------- */
function itClass(day, it) { const v = day.st[it.id]; return v === "d" ? " d" : v === "s" ? " s" : ""; }
function wtTxt(day, it) { const w = (day.wt || {})[it.id]; return w ? `<span class="wt">${esc(w)}</span>` : ""; }
function unders() { return `<div class="ul r">${IC.chk(18)}&nbsp;DONE</div><div class="ul l">SKIP</div>`; }
function switcher(day) {
  const ws = S.plan.workouts.map(w => `<button class="${day.w === w.id ? "on" : ""}" data-a="switch" data-id="${w.id}">${esc(w.name)}</button>`);
  if (day.w === "custom") ws.unshift(`<button class="on">${esc(dayWorkoutName(day))}</button>`);
  return `<div class="wsw">${ws.join("")}</div>`;
}
function celebrateHTML(day) {
  const s = stat(day); if (s.left || !s.done) return "";
  const L = S.cfg.layout;
  const t = L === "journal" ? "All done for today." : L === "focus" ? "DONE FOR TODAY" : "Done for today! 🎉";
  return `<div class="celebrate"><b class="num">${t}</b>Nice work, Ash. That’s your 1%.</div>`;
}

/* ---------- BUBBLE ---------- */
function bubbleHTML(day) {
  const h = hdr(), s = stat(day), pct = s.total ? (s.done + s.skip) / s.total : 0;
  const ring = `<div class="ring" style="background:conic-gradient(var(--ac) 0 ${pct * 100}%,#fff ${pct * 100}% 100%)"><div>${s.done}/${s.total}<small>done</small></div></div>`;
  let body = "";
  for (const sec of sections(day)) {
    const items = sec.items.map((it, i) => {
      const wide = sec.items.length % 2 === 1 && i === sec.items.length - 1 ? " wide" : "";
      return `<div class="sw it${itClass(day, it)}${wide}" data-id="${it.id}">${unders()}<div class="face"><b>${esc(it.n)}</b><span class="m">${esc(shownM(it, sec))}${wtTxt(day, it)}</span><div class="ck">${day.st[it.id] === "d" ? IC.chk() : ""}</div></div></div>`;
    }).join("");
    const cnt = sec.items.filter(it => day.st[it.id]).length;
    const icon = sec.key === "main" ? "💪 " : sec.key === "cardio" ? "🏃 " : sec.key === "abs" ? "🔥 " : "✨ ";
    body += `<div class="sec"><div class="sh"><span>${icon}${esc(sec.title)}${sec.note ? " · " + sec.note : ""}</span><span>${cnt} / ${sec.items.length}</span></div>
      <div class="grid">${items || ""}${sec.main ? `<button class="add wide" data-a="add">＋ Add workout</button>` : ""}</div>${sec.main && day.w === "custom" && (day.extra || []).length ? `<button class="sbtn" data-a="savecustom">Save as a workout</button>` : ""}</div>`;
  }
  return `<div class="hdr">${h.left}<div style="display:flex;gap:10px;align-items:center">${ring}${h.cog}</div></div>${switcher(day)}${celebrateHTML(day)}${body}`;
}

/* ---------- FOCUS ---------- */
function focusHTML(day) {
  const h = hdr(), all = allItems(day), s = stat(day);
  const pending = all.filter(x => !day.st[x.it.id]);
  const finished = all.filter(x => day.st[x.it.id]);
  const nm = dayWorkoutName(day);
  let hero;
  if (pending.length) {
    const { it, sec } = pending[0];
    const idx = all.findIndex(x => x.it.id === it.id) + 1;
    const m = shownM(it, sec);
    hero = `<div class="sw it hero" data-id="${it.id}">${unders()}<div class="face"><div class="k">Up next · ${esc(sec.key === "main" ? nm : sec.title)}</div>
      <div class="n">${esc(it.n)}</div><div class="mm">${esc(m)}${wtTxt(day, it)}</div>
      <div class="hint"><span>← SKIP</span><span>${idx} OF ${all.length}</span><span>DONE →</span></div></div></div>`;
  } else {
    hero = `<div class="hero alldone"><div class="face"><div class="k">${esc(nm)}</div><div class="n">All done</div><div class="mm">${s.done}/${s.total}</div><div class="hint"><span>Nice work, Ash.</span><span></span><span>That’s your 1%.</span></div></div></div>`;
  }
  const row = ({ it, sec }) => `<div class="sw it${itClass(day, it)}" data-id="${it.id}">${unders()}<div class="face"><span class="t">${sec.tag}</span><span>${esc(it.n)}${wtTxt(day, it)}</span><span class="m">${esc(shownM(it, sec))}</span></div></div>`;
  const rest = pending.slice(1).map(row).join("");
  const showDone = !!window._focusShowDone;
  return `<div class="hdr">${h.left}${h.cog}</div>${switcher(day)}${hero}
   <div class="mini"><span>${pending.length > 1 ? "STILL TO GO" : pending.length ? "LAST ONE" : "TODAY"}</span>${finished.length ? `<button class="pill" data-a="toggledone">${showDone ? "Hide" : "✓ " + finished.length + " done"}</button>` : ""}</div>
   <div class="list">${rest}${showDone ? finished.map(row).join("") : ""}</div>
   <button class="add" data-a="add" style="width:calc(100% - 36px)">＋ Add workout</button>
   ${day.w === "custom" && (day.extra || []).length ? `<div style="margin:0 18px"><button class="sbtn" data-a="savecustom">Save as a workout</button></div>` : ""}`;
}

/* ---------- JOURNAL ---------- */
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen"];
function journalHTML(day) {
  const h = hdr(), s = stat(day);
  const w = n => WORDS[n] || n;
  const prog = s.left === 0 && s.done ? "All done — that’s your 1% for today." : s.done === 0 ? "Fresh page. Let’s begin." : `${w(s.done)} of ${w(s.total).toLowerCase()} done — keep going.`;
  let body = "";
  for (const sec of sections(day)) {
    const cnt = sec.items.filter(it => day.st[it.id]).length;
    body += `<div class="sec"><div class="sh"><span>${esc(sec.title).toUpperCase()}${sec.note ? " · " + sec.note.toUpperCase() : ""}</span><span>${cnt} of ${sec.items.length}</span></div>` +
      sec.items.map(it => `<div class="sw it${itClass(day, it)}" data-id="${it.id}">${unders()}<div class="face"><div class="ck">${day.st[it.id] === "d" ? IC.chk(10) : ""}</div><b>${esc(it.n)}${wtTxt(day, it)}</b><span class="m">${esc(shownM(it, sec))}</span></div></div>`).join("") +
      (sec.main ? `<button class="add" data-a="add">+ Add workout</button>${day.w === "custom" && (day.extra || []).length ? `<button class="sbtn" data-a="savecustom">Save as a workout</button>` : ""}` : "") + `</div>`;
  }
  return `<div class="hdr">${h.left}${h.cog}</div>${switcher(day)}<div class="prog">${prog}</div>${celebrateHTML(day)}${body}`;
}
