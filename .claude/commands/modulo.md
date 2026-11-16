---
description: Crea un módulo de NestJS con sus cuatro capas, guard y tests
argument-hint: "<nombre del módulo en inglés, por ejemplo templates>"
---

Crea el módulo "$ARGUMENTS" siguiendo la arquitectura del proyecto. Si ya existe, dime qué le falta en vez de sobrescribirlo.

1. Lee `CLAUDE.md` (estructura y reglas) y `docs/MODELO_DATOS.md` (tablas del módulo).
2. Crea la estructura:

```
src/modules/$ARGUMENTS/
  domain/           entidades y reglas puras, con sus tests
  application/      casos de uso e interfaces de repositorio, con sus tests
  infrastructure/   repositorio Drizzle que implementa la interfaz
  presentation/     controlador, DTO de entrada y salida, guards
  $ARGUMENTS.module.ts
```

3. Reglas que debe cumplir:
   - `domain` no importa NestJS, Drizzle ni librerías externas.
   - Un caso de uso por acción, con nombre de verbo (`CreateTemplate`, `AdoptTemplate`).
   - Las interfaces de repositorio son pequeñas y viven en `application`.
   - El controlador solo traduce HTTP a casos de uso; no contiene reglas.
   - Cada endpoint tiene guard, DTO con validación que rechaza campos desconocidos y decoradores de `@nestjs/swagger`.
   - Si una acción da experiencia o puede cumplir un logro, publica un evento de dominio; no calcula puntos aquí.
4. Tests mínimos: reglas de `domain`, cada caso de uso con un repositorio en memoria, y por cada endpoint un caso feliz y un caso en que otro usuario no accede.
5. Registra el módulo en `app.module.ts`.
6. Ejecuta tipos, lint y tests. Dime qué quedó creado y qué casos de uso faltan por implementar.
