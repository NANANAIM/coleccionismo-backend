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

### 2026-12-16 · [entorno] El CI no pudo descargar la imagen de PostgreSQL de Docker Hub
- **Tarea:** Fase 1 · Better Auth con el adaptador de Drizzle (commit 15aa281)
- **Problema:** en el run 49902398048, todos los pasos del trabajo de calidad pasaron hasta `test:e2e`, que falló al iniciar Testcontainers: Docker Hub respondió `toomanyrequests: too many failed login attempts for username or IP address` y, en un reintento, `unauthorized: incorrect username or password` al pedir `postgres:18.7-alpine`. Tres intentos, el mismo fallo. Gitleaks en verde
- **Causa:** externa al código. El workflow no inicia sesión en Docker Hub; el bloqueo es entre el runner de GitHub (su IP o sus credenciales) y Docker Hub. El CI del commit anterior pasó una hora antes con la misma configuración, y los 44 e2e pasan en local con Docker
- **Pendiente:** volver a ejecutar el CI más tarde; `main` no se puede actualizar sin él en verde. Si se repite, evitar Docker Hub en el CI: imagen desde `public.ecr.aws/docker/library/postgres` o `mirror.gcr.io/library/postgres`, la misma en `docker-compose.yml` y en `test/setup/postgres.global-setup.ts`

### 2026-12-16 · [dependencia] better-auth 1.7.30: registro, sesión, verificación y recuperación por correo
- **Tarea:** Fase 1 · Better Auth con el adaptador de Drizzle: registro e inicio de sesión con correo, verificación de correo y recuperación de contraseña
- **Dependencia y motivo:** investigada antes con `investigador-dependencias`. `better-auth` 1.7.30 (fijada, MIT, 2026-12-07; no se usan 1.7.0-rc.6 ni 1.8.0-beta.13). Es la decisión de `CLAUDE.md` para cuentas; su adaptador (`better-auth/adapters/drizzle`, que trae `@better-auth/drizzle-adapter` 1.7.30) pide `drizzle-orm ^0.45.2`, compatible con 0.45.4. Trae su propio `zod` 4 y `kysely`. Ya corrige GHSA-965c-763c-88jm (crítico, Magic Link), GHSA-4wq4-2ppv-q3hg (crítico, plugin de Expo) y GHSA-9hm7-xhfp-cx58 (moderado, `email_verified` de OAuth). Se descartó `@thallesp/nestjs-better-auth` 2.8.1: es de la comunidad, exige peers que no usamos (`@nestjs/graphql`, `@nestjs/websockets`, `graphql`, `qs`), registra su propio guard global (choca con `@Public()`) y su rama 3.0 está en rc. `@better-auth/expo` no se instala todavía (va con la tarea de la app, en 1.7.30 o superior)
- **Solución:** módulo `auth`. `infrastructure/better-auth.ts` es el único lugar que configura Better Auth: `basePath: '/auth'`, UUID generados por PostgreSQL (`generateId: 'uuid'`), contraseñas de 10 a 128, correo sin verificar puede iniciar sesión, `freshAge` de 5 minutos para `DELETE /me`, `trustedOrigins` igual a `CORS_ORIGINS`, desactivadas `delete-user`, `update-user` y `change-email`. Se montó a mano con `toNodeHandler` en `configureApp`, antes de `app.init()`: así queda delante del body parser de Nest sin necesidad de `bodyParser: false` (comprobado en e2e y con curl). Esquema de las tablas `user`, `session`, `account` y `verification` escrito a mano con las columnas que pide la 1.7.30 (migración `0001_auth`); revisarlo en cada actualización. CORS pasa a `credentials: true`
- **Decisiones:** (1) `revokeSessionsOnPasswordReset: true`: cambiar la contraseña con el enlace cierra todas las sesiones abiertas. (2) Los correos no se esperan (`await`) dentro de Better Auth, para no revelar por el tiempo de respuesta si un correo tiene cuenta; un fallo del proveedor se registra sin dirección ni enlace (test e2e con un proveedor que falla). (3) Correos en texto plano, en español e inglés a la vez, porque al registrarse todavía no hay idioma guardado. (4) Better Auth exige `name` en `sign-up/email`: la app envía `name: ''`; el nombre público es el alias del perfil. (5) Sin proveedor de correo real todavía: `LoggingEmailSender` escribe el correo en el registro fuera de producción y, en producción, solo un aviso sin datos personales
- **Problema:** el e2e de verificación esperaba 200 y `verify-email` responde 302 hacia el `callbackURL` del enlace (`/` si la app no manda uno al registrarse). Es el comportamiento de Better Auth; el test se ajustó a 302 y sigue comprobando que la cuenta queda verificada
- **Entorno:** la API ya no arranca sin `BETTER_AUTH_SECRET` de 32 caracteres o más (`auth-config.ts`, sin mostrar el valor). El `.env` local tenía el secreto vacío; se generó uno aleatorio con `crypto.randomBytes(32)`
- **Revisión (`revisor-autorizacion`) y cambios:** (1) `disabledPaths` compara la ruta exacta, así que no cubre rutas con parámetros ni las que agregue una versión nueva. Se invirtió: `presentation/auth-routes.ts` deja pasar solo las rutas que entrega esta tarea (`sign-up/email`, `sign-in/email`, `sign-out`, `get-session`, `verify-email`, `send-verification-email`, `request-password-reset`, `reset-password` y `reset-password/<token>`); el resto responde 404, entre ellas `list-sessions` (devuelve los tokens de sesión), `list-accounts`, `link-social`, `get-access-token`, `change-password`, `revoke-*`, `update-session` y `verify-password`. Se comprobó que los e2e nuevos fallan sin la lista. `sign-in/social` se abre con la tarea de Google y Apple. (2) El correo con enlace solo se escribe en el registro con `NODE_ENV` igual a `development` o `test`; antes era «todo lo que no sea production», y un despliegue sin `NODE_ENV` habría registrado enlaces de recuperación válidos. (3) En producción `BETTER_AUTH_URL` debe ser https. (4) `verificador-terminado` marcó un error de lint en el e2e (`createNestApplication({ logger: false })`); se cambió por `useLogger(false)`
- **Pendiente:** (0) **Decisión del usuario:** `sign-up/email` con un correo ya registrado responde 422 y un correo nuevo 200, así que el registro revela qué correos tienen cuenta (la recuperación y el inicio de sesión no lo revelan). Better Auth da la misma respuesta en los dos casos solo con `autoSignIn: false` o `requireEmailVerification: true`; cualquiera de las dos cambia el contrato. (1) Elegir proveedor de correo (cuenta externa: decisión del usuario), tarea nueva en `PLAN.md`. (2) La app debe mandar `callbackURL` al registrarse y `redirectTo` al pedir la recuperación (página web o enlace de la app). (3) El límite de peticiones de Better Auth solo está activo en producción y en memoria; Better Auth guardó `ipAddress` vacío en local. En la tarea de límite de peticiones, configurar la cabecera de IP del proxy de Railway (`advanced.ipAddress`) y decidir si pasa a Redis. (4) Revisar los avisos de seguridad de Better Auth en cada actualización: es una pieza crítica. (5) Antes de Google y Apple: configurar `account.accountLinking` para que nadie pueda registrar el correo de otra persona con su contraseña y conservar el acceso cuando esa persona entre con Google (el correo sin verificar puede iniciar sesión). (6) Antes del despliegue: `trust proxy` en Express detrás de Railway (IP real y cookie `Secure`) y decidir el dominio de la web: la cookie es `SameSite=Lax`, así que la web y la API deben estar en el mismo sitio (`app.` y `api.` del mismo dominio). (7) Falta un índice por `session.expires_at` para limpiar sesiones vencidas

### 2026-12-16 · [dependencia] @nestjs/cli 12.0.15 y refresco de cross-spawn y minimatch por npm audit
- **Tarea:** Fase 0 · Actualizar dependencias con avisos altos o críticos de `npm audit`
- **Dependencia y motivo:** investigado antes con `investigador-dependencias`. `@nestjs/cli` 12.0.13 → 12.0.15 (fijada; última estable 12.x, versión menor): la anterior traía `minimatch` con un aviso alto (GHSA-cf2h-pxjq-68xw). `npm update cross-spawn minimatch` sube en el lockfile `cross-spawn` 7.0.6 → 7.1.2 (GHSA-ghv9-86vm-4v8m crítico, GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f altos: inyección de comandos en Windows; lo traen `eslint`, `execa` de Stryker y `foreground-child` de testcontainers) y `minimatch` de la raíz 11.0.5 → 11.0.9. Sin `overrides`: los rangos de quienes las traen ya aceptan las versiones corregidas. Se descartó `cross-spawn` 8.0.0 (mayor sin necesidad)
- **Comprobación:** `npm audit --audit-level=high` y `--omit=dev` salen en 0; una sola copia de `cross-spawn` (7.1.2). Tipos, lint, Prettier, 18 unitarias, 27 de `scripts/`, build, `openapi:check` y 14 e2e en verde
- **Entorno:** npm ahora avisa de paquetes con scripts de instalación no aprobados (`npm warn install-scripts`, revisar con `npm install-scripts ls`). No impidió la instalación; revisarlo cuando se actualice npm
- **Pendiente:** quedan avisos moderados y bajos solo de herramientas de desarrollo (`esbuild` vía `drizzle-kit`, `glob`, `qs`, copias anidadas de `minimatch` en Stryker y testcontainers). Revisar con nuevas versiones de `@stryker-mutator/core`, `testcontainers` y `drizzle-kit`

### 2026-12-16 · [decisión] CORS solo para los orígenes de `CORS_ORIGINS`
- **Tarea:** Fase 0 · [general] Prueba de punta a punta con `GET /health` (parte web)
- **Problema:** la app web (`localhost:8081`) no podía leer las respuestas de la API (`localhost:3000`): el backend no tenía CORS
- **Solución:** `parseCorsOrigins` (`src/shared/presentation/cors.ts`, 6 tests) lee `CORS_ORIGINS`: orígenes http(s) exactos separados por comas, sin comodín, ruta ni credenciales; si alguno es inválido, el arranque falla con un mensaje que no repite el valor. `configureApp(app, env)` activa CORS solo con esa lista. e2e `test/cors.e2e-spec.ts`: un origen listado recibe la cabecera, también en la petición previa (OPTIONS); otro origen no; sin la variable, nadie. `CORS_ORIGINS` agregada a `.env.example`
- **Archivos / commit:** `18179e6`
- **Pendiente:** `npm audit --audit-level=high` falla por avisos nuevos (crítico en `cross-spawn`, alto en `minimatch` vía `@nestjs/cli` 12.0.13; corrección en 12.0.15). No los trajo este cambio; quedan como tarea en `../PLAN.md`

### 2026-11-22 · [dependencia] Stryker para las pruebas de mutación de `domain`
- **Tarea:** Fase 0 · Stryker sobre `domain` con su comando y una ejecución semanal en GitHub Actions
- **Motivo:** la cobertura solo dice qué líneas se ejecutaron. La mutación mide si los tests detectan cambios en el código (`docs/CALIDAD.md`, sección 4)
- **Solución:** se instalan `@stryker-mutator/core` 10.1.1 y `@stryker-mutator/vitest-runner` 10.1.1, solo de desarrollo y fijadas. El runner admite Vitest 2 o superior y funciona con el 4.1.12. `stryker.config.json` muta `src/**/domain/**/*.ts` (sin `*.spec.ts`) con `coverageAnalysis: perTest` y umbrales `high` 70, `low` 60 y `break` 60. El informe HTML queda en `reports/mutation/`, que va a `.gitignore`. `.github/workflows/mutation.yml` lo ejecuta los lunes a las 06:00 UTC y con `workflow_dispatch`, y sube el informe como artefacto (`actions/upload-artifact` v7.0.2, fijada por hash) aunque falle. No se instaló `@stryker-mutator/typescript-checker`: con un solo archivo de dominio no aporta, y se puede sumar si aparecen muchos mutantes que no compilan. `npm audit --audit-level=high` sigue en 0
- **Comprobación:** con el `domain` actual (`health-report.ts`) la puntuación es 100 % (8 de 8 mutantes eliminados) y tarda unos 10 s. Con un archivo temporal de `domain` sin tests bajó a 50 % y salió con código 1 («under breaking threshold 60»). Se comprobó sin tocar ningún test
- **Problema:** una ejecución en Windows tardó cerca de una hora y terminó con el aviso «An unexpected error occurred during test runner disposal … EACCES». Además dejó sin borrar el sandbox `.stryker-tmp/`, una copia completa del repo: ESLint dio 9 errores sobre esa copia y Vitest duplicó los tests (24 en lugar de 12). No se pudo reproducir: cinco ejecuciones seguidas tardaron entre 9 y 11 s, sin avisos, y borraron su sandbox
- **Solución:** `.stryker-tmp/` y `reports/` quedan excluidos de ESLint (`ignores`), de Vitest (`exclude` en los dos configs) y de `tsconfig.json`. El workflow tiene `timeout-minutes: 30`
- **Comprobación en GitHub:** después de pasar a `main` se lanzó a mano (`gh workflow run mutation.yml`, ejecución 45041932575): 100 % en 59 s y el artefacto `informe-mutacion` (76 KB) se subió bien. Antes de estar en `main`, GitHub respondía 404 a `workflow_dispatch`, porque solo permite lanzar a mano workflows que existen en la rama por defecto
- **Pendiente:** si el cuelgue vuelve a pasar en Windows, probar `concurrency` más bajo en `stryker.config.json` (hoy abre 11 procesos)
- **Archivos / commit:** `stryker.config.json`, `.github/workflows/mutation.yml`, `package.json`, `eslint.config.mjs`, `vitest.config.ts`, `vitest.config.e2e.ts`, `tsconfig.json`, `.gitignore`

### 2026-11-22 · [decisión] `openapi.json` exportado al repo y comprobado en CI
- **Tarea:** Fase 0 · Exportar `openapi.json` al repo y comprobar en CI que coincide con el código
- **Solución:** `src/openapi-export.ts` (`npm run openapi:export`) compila con `nest build` y escribe `openapi.json` en la raíz, con dos espacios de sangría y salto de línea final (`serializeOpenApiDocument`). Usa `NestFactory.create(AppModule, { preview: true })`: NestJS arma el grafo de módulos sin ejecutar los providers, así que el pool de `pg` no se crea y no hace falta `DATABASE_URL`. Se exporta desde `dist/` y no con Vite porque el documento sale de los metadatos de decoradores, y así es el mismo compilador que en producción. `npm run openapi:check` regenera el archivo y ejecuta `git ls-files --error-unmatch` y `git diff --exit-code`. El CI lo ejecuta después del build. El e2e `test/openapi-contract.e2e-spec.ts` compara el archivo con el documento que genera la app
- **Problemas:** (1) `git diff --exit-code` sola da 0 si el archivo no está en git: un `openapi.json` nunca subido habría pasado el check. Por eso se añadió `git ls-files --error-unmatch`. (2) La regla `@typescript-eslint/no-unsafe-class-instance-assignment` marca el objeto de opciones de `NestFactory.create`, porque `NestApplicationContextOptions` es una clase solo con campos que Nest no exporta en su entrada pública. Se desactivó en esa línea con el motivo escrito. (3) `prettier --write src` reformateó los JSON de `src/db/migrations/meta`; se restauraron con git. No usar `--write` sobre `src` entero: usar `npm run format`, que solo toca `*.ts`
- **Comprobación:** el e2e falló primero con ENOENT (el archivo no existía). La exportación corrió sin `DATABASE_URL` en el entorno. Con el archivo sin agregar a git, el check salió con 1. Al cambiar a propósito una descripción en `health.controller.ts`, el check salió con 1 y mostró el diff; sin exportar, el e2e también falló. Restaurado, todo pasa. A mano: el `/docs/json` que sirve la API compilada es igual a `openapi.json`. Docker Desktop estaba cerrado y hubo que abrirlo para las e2e
- **Archivos / commit:** `src/openapi-export.ts`, `src/shared/presentation/openapi.ts`, `openapi.json`, `package.json`, `test/openapi-contract.e2e-spec.ts`, `.github/workflows/ci.yml`

### 2026-11-22 · [decisión] Umbrales de cobertura por capa y `npm audit` en CI
- **Tarea:** Fase 0 · Umbrales de cobertura en CI y `npm audit`
- **Problema:** por defecto Vitest solo mide los archivos que importa algún test, así que un archivo de `domain` sin tests no aparecería en el informe y no bajaría el porcentaje
- **Solución:** en `vitest.config.ts`, `coverage.include: ['src/**/*.ts']` (sin `*.spec.ts` ni migraciones) para medir todo el código, y umbrales por glob: `src/**/domain/**` 90 % de líneas y `src/**/application/**` 80 % (`docs/CALIDAD.md`, sección 4). El CI cambia `npm test` por `npm run test:cov` y añade `npm audit --audit-level=high` justo después de `npm ci`. No se añadió ninguna dependencia: `@vitest/coverage-v8` ya estaba instalado
- **Comprobación:** con un archivo temporal sin tests en `health/domain`, `test:cov` terminó con «Coverage for lines (25%) does not meet "src/**/domain/**" threshold (90%)» y código 1. Ya sin ese archivo pasa: `domain` 100 % y `application` 92,3 %. La constante `DATABASE_PING` de `database-ping.ts` cuenta como línea sin cubrir, porque solo la usa el módulo de NestJS. `npm audit --audit-level=high` sale con 0 (hay 11 avisos moderados, ya aceptados más abajo) y con `--audit-level=moderate` sale con 1, así que el nivel sí filtra
- **Archivos / commit:** `vitest.config.ts`, `.github/workflows/ci.yml`

### 2026-11-20 · [decisión] CI con GitHub Actions y gitleaks como programa directo
- **Tarea:** Fase 0 · GitHub Actions: lint, tipos, tests y gitleaks
- **Solución:** `.github/workflows/ci.yml` se ejecuta en cada pull request y en cada push a `desarrollo`, con dos trabajos en paralelo: `quality` (tipos, lint, Prettier, unitarias, build y e2e con Testcontainers) y `secrets` (gitleaks sobre todo el historial, `fetch-depth: 0`). gitleaks 8.30.1 se descarga como programa y se verifica su SHA-256 fijado en el flujo, en lugar de usar `gitleaks-action`: la versión queda fijada y no depende de la licencia que esa acción exige a organizaciones. `actions/checkout` y `actions/setup-node` van fijadas por hash de commit; permisos `contents: read`; un push nuevo cancela la ejecución anterior de la misma rama
- **Comprobación:** antes de subir, gitleaks local sobre el historial (8 commits) y los archivos: sin hallazgos. Para no confiar en un verde vacío, en un repo desechable gitleaks detectó un token de GitHub falso aunque se había borrado en un commit posterior, y terminó con código 1. En GitHub: el push a `desarrollo` (ejecución 44769179210) y el pull request de prueba #1 hacia `main` (ejecución 44769576873, evento `pull_request`) pasaron en verde; `quality` tarda unos 65 s y `secrets` unos 10 s. El pull request se cerró sin fusionar
- **Pendiente:** el repo es privado; cada ejecución consume minutos del cupo gratuito de GitHub Actions (2.000 al mes). Al actualizar acciones, actualizar hash y comentario de versión juntos
- **Archivos / commit:** `.github/workflows/ci.yml`

### 2026-11-20 · [dependencia] Testcontainers para las pruebas e2e
- **Tarea:** Fase 0 · Vitest, Supertest y Testcontainers
- **Solución:** `@testcontainers/postgresql` 12.2.2 (desarrollo; trae `testcontainers` 12.2.2). Un *global setup* de Vitest (`test/setup/postgres.global-setup.ts`) levanta `postgres:18.7-alpine` (la misma imagen de `docker-compose.yml`) en un puerto aleatorio, aplica las migraciones y pasa la URL a los workers con `provide`/`inject`; `test/setup/database-env.ts` la pone en `DATABASE_URL`. `vitest.config.e2e.ts` ya no lee `.env`, así que las e2e no pueden tocar la base de desarrollo. Comprobado: con `services:down` las e2e pasan (unos 30 s con la imagen ya descargada) y al terminar no queda ningún contenedor. Sin Docker el error dice «¿Está abierto Docker Desktop?»
- **Decisión:** Redis con Testcontainers se añade cuando llegue BullMQ (decisión del usuario), no antes
- **Archivos / commit:** `vitest.config.e2e.ts`, `test/setup/`, `test/testcontainers.e2e-spec.ts`

### 2026-11-20 · [solución temporal] Avisos moderados de `glob` y `minimatch` por Testcontainers
- **Tarea:** Fase 0 · Vitest, Supertest y Testcontainers
- **Problema:** `npm audit` pasa de 4 a 11 avisos moderados. Los 7 nuevos son GHSA-3g3m-2fjr-6pw4 (`glob` 10.5.0) y su `minimatch`, que llegan por `testcontainers` → `archiver` → `archiver-utils`
- **Causa:** `archiver` 7.0.1 todavía depende de `glob` 10. `npm audit fix --force` propone bajar a `@testcontainers/postgresql` 10.10.4
- **Solución:** se acepta: solo de desarrollo, y `archiver` solo se usa para copiar archivos a contenedores, que no hacemos. CI audita con `--audit-level=high`
- **Pendiente:** revisar al actualizar `testcontainers`

### 2026-11-20 · [bug] La API se caía cuando PostgreSQL cerraba una conexión inactiva
- **Tarea:** Fase 0 · OpenAPI y endpoint `GET /health` (detectado en la prueba manual)
- **Problema:** al detener el contenedor de PostgreSQL, el proceso de la API terminaba en vez de responder 503 en `/health`, y no volvía cuando la base regresaba
- **Causa:** `pg` emite `error` en el pool cuando el servidor cierra una conexión inactiva (código `57P01`). Sin un escuchador, Node termina el proceso. Además, el volcado del error incluye los parámetros de conexión con la contraseña
- **Solución:** `createPool` siempre registra un escuchador de `error`; `DatabaseModule` registra solo el código como aviso (`Conexión inactiva cerrada por PostgreSQL (57P01)`). Tests que lo reproducían antes del arreglo: `src/db/database.spec.ts` (emitir `error` en el pool lanzaba la excepción) y `test/database.e2e-spec.ts` (matar la conexión con `pg_terminate_backend` dejaba un error no manejado). También se añadió `connectionTimeoutMillis: 5000` para no esperar indefinidamente si la base no responde. Prueba manual: con Postgres detenido `/health` da 503, y al volver da 200 sin reiniciar la API
- **Archivos / commit:** `src/db/database.ts`, `src/db/database.module.ts`

### 2026-11-20 · [librería] `@nestjs/swagger` descarta `security: []`
- **Tarea:** Fase 0 · OpenAPI y endpoint `GET /health`
- **Problema:** el test esperaba que `/health` saliera en OpenAPI con `security: []` (sin autenticación). Con `@ApiSecurity({})` sale `[{}]`, que significa "autenticación opcional"; poniendo `[]` en los metadatos, la librería lo filtra por estar vacío
- **Solución:** se cambió la aserción del test (cambio de requisito, no para forzar que pase): ahora comprueba que ni la operación ni el documento exigen autenticación, que hoy es la forma pública. El decorador `@Public()` solo marca el metadato `isPublic` para el futuro guard global
- **Pendiente:** en la fase 1, al añadir seguridad global de sesión en OpenAPI, documentar los endpoints `@Public()` como sin autenticación (por ejemplo, ajustando el documento en `buildOpenApiDocument`)

### 2026-11-20 · [dependencia] `@nestjs/swagger` 12.1.2
- **Tarea:** Fase 0 · OpenAPI y endpoint `GET /health`
- **Solución:** genera la especificación OpenAPI desde los decoradores; la app generará su cliente tipado desde ella. Swagger UI en `/docs` y JSON en `/docs/json`, solo si `NODE_ENV` no es `production` (comprobado: en producción ambas rutas dan 404). Sus dependencias opcionales `class-validator` y `class-transformer` se instalarán con el primer DTO de entrada
- **Archivos / commit:** `package.json`, `src/shared/presentation/openapi.ts`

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
