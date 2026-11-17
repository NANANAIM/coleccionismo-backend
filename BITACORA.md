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
