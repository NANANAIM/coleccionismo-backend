# Modelo de datos

Referencia del esquema de PostgreSQL. Toda migración debe seguirlo; si hay que apartarse, actualizar primero este archivo y registrar el motivo en `BITACORA.md`.

Convenciones: tablas y columnas en inglés y `snake_case`; identificadores UUID; `created_at` y `updated_at` en todas las tablas; borrado real salvo donde se indica.

Las tablas de cuentas y sesiones (`user`, `session`, `account`, `verification`) las crea y gestiona Better Auth. No se modifican a mano: los datos propios del perfil van en `profiles`.

## MVP

| Tabla | Columnas principales | Regla de acceso |
| --- | --- | --- |
| `profiles` | `user_id`, `alias` (único sin distinguir mayúsculas), `avatar_key`, `city`, `birth_date`, `role` (`user`, `moderator`, `admin`), `level`, `xp`, `is_official`, `terms_version`, `terms_accepted_at` | Lectura pública de alias, avatar, ciudad, nivel, `is_official` y fecha de alta; `birth_date`, `xp`, `role` y los términos solo los ve el dueño; el dueño escribe `alias`, `city` y `avatar_key`; `birth_date` no se edita después de crear el perfil; `role` e `is_official` solo un administrador; `level` y `xp` solo el servidor |
| `templates` | `id`, `author_id`, `name`, `category`, `country`, `version`, `status` (`draft`, `published`, `removed`), `adopters_count` | Lectura pública si está publicada; escribe el autor |
| `template_sections` | `id`, `template_id`, `name`, `position` | Igual que su plantilla |
| `template_items` | `id`, `template_id`, `section_id`, `number`, `name`, `position` | Igual que su plantilla |
| `collections` | `id`, `owner_id`, `kind` (`gallery`, `adoption`), `template_id` (si es adopción), `name`, `cover_url`, `visibility` (`private`, `link`, `public`), `link_token`, `field_schema` (JSONB), `hidden_fields` (JSONB) | Lee el dueño; cualquiera si es pública; quien traiga `link_token` si es por enlace |
| `items` | `id`, `collection_id`, `name`, `fields` (JSONB), `condition`, `acquired_at`, `notes`, `barcode` | Hereda la visibilidad de su colección |
| `item_photos` | `id`, `item_id`, `storage_key`, `position`, `alt_text` | Hereda la visibilidad de su colección |
| `holdings` | `collection_id`, `template_item_id`, `status` (`have`, `missing`, `duplicate`), `quantity` | Hereda la visibilidad de su colección |
| `tags` e `item_tags` | Etiquetas por dueño | Solo el dueño |
| `xp_events` | `id`, `user_id`, `action`, `amount`, `source_id` | Lee el dueño; escribe solo el servidor |
| `achievements` | `id`, `code`, `family`, `name`, `description`, `icon` | Lectura pública; escribe un administrador |
| `user_achievements` | `user_id`, `achievement_id`, `earned_at`, `pinned` (hasta tres) | Lectura pública; el dueño solo cambia `pinned` |
| `game_config` | Valores de experiencia y límites diarios | Solo administrador |
| `reports` | `id`, `reporter_id`, `target_type`, `target_id`, `reason`, `status` | Crea cualquier usuario; leen moderadores |
| `blocks` | `blocker_id`, `blocked_id` | Solo el dueño |
| `moderation_actions` | `id`, `moderator_id`, `action`, `target_type`, `target_id`, `note` | Solo moderadores; nunca se borra |
| `takedown_requests` | Solicitudes de retiro por derechos de autor | Crea cualquiera; leen moderadores |
| `featured_templates` | Plantilla de la semana | Lectura pública; escribe un administrador |

Índices mínimos: `holdings (template_item_id, status)`, `collections (owner_id)`, `collections (visibility)`, `templates (category, country)`, `items (collection_id)`.

## Versión 1.1

| Tabla | Columnas principales | Regla de acceso |
| --- | --- | --- |
| `trades` | `id`, `proposer_id`, `receiver_id`, `template_id`, `status` | Solo las dos partes |
| `trade_items` | `trade_id`, `template_item_id`, `from_user_id` | Solo las dos partes |
| `trade_ratings` | `trade_id`, `rater_id`, `score`, `comment` | Lectura pública del promedio |
| `circles` | `id`, `template_id`, `name`, `zone`, `visibility` (`public`, `invite`), `invite_code`, `owner_id`, `goal` | Lectura pública si es público; miembros si es por invitación |
| `circle_members` | `circle_id`, `user_id`, `role` (`member`, `lead`) | Miembros del círculo |
| `circle_events` | Jornadas de cambio: lugar, fecha y hora | Miembros del círculo |
| `messages` | Chat de intercambio o de círculo | Solo participantes; mayores de 18 |
| `follows`, `reactions`, `comments` | Relaciones sociales | Lectura según la visibilidad del objeto |
| `missions`, `user_missions`, `streaks` | Misiones semanales y racha | Lee el dueño; escribe el servidor |
| `template_suggestions` | Correcciones propuestas a una plantilla | Lee el autor y quien propone |
| `notification_settings`, `push_tokens` | Notificaciones | Solo el dueño |

## Reglas que el esquema debe garantizar

- Borrar una cuenta borra en cascada sus colecciones, ítems, fotos y relaciones; los reportes y acciones de moderación se anonimizan.
- `collections.link_token` es aleatorio y se puede regenerar para invalidar el enlace anterior.
- `user_achievements.pinned` admite como máximo tres por usuario.
- `holdings.quantity` es mayor que cero solo cuando `status` es `have` o `duplicate`.
- Ninguna tabla guarda coordenadas: `city` y `zone` son texto.
- `profiles.avatar_key` guarda la clave del archivo en el almacenamiento (`avatars/<user_id>/...`), nunca una URL: la URL se calcula al responder. Solo se acepta una clave bajo la carpeta del propio usuario.
- `profiles.alias` es único sin distinguir mayúsculas (índice único sobre `lower(alias)`) y admite de 3 a 20 caracteres de `[a-z0-9_]`.
- `profiles.birth_date` exige 13 años o más al crear el perfil; si no, se borra la cuenta recién creada y no se guarda la fecha.
- `terms_version` y `terms_accepted_at` registran qué versión de los términos aceptó la persona y cuándo.
