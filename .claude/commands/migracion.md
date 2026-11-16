---
description: Cambia el esquema de la base de datos con Drizzle Kit siguiendo el modelo de datos
argument-hint: "<qué cambia, por ejemplo: añadir tabla circles>"
---

Aplica este cambio de esquema: "$ARGUMENTS".

1. Lee `docs/MODELO_DATOS.md`. Si el cambio no está ahí o lo contradice, actualiza primero ese archivo, muéstrame la diferencia y espera mi confirmación.
2. Modifica el esquema de Drizzle en `src/db/`. Tablas y columnas en inglés y `snake_case`, UUID como identificador, `created_at` y `updated_at`.
3. Genera la migración con Drizzle Kit. **Nunca edites una migración ya aplicada:** crea una nueva.
4. Revisa el SQL generado antes de aplicarlo y avísame si:
   - borra una columna o una tabla con datos;
   - añade una columna obligatoria sin valor por defecto a una tabla con filas;
   - falta un índice para una consulta frecuente (ver los índices mínimos del modelo).
5. Aplica la migración solo en la base local o en la de pruebas. Nunca en producción desde aquí: producción se migra en el despliegue.
6. No toques las tablas que gestiona Better Auth (`user`, `session`, `account`, `verification`).
7. Ejecuta los tests de integración.
8. Si el cambio afecta a un contrato, dímelo para registrarlo con `/contrato` desde la carpeta general.
9. Anota en `BITACORA.md` cualquier decisión que se aparte del modelo.
