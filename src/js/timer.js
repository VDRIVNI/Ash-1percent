/* timers: side button, rest timer, HIIT (full screen) */
const TKEY = "ash1p.timer";
let T = { rest: null, hiit: null };
try { T = Object.assign(T, JSON.parse(localStorage.getItem(TKEY)) || {}); } catch (_) {}
const saveT = () => { try { localStorage.setItem(TKEY, JSON.stringify(T)); } catch (_) {} };
const now = () => Date.now();
const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

/* ---------- sound ---------- */
let AC;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }
  if (AC && AC.state === "suspended") AC.resume();
  return AC;
}
document.addEventListener("pointerdown", audio, { once: true });
function beep(f = 880, d = .15, delay = 0) {
  if (!S.cfg.sound) return; const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(a.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.start(t); o.stop(t + d + .05);
}
const tick3 = () => beep(660, .12), goTone = () => { beep(990, .35); }, endTone = () => { beep(880, .2); beep(1175, .2, .22); beep(1568, .4, .44); };

/* ---------- wake lock ---------- */
let WL = null;
async function wake(on) {
  try {
    if (on && !WL && navigator.wakeLock) { WL = await navigator.wakeLock.request("screen"); WL.addEventListener("release", () => { WL = null; }); }
    if (!on && WL) { await WL.release(); WL = null; }
  } catch (_) { WL = null; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && T.hiit && !T.hiit.paused && T.hiit.phase !== "done") wake(true); });

/* ---------- rest timer ---------- */
function restLeft() { const r = T.rest; if (!r) return 0; return r.paused ? r.left : (r.end - now()) / 1000; }
function startRest(sec, auto) {
  T.rest = { dur: sec, end: now() + sec * 1000, paused: false, left: sec, last: null }; saveT(); loop();
  if (auto) { toast(`Rest ${fmt(sec)} — timer started`); const b = $("#tbtn"); b.classList.remove("ping"); void b.offsetWidth; b.classList.add("ping"); }
  refreshPanel();
}
function restToggle() {
  const r = T.rest; if (!r) return startRest(S.cfg.restSec);
  if (r.paused) { r.end = now() + r.left * 1000; r.paused = false; } else { r.left = restLeft(); r.paused = true; }
  saveT(); loop(); refreshPanel();
}
function restAdd(d) {
  const r = T.rest; if (!r) return startRest(Math.max(5, S.cfg.restSec + d));
  if (r.paused) r.left = Math.max(1, r.left + d); else r.end = Math.max(now() + 1000, r.end + d * 1000);
  r.dur = Math.max(r.dur, restLeft()); saveT(); refreshPanel();
}
function restStop() { T.rest = null; saveT(); refreshPanel(); updTimerBtn(); }

/* ---------- HIIT ---------- */
function hcfg() { return T.hiit ? T.hiit.cfg : S.hiitCur; }
function phaseLen(h, ph) { return ph === "prep" ? 3 : ph === "work" ? h.cfg.work : h.cfg.rest; }
function hLeft() { const h = T.hiit; if (!h) return 0; return h.paused ? h.left : (h.end - now()) / 1000; }
function startHiit() {
  audio();
  T.hiit = { cfg: Object.assign({}, S.hiitCur), phase: "prep", round: 1, end: now() + 3000, paused: false, left: 3, last: null };
  saveT(); closeAll(); showHiit(); loop(); wake(true);
}
function nextPhase(h, silent) {
  if (h.phase === "prep") { h.phase = "work"; }
  else if (h.phase === "work") {
    if (h.round >= h.cfg.rounds) { h.phase = "done"; h.paused = true; h.left = 0; if (!silent) endTone(); wake(false); saveT(); return; }
    if (h.cfg.rest > 0) h.phase = "rest"; else { h.round++; }
  } else if (h.phase === "rest") { h.phase = "work"; h.round++; }
  const len = phaseLen(h, h.phase);
  h.left = len; h.end = now() + len * 1000; h.last = null;
  if (!silent) goTone();
  saveT();
}
function hiitToggle() {
  const h = T.hiit; if (!h || h.phase === "done") return;
  if (h.paused) { h.end = now() + h.left * 1000; h.paused = false; wake(true); } else { h.left = hLeft(); h.paused = true; }
  saveT(); loop(); paintHiit();
}
function hiitRestartPhase() { const h = T.hiit; if (!h) return; if (h.phase === "done") return startHiit(); const len = phaseLen(h, h.phase); h.left = len; h.end = now() + len * 1000; saveT(); paintHiit(); }
function hiitSkip() { const h = T.hiit; if (!h || h.phase === "done") return; const p = h.paused; nextPhase(h, true); if (p && h.phase !== "done") { h.paused = true; h.left = phaseLen(h, h.phase); } saveT(); paintHiit(); }
function hiitClose() { T.hiit = null; saveT(); wake(false); const el = $("#hiit"); el.hidden = true; el.innerHTML = ""; updTimerBtn(); }

/* ---------- loop ---------- */
let LT = null;
function loop() {
  if (LT) return;
  LT = setInterval(() => {
    let active = false;
    const r = T.rest;
    if (r && !r.paused) {
      active = true; const l = restLeft(), sec = Math.ceil(l);
      if (sec <= 3 && sec > 0 && r.last !== sec) { r.last = sec; tick3(); }
      if (l <= 0) { T.rest = null; saveT(); endTone(); toast("Rest’s up — let’s go!"); }
    }
    const h = T.hiit;
    if (h && !h.paused && h.phase !== "done") {
      active = true; let l = hLeft(), guard = 0;
      while (l <= 0 && h.phase !== "done" && guard++ < 50) { nextPhase(h, guard > 1); l = hLeft(); }
      const sec = Math.ceil(l);
      if (sec <= 3 && sec > 0 && h.last !== sec && h.phase !== "done") { h.last = sec; tick3(); }
      paintHiit();
    }
    updTimerBtn(); refreshPanel(true);
    if (!active) { clearInterval(LT); LT = null; }
  }, 200);
}

/* ---------- side button ---------- */
function updTimerBtn() {
  const b = $("#tbtn"); if (!b) return;
  const h = T.hiit, r = T.rest;
  if (h && h.phase !== "done") { b.className = ""; b.innerHTML = `${IC.sw(20)}<span>${h.phase === "work" ? "W" : h.phase === "prep" ? "GO" : "R"} ${fmt(hLeft())}</span>`; }
  else if (r) { b.className = ""; b.innerHTML = `${IC.sw(20)}<span>${fmt(restLeft())}</span>`; }
  else if (!b.classList.contains("idle")) { b.className = "idle"; b.innerHTML = IC.sw(26); }
}
$("#tbtn") && $("#tbtn").addEventListener("click", () => { if (T.hiit) { showHiit(); return; } openPanel(); });

/* ---------- panel (sheet) ---------- */
let PMODE = "timer", panelOpen = false;
function ringSVG(frac) {
  const R = 96, C = 2 * Math.PI * R;
  return `<svg width="220" height="220" viewBox="0 0 224 224"><circle cx="112" cy="112" r="${R}" stroke="var(--line)" stroke-width="14" fill="none"/>
  <circle id="rg" cx="112" cy="112" r="${R}" stroke="var(--ac)" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}"/></svg>`;
}
function nextUp() {
  const d = today(); if (!d) return "";
  const p = allItems(d).find(x => !d.st[x.it.id]); return p ? p.it.n : "";
}
function panelHTML() {
  if (PMODE === "timer") {
    const r = T.rest, l = r ? restLeft() : S.cfg.restSec, dur = r ? r.dur : S.cfg.restSec;
    const nx = nextUp();
    return `<div class="ringw">${ringSVG(r ? l / dur : 1)}<div class="in"><div class="k">REST</div><div class="t" id="rt">${fmt(l)}</div><div class="s">of ${fmt(dur)}</div></div></div>
     ${nx ? `<div class="nxt">Next: <span>${esc(nx)}</span></div>` : ""}
     <div class="chips" style="justify-content:center;margin-top:14px">${[30, 60, 90, 120].map(s => `<button class="chip${dur === s ? " on" : ""}" data-r="${s}">${s < 120 ? s + "s" : "2 min"}</button>`).join("")}<button class="chip" data-r="custom">＋</button></div>
     <div class="tctl"><button class="tsm" data-t="m15">−15</button><button class="tbig" data-t="tog">${r && !r.paused ? IC.pause(32) : IC.play(32)}</button><button class="tsm" data-t="p15">+15</button></div>
     ${r ? `<button class="sbtn" data-t="stop" style="max-width:220px;margin:14px auto 0">Stop</button>` : ""}
     <p class="note" style="text-align:center">${S.cfg.autoRest ? `Starts on its own when you tap a set done (${fmt(S.cfg.restSec)}).` : "Auto rest is off — turn it on in settings."}</p>`;
  }
  const c = S.hiitCur;
  const pm = k => `<div class="pm"><button data-h="${k}-">−</button><button data-h="${k}+">+</button></div>`;
  return `<div class="hset" style="margin-top:6px"><div><b>${c.work}s</b><span>WORK</span>${pm("work")}</div><div><b style="color:var(--ac2)">${c.rest}s</b><span>REST</span>${pm("rest")}</div><div><b>${c.rounds}</b><span>ROUNDS</span>${pm("rounds")}</div></div>
   <p class="note" style="text-align:center">Total ${fmt(c.work * c.rounds + c.rest * (c.rounds - 1))}</p>
   <div class="lab">Presets</div><div class="chips">${S.hiit.map(p => `<button class="chip${p.work === c.work && p.rest === c.rest && p.rounds === c.rounds ? " on" : ""}" data-p="${p.id}">${esc(p.name)} ${p.work}/${p.rest} ×${p.rounds}</button>`).join("")}<button class="chip" data-h="savep">＋ Save</button></div>
   <button class="pbtn" data-h="start" style="margin-top:22px;min-height:60px;font-size:18px">${IC.play(22)} Start HIIT</button>
   <p class="note" style="text-align:center">Goes full screen so you can see it from across the room. Turn your phone sideways for bigger numbers.</p>`;
}
function panelHead() { return `<div class="ttog"><button class="${PMODE === "timer" ? "on" : ""}" data-m="timer">Timer</button><button class="${PMODE === "hiit" ? "on" : ""}" data-m="hiit">HIIT</button></div><div style="flex:1"></div>`; }
function openPanel() {
  panelOpen = true;
  const w = openSheet("", panelHTML(), { head: panelHead(), onClose: () => { panelOpen = false; }, mount: b => bindPanel(b) });
  $(".shd", w).addEventListener("click", e => { const m = e.target.closest("[data-m]"); if (!m) return; PMODE = m.dataset.m; $$("[data-m]", w).forEach(x => x.classList.toggle("on", x.dataset.m === PMODE)); refreshPanel(); });
}
function refreshPanel(light) {
  if (!panelOpen) return;
  if (light && PMODE === "timer") {
    const t = $("#rt"); if (!t) return; const r = T.rest; if (!r) { if (t.dataset.live) refreshTop("", panelHTML()); return; }
    t.dataset.live = 1; t.textContent = fmt(restLeft());
    const C = 2 * Math.PI * 96, g = $("#rg"); if (g) g.setAttribute("stroke-dasharray", `${(C * Math.max(0, restLeft()) / r.dur).toFixed(1)} ${C.toFixed(1)}`);
    return;
  }
  if (light) return;
  refreshTop("", panelHTML());
}
function bindPanel(b) {
  b.onclick = e => {
    const rr = e.target.closest("[data-r]");
    if (rr) { let s = rr.dataset.r; if (s === "custom") { const v = prompt("Rest time in seconds", S.cfg.restSec); if (!v || isNaN(+v)) return; s = +v; } startRest(+s); return; }
    const t = e.target.closest("[data-t]");
    if (t) { const k = t.dataset.t; if (k === "tog") restToggle(); else if (k === "m15") restAdd(-15); else if (k === "p15") restAdd(15); else restStop(); return; }
    const p = e.target.closest("[data-p]");
    if (p) { const pr = S.hiit.find(x => x.id === p.dataset.p); S.hiitCur = { work: pr.work, rest: pr.rest, rounds: pr.rounds, name: pr.name }; save(); refreshPanel(); return; }
    const h = e.target.closest("[data-h]");
    if (h) {
      const k = h.dataset.h, c = S.hiitCur;
      if (k === "start") return startHiit();
      if (k === "savep") { const n = prompt("Name this preset", ""); if (!n) return; S.hiit.push({ id: uid("h"), name: n.trim(), work: c.work, rest: c.rest, rounds: c.rounds }); S.hiitCur.name = n.trim(); save(); refreshPanel(); return; }
      const [f, op] = [k.slice(0, -1), k.slice(-1)], step = f === "rounds" ? 1 : 5, min = f === "rest" ? 0 : f === "rounds" ? 1 : 5;
      c[f] = Math.max(min, Math.min(f === "rounds" ? 50 : 600, c[f] + (op === "+" ? step : -step)));
      c.name = "Custom"; save(); refreshPanel();
    }
  };
}

/* ---------- full screen HIIT ---------- */
function showHiit() {
  const el = $("#hiit"); el.hidden = false;
  el.innerHTML = `<div class="htop"><span id="hn"></span><button class="hx" data-hh="x">✕</button></div>
   <div class="hmid"><div class="ph" id="hph"></div><div class="big" id="hbig"></div><div class="rd" id="hrd"></div><div class="bar" id="hbar"></div><div class="nx" id="hnx"></div></div>
   <div class="hbot"><div class="lock">🔆 Screen stays on</div><div class="hctl"><button class="hs" data-hh="re">${IC.redo()}</button><button class="hb2" data-hh="tog" id="htog"></button><button class="hs" data-hh="sk">${IC.skip()}</button></div></div>`;
  el.onclick = e => {
    const b = e.target.closest("[data-hh]"); if (!b) return;
    const k = b.dataset.hh;
    if (k === "x") { if (T.hiit && T.hiit.phase !== "done" && !confirm("Stop this HIIT?")) return; hiitClose(); }
    else if (k === "tog") { if (T.hiit && T.hiit.phase === "done") hiitClose(); else hiitToggle(); }
    else if (k === "re") hiitRestartPhase(); else if (k === "sk") hiitSkip();
  };
  paintHiit();
}
function paintHiit() {
  const h = T.hiit, el = $("#hiit"); if (!h || el.hidden) return;
  const L = S.cfg.layout, cap = s => L === "journal" ? s[0] + s.slice(1).toLowerCase() : s;
  el.className = h.phase;
  $("#hn").textContent = `HIIT · ${h.cfg.name || "Custom"} ${h.cfg.work}/${h.cfg.rest}`;
  $("#hph").textContent = cap(h.phase === "prep" ? "GET READY" : h.phase === "done" ? "DONE!" : h.phase === "work" ? "WORK" : "REST");
  $("#hbig").textContent = h.phase === "done" ? "🎉" : fmt(hLeft());
  $("#hrd").innerHTML = h.phase === "done" ? `${h.cfg.rounds} rounds <span>finished</span>` : `Round ${h.round} <span>of ${h.cfg.rounds}</span>`;
  const n = h.cfg.rounds, curDone = h.phase === "rest" ? h.round : h.round - 1;
  $("#hbar").innerHTML = n <= 30 ? Array.from({ length: n }, (_, i) => `<i class="${i < curDone || h.phase === "done" ? "on" : i === curDone ? "cur" : ""}"></i>`).join("") : "";
  $("#hnx").textContent = h.phase === "done" ? "Nice work, Ash." : h.phase === "prep" ? `Work ${h.cfg.work}s first` : h.phase === "work" ? (h.round >= n ? "Last round — finish strong!" : `Rest ${h.cfg.rest}s next`) : `Round ${h.round + 1} · Work ${h.cfg.work}s next`;
  $("#htog").innerHTML = h.phase === "done" ? IC.chk(30, "currentColor") : h.paused ? IC.play(32) : IC.pause(30);
}
