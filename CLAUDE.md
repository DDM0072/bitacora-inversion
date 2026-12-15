# Bitácora de inversión — reglas para Claude

Sitio estático (GitHub Pages) donde Daniel registra sus tesis de inversión y cómo se comparan con lo que ocurrió. Claude hace la captura; Daniel lo consulta desde el celular o la compu.

**Propósito:** saber qué estaba pasando, a qué tesis llegó y con qué información, qué la confirmaba o refutaba, qué ocurrió y qué pudo haber pronosticado mejor. **No** es un registro de cada cambio de trabajo.

## Archivos
- `data/registros.json` — único lugar de los datos (lista `tesis`).
- `index.html`, `app.js`, `styles.css`, `marked.min.js` — el sitio. No tocar salvo que Daniel pida cambios de diseño. Si se cambian, subir el número `?v=` en `index.html`.
- `analisis/` — scripts y datos de apoyo (p. ej. descarga semanal de precios con GitHub Actions).
- Contraseña: `PASS_HASH` en `app.js` (SHA-256).

## Una tesis = 6 partes
```json
{
  "id": "AAAA-MM-tema-corto",
  "titulo": "Frase corta",
  "fecha": "AAAA-MM",
  "estado": "abierta | confirmada | refutada | mixta",
  "horizonte": "texto",
  "proxima_revision": "AAAA-MM-DD",
  "activos": ["TICKER"],
  "contexto": "1. Markdown: qué pasaba (mercado, macro, situación) y con qué información se contaba. Se escribe al plantearla y NO se edita después.",
  "tesis": "2. La conclusión, falsable",
  "evidencia": ["2. Con qué información se llegó a ella"],
  "elementos": [
    { "id": "c1", "tipo": "confirma", "texto": "...", "umbral": "opcional", "estado": "pendiente | cumplido | no cumplido" },
    { "id": "r1", "tipo": "refuta",   "texto": "...", "umbral": "opcional", "estado": "pendiente | activado | descartado" }
  ],
  "evolucion": [ { "fecha": "AAAA-MM-DD", "hecho": "4. Qué ocurrió", "elemento": "c1", "efecto": "confirma | refuta" } ],
  "resultado": null,
  "autoevaluacion": null,
  "anexos": [ { "titulo": "...", "contenido": "Markdown: datos, tablas o análisis de apoyo" } ]
}
```
Al cerrar: `"resultado": { "fecha": "...", "que_paso": "Markdown" }` y
`"autoevaluacion": { "mejor_pronostico": [], "se_escapo": [], "ajustes": [] }`, y `estado` pasa a confirmada / refutada / mixta.

## Reglas de captura
1. **Solo se registran tesis reales que Daniel trabajó.** No crear tesis a partir de la memoria ni "de relleno".
2. **Contexto congelado:** se escribe al plantear la tesis y no se reescribe. Si la tesis cambia de fondo, es una tesis nueva (cerrar la anterior con su autoevaluación).
3. **Evolución = solo hechos que confirman o refutan** un elemento. Avances de trabajo, ajustes de redacción o pasos intermedios no se registran.
4. Al registrar un hecho, actualizar el `estado` del elemento afectado.
5. **Antes de llenar `resultado` y `autoevaluacion`, pedir a Daniel que diga primero qué ocurrió y qué se le escapó** (Fase 4). No inventar autoevaluación.
6. Material profundo (datos, modelos, tablas) va en `anexos`, no en la tesis.
7. Actualizar `"actualizado"` en cada cambio. No guardar montos de patrimonio ni datos sensibles: el repositorio es público.
8. Commits en español y descriptivos.
