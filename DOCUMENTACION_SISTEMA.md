# Documentación del Sistema - Liefrink y Marx

## 📋 Índice
1. [Arquitectura General](#arquitectura-general)
2. [Funcionalidades Principales](#funcionalidades-principales)
3. [Patrones de Código](#patrones-de-código)
4. [Guía de Desarrollo](#guía-de-desarrollo)

---

## 🏗️ Arquitectura General

### Stack Tecnológico
- **Frontend:** Astro + Tailwind CSS
- **Backend:** Node.js + Fastify + Prisma
- **Base de Datos:** SQLite (desarrollo) / PostgreSQL (producción recomendado)
- **Autenticación:** JWT

### Estructura del Proyecto
```
├── backend/
│   ├── src/
│   │   ├── routes/          # Endpoints de la API
│   │   ├── services/        # Lógica de negocio
│   │   ├── middleware/      # Auth, RBAC, seguridad
│   │   └── types/           # TypeScript types
│   └── prisma/
│       └── schema.prisma    # Modelo de datos
├── src/
│   ├── pages/               # Páginas Astro
│   ├── components/          # Componentes reutilizables
│   ├── layouts/             # Layouts
│   └── lib/                 # Utilidades
```

---

## 🎯 Funcionalidades Principales

### 1. Sistema de Clientes
- CRUD completo de clientes
- Paginación (50 items por página)
- Búsqueda y filtros
- Gestión de múltiples centrales telefónicas por cliente

**Archivos clave:**
- `src/pages/admin/clients.astro`
- `backend/src/services/clientService.ts`
- `backend/src/routes/clients.ts`

### 2. Sistema de Servicios (Reclamos)
- Creación y gestión de servicios técnicos
- Estados: PENDIENTE, EN_PROCESO, RESUELTO, CANCELADO
- Urgencias: BAJA, MEDIA, ALTA, CRÍTICA
- Asignación a técnicos
- Formulario público para clientes

**Archivos clave:**
- `src/pages/admin/servicios.astro`
- `src/pages/admin/my-reclamos.astro` (vista técnico)
- `src/pages/consultar-reclamo.astro` (público)
- `backend/src/services/ReclamoService.ts`

### 3. Sistema de Mantenimientos
- Mantenimientos automáticos programados
- Múltiples frecuencias por cliente
- Generación automática con cron job (6:00 AM)
- Configuración por cliente

**Archivos clave:**
- `src/pages/admin/mantenimientos.astro`
- `backend/src/services/MantenimientoService.ts`
- `backend/src/services/MantenimientoAutomaticoService.ts`

### 4. Gestión de Centrales Telefónicas
- Tipos de central: H2020, YEASTAR, PANASONIC
- Múltiples centrales por cliente
- Información: número, dirección, contacto

**Archivos clave:**
- `backend/src/services/ClienteCentralService.ts`
- `backend/src/services/TipoCentralService.ts`

### 5. Sistema de Usuarios y RBAC
- Roles: ADMIN, SUPERVISOR_TECNICO, TECH, CLIENT
- Control de acceso basado en roles
- Permisos granulares

**Archivos clave:**
- `src/lib/rbac.js`
- `backend/src/middleware/authorization.ts`
- `backend/src/services/UserService.ts`

### 6. Búsqueda Global (Ctrl+K)
- Búsqueda unificada en clientes, servicios y usuarios
- Atajos de teclado
- Resultados en tiempo real

**Archivos clave:**
- `src/components/ui/GlobalSearch.astro`

---

## 🔧 Patrones de Código

### Patrón CRUD
El sistema usa un patrón CRUD consistente. Ver `CRUD_PATTERN.md` para detalles.

**Componentes base:**
- `BaseService.ts` - Servicio base con operaciones CRUD
- `BaseRoutes.ts` - Rutas base con endpoints estándar
- `DataTable.astro` - Tabla de datos reutilizable
- `CrudModal.astro` - Modal para crear/editar

### Validación
- Frontend: `src/lib/validation.js`
- Backend: Validación en servicios

### Componentes UI Reutilizables
- `Modal.astro` - Modal genérico
- `Pagination.astro` - Paginación
- `ToastNotifications.astro` - Notificaciones
- `ConfirmDialog.astro` - Diálogos de confirmación
- `LoadingButton.astro` - Botones con loading

---

## 🚀 Guía de Desarrollo

### Iniciar el Proyecto

1. **Backend:**
```bash
cd backend
npm install
npm run dev  # Puerto 3000
```

2. **Frontend:**
```bash
npm install
npm run dev  # Puerto 4321
```

### Crear un Nuevo Endpoint

1. Definir el tipo en `backend/src/types/`
2. Crear el servicio en `backend/src/services/`
3. Crear las rutas en `backend/src/routes/`
4. Registrar en `backend/src/index.ts`

### Crear una Nueva Página

1. Crear archivo en `src/pages/admin/`
2. Usar `SimpleAdminLayout` o `AdminLayout`
3. Aplicar RBAC si es necesario
4. Agregar link en el menú de navegación

### Agregar un Nuevo Rol o Permiso

1. Actualizar `backend/prisma/schema.prisma`
2. Ejecutar migración: `npx prisma migrate dev`
3. Actualizar `src/lib/rbac.js`
4. Actualizar `backend/src/middleware/authorization.ts`

---

## 📊 Base de Datos

### Modelos Principales

**Client** - Clientes
- Información básica
- Estado (active/inactive)
- Relación con centrales

**ClienteCentral** - Centrales telefónicas
- Tipo de central
- Número, dirección, contacto
- Relación con cliente

**Reclamo** - Servicios técnicos
- Descripción, urgencia, estado
- Cliente y central asociados
- Técnico asignado
- Fechas de creación y resolución

**MantenimientoAutomatico** - Configuración de mantenimientos
- Cliente asociado
- Frecuencias (mensual, bimestral, etc.)
- Activo/inactivo

**User** - Usuarios del sistema
- Email, password (hasheado)
- Rol (ADMIN, SUPERVISOR_TECNICO, TECH, CLIENT)
- Información personal

### Migraciones

```bash
cd backend
npx prisma migrate dev --name nombre_migracion
```

---

## 🔐 Seguridad

### Autenticación
- JWT tokens
- Middleware: `backend/src/middleware/auth.ts`
- Expiración: 7 días

### Autorización
- RBAC implementado
- Middleware: `backend/src/middleware/authorization.ts`
- Permisos por endpoint

### Rate Limiting
- Implementado en: `backend/src/middleware/rateLimiter.ts`
- Límites por IP

### Seguridad General
- Helmet.js para headers HTTP
- CORS configurado
- Validación de inputs
- Sanitización de datos

---

## 🔄 Cron Jobs

### Generación de Mantenimientos
- **Frecuencia:** Diaria a las 6:00 AM (Argentina)
- **Función:** Genera mantenimientos según configuración
- **Archivo:** `backend/src/index.ts`

---

## 📱 Responsive Design

Todas las páginas son responsive:
- Desktop: >1024px
- Tablet: 768px - 1024px
- Mobile: <768px

---

## 🧪 Testing

### Backend
```bash
cd backend
npm test
```

### Frontend
```bash
npm test
```

---

## 📦 Deployment

### Backend
1. Configurar variables de entorno
2. Migrar base de datos
3. Build: `npm run build`
4. Start: `npm start`

### Frontend
1. Build: `npm run build`
2. Deploy carpeta `dist/`

---

## 🔍 Debugging

### Backend
- Logs en consola
- Fastify logger configurado

### Frontend
- Console.log en navegador
- Astro dev tools

---

## 📝 Convenciones de Código

### Nombres
- Componentes: PascalCase (`ClientForm.astro`)
- Archivos: camelCase (`clientService.ts`)
- Variables: camelCase
- Constantes: UPPER_SNAKE_CASE

### Comentarios
- Funciones complejas deben tener comentarios
- JSDoc para funciones públicas

### Git
- Commits descriptivos
- Branches por feature

---

## 🆘 Solución de Problemas Comunes

### Puerto en uso
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### Base de datos corrupta
```bash
cd backend
rm prisma/dev.db
npx prisma migrate reset
npx prisma db seed
```

### Dependencias desactualizadas
```bash
npm update
cd backend && npm update
```

---

## 📚 Recursos Adicionales

- **Astro:** https://docs.astro.build
- **Fastify:** https://www.fastify.io
- **Prisma:** https://www.prisma.io
- **Tailwind CSS:** https://tailwindcss.com

---

**Última actualización:** Febrero 2026
