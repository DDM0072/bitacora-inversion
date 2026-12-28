# Bitácora de inversión

Sitio estático (GitHub Pages) con las tesis de Daniel: qué pasaba, a qué tesis llegó y con qué información, qué la confirmaba o refutaba, qué ocurrió y qué pudo pronosticar mejor. Claude captura; Daniel consulta.

## Regla permanente: todo esbelto
Código, datos, este archivo y cualquier log se mantienen mínimos. Antes de cerrar cada cambio: eliminar lo que ya no se usa o dejó de ser vigente, no duplicar información entre archivos, y preferir editar a agregar.

## Archivos
- `data/registros.json` — único lugar de los datos (`rumbo`: la decisión en curso, `ahora` y `termina`; leerlo al abrir la sesión, señalar lo que no le responda y actualizar `ahora` al cerrar; el rumbo lo define Daniel; lista `tesis`; y `conceptos`: `{ "concepto", "clic" }`, 2-3 renglones con la analogía o frase que le hizo sentido a Daniel, solo si él lo confirmó; e `historial`, ver abajo).
- `index.html`, `app.js`, `styles.css`, `marked.min.js` — el sitio; tocar solo si Daniel pide cambios. Al cambiarlos, subir `?v=` en `index.html`.
- `analisis/` — scripts y datos de apoyo (múltiplos, precio y utilidad por acción cada viernes vía GitHub Actions; las empresas de la pestaña Múltiplos se editan en `GRUPOS` de `descargar_multiplos.py`; hacer `git pull` antes de `push`).
- Contraseña: `PASS_HASH` (SHA-256) en `app.js`.

## Una tesis (se lee: pregunta → cifras → partida → razonamiento → conclusión → qué vigilar)
```json
{
  "id": "AAAA-MM-tema", "titulo": "", "fecha": "AAAA-MM", "horizonte": "", "proxima_revision": "AAAA-MM-DD", "activos": [], "uso": "práctica | portafolio",
  "estado": "abierta | confirmada | refutada | mixta",
  "pregunta": "Una línea", "respuesta": "Una línea: la tesis corta",
  "metricas": [ { "etiqueta": "", "valor": "estimado", "nota": "actual / fecha", "alerta": false } ],
  "partida": ["Datos cortos: qué pasaba y con qué información. Se congela al plantearla."],
  "razonamiento": [ { "op": "+ | → | vs | = (omitir en el primero)", "texto": "", "valor": "", "nota": "", "total": false } ],
  "conclusion": "Tesis completa, falsable", "me_equivoque_si": "",
  "elementos": [
    { "id": "c1", "tipo": "confirma", "texto": "", "umbral": "", "nota": "", "ultimo": "", "ultimo_fecha": "", "estado": "pendiente | cumplido | no cumplido" },
    { "id": "r1", "tipo": "refuta",   "texto": "", "umbral": "", "ultimo": "", "estado": "pendiente | activado | descartado" }
  ],
  "evolucion": [ { "fecha": "", "hecho": "", "elemento": "c1", "efecto": "confirma | refuta" } ],
  "proximo": "Siguiente evento o revisión",
  "resultado": null,        // al cerrar: { "fecha": "", "que_paso": "Markdown" }
  "autoevaluacion": null,   // al cerrar: { "mejor_pronostico": [], "se_escapo": [], "ajustes": [] }
  "anexos": []              // opcional: [{ "titulo": "", "contenido": "Markdown" }]
}
```
Textos cortos: cifras en `metricas`, hechos en `partida`, la cadena de cálculo en `razonamiento` (cada paso con su valor). Nada de párrafos largos fuera de `conclusion` y anexos. `alerta: true` cuando el dato actual se aleja del estimado.

## Una entrada de `historial` (práctica de lectura de múltiplos, no tesis)
Una por semana y por empresa, una industria a la vez; si una empresa de la matriz reporta esa semana, va primero. La ventana va del cierre previo a su último reporte al cierre más reciente.
`{ "empresa", "ticker", "grupo", "desde", "hasta", "precio": [antes, después], "upa": [], "upa_limpia": [], "bono": [], "ev_ebitda": [empresa, mediana], "pares": { "Nombre": [antes, después] }, "noticia", "lectura": [3], "contraste": [3], "fuentes" }`
- Claude da los datos; Daniel escribe sus tres líneas (preguntas en `PREGUNTAS` de `app.js`) antes de ver el contraste. Su lectura se guarda tal cual y no se corrige.
- `upa` = 12 meses según reportes oficiales, no Yahoo (la cambia sin aviso); `upa_limpia` = sin extraordinarios. No usar cifras de las tesis.

## Avance (metas y criterios: `claude/proceso-inversion.md`, sección C)
La pestaña cuenta sola. Al revisar una entrega se agrega `{ "fecha", "en_fecha": bool, "sin_ayuda": bool, "puntos": { clave de PUNTOS: bool } }`: el puente como `puente` en su entrada de `historial`; el modelo de empresa como `modelo` en su tesis; los demás modelos y los casos patrimoniales en la lista `entregas` con `"tipo": "modelo | caso"`, sin ningún detalle del caso. En `puntos`, solo lo que esa entrega evaluó. `ramas_aprobadas`: nombres de `RAMAS`.

## Reglas de captura
1. Solo tesis reales que Daniel trabajó; nada de relleno.
2. `partida` no se reescribe. Si la tesis cambia de fondo, se cierra y se abre otra.
3. `evolucion` solo lleva hechos que confirman o refutan un elemento; actualizar `estado`, `ultimo` y `ultimo_fecha` de ese elemento (y la `metrica` afectada).
4. Antes de llenar `resultado` y `autoevaluacion`, Daniel dice primero qué ocurrió y qué se le escapó.
5. Datos y análisis de apoyo van en `anexos`.
6. Actualizar `"actualizado"`. Sin montos de patrimonio ni datos sensibles (repositorio público). Commits en español.
