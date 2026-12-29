// Bitácora de inversión — sitio estático. Los datos viven en data/registros.json (listas "tesis", "historial" y "conceptos").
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
  const tab = ["avance", "calibracion", "multiplos", "historial", "conceptos"].find(x => h.startsWith(x)) || "tesis";
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === tab));
  if (h.startsWith("t/")) renderThesis(decodeURIComponent(h.slice(2)));
  else if (tab === "avance") renderProgress();
  else if (tab === "calibracion") renderCalibration();
  else if (tab === "multiplos") renderMultiples();
  else if (tab === "historial") renderHistory();
  else if (tab === "conceptos") renderConcepts();
  else renderHome();
  window.scrollTo(0, 0);
}

// ---------- Inicio ----------
function renderHome() {
  const all = state.data.tesis || [];
  const open = all.filter(isOpen).sort((a, b) => (overdue(b) - overdue(a)) || (a.proxima_revision || "").localeCompare(b.proxima_revision || ""));
  const closed = all.filter(t => !isOpen(t)).sort((a, b) => ((b.resultado || {}).fecha || "").localeCompare((a.resultado || {}).fecha || ""));
  const r = state.data.rumbo, tag = u => u ? ` <span class="v st-pend">${esc(u)}</span>` : "";
  $("#view").innerHTML = `
    ${r ? `<section class="block rumbo"><div class="label">Rumbo${tag(r.uso)}</div><h2>${esc(r.rumbo)}</h2>
      <p><b>Ahora:</b> ${esc(r.ahora)}</p><p><b>Termina cuando:</b> ${esc(r.termina)}</p></section>` : ""}
    <section class="hero"><h1>Tesis</h1><p>Qué pensaba, con qué información, y qué pasó después.</p></section>
    <h2 class="group">Abiertas <span>${open.length}</span></h2>
    ${open.length ? `<div class="list">${open.map(openCard).join("")}</div>` : `<p class="empty">No hay tesis abiertas.</p>`}
    <h2 class="group">Cerradas <span>${closed.length}</span></h2>
    ${closed.length ? `<div class="rows">${closed.map(closedRow).join("")}</div>` : `<p class="empty">Aún no hay tesis cerradas. Cada tesis que cierres aparece aquí con su veredicto y su lección.</p>`}`;
}
function openCard(t) {
  return `<a class="tcard ${overdue(t) ? "due" : ""}" href="#/t/${encodeURIComponent(t.id)}">
    <div class="tcard-top"><span class="v v-abierta">Abierta</span>${t.uso ? `<span class="v st-pend">${esc(t.uso)}</span>` : ""}<span class="muted">${fmt(t.fecha)}</span>
      <span class="spacer"></span>${overdue(t) ? `<span class="alert">Revisión vencida · ${fmt(t.proxima_revision)}</span>` : `<span class="muted">Próx. revisión ${fmt(t.proxima_revision)}</span>`}</div>
    <h3>${esc(t.pregunta || t.titulo)}</h3>
    <p class="tline">${esc(t.respuesta || "")}</p>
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
  const els = t.elementos || [], byId = Object.fromEntries(els.map(e => [e.id, e]));
  const list = xs => (xs && xs.length) ? `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="ph">—</p>`;
  const stLabel = e => e.tipo === "confirma"
    ? ({ cumplido: ["ok", "Cumplido"], "no cumplido": ["no", "No cumplido"] }[e.estado] || ["pend", "Pendiente"])
    : ({ activado: ["no", "Activado"], descartado: ["ok", "Descartado"] }[e.estado] || ["pend", "Pendiente"]);
  const row = e => { const [k, txt] = stLabel(e); return `<tr>
      <td class="kind ${e.tipo === "confirma" ? "k-c" : "k-r"}">${e.tipo === "confirma" ? "CONFIRMA" : "REFUTA"}</td>
      <td>${esc(e.texto)}${e.nota ? `<span class="muted">${esc(e.nota)}</span>` : ""}</td>
      <td class="num">${esc(e.umbral || "—")}</td>
      <td>${esc(e.ultimo || "—")}${e.ultimo_fecha ? `<span class="muted">${esc(e.ultimo_fecha)}</span>` : ""}</td>
      <td><span class="st st-${k}">${txt}</span></td></tr>`; };
  const evo = (t.evolucion || []).slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const ae = t.autoevaluacion;

  $("#view").innerHTML = `
    <a class="back" href="#/">← Tesis</a>
    <section class="qa">
      <div>
        <div class="q"><b>PREGUNTA</b>${esc(t.pregunta)}</div>
        <div class="a"><b>RESPUESTA</b>${esc(t.respuesta)}</div>
      </div>
      <div class="side">
        <span class="v v-${t.estado}">${VEREDICTO[t.estado] || esc(t.estado)}</span>
        <div class="score"><span class="dots">${dots(t)}</span>${scoreLine(t)}</div>
        <span class="muted">Planteada ${fmt(t.fecha)} · ${esc(t.horizonte || "")}${isOpen(t) ? ` · <span class="${overdue(t) ? "neg" : ""}">revisión ${fmt(t.proxima_revision)}</span>` : ""}</span>
        <span class="muted">${(t.activos || []).map(esc).join(" · ")}</span>
      </div>
    </section>

    ${(t.metricas || []).length ? `<section class="kpis">${t.metricas.map(m => `
      <div class="kpi"><span>${esc(m.etiqueta)}</span><b>${esc(m.valor)}</b>${m.nota ? `<small class="${m.alerta ? "off" : ""}">${esc(m.nota)}</small>` : ""}</div>`).join("")}</section>` : ""}

    <section class="flow">
      <div class="step"><h3><span class="n">1</span>Punto de partida</h3>${list(t.partida)}</div>
      <div class="arrow">→</div>
      <div class="step"><h3><span class="n">2</span>Razonamiento</h3><div class="chain">${(t.razonamiento || []).map(r => `
        ${r.op ? `<div class="op plus">${esc(r.op)}</div>` : ""}
        <div class="link ${r.total ? "total" : ""}">${esc(r.texto)}<b>${esc(r.valor || "")}</b></div>
        ${r.nota ? `<div class="op">${esc(r.nota)}</div>` : ""}`).join("")}</div></div>
      <div class="arrow">→</div>
      <div class="step concl"><h3><span class="n">3</span>Conclusión</h3>
        <p>${esc(t.conclusion)}</p>
        ${t.me_equivoque_si ? `<div class="wrong"><span>Me equivoqué si</span>${esc(t.me_equivoque_si)}</div>` : ""}</div>
    </section>

    <section class="block">
      <h3><span class="n">4</span>Qué vigilar</h3>
      <div class="tablewrap"><table class="watch">
        <thead><tr><th></th><th>Elemento</th><th>Umbral</th><th>Último dato</th><th>Estado</th></tr></thead>
        <tbody>${els.filter(e => e.tipo === "confirma").map(row).join("")}${els.filter(e => e.tipo === "refuta").map(row).join("")}</tbody>
      </table></div>
    </section>

    <section class="bottom">
      <div class="block"><h3><span class="n">5</span>Evolución</h3>
        ${evo.length ? `<div class="timeline">${evo.map(ev => { const e = byId[ev.elemento], pos = ev.efecto === "confirma";
          return `<div class="tl ${pos ? "tl-ok" : "tl-no"}"><div class="date">${fmt(ev.fecha)}</div><p>${esc(ev.hecho)}</p>
          ${e ? `<div class="tl-link"><span class="st st-${pos ? "ok" : "no"}">${pos ? "✓ Confirma" : "✗ Refuta"}</span> ${esc(e.id)} · ${esc(e.texto)}</div>` : ""}</div>`; }).join("")}</div>`
          : `<p class="ph">Sin hechos todavía.</p>`}
        ${t.proximo && isOpen(t) ? `<p class="next"><b>Próximo:</b> ${esc(t.proximo)}</p>` : ""}
      </div>
      <div class="block ${t.resultado ? "" : "ph-block"}"><h3><span class="n">6</span>Resultado</h3>
        ${t.resultado ? `<div class="md">${md(t.resultado.que_paso)}</div><p class="muted">${fmt(t.resultado.fecha)}</p>` : `<p class="ph">Al cerrar la tesis.</p>`}</div>
      <div class="block ${ae ? "" : "ph-block"}"><h3><span class="n">7</span>Autoevaluación</h3>
        ${ae ? `<div class="label">Cómo pude pronosticar mejor</div>${list(ae.mejor_pronostico)}<div class="label">Qué se me escapó</div>${list(ae.se_escapo)}<div class="label">Qué ajusto</div>${list(ae.ajustes)}`
          : `<p class="ph">Al cerrar: qué pude pronosticar mejor y qué se me escapó.</p>`}</div>
    </section>

    ${(t.anexos || []).length ? `<div class="annex"><span class="muted">Anexos:</span>${t.anexos.map((a, i) => `<button type="button" data-annex="${i}">${esc(a.titulo)}</button>`).join("")}</div>
    <div id="annex-view"></div>` : ""}`;

  document.querySelectorAll("[data-annex]").forEach(b => b.addEventListener("click", () => {
    const a = t.anexos[+b.dataset.annex], on = b.classList.toggle("on");
    document.querySelectorAll("[data-annex]").forEach(x => x !== b && x.classList.remove("on"));
    $("#annex-view").innerHTML = on ? `<section class="block"><h3>${esc(a.titulo)}</h3><div class="md">${md(a.contenido)}</div></section>` : "";
  }));
}

// ---------- Múltiplos (analisis/datos/multiplos.csv: una lectura semanal por empresa) ----------
const median = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const MIN_HIST = 12; // lecturas necesarias para comparar contra su propia historia
async function renderMultiples() {
  $("#view").innerHTML = `<p class="empty">Cargando…</p>`;
  let rows;
  try {
    const res = await fetch("analisis/datos/multiplos.csv?v=" + Date.now());
    if (!res.ok) throw 0;
    const [head, ...lines] = (await res.text()).trim().split(/\r?\n/).map(l => l.split(","));
    rows = lines.map(l => Object.fromEntries(head.map((k, i) => [k, i < 4 ? l[i] : l[i] ? +l[i] : null])));
  } catch { rows = []; }
  if (!location.hash.startsWith("#/multiplos")) return;
  if (!rows.length) { $("#view").innerHTML = `<p class="empty">No se pudieron cargar los múltiplos.</p>`; return; }
  const fecha = rows.map(r => r.fecha).sort().pop(), now = rows.filter(r => r.fecha === fecha);
  const n = (x, u = "x") => x == null ? "n. d." : x.toFixed(1).replace("-", "−") + u;
  const hist = r => {
    const h = rows.filter(x => x.ticker === r.ticker && x.ev_ebitda != null).map(x => x.ev_ebitda);
    if (h.length < MIN_HIST || r.ev_ebitda == null) return "—";
    const d = Math.round(100 * (r.ev_ebitda / median(h) - 1));
    return (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d) + "%";
  };
  const cols = now.some(r => hist(r) !== "—") ? 6 : 5; // "Vs. su historia" aparece cuando hay lecturas suficientes
  const cell = (x, m) => {
    const d = x == null ? 0 : 100 * (x / m - 1);
    const heat = Math.abs(d) > 10 ? ` style="background:color-mix(in srgb,var(${d > 0 ? "--warn" : "--accent"}) ${Math.round(Math.min(45, Math.abs(d) * .7))}%,var(--surface))"` : "";
    return `<td class="heat"${heat}>${n(x)}</td>`;
  };
  const group = g => {
    const xs = now.filter(r => r.grupo === g), me = median(xs.map(r => r.ev_ebitda)), mp = median(xs.map(r => r.pe));
    return `<tr class="g"><th colspan="${cols}" scope="colgroup">${esc(g)}</th></tr>
      ${xs.map(r => `<tr><th scope="row">${esc(r.empresa)}</th>${cell(r.ev_ebitda, me)}${cell(r.pe, mp)}<td>${n(r.deuda_ebitda)}</td><td>${n(r.crecimiento, "%")}</td>${cols > 5 ? `<td>${hist(r)}</td>` : ""}</tr>`).join("")}
      <tr class="med"><th scope="row">Mediana</th><td>${n(me)}</td><td>${n(mp)}</td><td colspan="${cols - 3}"></td></tr>`;
  };
  $("#view").innerHTML = `
    <div class="mxbar"><h1>Múltiplos</h1><span class="muted">Consumo básico · ${fmt(fecha)}</span>
      <span class="key"><i class="lo"></i>Más barata</span><span class="key"><i class="hi"></i>Más cara<span class="wide"> que la mediana de su industria</span></span></div>
    <table class="mx"><thead><tr><th>Empresa</th><th>EV/ EBITDA</th><th>P/E</th><th>Deuda neta/ EBITDA</th><th>Crec. esp.</th>${cols > 5 ? "<th>Vs. su historia</th>" : ""}</tr></thead>
      <tbody>${[...new Set(now.map(r => r.grupo))].map(group).join("")}</tbody></table>
    <p class="muted">El color compara con la mediana de su industria e indica dónde mirar, no qué comprar: a más intensidad, mayor diferencia (desde 10%). n. d.: sin dato o utilidad negativa.${cols > 5 ? " Vs. su historia: EV/EBITDA contra su propia mediana." : ""}</p>
    <p class="muted"><b>Yahoo Finance, sin recalcular:</b> EV/EBITDA y P/E (últimos 12 meses; utilidad contable, con extraordinarios) y crecimiento esperado (consenso de analistas: utilidad por acción del próximo año fiscal contra el actual). <b>Cálculo propio con datos de Yahoo:</b> medianas, colores y deuda neta/EBITDA = (deuda total − efectivo e inversiones de corto plazo) ÷ EBITDA; negativa = más efectivo que deuda.</p>`;
}

// ---------- Historial (práctica de lectura; los cambios, el P/E y el rendimiento se calculan aquí) ----------
const PREGUNTAS = ["Qué tan caro está contra el bono y qué supone", "Qué lo movió y qué noticia lo explica", "Qué esperaba el mercado, qué cree ahora y con qué evidencia"];
function renderHistory() {
  const chg = ([a, b]) => { const x = 100 * (b / a - 1); return `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(1)}%`; };
  const usd = x => "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const kpi = (l, v, n) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${n}</small></div>`;
  const entry = (h, i) => {
    const pe = u => h.precio.map((p, j) => p / u[j]), x = v => v.map(n => n.toFixed(1) + "x").join(" → "), d = v => v.map(usd).join(" → ");
    const tot = pe(h.upa), lim = pe(h.upa_limpia), pares = Object.entries(h.pares);
    return `<details class="block hist"${i ? "" : " open"}>
      <summary><h2>${esc(h.empresa)}</h2><span class="muted">${esc(h.grupo)} · ${fmt(h.desde)} → ${fmt(h.hasta)}</span></summary>
      <div class="kpis">
        ${kpi("Precio", chg(h.precio), d(h.precio))}
        ${kpi("Utilidad por acción", chg(h.upa), `${d(h.upa)} · 12 meses`)}
        ${kpi("Utilidad sin extraord.", chg(h.upa_limpia), d(h.upa_limpia))}
        ${kpi("P/E", chg(tot), `${x(tot)} · sin extraord. ${chg(lim)}`)}
        ${kpi("Utilidad ÷ precio", (100 / tot[1]).toFixed(1) + "%", `bono a 10 años ${h.bono.map(b => b.toFixed(2) + "%").join(" → ")}`)}
        ${kpi("EV/EBITDA", h.ev_ebitda[0].toFixed(1) + "x", `mediana de su industria ${h.ev_ebitda[1].toFixed(1)}x`)}
        ${kpi("Sus pares", chg([1, median(pares.map(([, p]) => p[1] / p[0]))]), `mediana · ${pares.map(([n, p]) => `${esc(n)} ${chg(p)}`).join(" · ")}`)}
      </div>
      <p><b>Noticia:</b> ${esc(h.noticia)}</p>
      <div class="list">${PREGUNTAS.map((q, j) => `<div class="step"><h3><span class="n">${j + 1}</span>${q}</h3>
        <div class="label">Mi lectura</div><p>${esc(h.lectura[j])}</p>
        <div class="label">Contraste</div><p>${esc(h.contraste[j])}</p></div>`).join("")}</div>
      <p class="muted"><b>Fuentes:</b> ${esc(h.fuentes)}</p></details>`;
  };
  $("#view").innerHTML = `
    <section class="hero"><h1>Historial</h1><p>Práctica semanal: qué dice el múltiplo, qué lo movió y qué percibe el mercado.</p></section>
    ${(state.data.historial || []).slice().sort((a, b) => b.hasta.localeCompare(a.hasta)).map(entry).join("") || `<p class="empty">Aún no hay lecturas.</p>`}`;
}

// ---------- Conceptos ----------
function renderConcepts() {
  $("#view").innerHTML = `
    <section class="hero"><h1>Conceptos</h1><p>Lo que no me quedaba claro y la idea que hizo que tuviera sentido.</p></section>
    <div class="list concepts">${(state.data.conceptos || []).map(c => `<article class="step"><h2>${esc(c.concepto)}</h2><p>${esc(c.clic)}</p></article>`).join("")}</div>`;
}

// ---------- Avance (metas del proceso de inversión, sección C) ----------
const METAS = { puente: 48, modelo: 8, caso: 4 };
const PUNTOS = { // clave: [nombre, aciertos para cerrarlo, seguidos]
  flujo: ["De utilidad a flujo libre", 5, true], piezas: ["Atribuir por piezas", 5, true], extraordinarios: ["Calidad de utilidades", 5, true],
  roic: ["Crecimiento y ROIC", 3, true], tasa: ["Sensibilidad a la tasa", 3, true], tres_estados: ["Tres estados", 3, true],
  concluir: ["Concluir y terminar", 6, false], credito: ["Crédito", 3, false],
  politica: ["Política de inversión", 3, true], cartera: ["Construcción de cartera", 3, true], eficiencia: ["Eficiencia patrimonial", 3, true],
  transaccion: ["Valuar una transacción", 2, true], defensa: ["Defender la recomendación", 3, true] };
const RAMAS = [["Valuación", "Ene–mar"], ["Finanzas corporativas y crédito", "Abr–jun"], ["Private equity y fusiones", "Jul–sep"], ["Cartera y patrimonio", "Oct–dic"]];
function entregas() {
  const d = state.data;
  return [...(d.historial || []).filter(h => h.puente).map(h => ({ tipo: "puente", ...h.puente })),
    ...(d.tesis || []).filter(t => t.modelo).map(t => ({ tipo: "modelo", ...t.modelo })), ...(d.entregas || [])]
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
function racha(k, xs) { // un error regresa a cero los "seguidos"; cerrado se queda cerrado
  const [, meta, seguidos] = PUNTOS[k]; let n = 0;
  for (const x of xs) { const ok = (x.puntos || {})[k]; if (n < meta && ok !== undefined) n = ok ? n + 1 : seguidos ? 0 : n; }
  return n;
}
function renderProgress() {
  const all = entregas(), ok = all.filter(x => x.en_fecha && x.sin_ayuda), ramas = state.data.ramas_aprobadas || [];
  const frac = Math.min(1, Math.max(0, (Date.now() - new Date(2027, 0, 1)) / (new Date(2028, 0, 1) - new Date(2027, 0, 1))));
  const kpi = (l, v, s) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
  const meta = (t, l) => kpi(l, `${ok.filter(x => x.tipo === t).length} / ${METAS[t]}`, `ritmo a hoy: ${Math.floor(METAS[t] * frac)}`);
  $("#view").innerHTML = `
    <section class="hero"><h1>Avance 2027</h1><p>Qué he entregado, qué puntos débiles he cerrado y qué ramas he aprobado.</p></section>
    <div class="kpis">${meta("puente", "Puentes")}${meta("modelo", "Modelos")}${meta("caso", "Casos patrimoniales")}
      ${kpi("Entregadas en fecha", all.length ? Math.round(100 * all.filter(x => x.en_fecha).length / all.length) + "%" : "n. d.", all.length ? `${all.length} entregas` : "sin entregas aún")}</div>
    <p class="muted">Solo cuentan las entregas completas, en fecha y sin ayuda previa.</p>
    <section class="block avance"><h2>Puntos débiles</h2>${Object.entries(PUNTOS).map(([k, [l, m, seg]]) => { const r = racha(k, ok);
      return `<div class="punto"><span>${l}${r >= m ? " · <b>cerrado</b>" : ""}</span><span class="cuadros" role="img" aria-label="${r} de ${m}${seg ? " seguidos" : ""}">${Array.from({ length: m }, (_, i) => `<i class="${i < r ? "on" : ""}"></i>`).join("")}</span></div>`; }).join("")}</section>
    <section class="block"><h2>Ramas aprobadas: ${ramas.length} de ${RAMAS.length}</h2><div class="kpis">${RAMAS.map(([r, q]) => kpi(q, ramas.includes(r) ? "Aprobada" : "Pendiente", r)).join("")}</div></section>`;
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
