# coleccionismo-backend

API de Vitivo: NestJS, PostgreSQL con Drizzle, Better Auth, Redis con BullMQ y almacenamiento compatible con S3.

Requiere Node 26 o superior y Docker.

```bash
npm install
cp .env.example .env
npm run services:up # PostgreSQL, Redis y S3 local (RustFS)
npm run start:dev   # API en http://localhost:3000
npm test            # pruebas unitarias
npm run lint
```

La lista completa de comandos está en `CLAUDE.md`.

- Contexto y reglas: `CLAUDE.md`
- Modelo de datos: `docs/MODELO_DATOS.md`
- Problemas y soluciones: `BITACORA.md`
- Variables de entorno: `.env.example`

Para empezar: abrir Claude Code en esta carpeta y escribir `/siguiente`.
