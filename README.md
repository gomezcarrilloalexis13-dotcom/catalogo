# Catálogo en línea · Soluciones en tu Negocio

Página pública con los equipos disponibles de la tienda. Se actualiza sola: cada
15 s consulta la función `catalogo` de Supabase (que vive en el proyecto de la
app de escritorio y lee el inventario en vivo, solo con datos de venta).

- Enlace para clientes: https://gomezcarrilloalexis13-dotcom.github.io/catalogo/
- Demostración con datos de ejemplo: https://gomezcarrilloalexis13-dotcom.github.io/catalogo/?demo

## Trabajar en él

```bash
npm install
npm run dev      # http://localhost:5173  (agrega ?demo para datos de ejemplo)
npm test
npm run build
```

Cada cambio que llega a `main` se prueba, se compila y se publica solo
(GitHub Actions → GitHub Pages, ver `.github/workflows/publicar.yml`).

Para usar otra dirección de la función: variable `VITE_CATALOGO_URL` al compilar.
