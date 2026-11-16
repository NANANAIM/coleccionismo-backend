---
description: Toma la siguiente tarea [back] pendiente de PLAN.md y la ejecuta de principio a fin
argument-hint: "[opcional: texto de una tarea específica]"
---

Ejecuta la siguiente tarea de backend (coleccionismo-backend) siguiendo el flujo del proyecto.

## 1. Elegir la tarea

- Lee `../PLAN.md`.
- Si se indicó una tarea en los argumentos ("$ARGUMENTS"), usa esa. Si no, toma la **primera tarea sin marcar (`- [ ]`) con la etiqueta `[back]`** en la fase abierta más temprana (la primera fase que tenga tareas sin marcar).
- Si antes de esa tarea, dentro de la misma fase, hay una tarea `[general]` sin marcar de la que depende (por ejemplo, definir un contrato), **detente** y avísame: esa tarea debe hacerse primero desde la carpeta `coleccionismoApp/`.
- Si la tarea pertenece a la versión 1.1 o 2.0 y el MVP tiene tareas abiertas, avísame antes de seguir.
- Si no quedan tareas `[back]` en la fase abierta, avísame y no continúes.
- Dime qué tarea vas a hacer y espera mi confirmación antes de empezar.

## 2. Preparar

- Verifica que estás en la rama `desarrollo` (`git branch --show-current`). Si no, cámbiate con `git checkout desarrollo`. Nunca trabajes sobre `main`.
- Revisa `BITACORA.md` por observaciones previas relacionadas con la tarea.
- Si la tarea crea o cambia un endpoint, confirma que su contrato está en el registro de contratos de `../PLAN.md`.
- Si toca el esquema, lee `docs/MODELO_DATOS.md`. Si toca experiencia o logros, lee `../docs/JUEGO.md`.

## 3. Implementar

- Planifica brevemente la implementación antes de escribir código.
- Escribe primero los tests y luego la implementación (TDD): casos de uso sin base de datos y endpoints con Supertest.
- Respeta las capas: `domain` sin imports externos, casos de uso contra interfaces, Drizzle solo en `infrastructure`.
- Mantén la tarea pequeña: si resulta más grande de lo esperado, propón dividirla en `../PLAN.md` antes de seguir.

## 4. Verificar (definición de terminado)

- Sin errores de tipos, lint sin errores, tests pasando.
- Cada endpoint nuevo tiene guard, DTO validado y un test que prueba que otro usuario no accede.
- OpenAPI actualizado.
- Prueba manual del endpoint (Swagger o curl).
- Si algo falla, corrígelo antes de continuar.

## 5. Cerrar

- Registra en `BITACORA.md` cualquier problema encontrado y su solución (bugs, errores de entorno, comportamientos inesperados de librerías, dependencias nuevas, decisiones). Si no hubo nada relevante, no agregues entrada.
- Marca la tarea como `- [x]` en `../PLAN.md`.
- Si tomaste una decisión técnica nueva, anótala en el `CLAUDE.md` correspondiente.
- Haz commit en `desarrollo` con formato Conventional Commits y `git push origin desarrollo`.

## 6. Reportar

- Resume en pocas líneas qué hiciste, qué se probó y qué quedó registrado en la bitácora.
- Si cambió un contrato, recuérdame que la app debe regenerar su cliente.
- Pregúntame si quiero pasar la tarea a `main`. Solo si confirmo: `git checkout main`, `git merge desarrollo`, `git push origin main` y `git checkout desarrollo`.
- Indica cuál sería la siguiente tarea.
