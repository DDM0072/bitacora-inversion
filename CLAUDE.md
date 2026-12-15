# Bitácora de inversión — reglas para Claude

Sitio estático (GitHub Pages) donde Daniel y Claude registran tesis, hipótesis macro, decisiones de portafolio y lecciones. Claude hace la captura; Daniel lo consulta desde el celular o la compu.

## Archivos
- `data/registros.json` — **único lugar donde viven los datos.** Todo registro nuevo o cambio va aquí.
- `index.html`, `app.js`, `styles.css` — el sitio. No tocar salvo que Daniel pida cambios de diseño.
- La contraseña se valida contra `PASS_HASH` en `app.js` (SHA-256). Para cambiarla, recalcular el hash.

## Estructura de un registro
```json
{
  "id": "AAAA-MM-tema-corto",
  "titulo": "Frase corta y clara",
  "tipo": "Tesis de inversión | Macro / hipótesis | Portafolio | Ejercicio",
  "estado": "borrador | activa | en revisión | cerrada",
  "fecha": "AAAA-MM o AAAA-MM-DD",
  "proxima_revision": "AAAA-MM-DD",
  "horizonte": "texto",
  "activos": ["TICKER"],
  "etiquetas": ["..."],
  "tesis": "Una o dos frases, falsable",
  "confirma": ["Qué la haría verdadera, idealmente con umbral"],
  "refuta": ["Qué la refutaría"],
  "conclusion": "Dónde estamos hoy (se actualiza en cada revisión)",
  "secciones": [{ "titulo": "...", "contenido": "Markdown, se permiten tablas" }],
  "escenarios": [{ "nombre": "...", "prob": "opcional", "descripcion": "...", "disparador": "..." }],
  "riesgos": [{ "riesgo": "...", "severidad": "alta | media | baja", "mitigante": "qué vigilar" }],
  "seguimiento": [{ "fecha": "...", "titulo": "...", "estimado": "...", "real": "vacío si está pendiente", "nota": "..." }],
  "retro": { "fortalezas": [], "brechas": [], "sesgos": [], "ajustes": [] }
}
```

## Reglas de captura
1. **Ficha rápida primero**: `tesis`, `confirma`, `refuta` y `conclusion` deben bastar para recontextualizarse en un minuto.
2. Las secciones profundas (macro → sector → empresa, valuación, evidencia) van en `secciones`, con mecanismo y rezago explícitos.
3. **Seguimiento**: nunca borrar entradas; agregar una nueva por revisión con estimado vs. real. Si el real está pendiente, dejar `real` vacío.
4. **Fase 4**: antes de llenar un `real`, pedir a Daniel que diga primero qué ocurrió y qué supuesto falló.
5. `retro` refleja lo discutido en sesión: brechas concretas, sesgos con el porqué, ajustes al modelo mental. No inventar retroalimentación que no se haya dado.
6. Actualizar `"actualizado"` (fecha del archivo) en cada cambio.
7. No guardar montos de patrimonio ni datos personales sensibles: el repositorio es público.
8. Commits en español y descriptivos (p. ej. "Walmart: revisión Q4, margen real 4.4%").
