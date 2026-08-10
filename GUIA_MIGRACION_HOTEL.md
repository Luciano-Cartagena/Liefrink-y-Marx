# Guía Completa: Migración a Sistema de Gestión de Reclamos para Hotel

## 📋 Índice
1. [Preparación](#preparación)
2. [Clonación del Proyecto](#clonación-del-proyecto)
3. [Configuración Inicial](#configuración-inicial)
4. [Adaptación de Base de Datos](#adaptación-de-base-de-datos)
5. [Cambios en el Backend](#cambios-en-el-backend)
6. [Cambios en el Frontend](#cambios-en-el-frontend)
7. [Testing](#testing)
8. [Deployment](#deployment)

---

## 🎯 Objetivo

Crear un sistema de gestión de reclamos para un hotel de ~77 habitaciones, basado en el proyecto actual de Liefrink y Marx, **sin modificar el proyecto original**.

---

## 📊 Comparación de Conceptos

| Proyecto Actual (Liefrink y Marx) | Proyecto Hotel |
|-----------------------------------|----------------|
| Cliente (Empresa) | Habitación |
| Central Telefónica | Equipamiento de Habitación |
| Tipo de Central (H2020, YEASTAR, PANASONIC) | Categoría de Problema (Climatización, Electrónica, Plomería) |
| Número de Central | Número de Habitación |
| Dirección de Central | Piso / Ubicación |
| Técnico | Personal de Mantenimiento |
| Reclamo/Servicio | Reclamo de Habitación |
| Cliente (rol) | Recepcionista |

---

## 1️⃣ Preparación

### Requisitos Previos
- ✅ Node.js instalado
- ✅ Git instalado
- ✅ Editor de código (VS Code recomendado)
- ✅ Proyecto actual funcionando

### Estructura de Carpetas Recomendada
```
Desktop/
├── Liefrink-y-Marx/          # Proyecto original (NO TOCAR)
└── Hotel-Reclamos/            # Proyecto nuevo (clon adaptado)
```

---

## 2️⃣ Clonación del Proyecto

### Paso 1: Copiar el Proyecto

**Opción A: Usando PowerShell (Windows)**
```powershell
# Navegar al directorio padre
cd C:\Users\Luciano\Desktop

# Copiar todo el proyecto
Copy-Item -Path "Liefrink-y-Marx" -Destination "Hotel-Reclamos" -Recurse

# Verificar que se copió correctamente
cd Hotel-Reclamos
ls
```

**Opción B: Usando Git**
```bash
# Navegar al directorio padre
cd C:\Users\Luciano\Desktop

# Clonar el proyecto
git clone ./Liefrink-y-Marx ./Hotel-Reclamos

# Entrar al nuevo proyecto
cd Hotel-Reclamos

# Eliminar el historial de git del proyecto original
Remove-Item -Recurse -Force .git

# Inicializar nuevo repositorio
git init
git add .
git commit -m "Initial commit - Hotel Reclamos System"
```

### Paso 2: Limpiar Archivos Específicos del Cliente Anterior

```powershell
cd Hotel-Reclamos

# Eliminar base de datos del proyecto anterior
Remove-Item backend/prisma/dev.db -ErrorAction SilentlyContinue

# Eliminar node_modules para reinstalar limpio
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force backend/node_modules -ErrorAction SilentlyContinue

# Eliminar archivos de build
Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force backend/dist -ErrorAction SilentlyContinue
```

---

## 3️⃣ Configuración Inicial

### Paso 1: Actualizar package.json

**Archivo: `package.json`**
```json
{
  "name": "hotel-reclamos",
  "version": "1.0.0",
  "description": "Sistema de Gestión de Reclamos para Hotel",
  // ... resto del contenido igual
}
```

**Archivo: `backend/package.json`**
```json
{
  "name": "hotel-reclamos-backend",
  "version": "1.0.0",
  "description": "Backend - Sistema de Gestión de Reclamos para Hotel",
  // ... resto del contenido igual
}
```

### Paso 2: Configurar Variables de Entorno

**Archivo: `backend/.env`**
```env
# Base de datos
DATABASE_URL="file:./prisma/hotel.db"

# JWT
JWT_SECRET="tu-secret-super-seguro-para-hotel-2026"
JWT_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV=development

# Frontend URL
FRONTEND_URL="http://localhost:4323"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Archivo: `.env`**
```env
PUBLIC_API_URL=http://localhost:3001
```

### Paso 3: Instalar Dependencias

```powershell
# Frontend
npm install

# Backend
cd backend
npm install
cd ..
```

---

## 4️⃣ Adaptación de Base de Datos

### Paso 1: Actualizar Schema de Prisma

**Archivo: `backend/prisma/schema.prisma`**

```prisma
// Cambiar el modelo Client por Habitacion
model Habitacion {
  id              String   @id @default(uuid())
  numero          String   @unique  // Número de habitación (101, 102, etc.)
  piso            Int                // Piso donde está la habitación
  tipo            TipoHabitacion     // Simple, Doble, Suite, etc.
  estado          EstadoHabitacion @default(DISPONIBLE)
  capacidad       Int      @default(2)  // Capacidad de personas
  descripcion     String?
  notas           String?
  
  // Equipamiento
  equipamiento    EquipamientoHabitacion[]
  
  // Reclamos
  reclamos        Reclamo[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@map("habitaciones")
}

enum TipoHabitacion {
  SIMPLE
  DOBLE
  TRIPLE
  SUITE
  SUITE_PRESIDENCIAL
}

enum EstadoHabitacion {
  DISPONIBLE
  OCUPADA
  MANTENIMIENTO
  LIMPIEZA
  FUERA_DE_SERVICIO
}

// Reemplazar ClienteCentral por EquipamientoHabitacion
model EquipamientoHabitacion {
  id              String   @id @default(uuid())
  habitacionId    String
  habitacion      Habitacion @relation(fields: [habitacionId], references: [id], onDelete: Cascade)
  
  tipoEquipamiento TipoEquipamiento @relation(fields: [tipoEquipamientoId], references: [id])
  tipoEquipamientoId String
  
  marca           String?
  modelo          String?
  numeroSerie     String?
  fechaInstalacion DateTime?
  ultimoMantenimiento DateTime?
  estado          EstadoEquipamiento @default(OPERATIVO)
  notas           String?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@map("equipamiento_habitaciones")
}

enum EstadoEquipamiento {
  OPERATIVO
  REQUIERE_MANTENIMIENTO
  FUERA_DE_SERVICIO
  EN_REPARACION
}

// Reemplazar TipoCentral por TipoEquipamiento
model TipoEquipamiento {
  id              String   @id @default(uuid())
  nombre          String   @unique  // Aire Acondicionado, TV, Minibar, etc.
  categoria       CategoriaEquipamiento
  descripcion     String?
  
  equipamiento    EquipamientoHabitacion[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@map("tipos_equipamiento")
}

enum CategoriaEquipamiento {
  CLIMATIZACION      // Aire acondicionado, calefacción
  ELECTRONICA        // TV, teléfono, caja fuerte
  PLOMERIA          // Ducha, lavabo, inodoro
  MOBILIARIO        // Cama, sillas, escritorio
  ILUMINACION       // Lámparas, luces
  LIMPIEZA          // Aspiradora, etc.
  OTROS
}

// Actualizar modelo Reclamo
model Reclamo {
  id                String   @id @default(uuid())
  numero            String   @unique
  
  // Cambiar clientId por habitacionId
  habitacionId      String
  habitacion        Habitacion @relation(fields: [habitacionId], references: [id])
  
  // Información del huésped (opcional)
  nombreHuesped     String?
  habitacionHuesped String?  // Por si el huésped está en otra habitación
  
  // Cambiar tipoCentral por categoriaProblema
  categoriaProblema CategoriaEquipamiento
  
  descripcion       String
  urgencia          Urgencia @default(MEDIA)
  estado            EstadoReclamo @default(PENDIENTE)
  
  // Asignación
  tecnicoAsignado   String?
  tecnico           User? @relation(fields: [tecnicoAsignado], references: [id])
  
  // Fechas
  fechaCreacion     DateTime @default(now())
  fechaAsignacion   DateTime?
  fechaResolucion   DateTime?
  
  // Resolución
  solucion          String?
  observaciones     String?
  
  // Campos adicionales para hotel
  reportadoPor      String?  // Recepcionista que reportó
  ubicacionEspecifica String?  // Ej: "Baño", "Balcón", etc.
  
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  
  @@map("reclamos")
}

enum Urgencia {
  BAJA
  MEDIA
  ALTA
  CRITICA
}

enum EstadoReclamo {
  PENDIENTE
  EN_PROCESO
  RESUELTO
  CANCELADO
}

// Modelo User (mantener igual, solo ajustar roles)
model User {
  id              String   @id @default(uuid())
  email           String   @unique
  password        String
  name            String
  role            Role     @default(RECEPCIONISTA)
  
  // Información adicional
  phone           String?
  turno           Turno?   // Para personal de mantenimiento
  especialidad    String?  // Para personal de mantenimiento
  
  reclamos        Reclamo[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@map("users")
}

enum Role {
  ADMIN              // Gerente del hotel
  SUPERVISOR         // Jefe de mantenimiento
  MANTENIMIENTO      // Personal de mantenimiento
  RECEPCIONISTA      // Personal de recepción
}

enum Turno {
  MANANA
  TARDE
  NOCHE
  ROTATIVO
}

// Eliminar modelos que no se usan en hotel:
// - MantenimientoAutomatico (no aplica para hotel)
// - Settings (mantener si es necesario)
```

### Paso 2: Crear Nueva Migración

```powershell
cd backend

# Eliminar migraciones anteriores
Remove-Item -Recurse -Force prisma/migrations

# Crear nueva migración inicial
npx prisma migrate dev --name init_hotel_system

# Generar cliente de Prisma
npx prisma generate
```

### Paso 3: Crear Seed para Datos Iniciales

**Archivo: `backend/prisma/seed.ts`**

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed del hotel...');

  // 1. Crear usuarios
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@hotel.com',
      password: adminPassword,
      name: 'Administrador Hotel',
      role: 'ADMIN'
    }
  });

  const supervisorPassword = await bcrypt.hash('supervisor123', 10);
  const supervisor = await prisma.user.create({
    data: {
      email: 'supervisor@hotel.com',
      password: supervisorPassword,
      name: 'Jefe de Mantenimiento',
      role: 'SUPERVISOR'
    }
  });

  const mantenimientoPassword = await bcrypt.hash('mant123', 10);
  const mantenimiento = await prisma.user.create({
    data: {
      email: 'mantenimiento@hotel.com',
      password: mantenimientoPassword,
      name: 'Juan Pérez',
      role: 'MANTENIMIENTO',
      turno: 'MANANA',
      especialidad: 'Climatización y Plomería'
    }
  });

  const recepcionistaPassword = await bcrypt.hash('recep123', 10);
  const recepcionista = await prisma.user.create({
    data: {
      email: 'recepcion@hotel.com',
      password: recepcionistaPassword,
      name: 'María González',
      role: 'RECEPCIONISTA',
      turno: 'MANANA'
    }
  });

  console.log('✅ Usuarios creados');

  // 2. Crear tipos de equipamiento
  const tiposEquipamiento = [
    { nombre: 'Aire Acondicionado', categoria: 'CLIMATIZACION' },
    { nombre: 'Calefacción', categoria: 'CLIMATIZACION' },
    { nombre: 'Televisor', categoria: 'ELECTRONICA' },
    { nombre: 'Control Remoto TV', categoria: 'ELECTRONICA' },
    { nombre: 'Teléfono', categoria: 'ELECTRONICA' },
    { nombre: 'Caja Fuerte', categoria: 'ELECTRONICA' },
    { nombre: 'Ducha', categoria: 'PLOMERIA' },
    { nombre: 'Lavabo', categoria: 'PLOMERIA' },
    { nombre: 'Inodoro', categoria: 'PLOMERIA' },
    { nombre: 'Minibar', categoria: 'ELECTRONICA' },
    { nombre: 'Cama', categoria: 'MOBILIARIO' },
    { nombre: 'Escritorio', categoria: 'MOBILIARIO' },
    { nombre: 'Silla', categoria: 'MOBILIARIO' },
    { nombre: 'Lámpara', categoria: 'ILUMINACION' },
    { nombre: 'Cortinas', categoria: 'MOBILIARIO' }
  ];

  for (const tipo of tiposEquipamiento) {
    await prisma.tipoEquipamiento.create({ data: tipo });
  }

  console.log('✅ Tipos de equipamiento creados');

  // 3. Crear habitaciones (77 habitaciones en 7 pisos)
  const habitaciones = [];
  
  // Piso 1-6: 12 habitaciones por piso
  for (let piso = 1; piso <= 6; piso++) {
    for (let num = 1; num <= 12; num++) {
      const numero = `${piso}${num.toString().padStart(2, '0')}`;
      const tipo = num <= 4 ? 'SIMPLE' : num <= 8 ? 'DOBLE' : num <= 11 ? 'TRIPLE' : 'SUITE';
      const capacidad = tipo === 'SIMPLE' ? 1 : tipo === 'DOBLE' ? 2 : tipo === 'TRIPLE' ? 3 : 4;
      
      habitaciones.push({
        numero,
        piso,
        tipo,
        capacidad,
        estado: 'DISPONIBLE'
      });
    }
  }
  
  // Piso 7: 5 suites especiales
  for (let num = 1; num <= 5; num++) {
    const numero = `7${num.toString().padStart(2, '0')}`;
    habitaciones.push({
      numero,
      piso: 7,
      tipo: num <= 3 ? 'SUITE' : 'SUITE_PRESIDENCIAL',
      capacidad: 4,
      estado: 'DISPONIBLE'
    });
  }

  for (const hab of habitaciones) {
    await prisma.habitacion.create({ data: hab });
  }

  console.log(`✅ ${habitaciones.length} habitaciones creadas`);

  // 4. Crear algunos reclamos de ejemplo
  const habitacion101 = await prisma.habitacion.findFirst({
    where: { numero: '101' }
  });

  if (habitacion101) {
    await prisma.reclamo.create({
      data: {
        numero: 'REC-2026-001',
        habitacionId: habitacion101.id,
        nombreHuesped: 'Carlos Rodríguez',
        categoriaProblema: 'CLIMATIZACION',
        descripcion: 'El aire acondicionado no enfría correctamente',
        urgencia: 'ALTA',
        estado: 'PENDIENTE',
        reportadoPor: recepcionista.name,
        ubicacionEspecifica: 'Habitación principal'
      }
    });

    await prisma.reclamo.create({
      data: {
        numero: 'REC-2026-002',
        habitacionId: habitacion101.id,
        nombreHuesped: 'Carlos Rodríguez',
        categoriaProblema: 'ELECTRONICA',
        descripcion: 'Control remoto del TV sin pilas',
        urgencia: 'BAJA',
        estado: 'PENDIENTE',
        reportadoPor: recepcionista.name
      }
    });
  }

  console.log('✅ Reclamos de ejemplo creados');

  console.log('\n🎉 Seed completado exitosamente!');
  console.log('\n📝 Credenciales de acceso:');
  console.log('Admin: admin@hotel.com / admin123');
  console.log('Supervisor: supervisor@hotel.com / supervisor123');
  console.log('Mantenimiento: mantenimiento@hotel.com / mant123');
  console.log('Recepcionista: recepcion@hotel.com / recep123');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Paso 4: Ejecutar Seed

```powershell
cd backend
npx prisma db seed
```

---

## 5️⃣ Cambios en el Backend

### Archivos a Renombrar/Adaptar

#### 1. Types

**Crear: `backend/src/types/habitacion.ts`**
```typescript
export interface Habitacion {
  id: string;
  numero: string;
  piso: number;
  tipo: 'SIMPLE' | 'DOBLE' | 'TRIPLE' | 'SUITE' | 'SUITE_PRESIDENCIAL';
  estado: 'DISPONIBLE' | 'OCUPADA' | 'MANTENIMIENTO' | 'LIMPIEZA' | 'FUERA_DE_SERVICIO';
  capacidad: number;
  descripcion?: string;
  notas?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHabitacionDTO {
  numero: string;
  piso: number;
  tipo: 'SIMPLE' | 'DOBLE' | 'TRIPLE' | 'SUITE' | 'SUITE_PRESIDENCIAL';
  capacidad: number;
  descripcion?: string;
  notas?: string;
}

export interface UpdateHabitacionDTO extends Partial<CreateHabitacionDTO> {
  estado?: 'DISPONIBLE' | 'OCUPADA' | 'MANTENIMIENTO' | 'LIMPIEZA' | 'FUERA_DE_SERVICIO';
}
```

**Actualizar: `backend/src/types/reclamo.ts`**
```typescript
export interface Reclamo {
  id: string;
  numero: string;
  habitacionId: string;  // Cambiar de clientId
  nombreHuesped?: string;
  categoriaProblema: 'CLIMATIZACION' | 'ELECTRONICA' | 'PLOMERIA' | 'MOBILIARIO' | 'ILUMINACION' | 'LIMPIEZA' | 'OTROS';
  descripcion: string;
  urgencia: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'RESUELTO' | 'CANCELADO';
  tecnicoAsignado?: string;
  reportadoPor?: string;
  ubicacionEspecifica?: string;
  solucion?: string;
  observaciones?: string;
  fechaCreacion: string;
  fechaAsignacion?: string;
  fechaResolucion?: string;
  createdAt: string;
  updatedAt: string;
}
```

#### 2. Services

**Renombrar: `clientService.ts` → `habitacionService.ts`**

Buscar y reemplazar en todo el archivo:
- `Client` → `Habitacion`
- `client` → `habitacion`
- `clients` → `habitaciones`

**Actualizar: `ReclamoService.ts`**

Cambiar todas las referencias:
- `clientId` → `habitacionId`
- `tipoCentral` → `categoriaProblema`
- Agregar campos: `nombreHuesped`, `reportadoPor`, `ubicacionEspecifica`

#### 3. Routes

**Renombrar: `clients.ts` → `habitaciones.ts`**

Actualizar todos los endpoints:
- `/clients` → `/habitaciones`
- Actualizar validaciones
- Actualizar respuestas

**Actualizar: `reclamos.ts`**

Cambiar validaciones y campos según el nuevo schema.

---

## 6️⃣ Cambios en el Frontend

### Paso 1: Actualizar Textos Globales

Crear un archivo de configuración para textos:

**Crear: `src/config/labels.ts`**
```typescript
export const LABELS = {
  // Entidades
  HABITACION: 'Habitación',
  HABITACIONES: 'Habitaciones',
  RECLAMO: 'Reclamo',
  RECLAMOS: 'Reclamos',
  EQUIPAMIENTO: 'Equipamiento',
  
  // Roles
  ADMIN: 'Administrador',
  SUPERVISOR: 'Jefe de Mantenimiento',
  MANTENIMIENTO: 'Personal de Mantenimiento',
  RECEPCIONISTA: 'Recepcionista',
  
  // Estados
  DISPONIBLE: 'Disponible',
  OCUPADA: 'Ocupada',
  MANTENIMIENTO: 'En Mantenimiento',
  LIMPIEZA: 'En Limpieza',
  FUERA_DE_SERVICIO: 'Fuera de Servicio',
  
  // Categorías
  CLIMATIZACION: 'Climatización',
  ELECTRONICA: 'Electrónica',
  PLOMERIA: 'Plomería',
  MOBILIARIO: 'Mobiliario',
  ILUMINACION: 'Iluminación',
  LIMPIEZA: 'Limpieza',
  OTROS: 'Otros'
};
```

### Paso 2: Renombrar Páginas

```powershell
# En src/pages/admin/
Rename-Item clients.astro habitaciones.astro
```

### Paso 3: Actualizar Navegación

**Archivo: `src/layouts/SimpleAdminLayout.astro`**

Cambiar los links del menú:
```html
<!-- Antes -->
<a href="/admin/clients">Clientes</a>
<a href="/admin/servicios">Servicios</a>

<!-- Después -->
<a href="/admin/habitaciones">Habitaciones</a>
<a href="/admin/reclamos">Reclamos</a>
```

### Paso 4: Actualizar Formularios

**Archivo: `src/components/forms/ClientForm.astro` → `HabitacionForm.astro`**

Cambiar campos:
```html
<!-- Antes -->
<input name="name" placeholder="Nombre del cliente">
<input name="company" placeholder="Empresa">
<input name="email" placeholder="Email">

<!-- Después -->
<input name="numero" placeholder="Número de habitación (ej: 101)">
<select name="piso">
  <option value="1">Piso 1</option>
  <option value="2">Piso 2</option>
  <!-- ... -->
</select>
<select name="tipo">
  <option value="SIMPLE">Simple</option>
  <option value="DOBLE">Doble</option>
  <option value="TRIPLE">Triple</option>
  <option value="SUITE">Suite</option>
</select>
<input name="capacidad" type="number" placeholder="Capacidad">
```

### Paso 5: Actualizar Página de Reclamos

**Archivo: `src/pages/admin/servicios.astro` → `reclamos.astro`**

Cambiar:
- Filtro "Cliente" → "Habitación"
- Campo "Tipo de Central" → "Categoría de Problema"
- Agregar campo "Nombre del Huésped"
- Agregar campo "Reportado por"

---

## 7️⃣ Testing

### Checklist de Pruebas

```
Frontend:
[ ] Login funciona con nuevas credenciales
[ ] Dashboard muestra estadísticas correctas
[ ] Crear habitación funciona
[ ] Editar habitación funciona
[ ] Eliminar habitación funciona
[ ] Crear reclamo funciona
[ ] Asignar reclamo a personal de mantenimiento
[ ] Cambiar estado de reclamo
[ ] Resolver reclamo
[ ] Búsqueda global funciona
[ ] Filtros funcionan correctamente
[ ] Paginación funciona

Backend:
[ ] Endpoints de habitaciones responden
[ ] Endpoints de reclamos responden
[ ] Autenticación funciona
[ ] RBAC funciona correctamente
[ ] Base de datos se crea correctamente
[ ] Seed funciona

Roles:
[ ] Admin puede hacer todo
[ ] Supervisor puede ver y asignar
[ ] Mantenimiento solo ve sus reclamos
[ ] Recepcionista puede crear reclamos
```

---

## 8️⃣ Deployment

### Preparación para Producción

1. **Actualizar .env de producción**
2. **Migrar a PostgreSQL** (recomendado para producción)
3. **Configurar dominio**
4. **SSL/HTTPS**
5. **Backups automáticos**

---

## 📝 Resumen de Cambios

### Base de Datos
- ✅ `Client` → `Habitacion`
- ✅ `ClienteCentral` → `EquipamientoHabitacion`
- ✅ `TipoCentral` → `TipoEquipamiento`
- ✅ `Reclamo.clientId` → `Reclamo.habitacionId`
- ✅ `Reclamo.tipoCentral` → `Reclamo.categoriaProblema`
- ✅ Roles actualizados

### Backend
- ✅ Types actualizados
- ✅ Services renombrados
- ✅ Routes actualizadas
- ✅ Seed nuevo

### Frontend
- ✅ Páginas renombradas
- ✅ Formularios actualizados
- ✅ Navegación actualizada
- ✅ Textos cambiados

---

## 🎯 Próximos Pasos

1. Seguir esta guía paso a paso
2. Testing exhaustivo
3. Capacitación del personal del hotel
4. Deployment en servidor de producción
5. Monitoreo y ajustes

---

**Tiempo estimado total:** 2-3 días de trabajo

**Dificultad:** Media (con esta guía)

**Resultado:** Sistema completamente funcional para gestión de reclamos de hotel
