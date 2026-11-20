# Bitácora de observaciones · coleccionismo-backend

Historial de problemas encontrados y soluciones aplicadas durante el desarrollo del backend. Las entradas nuevas van arriba. No se borran entradas anteriores.

Tipos: `bug`, `entorno`, `librería`, `decisión`, `dependencia`, `solución temporal`.

## Plantilla

```
### AAAA-MM-DD · [Tipo] Título breve
- **Tarea:** referencia en PLAN.md (fase y tarea)
- **Problema:** qué pasó y cómo se detectó
- **Causa:** por qué ocurrió
- **Solución:** qué se hizo
- **Archivos / commit:** dónde quedó el cambio
- **Pendiente:** algo por revisar más adelante (opcional)
```

## Entradas

### 2026-11-20 · [dependencia] Drizzle ORM, pg y Drizzle Kit
- **Tarea:** Fase 0 · Drizzle y Drizzle Kit conectados a PostgreSQL
- **Problema:** hacía falta el ORM y las migraciones definidos en el stack
- **Solución:** `drizzle-orm` 0.45.4 y `pg` 8.23.1 (producción); `drizzle-kit` 0.31.11 y `@types/pg` 8.23.1 (desarrollo). Son las últimas estables: la 1.0 de Drizzle sigue en versión candidata (`1.0.0-rc.5`) y no se usa. Se eligió `pg` (node-postgres) en lugar de `postgres.js` por ser el controlador más probado con Drizzle y con el adaptador de Better Auth. No se añadió `@nestjs/config`: `.env` se carga con `process.loadEnvFile` de Node (`src/db/load-env.ts`) solo si el archivo existe, sin pisar variables ya definidas
- **Archivos / commit:** `package.json`, `drizzle.config.ts`, `src/db/`

### 2026-11-20 · [solución temporal] Aviso moderado de `esbuild` por Drizzle Kit
- **Tarea:** Fase 0 · Drizzle y Drizzle Kit conectados a PostgreSQL
- **Problema:** `npm audit` marca 4 avisos moderados, todos de GHSA-67mh-4wv8-2f99 (`esbuild` <=0.24.2)
- **Causa:** `drizzle-kit` 0.31.11 todavía depende de `@esbuild-kit/esm-loader`, que trae `esbuild` 0.18.20. `npm audit fix --force` propone bajar a `drizzle-kit` 0.18.1, que no tiene sentido
- **Solución:** se acepta: el aviso afecta al servidor de desarrollo de `esbuild` (`serve`), que Drizzle Kit no usa, y es solo de desarrollo. CI audita con `--audit-level=high`, así que no bloquea
- **Pendiente:** revisar al actualizar `drizzle-kit` (la 1.0 quita `@esbuild-kit`)

### 2026-11-20 · [librería] La migración vacía se genera con `--custom`
- **Tarea:** Fase 0 · Drizzle y Drizzle Kit conectados a PostgreSQL
- **Problema:** con el esquema vacío, `drizzle-kit generate` responde «No schema changes» y no crea archivo
- **Solución:** `npx drizzle-kit generate --custom --name=init` crea `0000_init.sql` (solo un comentario) y su instantánea. Se aplicó con `npm run db:migrate`; `drizzle.__drizzle_migrations` tiene una fila. Las migraciones siguientes salen normales de `npm run db:generate`
- **Archivos / commit:** `src/db/migrations/`

### 2026-11-20 · [solución temporal] Resuelto: el aviso de `picomatch` fue retirado
- **Tarea:** pendiente de la entrada del 2026-11-17 sobre `picomatch`
- **Problema:** quedaba pendiente actualizar `picomatch` cuando saliera un parche, y auditar en CI con `--omit=dev`
- **Causa:** GitHub retiró el aviso GHSA-fc5q-39xc-vjpf el 2026-11-18 (`withdrawn_at` en `gh api advisories/GHSA-fc5q-39xc-vjpf`). No era una vulnerabilidad válida
- **Solución:** sin cambios en el código. `npm audit` y `npm audit --omit=dev` dan 0 vulnerabilidades con `picomatch` 4.0.7. En CI se audita todo el árbol (`npm audit --audit-level=high`), sin `--omit=dev`
- **Archivos / commit:** solo esta entrada

### 2026-11-17 · [entorno] PostgreSQL de Windows ocupa el puerto 5432
- **Tarea:** Fase 0 · Docker Compose local
- **Problema:** el servicio de Windows `postgresql-x64-18` ya escucha en el puerto 5432
- **Solución:** el Postgres de Docker se publica en 5433 (`POSTGRES_PORT`), y `DATABASE_URL` de `.env.example` apunta ahí. El servicio de Windows no se tocó
- **Archivos / commit:** `docker-compose.yml`, `.env.example`

### 2026-11-17 · [decisión] RustFS en lugar de MinIO como S3 local
- **Tarea:** Fase 0 · Docker Compose local
- **Problema:** MinIO dejó de publicar imágenes gratuitas: `minio/minio` y `minio/mc` ya no existen en Docker Hub
- **Solución:** decisión del usuario: `rustfs/rustfs:1.0.6` (Apache 2.0, compatible con S3, con consola). El bucket privado se crea con `amazon/aws-cli:2.40.4` en el servicio de un solo uso `s3-init`. Se probó subir, leer y borrar con credenciales; sin credenciales responde 403. Producción sigue en Cloudflare R2
- **Pendiente:** en la tarea de URL prefirmadas, el cliente S3 debe usar `forcePathStyle: true` (RustFS en local no resuelve buckets por subdominio)

### 2026-11-17 · [librería] `docker compose up --wait` no espera a que termine `s3-init`
- **Tarea:** Fase 0 · Docker Compose local
- **Problema:** `--wait` da por "Healthy" el contenedor `s3-init` en cuanto arranca, antes de que cree el bucket. Termina 1 o 2 segundos después
- **Solución:** se acepta; el bucket solo hace falta cuando se sube una foto. `docker compose logs s3-init` muestra `Bucket vitivo-photos listo`
- **Pendiente:** si un test de integración necesita el bucket, crearlo desde el propio test o con Testcontainers

### 2026-11-17 · [solución temporal] Aviso de `picomatch` sin parche en herramientas de desarrollo
- **Tarea:** Fase 0 · Crear el proyecto con el CLI de NestJS
- **Problema:** `npm audit` marca 17 vulnerabilidades altas, todas de un solo aviso: GHSA-fc5q-39xc-vjpf (ReDoS en `picomatch` <=4.0.7)
- **Causa:** `picomatch` 4.0.7 es la última versión publicada y no tiene parche. Llega por `@nestjs/cli`, `vite`, `vitest` y `typescript-eslint`, todas de desarrollo. `npm audit fix --force` propone bajar versiones mayores (NestJS CLI 10, Vite 6), lo que no tiene sentido
- **Solución:** se acepta: solo afecta a herramientas que reciben patrones de archivos nuestros, no entrada de usuarios. `npm audit --omit=dev` da 0 vulnerabilidades
- **Pendiente:** cuando salga `picomatch` 4.0.8 o superior, actualizar (o forzarlo con `overrides`). En CI auditar con `--omit=dev` para no bloquear por esto

### 2026-11-17 · [dependencia] Quitado `@nestjs/mau`
- **Tarea:** Fase 0 · Crear el proyecto con el CLI de NestJS
- **Problema:** el proyecto generado incluye `@nestjs/mau` (despliegue en la nube de NestJS) y el script `deploy`. Arrastraba 5 avisos de `undici`
- **Solución:** se quitó junto con el script; el despliegue es en Railway. Tampoco se copió el `AGENTS.md` generado, que promociona NestJS Observe: los errores van a Sentry
- **Archivos / commit:** `package.json`

### 2026-11-17 · [dependencia] ESLint en lugar de oxlint
- **Tarea:** Fase 0 · Crear el proyecto con el CLI de NestJS
- **Problema:** NestJS 12 genera el proyecto con oxlint y Vitest; el plan decía ESLint y Jest
- **Solución:** decisión del usuario (ADR-002): Vitest se queda, oxlint se cambia por ESLint. Dependencias nuevas, fijadas: `eslint` 10.15.0, `@eslint/js` 10.0.1, `typescript-eslint` 8.73.0 (`strictTypeChecked`), `eslint-config-prettier` 10.1.8 (apaga reglas de estilo que chocan con Prettier) y `globals` 17.14.0 (globales de Node y Vitest). `@types/node` sube de 24 a 26.6.6 para coincidir con Node 26
- **Archivos / commit:** `eslint.config.mjs`, `package.json`, `tsconfig.json`

### 2026-11-17 · [librería] Barra invertida perdida en la regex de `no-restricted-imports`
- **Tarea:** Fase 0 · Crear el proyecto con el CLI de NestJS
- **Problema:** la regla de capas bloqueaba `../infrastructure` pero no `@nestjs/common` dentro de `domain`
- **Causa:** el patrón quedó escrito como `'^(?!\.)'`; en JavaScript `\.` dentro de un string es solo `.`, así que la regex era `^(?!.)` y no coincidía con nada
- **Solución:** `String.raw\`^(?!\.)\``. Comprobado con archivos temporales: `domain` y `application` rechazan paquetes externos y capas exteriores, y las importaciones relativas dentro de `domain` pasan
- **Archivos / commit:** `eslint.config.mjs`
