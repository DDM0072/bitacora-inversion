// Bitácora de inversión — sitio estático. Los datos viven en data/registros.json.
const PASS_HASH = "3ef3e6e542039b668d905faae284e1bb05b538834482c17b66b7d320a16a01fb"; // SHA-256 de la contraseña
const KEY = "bitacora-ok";

const ESTADOS = {
  "activa": "st-activa", "en revisión": "st-revision", "cerrada": "st-cerrada", "borrador": "st-borrador"
};
const state = { data: null, tipo: "Todos", estado: "Todos", q: "" };

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = s => (window.marked ? marked.parse(String(s ?? "")) : `<p>${esc(s)}</p>`);
const today = () => new Date().toISOString().slice(0, 10);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
function fmt(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  if (!m) return y;
  return (day ? `${+day} ` : "") + `${MESES[+m - 1]} ${y}`;
}
const overdue = r => r.estado !== "cerrada" && r.proxima_revision && r.proxima_revision <= today();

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
    (a.dataset.nav === "lecciones") === h.startsWith("lecciones")));
  if (h.startsWith("r/")) renderDetail(decodeURIComponent(h.slice(2)));
  else if (h.startsWith("lecciones")) renderLessons();
  else renderHome();
  window.scrollTo(0, 0);
}

// ---------- Inicio ----------
function renderHome() {
  const rs = state.data.registros;
  const tipos = ["Todos", ...new Set(rs.map(r => r.tipo))];
  const estados = ["Todos", ...Object.keys(ESTADOS).filter(e => rs.some(r => r.estado === e))];
  const n = e => rs.filter(r => r.estado === e).length;
  $("#view").innerHTML = `
    <section class="hero">
      <div><h1>Registros</h1><p>Tesis, hipótesis y ejercicios — de lo planteado a lo ocurrido.</p></div>
    </section>
    <section class="stats">
      <div class="stat s-alert ${rs.some(overdue) ? "on" : ""}"><b>${rs.filter(overdue).length}</b><span>Revisión pendiente</span></div>
      <div class="stat s-activa"><b>${n("activa")}</b><span>Activas</span></div>
      <div class="stat s-revision"><b>${n("en revisión")}</b><span>En revisión</span></div>
      <div class="stat s-cerrada"><b>${n("cerrada")}</b><span>Cerradas</span></div>
    </section>
    <section class="panel">
      <input class="search" id="q" placeholder="Buscar por título, activo o etiqueta…" value="${esc(state.q)}">
      <div class="frow"><span class="label">Tipo</span>
        <div class="seg" id="f-tipo">${tipos.map(t => `<button class="chip ${t === state.tipo ? "on" : ""}" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
      <div class="frow"><span class="label">Estado</span>
        <div class="seg" id="f-estado">${estados.map(t => `<button class="chip ${t === state.estado ? "on" : ""}" data-v="${esc(t)}">${t === "Todos" ? "Todos" : esc(t[0].toUpperCase() + t.slice(1))}</button>`).join("")}</div></div>
    </section>
    <section class="grid" id="grid"></section>`;
  $("#q").addEventListener("input", e => { state.q = e.target.value; drawGrid(); });
  $("#f-tipo").addEventListener("click", e => { if (e.target.dataset.v) { state.tipo = e.target.dataset.v; renderHome(); } });
  $("#f-estado").addEventListener("click", e => { if (e.target.dataset.v) { state.estado = e.target.dataset.v; renderHome(); } });
  drawGrid();
}

function drawGrid() {
  const q = state.q.toLowerCase();
  const rs = state.data.registros
    .filter(r => state.tipo === "Todos" || r.tipo === state.tipo)
    .filter(r => state.estado === "Todos" || r.estado === state.estado)
    .filter(r => !q || [r.titulo, r.tesis, ...(r.activos || []), ...(r.etiquetas || [])].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (overdue(b) - overdue(a)) || (b.fecha || "").localeCompare(a.fecha || ""));
  $("#grid").innerHTML = rs.length ? rs.map(card).join("") : `<p class="empty">Sin registros con esos filtros.</p>`;
}

function card(r) {
  const c = (ESTADOS[r.estado] || "st-").slice(3);
  return `<a class="card c-${c}" href="#/r/${encodeURIComponent(r.id)}">
    <div class="meta">
      <span class="pill ${ESTADOS[r.estado] || ""}">${esc(r.estado)}</span>
      ${overdue(r) ? `<span class="pill st-alert">Revisar</span>` : ""}
      <span>${esc(r.tipo)}</span>
    </div>
    <h3>${esc(r.titulo)}</h3>
    <p class="thesis">${esc(r.tesis)}</p>
    <div class="meta">${(r.activos || []).map(a => `<span class="tag">${esc(a)}</span>`).join("")}</div>
    <div class="foot-row"><span>${fmt(r.fecha)}</span><span class="${overdue(r) ? "due" : ""}">Próx. revisión: ${fmt(r.proxima_revision)}</span></div>
  </a>`;
}

// ---------- Detalle ----------
function renderDetail(id) {
  const r = state.data.registros.find(x => x.id === id);
  if (!r) { $("#view").innerHTML = `<a class="back" href="#/">← Registros</a><p class="empty">No encontré ese registro.</p>`; return; }
  const list = xs => (xs && xs.length) ? `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>Sin registros aún</p>`;
  const sec = (title, body, note = "", open = false) => body ? `<details class="sec" ${open ? "open" : ""}><summary>${esc(title)}${note ? `<small>${esc(note)}</small>` : ""}</summary><div class="sec-body">${body}</div></details>` : "";

  const secciones = (r.secciones || []).map(s => sec(s.titulo, `<div class="md">${md(s.contenido)}</div>`)).join("");
  const escenarios = (r.escenarios || []).length ? `<div class="scen">${r.escenarios.map(s => `
      <div class="scen-card"><h4>${esc(s.nombre)}${s.prob ? `<span class="prob">${esc(s.prob)}</span>` : ""}</h4>
      <p>${esc(s.descripcion)}</p>${s.disparador ? `<p class="trig">Disparador: ${esc(s.disparador)}</p>` : ""}</div>`).join("")}</div>` : "";
  const riesgos = (r.riesgos || []).length ? r.riesgos.map(x => `
      <div class="risk"><span class="sev ${esc(x.severidad || "media")}">${esc(x.severidad || "media")}</span>
      <div><b>${esc(x.riesgo)}</b>${x.mitigante ? `<div class="why">Qué vigilar: ${esc(x.mitigante)}</div>` : ""}</div></div>`).join("") : "";
  const seg = (r.seguimiento || []).length ? `<div class="timeline">${r.seguimiento.map(s => `
      <div class="tl ${s.real ? "" : "pending"}"><div class="date">${fmt(s.fecha)}${s.titulo ? " · " + esc(s.titulo) : ""}</div>
      ${(s.estimado || s.real) ? `<div class="cmp"><div><span>Estimado</span>${esc(s.estimado || "—")}</div><div><span>Real</span>${s.real ? esc(s.real) : `<b class="pend">Pendiente</b>`}</div></div>` : ""}
      ${s.nota ? `<p>${esc(s.nota)}</p>` : ""}</div>`).join("")}</div>` : "";
  const rt = r.retro || {};
  const retro = Object.values(rt).some(v => v && v.length) ? `<div class="retro">
      <div class="r-good"><h4>Lo que estuvo bien</h4>${list(rt.fortalezas)}</div>
      <div class="r-gap"><h4>Brechas</h4>${list(rt.brechas)}</div>
      <div class="r-bias"><h4>Sesgos detectados</h4>${list(rt.sesgos)}</div>
      <div class="r-adj"><h4>Ajustes al modelo mental</h4>${list(rt.ajustes)}</div></div>` : "";

  $("#view").innerHTML = `
    <a class="back" href="#/">← Registros</a>
    <div class="detail-head">
      <div class="meta"><span class="pill ${ESTADOS[r.estado] || ""}">${esc(r.estado)}</span>
        ${overdue(r) ? `<span class="pill st-alert">Revisión pendiente</span>` : ""}
        <span>${esc(r.tipo)}</span>${(r.etiquetas || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <h1>${esc(r.titulo)}</h1>
    </div>
    <section class="quick">
      <div class="label">Tesis</div>
      <p class="thesis-big">${esc(r.tesis)}</p>
      <div class="qgrid">
        <div class="qbox conf"><div class="label">La confirma</div>${list(r.confirma)}</div>
        <div class="qbox ref"><div class="label">La refuta</div>${list(r.refuta)}</div>
      </div>
      ${r.conclusion ? `<div class="conclusion"><div class="label">Dónde estamos</div><p>${esc(r.conclusion)}</p></div>` : ""}
      <div class="facts">
        <div><span>Planteada</span>${fmt(r.fecha)}</div>
        <div><span>Horizonte</span>${esc(r.horizonte || "—")}</div>
        <div><span>Próxima revisión</span>${fmt(r.proxima_revision)}</div>
        ${(r.activos || []).length ? `<div><span>Activos</span>${r.activos.map(esc).join(", ")}</div>` : ""}
      </div>
    </section>
    ${secciones}
    ${sec("Escenarios", escenarios, `${(r.escenarios || []).length}`)}
    ${sec("Riesgos a considerar", riesgos, `${(r.riesgos || []).length}`)}
    ${sec("Seguimiento — estimado vs. real", seg, `${(r.seguimiento || []).length} entradas`)}
    ${sec("Retroalimentación y lecciones", retro)}`;
}

// ---------- Lecciones ----------
function renderLessons() {
  const items = [];
  state.data.registros.forEach(r => {
    const rt = r.retro || {};
    (rt.sesgos || []).forEach(t => items.push({ k: "sesgo", t, r }));
    (rt.ajustes || []).forEach(t => items.push({ k: "ajuste", t, r }));
    (rt.brechas || []).forEach(t => items.push({ k: "brecha", t, r }));
  });
  items.sort((a, b) => (b.r.fecha || "").localeCompare(a.r.fecha || ""));
  const label = { sesgo: "Sesgo", ajuste: "Ajuste al modelo mental", brecha: "Brecha a cerrar" };
  $("#view").innerHTML = `
    <section class="hero"><div><h1>Lecciones</h1><p>Sesgos, brechas y ajustes acumulados en todos los registros.</p></div></section>
    ${items.length ? items.map(i => `<div class="lesson ${i.k}"><div class="kind">${label[i.k]}</div><p>${esc(i.t)}</p>
      <a class="src" href="#/r/${encodeURIComponent(i.r.id)}">${esc(i.r.titulo)} · ${fmt(i.r.fecha)}</a></div>`).join("")
      : `<p class="empty">Aún no hay lecciones registradas.</p>`}`;
}
