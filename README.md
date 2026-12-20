# Paisabor — El Sabor de Casa

Tienda gourmet y restaurante de cocina tradicional colombiana: despensa artesanal, menú de platos típicos y panel de administración.

## Estructura del repositorio

Monorepo con npm workspaces (un solo `package-lock.json` en la raíz).

```
.
├── apps/
│   ├── web/          # Tienda en Next.js (App Router) + React + TypeScript + Tailwind CSS v4
│   └── api/          # API en Fastify + TypeScript: valida y llama a las funciones SQL, pagos (Mollie) y correos (Resend)
├── packages/
│   ├── shared/       # Tipos y códigos compartidos por web y api (estados, tipos de entrega...)
│   └── config/       # Configuración de TypeScript común
├── supabase/         # Migraciones, seed.sql y pruebas pgTAP (supabase/tests)
└── docs/             # Documentación (copias de seguridad, demo...)
```

Cada app tiene su `Dockerfile` (contexto = raíz del repositorio) y su `.env.example`.

### Rutas del frontend

| Ruta                | Vista                     |
|---------------------|---------------------------|
| `/`                 | Redirige a `/catalogo`    |
| `/catalogo`         | Nuestra despensa          |
| `/catalogo/firmas`  | Platos típicos            |
| `/admin`            | Perfil del administrador  |
| `/admin/inventario` | Inventario                |

## Cómo trabajar en local

Requisitos: Node.js 22 o superior; para la base y la API, Docker y la CLI de Supabase.

Todo se ejecuta desde la raíz del repositorio:

```bash
npm install          # instala las dependencias de todas las apps y paquetes
npm run dev:web      # tienda en http://localhost:3000
supabase start       # base de datos local (migraciones + seed.sql)
npm run dev:api      # API en http://localhost:4000 (necesita apps/api/.env)
```

Otros comandos:

- `npm run build:web` / `npm run build:api`: builds de producción
- `npm run lint`: revisión de tipos de todo el monorepo
- `npm run test:db`: pruebas pgTAP de la base (`supabase test db`)

Variables de entorno: `apps/web/.env.example` (solo `NEXT_PUBLIC_`, nunca secretos) y `apps/api/.env.example` (las claves de Supabase, Mollie y Resend; en producción se ponen en Coolify).

## Despliegue

Se despliega en **Coolify** (Hetzner), una aplicación por app:

| App | Build Pack | Base Directory | Dockerfile Location | Puerto | Health check |
|---|---|---|---|---|---|
| Tienda | Dockerfile | `/` | `/apps/web/Dockerfile` | 3000 | `/` |
| API | Dockerfile | `/` | `/apps/api/Dockerfile` | 4000 | `/health` |

Las variables `NEXT_PUBLIC_` de la tienda se marcan como variables de build; las de la API (ver `apps/api/.env.example`) se ponen como variables normales. El antiguo despliegue de Vercel apunta a `frontend/` y queda congelado en su último build.
