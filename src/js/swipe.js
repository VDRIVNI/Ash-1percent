/* swipe right = done, left = skip, tap = details */
function bindSwipes(root) {
  $$(".sw[data-id]", root).forEach(el => {
    const face = $(".face", el), ur = $(".ul.r", el), ul = $(".ul.l", el);
    let x0 = 0, y0 = 0, dx = 0, on = false, locked = null, pid = null;
    el.addEventListener("pointerdown", e => {
      if (e.button) return;
      on = true; locked = null; dx = 0; x0 = e.clientX; y0 = e.clientY; pid = e.pointerId;
    });
    el.addEventListener("pointermove", e => {
      if (!on || e.pointerId !== pid) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (locked === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
        locked = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (locked === "x") { el.classList.add("drag"); try { el.setPointerCapture(pid); } catch (_) {} }
      }
      if (locked !== "x") return;
      dx = mx;
      const lim = el.offsetWidth * .6;
      const v = Math.max(-lim, Math.min(lim, dx));
      face.style.transform = `translateX(${v}px)`;
      const k = Math.min(1, Math.abs(v) / 80);
      ur.style.opacity = v > 0 ? k : 0; ul.style.opacity = v < 0 ? k : 0;
    });
    const end = e => {
      if (!on || (e && e.pointerId !== pid)) return;
      on = false; el.classList.remove("drag");
      const id = el.dataset.id;
      if (locked === "x") {
        const th = Math.min(90, el.offsetWidth * .28);
        if (dx > th) return finishSwipe(el, face, id, "d", 1);
        if (dx < -th) return finishSwipe(el, face, id, "s", -1);
        face.style.transform = ""; ur.style.opacity = 0; ul.style.opacity = 0;
      } else if (locked === null && e && e.type === "pointerup") {
        openItem(id);
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", e => { if (on) { on = false; el.classList.remove("drag"); face.style.transform = ""; ur.style.opacity = 0; ul.style.opacity = 0; } });
  });
}
function finishSwipe(el, face, id, v, dir) {
  face.style.transform = `translateX(${dir * el.offsetWidth}px)`;
  setTimeout(() => setStatus(id, v), 170);
}
function setStatus(id, v) {
  const day = today(); if (!day) return;
  const was = day.st[id];
  if (!v) delete day.st[id]; else day.st[id] = v;
  if (v === "d" && was !== "d") {
    const f = allItems(day).find(x => x.it.id === id);
    const n = setsOf(f ? f.it : {}, f && f.sec);
    if (n) { day.sets = day.sets || {}; day.sets[id] = n; }
  }
  save(); render();
  const s = stat(day);
  if (v === "d" && !s.left) haptic();
}
function haptic() { try { navigator.vibrate && navigator.vibrate(20); } catch (_) {} beep(880, .12, .0); setTimeout(() => beep(1320, .18), 140); }
