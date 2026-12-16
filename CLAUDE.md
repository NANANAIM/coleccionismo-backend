# coleccionismo-backend

API de Vitivo en Node.js. Lee también `../CLAUDE.md` para el contexto general y `../docs/` para producto, juego y estándares.

## Stack

- Framework: NestJS 12 (TypeScript estricto, ESM), como monolito modular.
- Base de datos: PostgreSQL. ORM: Drizzle (migraciones con Drizzle Kit).
- Autenticación: Better Auth con el adaptador de Drizzle. Correo y contraseña, Google y Apple. Los datos de cuentas viven en el PostgreSQL propio.
- Colas y caché: Redis con BullMQ.
- Archivos: almacenamiento compatible con S3 (Cloudflare R2 en producción, RustFS en local) con URL prefirmadas. El cliente S3 usa direcciones por ruta (`forcePathStyle: true`), porque RustFS en local no resuelve buckets por subdominio.
- Tiempo real (versión 1.1): WebSockets de NestJS para el chat.
- Documentación de la API: OpenAPI con `@nestjs/swagger`; la app genera su cliente tipado desde ella.
- Hosting: Railway (API, Postgres, Redis). Errores con Sentry.

Usar la última versión estable de cada paquete al instalarlo, y fijarla en `package.json`. No usar versiones candidatas.

## Estructura de carpetas

```
src/
  modules/
    auth/ collections/ templates/ trades/ circles/ game/ social/ moderation/
      domain/           entidades y reglas en TypeScript puro, sin imports externos
      application/      casos de uso e interfaces de repositorio
      infrastructure/   repositorios Drizzle, colas, almacenamiento
      presentation/     controladores, DTO, guards
  db/                   esquema de Drizzle y migraciones
  shared/               eventos de dominio, errores, utilidades
test/                   pruebas de integración de la API
```

`trades`, `circles` y `social` se crean en la versión 1.1.

## Reglas

- El modelo de datos de referencia está en `docs/MODELO_DATOS.md`. Toda migración debe seguirlo. Si hace falta apartarse del modelo, actualizar primero ese archivo y registrar el motivo en `BITACORA.md`.
- **`domain` no importa nada de NestJS, Drizzle ni librerías externas.** `application` solo importa de `domain`. Los casos de uso reciben sus repositorios por interfaz.
- **Todo endpoint lleva tres cosas:** guard (autenticación y, si aplica, rol o dueño), DTO validado que rechaza campos desconocidos, y un test que prueba que otro usuario recibe 403 o 404.
- **Visibilidad:** una colección privada responde 404 a quien no es su dueño (no 403, para no revelar que existe). Una colección por enlace exige el token del enlace. Los campos ocultos se quitan en el serializador público, nunca en la app.
- **Roles:** `user`, `moderator`, `admin`. Ningún endpoint permite a un usuario cambiar su propio rol. El primer administrador se crea con un script.
- **Better Auth queda detrás de la interfaz `AuthProvider`.** El resto del código no importa `better-auth` directamente. Su integración con NestJS la mantiene la comunidad: fijar versión y revisar al actualizar.
- **Juego:** los módulos publican eventos de dominio; `game` los consume en una cola y calcula experiencia y logros. Ningún endpoint acepta experiencia enviada por el cliente. Ver `../docs/JUEGO.md`.
- **Fotos:** el backend entrega una URL prefirmada de corta duración y guarda la referencia. Valida tipo y tamaño. Nunca recibe el archivo.
- **Ubicación:** solo ciudad o zona. No guardar coordenadas.
- **Edad:** el chat y el intercambio presencial exigen 18 años cumplidos, comprobados en el servidor.
- **Borrado de cuenta:** endpoint obligatorio para ambas tiendas. Borra o anonimiza todo y revoca el token de Apple.
- **Emparejamiento (1.1):** consulta SQL con índices dentro de `trades`; no cargar listas completas en memoria.
- Nunca guardar secretos en el repo: usar `.env` (ver `.env.example`).
- Nunca añadir una dependencia sin anotar el motivo en `BITACORA.md`.

## Testing

Vitest en lugar de Jest, porque NestJS 12 es solo ESM (ver `../docs/adr/ADR-002-herramientas-backend-nestjs-12.md`).

- Unitarias de `domain` y `application` con Vitest, sin base de datos (`*.spec.ts` junto al código).
- Integración de la API con Vitest + Supertest (`test/*.e2e-spec.ts`).
- Testcontainers para levantar PostgreSQL y Redis reales en las pruebas.
- Umbrales de cobertura de líneas en `vitest.config.ts` (`docs/CALIDAD.md`): `src/**/domain/**` 90 % y `src/**/application/**` 80 %. Se mide todo `src/` (`coverage.include`), así que un archivo sin tests cuenta como 0 %. `npm run test:cov` falla si no se cumplen, y el CI lo ejecuta junto con `npm audit --audit-level=high`.
- Los mocks son `vi.fn()`, no `jest.fn()`.
- Mutación con Stryker sobre `src/**/domain/**` (`stryker.config.json`, `npm run test:mutation`): objetivo 70 %, mínimo 60 % (`break`). Usa el runner de Vitest con `vitest.config.ts`, sin Docker. No va en cada pull request: `.github/workflows/mutation.yml` lo ejecuta los lunes a las 06:00 UTC y a mano, y sube el informe HTML como artefacto. En local, el informe queda en `reports/mutation/index.html`.
- `.stryker-tmp/` (sandbox de Stryker, una copia completa del repo) está excluido de ESLint, Vitest y TypeScript. Si una ejecución se corta, el sandbox puede quedar; se borra a mano sin problema.

## ESM, TypeScript y lint

- El proyecto es ESM nativo (`"type": "module"`): las importaciones relativas terminan en `.js` y se usa `import.meta.dirname` en lugar de `__dirname`.
- TypeScript estricto, con `noUncheckedIndexedAccess`, `noImplicitOverride` y `noImplicitReturns`. `strictPropertyInitialization` está apagado por las clases DTO de NestJS.
- ESLint con `typescript-eslint` (`strictTypeChecked`). `eslint.config.mjs` hace cumplir las capas: `domain` y `application` no pueden importar paquetes externos ni capas exteriores. Los `*.spec.ts` quedan exentos.
- Prettier se ejecuta aparte (`format`, `format:check`).
- Node 26 o superior (`engines` y `.nvmrc`).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run start:dev` | API en modo desarrollo con recarga |
| `npm run build` / `npm run start:prod` | Compilar a `dist/` y ejecutar |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run test:e2e` | Pruebas de integración de la API |
| `npm run test:cov` | Cobertura |
| `npm run test:mutation` | Pruebas de mutación de `domain` (Stryker) |
| `npm run lint` / `npm run lint:fix` | ESLint |
| `npm run test:scripts` | Tests de los scripts de Node de `scripts/` con `node:test` (los hooks de git) |
| `npm run hooks:install` | Activa los hooks de `.githooks/` en este clon (`core.hooksPath`). Hacerlo una vez en cada clon nuevo |
| `npm run typecheck` | Tipos sin compilar |
| `npm run format` / `npm run format:check` | Prettier |
| `npm run db:generate` | Genera una migración desde `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes a `DATABASE_URL` |
| `npm run db:check` | Comprueba que las migraciones son coherentes |
| `npm run db:studio` | Drizzle Studio (solo contra la base local) |
| `npm run openapi:export` | Compila y escribe `openapi.json` desde el código |
| `npm run openapi:check` | Regenera `openapi.json` y falla si no coincide con el de git |
| `npm run services:up` | Levanta PostgreSQL, Redis y RustFS con Docker Compose y espera a que estén sanos |
| `npm run services:down` | Los detiene (los datos quedan en volúmenes; `docker compose down -v` los borra) |
| `npm run services:logs` | Registros de los servicios |

### Servicios locales (`docker-compose.yml`)

Las credenciales salen de `.env` (copia de `.env.example`). Los puertos solo escuchan en `127.0.0.1`.

| Servicio | Puerto | Notas |
|---|---|---|
| PostgreSQL 18 | 5433 | 5433 y no 5432, porque en esta máquina hay un PostgreSQL de Windows en 5432 |
| Redis 8 | 6379 | Con AOF, para no perder trabajos de BullMQ |
| RustFS (S3) | 9000 | El servicio `s3-init` crea el bucket privado `vitivo-photos` |
| Consola de RustFS | 9001 | `http://localhost:9001/rustfs/console/` |

### Base de datos (`src/db/`)

- `schema.ts`: esquema de Drizzle; `migrations/`: SQL generado por Drizzle Kit (no se edita una migración ya aplicada).
- `database.ts`: pool de `pg` y cliente Drizzle con `casing: 'snake_case'` (propiedades en camelCase en TypeScript, columnas en snake_case en la base). Expone los tokens `DATABASE` y `DATABASE_POOL`.
- `database.module.ts`: módulo global de NestJS; cierra el pool al apagar la app. Solo `infrastructure` inyecta `DATABASE`.
- `DATABASE_URL` se valida al arrancar (`database-url.ts`); `.env` se carga con `process.loadEnvFile` si existe (`load-env.ts`), también en `drizzle.config.ts` y en las pruebas e2e.
- Las pruebas e2e usan un PostgreSQL desechable de Testcontainers (`test/setup/postgres.global-setup.ts`), con las migraciones aplicadas. Solo necesitan Docker abierto, no `services:up`, y nunca leen `.env`. Se ejecutan un archivo a la vez porque comparten la base: cada test deja la base como la encontró o usa datos propios. Redis se añadirá al global setup cuando llegue BullMQ.

### API y OpenAPI

- `src/app.setup.ts` (`configureApp`): ajustes comunes a `main.ts` y a las pruebas e2e (sin cabecera `X-Powered-By`, ganchos de apagado). Las pruebas e2e lo llaman para probar la misma app que corre en producción.
- Swagger UI en `/docs` y JSON en `/docs/json`, solo fuera de producción (`src/shared/presentation/openapi.ts`).
- CORS: solo los orígenes exactos de `CORS_ORIGINS` (lista separada por comas, sin comodín; vacío no permite ninguno). Lo aplica `configureApp` (`src/shared/presentation/cors.ts`) y un valor inválido detiene el arranque sin mostrarlo. Solo lo necesita la app web: iOS y Android no usan CORS. En local, `http://localhost:8081`; en Railway, el dominio de la web cuando exista.
- `@Public()` (`src/shared/presentation/public.decorator.ts`) marca a propósito un endpoint sin sesión. En la fase 1 el guard global exigirá sesión en todo lo que no lo lleve.
- `GET /health` (módulo `health`): 200 `{status, database}` si la base responde a `select 1` en menos de 3 s; 503 si no. Nunca expone el texto del error.
- El pool de `pg` siempre tiene escuchador de `error`: sin él, una conexión cerrada por PostgreSQL tumba el proceso. Nunca registrar el objeto de error de `pg`, porque lleva la contraseña.

### Autenticación (`src/modules/auth/`)

- Better Auth se configura solo en `infrastructure/better-auth.ts` y se monta con `toNodeHandler` en `/auth/*` desde `configureApp` (`presentation/mount-auth.ts`), **antes de `app.init()`**, para quedar delante del body parser de Nest. No usar `@thallesp/nestjs-better-auth`. Sus rutas no van en `openapi.json`.
- Tablas `user`, `session`, `account` y `verification` en `src/db/schema.ts`, escritas a mano con las columnas de la versión fijada y UUID de PostgreSQL. Al actualizar Better Auth, comparar con `npx auth@<versión> generate` y migrar si cambian.
- `BETTER_AUTH_SECRET` (32 caracteres o más) y `BETTER_AUTH_URL` se validan al arrancar (`auth-config.ts`; https obligatorio en producción); `trustedOrigins` sale de `CORS_ORIGINS`, y CORS va con `credentials: true`.
- Los correos pasan por la interfaz `EmailSender` (`application/email-sender.ts`) y nunca se esperan dentro de Better Auth (para no revelar por tiempo si un correo tiene cuenta). Hasta elegir proveedor, `LoggingEmailSender` los escribe en el registro solo con `NODE_ENV` igual a `development` o `test`. Los e2e sustituyen `EMAIL_SENDER` para leer los enlaces.
- **Solo pasan las rutas de `presentation/auth-routes.ts`**; el resto de `/auth/*` responde 404, también las que agregue una versión nueva de Better Auth. Una ruta se abre a propósito, cuando entra en el contrato, con su test e2e. `disabledPaths` (`delete-user`, `update-user`, `change-email`) queda como segunda barrera: los cambios de cuenta van por `/me`. Cambiar la contraseña con el enlace cierra todas las sesiones. `freshAge` es de 5 minutos (`DELETE /me`).

- `openapi.json` (raíz del repo) es el contrato del que la app genera su cliente. **Todo cambio de endpoint o DTO termina con `npm run openapi:export` y el archivo en el mismo commit.** `src/openapi-export.ts` compila con `tsc` y arranca NestJS en modo `preview` (sin ejecutar providers), así que no necesita base de datos ni `.env`. `npm run openapi:check` regenera y falla si el archivo no está en git o difiere; lo ejecuta el CI, y el e2e `test/openapi-contract.e2e-spec.ts` lo comprueba también en local.

## CI (`.github/workflows/ci.yml`)

**Protección de `main`.** En GitHub, `main` exige en verde los dos trabajos del CI (por su nombre: no renombrarlos sin cambiar la protección), sin force push ni borrado. En local, `.githooks/pre-push` (activado con `npm run hooks:install`) ejecuta `scripts/check-main-push.mjs`: si un push actualiza `main`, consulta con `gh run list --commit` el workflow `ci.yml` de ese commit y bloquea el push si no tiene una ejecución en verde, o si no se puede consultar. Por eso el paso a `main` es un merge con avance rápido del mismo commit que ya pasó el CI en `desarrollo`. No se salta con `--no-verify` salvo emergencia anotada en la bitácora. Necesita `gh auth login` en la máquina.

**Revisión antes de cada commit.** El repo es público. `.githooks/pre-commit` ejecuta `scripts/check-commit.mjs` y bloquea el commit si el correo del autor no es el privado de GitHub (`…@users.noreply.github.com`), si se agrega un `.env`, un certificado, una keystore o credenciales de Google, o si una línea agregada tiene forma de clave conocida (AWS, GitHub, Anthropic, OpenAI, Google, Slack, Expo, Stripe, claves privadas). Detrás están gitleaks en el CI y la protección contra secretos de GitHub. `scripts/check-commit.mjs` y `scripts/check-main-push.mjs` son iguales en los dos repos.

- Se ejecuta en cada pull request y en cada push a `desarrollo`. Trabajo `quality`: `npm ci`, `npm audit --audit-level=high`, tipos, lint, Prettier, unitarias con umbrales de cobertura (`test:cov`), tests de `scripts/` (`test:scripts`), build, contrato (`openapi:check`) y e2e. Trabajo `secrets`: gitleaks sobre todo el historial.
- `.github/workflows/mutation.yml`: Stryker semanal y manual (ver Testing).
- Las acciones se fijan por hash de commit con la versión en un comentario; gitleaks se descarga con versión y SHA-256 fijados. Al actualizar, cambiar los dos juntos.
- Si gitleaks encuentra un secreto, no basta con borrarlo: hay que cambiarlo en el servicio (rotarlo), porque sigue en el historial.

## Comandos de Claude en este repo

- `/siguiente`: siguiente tarea `[back]` de `../PLAN.md`.
- `/modulo <nombre>`: crea un módulo con sus cuatro capas, guard y tests.
- `/migracion <cambio>`: cambia el esquema con Drizzle Kit siguiendo `docs/MODELO_DATOS.md`.

## Flujo en este repo

- Las tareas de este repo están marcadas `[back]` en `../PLAN.md`.
- Escribir primero los tests de casos de uso y endpoints (TDD), luego la implementación.
- Todo endpoint nuevo o modificado debe quedar documentado en OpenAPI (DTO con decoradores de `@nestjs/swagger`).
- Si cambia un contrato, anotarlo en el registro de contratos de `../PLAN.md` y avisar que la app debe regenerar su cliente.
- Migraciones: generarlas con Drizzle Kit; nunca editar una migración ya aplicada, crear una nueva.
- Un módulo de NestJS por dominio. No mezclar lógica de dominios distintos en un mismo servicio.
- Trabajar siempre en la rama `desarrollo`; pasar a `main` solo lo probado y con confirmación del usuario (ver `../CLAUDE.md`).
- Registrar en `BITACORA.md` (en este repo) los problemas encontrados y sus soluciones antes de cerrar cada tarea.
- El plugin `railway` está apagado a propósito hasta la tarea de despliegue de la fase 0. Al llegar, activarlo en `.claude/settings.local.json` y reiniciar la sesión.
