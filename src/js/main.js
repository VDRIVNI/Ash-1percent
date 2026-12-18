/* intro + boot */
function introHTML(L) {
  if (L === "focus") {
    const lg = ["Let’s", "get", "to", "work!"].map((w, i) => `<span style="animation-delay:${1.9 + i * .12}s">${w}</span>`).join(" ");
    return `<div class="glow"></div><div class="sweep"></div><div class="iw if"><div class="w">WELCOME</div><div class="ash">Ash!</div><div class="bar"></div><div class="lg">${lg}</div></div>`;
  }
  if (L === "journal") {
    return `<div class="iw ij"><div class="wr"><span style="animation-delay:.2s">Welcome,</span><span style="animation-delay:.9s;color:#B5654A">Ash.</span></div><div class="ul"></div><div class="lg">Let’s get to work.</div></div>`;
  }
  const w = [..."Welcome"].map((c, i) => `<span style="animation-delay:${(.25 + i * .06).toFixed(2)}s">${c}</span>`).join("");
  const bub = [[8, 26, 0], [77, 40, .3], [38, 18, .6], [20, 34, 1], [64, 22, 1.3], [88, 16, 1.7], [49, 30, 2], [5, 20, 2.4]]
    .map(([x, s, d]) => `<div class="bb" style="left:${x}%;width:${s}px;height:${s}px;animation-delay:${d}s"></div>`).join("");
  return `${bub}<div class="iw ib"><div class="w">${w}</div><div class="ash">Ash!</div><div class="lg">Let’s get to work! 💪</div></div>`;
}
let introT;
function playIntro(force) {
  const el = $("#intro");
  if (!force && today()) return;
  el.innerHTML = introHTML(S.cfg.layout) + `<div class="skip">tap to skip</div>`;
  el.classList.remove("out"); el.hidden = false;
  const done = () => { clearTimeout(introT); el.classList.add("out"); setTimeout(() => { el.hidden = true; el.innerHTML = ""; }, 520); };
  el.onclick = done;
  introT = setTimeout(done, 3500);
}

let curKey;
function boot() {
  load(); applyLayout(); curKey = dkey(); render();
  playIntro(false);
  if (T.hiit) { showHiit(); loop(); if (!T.hiit.paused) wake(true); }
  if (T.rest) loop();
  updTimerBtn();
  const chk = () => { if (dkey() !== curKey) { curKey = dkey(); closeAll(); render(); } };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") chk(); });
  setInterval(chk, 60000);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
