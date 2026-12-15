# Bitácora de inversión

Sitio estático (GitHub Pages) con las tesis de Daniel: qué pasaba, a qué tesis llegó y con qué información, qué la confirmaba o refutaba, qué ocurrió y qué pudo pronosticar mejor. Claude captura; Daniel consulta.

## Regla permanente: todo esbelto
Código, datos, este archivo y cualquier log se mantienen mínimos. Antes de cerrar cada cambio: eliminar lo que ya no se usa o dejó de ser vigente, no duplicar información entre archivos, y preferir editar a agregar.

## Archivos
- `data/registros.json` — único lugar de los datos (lista `tesis`).
- `index.html`, `app.js`, `styles.css`, `marked.min.js` — el sitio; tocar solo si Daniel pide cambios. Al cambiarlos, subir `?v=` en `index.html`.
- `analisis/` — scripts y datos de apoyo (precios semanales vía GitHub Actions; hacer `git pull` antes de `push`).
- Contraseña: `PASS_HASH` (SHA-256) en `app.js`.

## Una tesis
```json
{
  "id": "AAAA-MM-tema", "titulo": "", "fecha": "AAAA-MM", "horizonte": "", "proxima_revision": "AAAA-MM-DD", "activos": [],
  "estado": "abierta | confirmada | refutada | mixta",
  "contexto": "Markdown. Qué pasaba y con qué información se contaba. Se congela al plantearla.",
  "tesis": "Conclusión falsable", "evidencia": ["Con qué información se llegó"],
  "elementos": [
    { "id": "c1", "tipo": "confirma", "texto": "", "umbral": "", "estado": "pendiente | cumplido | no cumplido" },
    { "id": "r1", "tipo": "refuta",   "texto": "", "umbral": "", "estado": "pendiente | activado | descartado" }
  ],
  "evolucion": [ { "fecha": "", "hecho": "", "elemento": "c1", "efecto": "confirma | refuta" } ],
  "resultado": null,        // al cerrar: { "fecha": "", "que_paso": "Markdown" }
  "autoevaluacion": null,   // al cerrar: { "mejor_pronostico": [], "se_escapo": [], "ajustes": [] }
  "anexos": []              // opcional: [{ "titulo": "", "contenido": "Markdown" }]
}
```

## Reglas de captura
1. Solo tesis reales que Daniel trabajó; nada de relleno.
2. El contexto no se reescribe. Si la tesis cambia de fondo, se cierra y se abre otra.
3. `evolucion` solo lleva hechos que confirman o refutan un elemento; actualizar el `estado` de ese elemento.
4. Antes de llenar `resultado` y `autoevaluacion`, Daniel dice primero qué ocurrió y qué se le escapó.
5. Datos y análisis de apoyo van en `anexos`.
6. Actualizar `"actualizado"`. Sin montos de patrimonio ni datos sensibles (repositorio público). Commits en español.
