/* sheet manager + item / add sheets + app actions */
const stack = [];
function openSheet(title, html, opt = {}) {
  const wrap = document.createElement("div");
  wrap.className = "sh-wrap";
  wrap.innerHTML = `<div class="scrim"></div><div class="sheet${opt.tall ? " tall" : ""}"><div class="sgrab"></div>
   <div class="shd">${stack.length && opt.back !== false ? `<button class="bk" data-x="back">‹</button>` : ""}${opt.head || `<h3>${title}</h3>`}<button class="xb" data-x="close">✕</button></div>
   <div class="sbody">${html}</div></div>`;
  $("#sheets").appendChild(wrap);
  const rec = { wrap, opt };
  stack.push(rec);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("open")));
  $(".scrim", wrap).onclick = () => closeAll();
  wrap.addEventListener("click", e => {
    const x = e.target.closest("[data-x]"); if (!x) return;
    if (x.dataset.x === "close") closeAll(); else closeTop();
  });
  // drag-down to close
  const sh = $(".sheet", wrap), grab = $(".sgrab", wrap), hd = $(".shd", wrap);
  let y0 = null, dy = 0;
  [grab, hd].forEach(h => {
    h.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = "none"; }, { passive: true });
    h.addEventListener("touchmove", e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
    h.addEventListener("touchend", () => { sh.style.transition = ""; sh.style.transform = ""; if (dy > 110) closeTop(); y0 = null; });
  });
  if (opt.mount) opt.mount($(".sbody", wrap), wrap);
  return wrap;
}
function closeTop() {
  const r = stack.pop(); if (!r) return;
  r.wrap.classList.remove("open");
  if (r.opt.onClose) r.opt.onClose();
  setTimeout(() => r.wrap.remove(), 330);
}
function closeAll() { while (stack.length) closeTop(); }
function refreshTop(title, html) {
  const r = stack[stack.length - 1]; if (!r) return;
  const b = $(".sbody", r.wrap); const st = b.scrollTop;
  b.innerHTML = html; b.scrollTop = st;
  if (r.opt.mount) r.opt.mount(b, r.wrap);
}

/* ---------- item sheet ---------- */
function openItem(id) {
  const day = today(); if (!day) return;
  const f = allItems(day).find(x => x.it.id === id); if (!f) return;
  const { it, sec } = f;
  const html = () => {
    const n = setsOf(it, sec), done = (day.sets || {})[id] || 0, st = day.st[id];
    const sets = n ? `<div class="lab" style="text-align:center">${sec.key === "abs" ? "Rounds" : "Sets"} — tap as you go</div><div class="sets">${Array.from({ length: n }, (_, i) => `<button class="set${i < done ? " on" : ""}" data-set="${i + 1}">${i < done ? IC.chk(18) : i + 1}</button>`).join("")}</div>` : "";
    const isExtra = (day.extra || []).some(e => e.id === id);
    return `<div class="bigname">${esc(it.n)}</div><div class="bigm">${esc(shownM(it, sec))}</div>${sets}
     ${sec.key === "main" ? `<div class="lab">Weight used (optional)</div><input class="fld" id="wt" inputmode="decimal" placeholder="e.g. 95 lb" value="${esc((day.wt || {})[id] || "")}">` : ""}
     <div class="two" style="margin-top:6px"><button class="pbtn" data-i="d">${st === "d" ? "✓ Done" : "Mark done"}</button><button class="sbtn" style="margin-top:12px;min-height:52px" data-i="s">${st === "s" ? "Skipped" : "Skip"}</button></div>
     ${st ? `<button class="sbtn" data-i="reset">Reset</button>` : ""}
     ${isExtra ? `<button class="sbtn" data-i="rm" style="color:#E0466B">Remove from today</button>` : ""}
     <p class="note">Tip: swipe right on any exercise to finish it, swipe left to skip.</p>`;
  };
  openSheet("", html(), {
    head: `<h3>${esc(sec.key === "main" ? dayWorkoutName(day) : sec.title)}</h3>`,
    onClose: () => { const w = $("#wt"); if (w) saveWt(); },
    mount: b => {
      const w = $("#wt", b); if (w) w.addEventListener("change", saveWt);
      b.onclick = e => {
        const s = e.target.closest("[data-set]");
        if (s) {
          const k = +s.dataset.set, n = setsOf(it, sec); day.sets = day.sets || {};
          const cur = day.sets[id] || 0; day.sets[id] = k <= cur ? k - 1 : k;
          if (day.sets[id] >= n) day.st[id] = "d"; else if (day.st[id] === "d") delete day.st[id];
          save(); render(); refreshTop("", html());
          if (day.sets[id] > cur && day.sets[id] < n && S.cfg.autoRest && sec.key === "main") startRest(S.cfg.restSec, true);
          if (day.sets[id] >= n) { setTimeout(closeAll, 350); }
          return;
        }
        const a = e.target.closest("[data-i]"); if (!a) return;
        const v = a.dataset.i;
        if (v === "rm") { day.extra = day.extra.filter(x => x.id !== id); delete day.st[id]; save(); render(); closeAll(); return; }
        if (v === "reset") { delete day.st[id]; if (day.sets) delete day.sets[id]; save(); render(); refreshTop("", html()); return; }
        saveWt();
        setStatus(id, day.st[id] === v ? null : v);
        closeAll();
      };
    }
  });
  function saveWt() {
    const w = $("#wt"); if (!w) return;
    day.wt = day.wt || {}; const v = w.value.trim();
    if (v && /^\d+(\.\d+)?$/.test(v)) w.value = v + " lb";
    if (w.value.trim()) day.wt[id] = w.value.trim(); else delete day.wt[id];
    save(); render();
  }
}

/* ---------- add exercise to today ---------- */
function openAdd() {
  const day = today(); if (!day) return;
  const canPlan = day.w !== "custom";
  openSheet("Add workout", `<div class="lab">Exercise</div><input class="fld" id="an" placeholder="e.g. Cable kickbacks" autocomplete="off">
    <div class="lab">Sets × reps, time or distance</div><input class="fld" id="am" placeholder="e.g. 3 × 12" autocomplete="off">
    <div class="chips" style="margin-top:10px">${["3 × 10", "3 × 12", "4 × 8", "4 × 12", "10 min", "20 min"].map(c => `<button class="chip" data-c="${c}">${c}</button>`).join("")}</div>
    ${canPlan ? `<button class="row" id="keep" style="padding:14px 2px;margin-top:8px">Also add to ${esc(dayWorkoutName(day))} for next time<span class="tog"></span></button>` : ""}
    <button class="pbtn" id="ago">Add</button>`, {
    mount: b => {
      setTimeout(() => $("#an", b).focus(), 350);
      b.onclick = e => {
        const c = e.target.closest("[data-c]"); if (c) { $("#am", b).value = c.dataset.c; return; }
        if (e.target.closest("#keep")) { $(".tog", b).classList.toggle("on"); return; }
        if (e.target.closest("#ago")) {
          const n = $("#an", b).value.trim(); if (!n) { $("#an", b).focus(); return; }
          const item = ex(n, $("#am", b).value.trim());
          const keep = $(".tog", b) && $(".tog", b).classList.contains("on");
          if (keep) workoutById(day.w).ex.push(item); else (day.extra = day.extra || []).push(item);
          save(); render(); closeAll(); toast(keep ? "Added — and saved for next time" : "Added for today");
        }
      };
    }
  });
}

/* ---------- actions ---------- */
function pickWorkout(id) {
  const k = dkey();
  if (!S.days[k]) S.days[k] = { w: id, st: {}, wt: {}, sets: {}, extra: [] }; else S.days[k].w = id;
  save(); render(); window.scrollTo({ top: 0 });
}
function buildOwn() {
  S.days[dkey()] = { w: "custom", cname: "My workout", st: {}, wt: {}, sets: {}, extra: [] };
  save(); render(); setTimeout(openAdd, 200);
}
function saveCustom() {
  const day = today();
  const name = prompt("Name this workout", day.cname && day.cname !== "My workout" ? day.cname : "");
  if (!name) return;
  const w = { id: uid("w"), name: name.trim(), ex: day.extra };
  S.plan.workouts.push(w); day.w = w.id; day.extra = [];
  save(); render(); toast("Saved as a workout");
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-a]"); if (!a) return;
  const act = a.dataset.a;
  if (act === "pick") pickWorkout(a.dataset.id);
  else if (act === "own") buildOwn();
  else if (act === "switch") { pickWorkout(a.dataset.id); }
  else if (act === "add") openAdd();
  else if (act === "settings") openSettings();
  else if (act === "savecustom") saveCustom();
  else if (act === "toggledone") { window._focusShowDone = !window._focusShowDone; render(); }
});
