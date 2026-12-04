# Citas Multiagencia

Sistema Fullstack para la gestión de citas y administración de múltiples agencias (**ROADSUN Booking Service**).

## Propiedad intelectual

Copyright (c) Jose Fernando Moreno Hernadez.
Todos los derechos reservados.

Este proyecto es propiedad intelectual de su titular.
Su publicación en GitHub tiene fines de visualización
y consulta.

No se concede autorización para utilizar, modificar,
reproducir, distribuir o comercializar el software
sin autorización expresa del titular.

Consulta el archivo `LICENSE` para conocer los términos
de propiedad intelectual.

## Requisitos previos

- **Node.js** `22.x` (probado con `22.23.4`)
- **npm** `10.x` (probado con `10.9.9`)
- **Git**
- Cadena de conexión a **PostgreSQL en Neon** (ver sección de base de datos)

## Estructura del monorepo

Las dependencias de cada aplicación se administran de forma independiente:

- `apps/backend`: API REST con NestJS + Prisma ORM
- `apps/frontend`: Aplicación web con Angular + Tailwind CSS
- `libs/shared/contracts`: Contratos compartidos (previstos)

## Instalación de dependencias

Desde la raíz del repositorio, instala las dependencias de ambos proyectos por separado:

### 1. Backend

```bash
cd apps/backend
npm install
```

### 2. Frontend

```bash
cd apps/frontend
npm install
```

## Configuración de entorno y base de datos (Neon)

Actualmente, la base de datos del proyecto apunta a una instancia de **PostgreSQL alojada en Neon**, servicio administrado y de autoría del titular del repositorio. Por seguridad, las credenciales de conexión no se versionan en Git.

1. Crea el archivo de variables de entorno del backend a partir de la plantilla:

   ```bash
   cd apps/backend
   cp .env.example .env
   ```

   *(En PowerShell puedes usar `Copy-Item .env.example .env`)*

2. Edita `apps/backend/.env` y configura las variables necesarias:

   ```env
   DATABASE_URL="postgresql://<usuario>:<password>@<host-neon>/<database>?sslmode=require"
   JWT_SECRET="tu_clave_secreta_jwt"
   JWT_EXPIRES_IN="1d"
   ```

   - `DATABASE_URL`: URL de conexión al servicio de Neon (solicitar acceso/credenciales al autor si corresponde, o utilizar una instancia propia de PostgreSQL/Neon compatible).
   - `JWT_SECRET`: clave secreta para firmar los tokens JWT.
   - `JWT_EXPIRES_IN`: vigencia de los tokens JWT (si se omite, el backend usa `1d` por defecto).

3. Genera el cliente de Prisma (carpeta `src/generated/prisma`, excluida de Git):

   ```bash
   cd apps/backend
   npx prisma generate --config prisma7.config.ts
   ```

4. *(Opcional — solo si apuntas a una base de datos o rama vacía en Neon/PostgreSQL)* Aplica las migraciones y carga los datos iniciales de demostración:

   ```bash
   npx prisma migrate deploy --config prisma7.config.ts
   npx tsx prisma/seed.ts
   ```

   > Si te conectas a la base de datos de Neon ya provisionada por el autor, el esquema y los datos ya se encuentran aplicados y no es necesario volver a correr migraciones ni seed.

## Cómo levantar ambos proyectos

Abre **dos terminales** desde la raíz del repositorio para ejecutar el backend y el frontend de forma simultánea.

### Terminal 1 — Backend (`apps/backend`)

```bash
cd apps/backend
npm run start:dev
```

- API REST disponible en: `http://localhost:3000/api` (puerto configurable con la variable de entorno `PORT`).
- Documentación Swagger disponible en: `http://localhost:3000/api/docs`.

### Terminal 2 — Frontend (`apps/frontend`)

```bash
cd apps/frontend
npm start
```

- Aplicación Angular disponible en: `http://localhost:4200/`.
- En modo desarrollo, el frontend apunta automáticamente a `http://localhost:3000/api` (definido en `apps/frontend/src/app/core/config/api.config.ts`).

## Otros comandos útiles

### Backend (`apps/backend`)

```bash
npm run build      # Compilar para producción
npm run start:prod # Ejecutar build compilado (node dist/main)
npm run lint       # Análisis estático con oxlint
npm test           # Pruebas unitarias (Jest)
npm run test:e2e   # Pruebas end-to-end (Jest)
```

### Frontend (`apps/frontend`)

```bash
npm run build      # Compilar para producción (dist/)
npm test           # Pruebas unitarias (Vitest)
```

## Tecnologías instaladas

### Frontend (`apps/frontend`)

- Angular 22.3.0
- TypeScript
- SCSS
- Tailwind CSS 3.4.17
- PostCSS y Autoprefixer
- Angular Router
- Angular Signals
- Reactive Forms
- Prettier y `prettier-plugin-tailwindcss`

### Backend (`apps/backend`)

- NestJS 12.0.1
- Node.js 22.23.4
- TypeScript 6.0.3
- Prisma 7.10.1
- PostgreSQL (Neon)
- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`
- `dotenv`

### Herramientas

- npm 10.9.9
- Git
- VSCodium
- Conventional Commits

### Arquitectura

- Monorepo
- Frontend y backend independientes
- Angular Standalone Components
- Backend REST con NestJS
- Prisma ORM
- Contratos compartidos en `libs/shared/contracts/` (previstos)
