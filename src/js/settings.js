/* settings (cog) */
function openSettings() {
  openSheet("Settings", settingsHTML(), { tall: true, mount: bindSettings });
}
function settingsHTML() {
  const L = S.cfg.layout;
  const pv = {
    bubble: `<div class="pv" style="background:linear-gradient(160deg,#FFE3F1,#F4E8FF,#DFF7FF);color:#3B2540;font-family:Fredoka"><b>Friday!</b><i style="background:#FF5FA2;width:60%"></i><i style="background:#fff"></i><i style="background:#D9F7EA;width:80%"></i></div>`,
    focus: `<div class="pv" style="background:linear-gradient(170deg,#4A1C33,#22182E);color:#fff;font-family:Oswald"><b>FRIDAY</b><i style="background:linear-gradient(120deg,#FF6A3D,#FF2E7A);height:30px;border-radius:7px"></i><i style="background:#ffffff18"></i></div>`,
    journal: `<div class="pv" style="background:#F4EEE3;color:#2E2A25;font-family:Fraunces;font-style:italic"><b>Friday</b><i style="background:#DDD3C3;height:1px;margin-top:12px"></i><i style="background:#DDD3C3;height:1px"></i><i style="background:#DDD3C3;height:1px"></i></div>`
  };
  const lay = Object.keys(LAYOUTS).map(k => `<button class="lt${L === k ? " on" : ""}" data-s="lay" data-v="${k}">${pv[k]}${LAYOUTS[k].name}</button>`).join("");
  const ws = S.plan.workouts.map(w => `<button class="row" data-s="editw" data-v="${w.id}">${esc(w.name)}<span class="v">${w.ex.length} ›</span></button>`).join("");
  const n = Object.keys(S.days).length;
  return `<div class="lab">Layout</div><div class="layouts">${lay}</div>
  <div class="lab">My workouts</div><div class="grp">${ws}<button class="row" data-s="neww" style="color:var(--ac)">＋ New workout</button></div>
  <div class="lab">Every day</div><div class="grp">
    <button class="row" data-s="edits" data-v="warmup">Warm-up<span class="v">${S.plan.warmup.length} ›</span></button>
    <button class="row" data-s="edits" data-v="abs">Ab circuit<span class="v">${S.plan.abs.rounds} rounds · ${S.plan.abs.ex.length} ›</span></button>
    <button class="row" data-s="edits" data-v="cardio">Cardio<span class="v">${S.plan.cardio.length} ›</span></button></div>
  <div class="lab">Timer</div><div class="grp">
    <button class="row" data-s="auto">Auto rest timer after a set<span class="tog${S.cfg.autoRest ? " on" : ""}"></span></button>
    <div class="row" style="flex-wrap:wrap">Rest length<div class="chips" style="margin-left:auto">${[45, 60, 90, 120].map(s => `<button class="chip${S.cfg.restSec === s ? " on" : ""}" data-s="rest" data-v="${s}">${s < 120 ? s + "s" : "2m"}</button>`).join("")}</div></div>
    <button class="row" data-s="sound">Beeps<span class="tog${S.cfg.sound ? " on" : ""}"></span></button>
    <button class="row" data-s="hiitp">HIIT presets<span class="v">${S.hiit.length} ›</span></button></div>
  <div class="lab">Progress</div><div class="grp">
    <button class="row" data-s="hist">Past workouts<span class="v">${n} ›</span></button>
    <button class="row" data-s="claude">Copy my workouts for Claude<span class="v">📋</span></button></div>
  <p class="note">Paste it into a chat with Claude and ask things like “How’s my week going?” or “What should I bump up?”</p>
  <div class="lab">Backup</div><div class="grp">
    <button class="row" data-s="backup">Save a backup<span class="v">↓</span></button>
    <button class="row" data-s="restore">Restore from a backup<span class="v">↑</span></button></div>
  <p class="note">Your data lives only on this phone. Save a backup now and then (to Files or iCloud Drive) so nothing gets lost.</p>
  <div class="lab">Today</div><div class="grp">
    <button class="row" data-s="intro">Replay the intro</button>
    <button class="row dang" data-s="resetday">Clear today &amp; pick again</button></div>
  <p class="note" style="text-align:center;margin-top:22px">Ash 1% · becoming better every day</p>
  <input type="file" id="rf" accept=".json,application/json" hidden>`;
}
function bindSettings(b) {
  b.onclick = e => {
    const t = e.target.closest("[data-s]"); if (!t) return;
    const k = t.dataset.s, v = t.dataset.v;
    if (k === "lay") { S.cfg.layout = v; save(); applyLayout(); render(); refreshTop("", settingsHTML()); updTimerBtn(true); }
    else if (k === "editw") editWorkout(v);
    else if (k === "neww") { const w = { id: uid("w"), name: "New workout", ex: [] }; S.plan.workouts.push(w); save(); editWorkout(w.id, true); }
    else if (k === "edits") editSection(v);
    else if (k === "auto") { S.cfg.autoRest = !S.cfg.autoRest; save(); refreshTop("", settingsHTML()); }
    else if (k === "rest") { S.cfg.restSec = +v; save(); refreshTop("", settingsHTML()); }
    else if (k === "sound") { S.cfg.sound = !S.cfg.sound; save(); refreshTop("", settingsHTML()); if (S.cfg.sound) beep(880, .15); }
    else if (k === "hiitp") editPresets();
    else if (k === "hist") openHistory();
    else if (k === "claude") copyForClaude();
    else if (k === "backup") backup();
    else if (k === "restore") $("#rf", b).click();
    else if (k === "intro") { closeAll(); setTimeout(() => playIntro(true), 300); }
    else if (k === "resetday") { if (confirm("Clear today’s progress and pick a workout again?")) { delete S.days[dkey()]; save(); closeAll(); render(); } }
  };
  $("#rf", b).onchange = e => restore(e.target.files[0]);
}

/* ---------- editors ---------- */
function prune(list) { for (let i = list.length - 1; i >= 0; i--) if (!String(list[i].n || "").trim()) list.splice(i, 1); }
function exRows(list) {
  return list.map((x, i) => `<div class="edrow" data-i="${i}"><input class="n" value="${esc(x.n)}" placeholder="Exercise" data-f="n"><input class="dt" value="${esc(x.m)}" placeholder="3 × 12" data-f="m">
   <button data-e="up" ${i ? "" : 'style="visibility:hidden"'}>↑</button><button data-e="del">✕</button></div>`).join("") || `<div class="empty">Nothing here yet</div>`;
}
function bindExList(b, list, rerender) {
  b.addEventListener("input", e => {
    const inp = e.target.closest("[data-f]"); if (!inp) return;
    const i = +inp.closest("[data-i]").dataset.i; list[i][inp.dataset.f] = inp.value; save(); render();
  });
  b.addEventListener("click", e => {
    const btn = e.target.closest("[data-e]"); if (!btn) return;
    const i = +(btn.closest("[data-i]") || {dataset:{}}).dataset.i, k = btn.dataset.e;
    if (k === "del") { list.splice(i, 1); }
    else if (k === "up" && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }
    else if (k === "addex") { list.push(ex("", "")); save(); rerender(); const ins = $$(".edrow .n", b); ins[ins.length - 1] && ins[ins.length - 1].focus(); return; }
    else return;
    save(); render(); rerender();
  });
}
function editWorkout(id, isNew) {
  const w = workoutById(id); if (!w) return;
  const html = () => `<div class="lab">Name</div><input class="fld" id="wn" value="${esc(w.name)}">
    <div class="lab">Exercises</div><div class="grp" id="exl">${exRows(w.ex)}</div>
    <button class="sbtn" data-e="addex">＋ Add exercise</button>
    <p class="note">Write sets × reps like “4 × 12” so the set bubbles show up. Time or distance works too (“20 min”).</p>
    <button class="sbtn" id="delw" style="color:#E0466B;margin-top:24px">Delete this workout</button>`;
  openSheet(isNew ? "New workout" : "Edit workout", html(), {
    onClose: () => { prune(w.ex); save(); render(); refreshSettingsBelow(); },
    mount: b => {
      if (b._bound) return; b._bound = 1;
      const rer = () => { const st = b.scrollTop; b.innerHTML = html(); b.scrollTop = st; hook(); };
      const hook = () => {
        $("#wn", b).oninput = e => { w.name = e.target.value || "Workout"; save(); render(); };
        $("#delw", b).onclick = () => { if (!confirm(`Delete “${w.name}”?`)) return; S.plan.workouts = S.plan.workouts.filter(x => x !== w); save(); render(); closeTop(); };
        if (isNew) { const n = $("#wn", b); setTimeout(() => { n.focus(); n.select(); }, 350); isNew = false; }
      };
      bindExList(b, w.ex, rer); hook();
    }
  });
}
function editSection(key) {
  const title = { warmup: "Warm-up", abs: "Ab circuit", cardio: "Cardio" }[key];
  const list = key === "abs" ? S.plan.abs.ex : S.plan[key];
  const html = () => `${key === "abs" ? `<div class="lab">Rounds</div><div class="chips">${[1, 2, 3, 4, 5].map(r => `<button class="chip${S.plan.abs.rounds === r ? " on" : ""}" data-rd="${r}">${r}</button>`).join("")}</div>` : ""}
    <div class="lab">${title} — same every day</div><div class="grp">${exRows(list)}</div>
    <button class="sbtn" data-e="addex">＋ Add</button>
    <p class="note">${key === "abs" ? "For each exercise, put reps per round (like “10 reps”)." : "Leave it empty to hide this section."}</p>`;
  openSheet(title, html(), {
    onClose: () => { prune(list); save(); render(); refreshSettingsBelow(); },
    mount: b => {
      if (b._bound) return; b._bound = 1;
      const rer = () => { const st = b.scrollTop; b.innerHTML = html(); b.scrollTop = st; };
      bindExList(b, list, rer);
      b.addEventListener("click", e => { const r = e.target.closest("[data-rd]"); if (!r) return; S.plan.abs.rounds = +r.dataset.rd; save(); render(); rer(); });
    }
  });
}
function editPresets() {
  const html = () => `<div class="grp">${S.hiit.map((p, i) => `<div class="edrow" data-i="${i}"><input class="n" value="${esc(p.name)}" data-f="name"><span style="color:var(--mu);font-weight:700;white-space:nowrap">${p.work}/${p.rest} ×${p.rounds}</span><button data-e="del">✕</button></div>`).join("") || '<div class="empty">No presets</div>'}</div>
   <p class="note">To make a new one: open the timer, switch to HIIT, set work / rest / rounds and tap “＋ Save”.</p>`;
  openSheet("HIIT presets", html(), {
    onClose: () => refreshSettingsBelow(),
    mount: b => {
      if (b._bound) return; b._bound = 1;
      b.addEventListener("input", e => { const i = +e.target.closest("[data-i]").dataset.i; S.hiit[i].name = e.target.value; save(); });
      b.addEventListener("click", e => { const d = e.target.closest("[data-e=del]"); if (!d) return; S.hiit.splice(+d.closest("[data-i]").dataset.i, 1); save(); b.innerHTML = html(); });
    }
  });
}
function refreshSettingsBelow() {
  setTimeout(() => { const r = stack[stack.length - 1]; if (r && $(".layouts", r.wrap)) refreshTop("", settingsHTML()); }, 10);
}

/* ---------- history ---------- */
function dayLines(k, d) {
  const out = [];
  if (d.w !== "custom" && !workoutById(d.w) && !(d.extra || []).length) return out;
  for (const sec of sections(d)) for (const it of sec.items) {
    const v = d.st[it.id]; if (!v) continue;
    out.push(`${v === "d" ? "✓" : "–"} ${it.n}${it.m ? " (" + shownM(it, sec) + ")" : ""}${(d.wt || {})[it.id] ? " @ " + d.wt[it.id] : ""}${v === "s" ? " — skipped" : ""}`);
  }
  return out;
}
function openHistory() {
  const keys = Object.keys(S.days).sort().reverse();
  const rows = keys.map(k => {
    const d = S.days[k], dt = fromKey(k), s = stat(d);
    return `<button class="row" data-h="${k}"><div><div>${DAYS[dt.getDay()].slice(0, 3)}, ${MON[dt.getMonth()].slice(0, 3)} ${dt.getDate()}</div><div style="font-size:13px;color:var(--mu);font-weight:500">${esc(dayWorkoutName(d))}</div></div><span class="v">${s.done}/${s.total} ✓</span></button>`;
  }).join("");
  openSheet("Past workouts", `<div class="grp hist">${rows || '<div class="empty">Your finished days will show up here.</div>'}</div>`, {
    tall: true,
    mount: b => b.onclick = e => {
      const r = e.target.closest("[data-h]"); if (!r) return;
      const k = r.dataset.h, d = S.days[k], dt = fromKey(k), lines = dayLines(k, d);
      openSheet(`${MON[dt.getMonth()].slice(0, 3)} ${dt.getDate()}`, `<div class="bigname" style="text-align:left">${esc(dayWorkoutName(d))}</div>
        <div class="grp" style="margin-top:12px">${lines.map(l => `<div class="row" style="font-weight:500">${esc(l)}</div>`).join("") || '<div class="empty">Nothing logged</div>'}</div>`);
    }
  });
}

/* ---------- copy for Claude ---------- */
function claudeText() {
  const keys = Object.keys(S.days).sort().slice(-30);
  let t = `My workout log from my "Ash 1%" app (last ${keys.length} day${keys.length === 1 ? "" : "s"} I opened it).\n`;
  t += `I'm using you as my coach — help me spot patterns, track progress and suggest what to bump up.\n\n`;
  t += `MY PLAN\n`;
  S.plan.workouts.forEach(w => { t += `• ${w.name}: ${w.ex.map(x => `${x.n} ${x.m}`).join(", ")}\n`; });
  t += `• Every day — warm-up: ${S.plan.warmup.map(x => `${x.n} ${x.m}`).join(", ") || "none"}; ab circuit (${S.plan.abs.rounds} rounds): ${S.plan.abs.ex.map(x => `${x.n} ${x.m}`).join(", ") || "none"}; cardio: ${S.plan.cardio.map(x => `${x.n} ${x.m}`).join(", ") || "none"}\n\nLOG\n`;
  keys.forEach(k => {
    const d = S.days[k], dt = fromKey(k), s = stat(d), lines = dayLines(k, d);
    t += `\n${DAYS[dt.getDay()]} ${MON[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()} — ${dayWorkoutName(d)} (${s.done} done, ${s.skip} skipped of ${s.total})\n`;
    t += lines.length ? lines.map(l => "  " + l).join("\n") + "\n" : "  (nothing checked off)\n";
  });
  return t;
}
async function copyForClaude() {
  const t = claudeText();
  try { await navigator.clipboard.writeText(t); toast("Copied! Paste it into Claude"); }
  catch (_) {
    const ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("Copied! Paste it into Claude"); } catch (e) { toast("Couldn’t copy"); } ta.remove();
  }
}

/* ---------- backup ---------- */
function backupName() {
  const d = new Date(); let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return `Ash 1% Backup ${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${d.getFullYear()} ${h}.${pad(d.getMinutes())} ${ap}.json`;
}
async function backup() {
  const name = backupName(), blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" });
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function restore(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !d.plan || !d.days) throw 0;
      if (!confirm("Replace everything in the app with this backup?")) return;
      localStorage.setItem(KEY, JSON.stringify(d)); load(); applyLayout(); render(); closeAll(); toast("Backup restored");
    } catch (_) { toast("That file isn’t an Ash 1% backup"); }
  };
  r.readAsText(file);
}
