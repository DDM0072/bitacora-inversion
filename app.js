// Bitácora de inversión — sitio estático. Los datos viven en data/registros.json (lista "tesis").
const PASS_HASH = "3ef3e6e542039b668d905faae284e1bb05b538834482c17b66b7d320a16a01fb"; // SHA-256 de la contraseña
const KEY = "bitacora-ok";
const state = { data: null };

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = s => (window.marked ? marked.parse(String(s ?? "")) : `<p>${esc(s)}</p>`);
const today = () => new Date().toISOString().slice(0, 10);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
function fmt(d) {
  if (!d) return "—";
  const [y, m, day] = String(d).split("-");
  if (!m) return y;
  return (day ? `${+day} ` : "") + `${MESES[+m - 1]} ${y}`;
}
const VEREDICTO = { abierta: "Abierta", confirmada: "Confirmada", refutada: "Refutada", mixta: "Mixta" };
const isOpen = t => t.estado === "abierta";
const overdue = t => isOpen(t) && t.proxima_revision && t.proxima_revision <= today();

// Estado de cada elemento: confirma → pendiente | cumplido | no cumplido ; refuta → pendiente | activado | descartado
function score(t) {
  const el = t.elementos || [];
  const c = el.filter(e => e.tipo === "confirma"), r = el.filter(e => e.tipo === "refuta");
  return {
    cTot: c.length, cOk: c.filter(e => e.estado === "cumplido").length, cNo: c.filter(e => e.estado === "no cumplido").length,
    rTot: r.length, rOn: r.filter(e => e.estado === "activado").length
  };
}
function scoreLine(t) {
  const s = score(t);
  return `${s.cOk} de ${s.cTot} confirmadores cumplidos · ${s.rOn ? `<b class="neg">${s.rOn} refutador${s.rOn > 1 ? "es" : ""} activado${s.rOn > 1 ? "s" : ""}</b>` : "ningún refutador activado"}`;
}
function dots(t) {
  return (t.elementos || []).map(e => {
    const k = e.tipo === "confirma"
      ? (e.estado === "cumplido" ? "ok" : e.estado === "no cumplido" ? "no" : "pend")
      : (e.estado === "activado" ? "no" : e.estado === "descartado" ? "ok" : "pend");
    return `<span class="dot ${k}" title="${esc(e.texto)}"></span>`;
  }).join("");
}

// ---------- Tema claro / oscuro ----------
function paintThemeButtons() {
  const dark = document.documentElement.dataset.theme === "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach(b => {
    b.textContent = dark ? "☀" : "☾";
    b.title = dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  });
}
document.querySelectorAll("[data-theme-toggle]").forEach(b => b.addEventListener("click", () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("bitacora-tema", t); } catch {}
  paintThemeButtons();
}));
paintThemeButtons();

// ---------- Contraseña ----------
async function sha(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function unlocked() { try { return localStorage.getItem(KEY) === PASS_HASH; } catch { return false; } }
$("#gate-form").addEventListener("submit", async e => {
  e.preventDefault();
  const h = await sha($("#gate-pass").value.trim());
  if (h === PASS_HASH) { try { localStorage.setItem(KEY, h); } catch {} start(); }
  else { $("#gate-error").hidden = false; }
});

// ---------- Arranque ----------
async function start() {
  $("#gate").hidden = true; $("#gate").style.display = "none"; $("#app").hidden = false;
  if (!state.data) {
    const res = await fetch("data/registros.json?v=" + Date.now());
    state.data = await res.json();
    $("#updated").textContent = fmt(state.data.actualizado);
  }
  route();
}
window.addEventListener("hashchange", () => unlocked() && route());
if (unlocked()) start();

function route() {
  const h = location.hash.replace(/^#\/?/, "");
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on",
    (a.dataset.nav === "calibracion") === h.startsWith("calibracion")));
  if (h.startsWith("t/")) renderThesis(decodeURIComponent(h.slice(2)));
  else if (h.startsWith("calibracion")) renderCalibration();
  else renderHome();
  window.scrollTo(0, 0);
}

// ---------- Inicio ----------
function renderHome() {
  const all = state.data.tesis || [];
  const open = all.filter(isOpen).sort((a, b) => (overdue(b) - overdue(a)) || (a.proxima_revision || "").localeCompare(b.proxima_revision || ""));
  const closed = all.filter(t => !isOpen(t)).sort((a, b) => ((b.resultado || {}).fecha || "").localeCompare((a.resultado || {}).fecha || ""));
  $("#view").innerHTML = `
    <section class="hero"><h1>Tesis</h1><p>Qué pensaba, con qué información, y qué pasó después.</p></section>
    <h2 class="group">Abiertas <span>${open.length}</span></h2>
    ${open.length ? `<div class="list">${open.map(openCard).join("")}</div>` : `<p class="empty">No hay tesis abiertas.</p>`}
    <h2 class="group">Cerradas <span>${closed.length}</span></h2>
    ${closed.length ? `<div class="rows">${closed.map(closedRow).join("")}</div>` : `<p class="empty">Aún no hay tesis cerradas. Cada tesis que cierres aparece aquí con su veredicto y su lección.</p>`}`;
}
function openCard(t) {
  return `<a class="tcard ${overdue(t) ? "due" : ""}" href="#/t/${encodeURIComponent(t.id)}">
    <div class="tcard-top"><span class="v v-abierta">Abierta</span><span class="muted">${fmt(t.fecha)}</span>
      <span class="spacer"></span>${overdue(t) ? `<span class="alert">Revisión vencida · ${fmt(t.proxima_revision)}</span>` : `<span class="muted">Próx. revisión ${fmt(t.proxima_revision)}</span>`}</div>
    <h3>${esc(t.titulo)}</h3>
    <p class="tline">${esc(t.tesis)}</p>
    <div class="score"><span class="dots">${dots(t)}</span><span>${scoreLine(t)}</span></div>
  </a>`;
}
function closedRow(t) {
  const lec = ((t.autoevaluacion || {}).ajustes || [])[0] || ((t.autoevaluacion || {}).se_escapo || [])[0] || "";
  return `<a class="crow" href="#/t/${encodeURIComponent(t.id)}">
    <span class="v v-${t.estado}">${VEREDICTO[t.estado] || esc(t.estado)}</span>
    <div><b>${esc(t.titulo)}</b>${lec ? `<span class="muted">${esc(lec)}</span>` : ""}</div>
    <span class="muted nowrap">${fmt((t.resultado || {}).fecha || t.fecha)}</span></a>`;
}

// ---------- Tesis ----------
function renderThesis(id) {
  const t = (state.data.tesis || []).find(x => x.id === id);
  if (!t) { $("#view").innerHTML = `<a class="back" href="#/">← Tesis</a><p class="empty">No encontré esa tesis.</p>`; return; }
  const els = t.elementos || [];
  const elRow = e => {
    const lab = e.tipo === "confirma"
      ? { pendiente: ["pend", "Pendiente"], cumplido: ["ok", "Cumplido"], "no cumplido": ["no", "No cumplido"] }[e.estado]
      : { pendiente: ["pend", "Pendiente"], activado: ["no", "Activado"], descartado: ["ok", "Descartado"] }[e.estado];
    const [k, txt] = lab || ["pend", esc(e.estado)];
    return `<div class="el"><span class="el-id">${esc(e.id)}</span>
      <div class="el-body">${esc(e.texto)}${e.umbral ? `<span class="muted">Umbral: ${esc(e.umbral)}</span>` : ""}</div>
      <span class="st st-${k}">${txt}</span></div>`;
  };
  const byId = Object.fromEntries(els.map(e => [e.id, e]));
  const evo = (t.evolucion || []).slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const ae = t.autoevaluacion;
  const list = xs => (xs && xs.length) ? `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">—</p>`;

  $("#view").innerHTML = `
    <a class="back" href="#/">← Tesis</a>
    <header class="thead"><div>
      <div class="tcard-top"><span class="v v-${t.estado}">${VEREDICTO[t.estado] || esc(t.estado)}</span>
        <span class="muted">${(t.activos || []).map(esc).join(" · ")}</span></div>
      <h1>${esc(t.titulo)}</h1>
      <div class="score big"><span class="dots">${dots(t)}</span><span>${scoreLine(t)}</span></div></div>
      <div class="facts">
        <div><span>Planteada</span>${fmt(t.fecha)}</div>
        <div><span>Horizonte</span>${esc(t.horizonte || "—")}</div>
        ${isOpen(t) ? `<div class="${overdue(t) ? "neg" : ""}"><span>Próxima revisión</span>${fmt(t.proxima_revision)}</div>` : ""}
      </div>
    </header>
    <div class="tgrid">
    <section class="part">
      <div class="part-h"><span class="n">1</span><h2>Contexto</h2><small>al plantearla · ${fmt(t.fecha)}</small></div>
      <div class="md">${md(t.contexto)}</div>
    </section>

    <section class="part key">
      <div class="part-h"><span class="n">2</span><h2>Tesis</h2></div>
      <p class="thesis-big">${esc(t.tesis)}</p>
      ${(t.evidencia || []).length ? `<div class="label">Con qué información llegué</div>${list(t.evidencia)}` : ""}
    </section>

    <section class="part">
      <div class="part-h"><span class="n">3</span><h2>Qué la confirma y qué la refuta</h2></div>
      <div class="label pos">La confirma</div>
      ${els.filter(e => e.tipo === "confirma").map(elRow).join("") || `<p class="muted">—</p>`}
      <div class="label neg" style="margin-top:14px">La refuta</div>
      ${els.filter(e => e.tipo === "refuta").map(elRow).join("") || `<p class="muted">—</p>`}
    </section>

    <section class="part">
      <div class="part-h"><span class="n">4</span><h2>Evolución</h2><small>solo hechos que confirman o refutan</small></div>
      ${evo.length ? `<div class="timeline">${evo.map(ev => {
        const e = byId[ev.elemento];
        const pos = ev.efecto === "confirma";
        return `<div class="tl ${pos ? "tl-ok" : "tl-no"}"><div class="date">${fmt(ev.fecha)}</div>
          <p>${esc(ev.hecho)}</p>
          ${e ? `<div class="tl-link"><span class="st st-${pos ? "ok" : "no"}">${pos ? "✓ Confirma" : "✗ Refuta"}</span> ${esc(e.id)} · ${esc(e.texto)}</div>` : ""}</div>`;
      }).join("")}</div>` : `<p class="muted">Todavía no hay hechos que confirmen o refuten esta tesis.</p>`}
    </section>

    <section class="part ${t.resultado ? "" : "pending"}">
      <div class="part-h"><span class="n">5</span><h2>Resultado</h2></div>
      ${t.resultado ? `<p><span class="v v-${t.estado}">${VEREDICTO[t.estado]}</span> <span class="muted">${fmt(t.resultado.fecha)}</span></p><div class="md">${md(t.resultado.que_paso)}</div>`
        : `<p class="muted">Se completa al cerrar la tesis.</p>`}
    </section>

    <section class="part ${ae ? "" : "pending"}">
      <div class="part-h"><span class="n">6</span><h2>Autoevaluación</h2></div>
      ${ae ? `<div class="ae">
          <div><div class="label">Cómo pude pronosticar mejor</div>${list(ae.mejor_pronostico)}</div>
          <div><div class="label">Qué se me escapó</div>${list(ae.se_escapo)}</div>
          <div><div class="label">Qué ajusto</div>${list(ae.ajustes)}</div></div>`
        : `<p class="muted">Se completa al cerrar la tesis: qué pude haber pronosticado mejor y qué se escapó de mi visión.</p>`}
    </section>

    ${(t.anexos || []).map(a => `<details class="sec"><summary>${esc(a.titulo)}<small>anexo</small></summary><div class="sec-body md">${md(a.contenido)}</div></details>`).join("")}
    </div>`;
  // Escritorio: dos columnas independientes (1·3 | 2·4); en celular se conserva el orden 1–6.
  const g = $(".tgrid"), p = [...g.querySelectorAll(":scope > .part")];
  p.forEach((el, i) => el.style.order = i + 1);
  const L = document.createElement("div"), R = document.createElement("div");
  L.className = R.className = "col";
  L.append(p[0], p[2]); R.append(p[1], p[3]);
  g.prepend(L, R);
}

// ---------- Calibración ----------
function renderCalibration() {
  const closed = (state.data.tesis || []).filter(t => !isOpen(t));
  const n = k => closed.filter(t => t.estado === k).length;
  $("#view").innerHTML = `
    <section class="hero"><h1>Calibración</h1><p>Cómo se comparan mis tesis con lo que ocurrió, y qué aprendí de cada una.</p></section>
    ${closed.length ? `
      <div class="cal">
        <div><b>${n("confirmada")}</b><span>Confirmadas</span></div>
        <div><b>${n("mixta")}</b><span>Mixtas</span></div>
        <div><b>${n("refutada")}</b><span>Refutadas</span></div>
        <div><b>${Math.round(100 * n("confirmada") / closed.length)}%</b><span>Tasa de acierto</span></div>
      </div>
      ${closed.map(t => `<a class="lesson" href="#/t/${encodeURIComponent(t.id)}">
        <div class="tcard-top"><span class="v v-${t.estado}">${VEREDICTO[t.estado]}</span><b>${esc(t.titulo)}</b></div>
        ${list2("Qué se me escapó", (t.autoevaluacion || {}).se_escapo)}${list2("Qué ajusto", (t.autoevaluacion || {}).ajustes)}</a>`).join("")}`
      : `<p class="empty">Aparece cuando cierres la primera tesis.</p>`}`;
}
const list2 = (l, xs) => (xs && xs.length) ? `<div class="label">${l}</div><ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
