# El Calculista

Calculadoras de sueldo, impuestos y finanzas para [elcalculista.es](https://elcalculista.es).

## Cómo funciona

- `index.html`: plantilla con el motor de todas las calculadoras.
- `seo.json`: títulos, descripciones y preguntas frecuentes de las calculadoras fijas.
- `calcs/*.json`: calculadoras creadas por la fábrica (una por archivo).
- `build.mjs`: genera la web estática en `dist/` (`node build.mjs`).

Cada push a `main` ejecuta GitHub Actions, que construye la web y la publica en la rama `web`. Hostinger despliega la rama `web` en `public_html`.

## Añadir una calculadora

Crea `calcs/<id>.json` con el formato de la fábrica (campos `f`, resultados `o` con fórmulas, `how` y opcionalmente `faq`) y haz push a `main`.
