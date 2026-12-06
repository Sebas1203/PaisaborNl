# Copias de seguridad de la base de datos (Supabase)

El proyecto "Paisabor Nl" está en el **plan Free de Supabase**, que **no ofrece copias descargables**
desde el panel (las copias diarias son de los planes de pago). Las copias se hacen a mano con la CLI
de Supabase y se guardan fuera del repositorio y fuera del equipo.

Una copia solo cuenta si se ha **restaurado y verificado**. Este procedimiento se probó completo el
2026-12-06 (copia de ese día restaurada en una base local vacía y verificada con
`docs/sql/verificar-copia.sql`).

## Cuándo hacer una copia

- **Siempre antes de aplicar migraciones en la base remota** (`supabase db push --remote`).
- **Periódicamente** mientras haya pedidos reales: como mínimo una vez por semana.
- Antes de cualquier cambio hecho a mano en el panel de Supabase (que debería evitarse: los
  cambios van por migraciones).

## Requisitos

- **Docker Desktop** encendido: la CLI ejecuta `pg_dump` dentro de un contenedor.
- **CLI de Supabase** (probado con la 3.5.0).
- **psql** (probado con la 18.4 contra PostgreSQL 17).
- El repositorio enlazado una vez con el proyecto:

  ```powershell
  supabase login
  supabase link --project-ref ohklvhcjjhuvtnwqjtuk   # pide la contraseña de la base en pantalla
  ```

> **Nunca** escribas la contraseña de la base en un archivo ni en la línea de comandos
> (`--password` / `-p` quedaría en el historial de PowerShell). Si la CLI la pide, escríbela en la
> pregunta. Si no la recuerdas, se cambia en el panel: **Database → Settings**.

## 1. Hacer la copia

Desde la raíz del repositorio, con la fecha del día en la carpeta:

```powershell
$dir = "$HOME\Documents\paisabor-backups\AAAA-MM-DD"
New-Item -ItemType Directory -Force $dir | Out-Null

supabase stop --no-backup   # con la base local apagada, si olvidas --remote el volcado falla en vez de copiar la local

supabase db dump --remote -f "$dir\roles.sql" --role-only
supabase db dump --remote -f "$dir\schema.sql"
supabase db dump --remote -f "$dir\data.sql" --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

- **`--remote` es obligatorio.** En la CLI 3.x, `db dump` apunta a la base **local** por defecto.
- **Los `-x`** excluyen dos tablas internas de Supabase que no usamos y que no se pueden restaurar.
- `db dump` **no incluye el esquema `auth`** (por ejemplo, el trigger `on_auth_user_created`). Ese
  trigger está en las migraciones del repositorio (`supabase/migrations/`), así que no se pierde.

Comprobación rápida de que los archivos no están vacíos:

```powershell
Get-ChildItem $dir | Select-Object Name, Length
Select-String -Path "$dir\data.sql" -Pattern '^COPY "public"' | Measure-Object   # debe haber un bloque por tabla de public
```

## 2. Probar que se restaura (en una base local vacía)

La copia se restaura en una base local **vacía**. La base local normal del repositorio no sirve:
`supabase start` aplica las migraciones de `supabase/migrations/` y `seed.sql`, y la restauración
chocaría con esas tablas. Por eso se arranca la base local desde una carpeta temporal que solo tiene
`config.jsonc`, sin migraciones:

```powershell
$local = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"   # credenciales locales por defecto, no son secretas
$tmp   = "$env:TEMP\paisabor-restauracion"

supabase stop --no-backup                          # para la base local del repositorio
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force "$tmp\supabase" | Out-Null
Copy-Item supabase\config.jsonc "$tmp\supabase\"
supabase start --workdir $tmp                      # base local vacía: 0 tablas en public

psql $local -c "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated; ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated; ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;"

psql --single-transaction --variable ON_ERROR_STOP=1 `
  --file "$dir\roles.sql" `
  --file "$dir\schema.sql" `
  --command "SET session_replication_role = replica" `
  --file "$dir\data.sql" `
  --dbname $local
```

- **El `ALTER DEFAULT PRIVILEGES` va antes de restaurar.** Sin él, la base local concede permisos a
  `anon` en cada objeto que se crea y la copia restaurada queda con **más permisos** que la remota
  (la copia no "quita" lo que en la remota nunca se concedió). Solo afecta a la base local de prueba.
- **`--single-transaction` y `ON_ERROR_STOP`:** si algo falla, no se aplica nada y se detiene en el
  primer error. La base local queda limpia, no a medias.
- **`session_replication_role = replica`** desactiva los triggers mientras se cargan los datos.

## 3. Verificar contra la base remota

Ejecuta [`docs/sql/verificar-copia.sql`](sql/verificar-copia.sql) en las dos bases y compara:

- **Remota:** pega el contenido del archivo en el editor SQL del panel de Supabase.
- **Local:** `psql $local -f docs/sql/verificar-copia.sql`

La primera tabla compara el esquema y los permisos (tablas, RLS, funciones, políticas, triggers y
qué puede ejecutar o leer `anon`). La segunda compara cada tabla de `public`: número de filas y una
**huella md5** de todo su contenido. Si todo coincide, la copia está completa y se restaura bien.

Resultado de referencia del 2026-12-06 (solo como ejemplo; la referencia real es siempre la remota
del mismo día): 21 tablas, 21 con RLS, 21 funciones, 29 políticas, 11 triggers; 21 productos,
9 menús, 1 sede, 3 de configuración.

## 4. Guardar y cerrar

```powershell
supabase stop --no-backup --workdir $tmp   # borra solo la base local de prueba
Remove-Item -Recurse -Force $tmp
supabase start                             # vuelve a la base local del repositorio (migraciones + seed)
```

- Guarda una **segunda copia de la carpeta fuera del equipo** (disco externo o nube personal).
- **`data.sql` nunca va a git**: contiene los datos y, con pedidos reales, datos personales (RGPD).
  Las carpetas de copias están fuera del repositorio a propósito.
- Conserva al menos las últimas 4 copias semanales y la anterior a cada `db push`.

## Problemas conocidos

| Síntoma | Causa | Solución |
|---|---|---|
| `data.sql` sin ningún bloque de `public` | se volcó la base local (falta `--remote`) | repetir el volcado con `--remote` y la base local apagada |
| `permission denied for table buckets_vectors` al restaurar | tabla interna de Supabase incluida en `data.sql` | volcar los datos con los `-x` de la sección 1 |
| otro `permission denied` en una tabla de `storage` o `auth` | Supabase añade tablas internas con cada versión | añadir otro `-x "esquema.tabla"` al volcado de datos |
| la copia restaurada da más funciones o tablas accesibles para `anon` que la remota | permisos por defecto de la base local | `ALTER DEFAULT PRIVILEGES` de la sección 2 antes de restaurar |
| la restauración falla porque las tablas ya existen | la base local tenía las migraciones aplicadas | restaurar en la base vacía de la sección 2 (`supabase start --workdir $tmp`) |
| una tabla da huella distinta con las mismas filas | la remota cambió después de la copia (por ejemplo, una migración que actualiza `configuracion`), o la base local se creó con `supabase db reset` (otra hora en `updated_at`) | comprobar que la diferencia se explica por esos cambios; restaurando una copia recién hecha deben coincidir todas |

## Restaurar en producción (emergencia)

No restaures encima del proyecto en uso. El procedimiento oficial es restaurar en un **proyecto
nuevo** con los mismos tres archivos y el comando `psql` de la sección 2 (sin el paso de la base
local), y después apuntar la aplicación al nuevo proyecto:
[Backup and Restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
Ensáyalo antes de necesitarlo.
