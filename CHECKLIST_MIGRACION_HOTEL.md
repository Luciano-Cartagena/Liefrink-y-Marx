# ✅ Checklist de Migración - Sistema Hotel

## 📋 Día 1: Preparación y Clonación

### Mañana (2-3 horas)
- [ ] **Backup del proyecto original**
  ```powershell
  Copy-Item -Path "Liefrink-y-Marx" -Destination "Liefrink-y-Marx-BACKUP" -Recurse
  ```

- [ ] **Clonar proyecto**
  ```powershell
  Copy-Item -Path "Liefrink-y-Marx" -Destination "Hotel-Reclamos" -Recurse
  cd Hotel-Reclamos
  ```

- [ ] **Limpiar archivos del cliente anterior**
  ```powershell
  Remove-Item backend/prisma/dev.db -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force node_modules
  Remove-Item -Recurse -Force backend/node_modules
  Remove-Item -Recurse -Force dist
  Remove-Item -Recurse -Force backend/dist
  Remove-Item -Recurse -Force .git
  ```

- [ ] **Inicializar nuevo repositorio Git**
  ```powershell
  git init
  git add .
  git commit -m "Initial commit - Hotel System"
  ```

### Tarde (3-4 horas)
- [ ] **Actualizar package.json (raíz)**
  - Cambiar `name` a `"hotel-reclamos"`
  - Cambiar `description`

- [ ] **Actualizar package.json (backend)**
  - Cambiar `name` a `"hotel-reclamos-backend"`
  - Cambiar `description`

- [ ] **Configurar .env del backend**
  - DATABASE_URL="file:./prisma/hotel.db"
  - PORT=3001
  - FRONTEND_URL="http://localhost:4323"
  - JWT_SECRET nuevo

- [ ] **Configurar .env del frontend**
  - PUBLIC_API_URL=http://localhost:3001

- [ ] **Instalar dependencias**
  ```powershell
  npm install
  cd backend
  npm install
  cd ..
  ```

---

## 📋 Día 2: Base de Datos

### Mañana (3-4 horas)
- [ ] **Actualizar schema.prisma**
  - [ ] Cambiar modelo `Client` por `Habitacion`
  - [ ] Cambiar modelo `ClienteCentral` por `EquipamientoHabitacion`
  - [ ] Cambiar modelo `TipoCentral` por `TipoEquipamiento`
  - [ ] Actualizar modelo `Reclamo`
  - [ ] Actualizar modelo `User` (roles)
  - [ ] Eliminar modelo `MantenimientoAutomatico`

- [ ] **Crear enums nuevos**
  - [ ] `TipoHabitacion`
  - [ ] `EstadoHabitacion`
  - [ ] `CategoriaEquipamiento`
  - [ ] `EstadoEquipamiento`
  - [ ] `Turno`

- [ ] **Eliminar migraciones anteriores**
  ```powershell
  cd backend
  Remove-Item -Recurse -Force prisma/migrations
  ```

- [ ] **Crear migración inicial**
  ```powershell
  npx prisma migrate dev --name init_hotel_system
  ```

- [ ] **Generar cliente Prisma**
  ```powershell
  npx prisma generate
  ```

### Tarde (2-3 horas)
- [ ] **Actualizar seed.ts**
  - [ ] Crear usuarios (admin, supervisor, mantenimiento, recepcionista)
  - [ ] Crear tipos de equipamiento
  - [ ] Crear 77 habitaciones
  - [ ] Crear reclamos de ejemplo

- [ ] **Ejecutar seed**
  ```powershell
  npx prisma db seed
  ```

- [ ] **Verificar datos en DB**
  ```powershell
  npx prisma studio
  ```

---

## 📋 Día 3: Backend

### Mañana (3-4 horas)
- [ ] **Crear/Actualizar Types**
  - [ ] Crear `backend/src/types/habitacion.ts`
  - [ ] Actualizar `backend/src/types/reclamo.ts`
  - [ ] Actualizar `backend/src/types/user.ts`
  - [ ] Crear `backend/src/types/equipamiento.ts`

- [ ] **Renombrar Services**
  - [ ] `clientService.ts` → `habitacionService.ts`
  - [ ] Actualizar `ReclamoService.ts`
  - [ ] Crear `EquipamientoService.ts`

- [ ] **Actualizar cada Service**
  - [ ] Buscar y reemplazar `Client` → `Habitacion`
  - [ ] Buscar y reemplazar `clientId` → `habitacionId`
  - [ ] Buscar y reemplazar `tipoCentral` → `categoriaProblema`

### Tarde (3-4 horas)
- [ ] **Renombrar Routes**
  - [ ] `clients.ts` → `habitaciones.ts`
  - [ ] Actualizar `reclamos.ts`
  - [ ] Crear `equipamiento.ts`

- [ ] **Actualizar index.ts**
  - [ ] Registrar nuevas rutas
  - [ ] Actualizar imports

- [ ] **Compilar backend**
  ```powershell
  cd backend
  npm run build
  ```

- [ ] **Iniciar backend y probar**
  ```powershell
  npm run dev
  ```

---

## 📋 Día 4: Frontend - Parte 1

### Mañana (3-4 horas)
- [ ] **Crear archivo de labels**
  - [ ] Crear `src/config/labels.ts`
  - [ ] Definir todos los textos

- [ ] **Renombrar páginas**
  - [ ] `clients.astro` → `habitaciones.astro`
  - [ ] `servicios.astro` → `reclamos.astro` (opcional, puede quedar servicios)

- [ ] **Actualizar navegación**
  - [ ] `SimpleAdminLayout.astro` - cambiar links del menú
  - [ ] Actualizar textos de navegación

### Tarde (3-4 horas)
- [ ] **Actualizar página de habitaciones**
  - [ ] Cambiar título "Clientes" → "Habitaciones"
  - [ ] Actualizar columnas de tabla
  - [ ] Actualizar filtros
  - [ ] Actualizar búsqueda

- [ ] **Crear/Actualizar HabitacionForm**
  - [ ] Renombrar `ClientForm.astro` → `HabitacionForm.astro`
  - [ ] Cambiar campos del formulario
  - [ ] Actualizar validaciones

---

## 📋 Día 5: Frontend - Parte 2

### Mañana (3-4 horas)
- [ ] **Actualizar página de reclamos**
  - [ ] Cambiar "Cliente" → "Habitación" en filtros
  - [ ] Cambiar "Tipo de Central" → "Categoría"
  - [ ] Agregar campo "Nombre Huésped"
  - [ ] Agregar campo "Reportado por"
  - [ ] Actualizar tabla de resultados

- [ ] **Actualizar ReclamoForm**
  - [ ] Cambiar selector de cliente por habitación
  - [ ] Cambiar selector de tipo de central por categoría
  - [ ] Agregar campo nombre huésped
  - [ ] Agregar campo ubicación específica

### Tarde (3-4 horas)
- [ ] **Actualizar Dashboard**
  - [ ] Cambiar "Clientes" → "Habitaciones"
  - [ ] Actualizar gráficos
  - [ ] Actualizar KPIs

- [ ] **Actualizar búsqueda global**
  - [ ] Cambiar búsqueda de clientes por habitaciones
  - [ ] Actualizar resultados

- [ ] **Compilar frontend**
  ```powershell
  npm run build
  ```

---

## 📋 Día 6: Testing

### Mañana (3-4 horas)
- [ ] **Testing de Autenticación**
  - [ ] Login con admin@hotel.com
  - [ ] Login con supervisor@hotel.com
  - [ ] Login con mantenimiento@hotel.com
  - [ ] Login con recepcion@hotel.com

- [ ] **Testing de Habitaciones**
  - [ ] Listar habitaciones
  - [ ] Crear habitación
  - [ ] Editar habitación
  - [ ] Eliminar habitación
  - [ ] Buscar habitación
  - [ ] Filtrar habitaciones

### Tarde (3-4 horas)
- [ ] **Testing de Reclamos**
  - [ ] Crear reclamo
  - [ ] Asignar reclamo
  - [ ] Cambiar estado
  - [ ] Resolver reclamo
  - [ ] Filtrar reclamos
  - [ ] Buscar reclamos

- [ ] **Testing de Roles**
  - [ ] Admin puede hacer todo
  - [ ] Supervisor puede ver y asignar
  - [ ] Mantenimiento solo ve sus reclamos
  - [ ] Recepcionista puede crear reclamos

---

## 📋 Día 7: Ajustes Finales

### Mañana (2-3 horas)
- [ ] **Revisar y corregir bugs**
- [ ] **Optimizar rendimiento**
- [ ] **Mejorar UX**
- [ ] **Agregar validaciones faltantes**

### Tarde (2-3 horas)
- [ ] **Documentación**
  - [ ] Actualizar README.md
  - [ ] Crear manual de usuario
  - [ ] Documentar credenciales

- [ ] **Preparar para producción**
  - [ ] Configurar variables de entorno
  - [ ] Preparar scripts de deployment
  - [ ] Configurar backups

---

## 🎯 Verificación Final

### Funcionalidades Core
- [ ] Sistema de login funciona
- [ ] Dashboard muestra datos correctos
- [ ] CRUD de habitaciones completo
- [ ] CRUD de reclamos completo
- [ ] Asignación de reclamos funciona
- [ ] Cambio de estados funciona
- [ ] Búsqueda global funciona
- [ ] Filtros funcionan
- [ ] Paginación funciona

### Roles y Permisos
- [ ] Admin tiene acceso completo
- [ ] Supervisor puede gestionar reclamos
- [ ] Mantenimiento ve solo sus reclamos
- [ ] Recepcionista puede crear reclamos

### Performance
- [ ] Carga rápida de páginas
- [ ] Búsquedas rápidas
- [ ] Sin errores en consola
- [ ] Responsive en móvil/tablet

### Seguridad
- [ ] JWT funciona correctamente
- [ ] Rate limiting activo
- [ ] Validaciones en frontend y backend
- [ ] Sanitización de inputs

---

## 📊 Progreso

```
Día 1: Preparación y Clonación        [ ]
Día 2: Base de Datos                  [ ]
Día 3: Backend                        [ ]
Día 4: Frontend - Parte 1             [ ]
Día 5: Frontend - Parte 2             [ ]
Día 6: Testing                        [ ]
Día 7: Ajustes Finales                [ ]
```

---

## 🆘 Problemas Comunes

### Error: Puerto en uso
```powershell
# Matar proceso en puerto 3001
$port = 3001
$conn = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
if ($conn) { Stop-Process -Id $conn.OwningProcess -Force }
```

### Error: Base de datos corrupta
```powershell
cd backend
Remove-Item prisma/hotel.db
npx prisma migrate reset
npx prisma db seed
```

### Error: Dependencias
```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

---

## 📝 Notas Importantes

1. **NO modificar el proyecto original** (Liefrink-y-Marx)
2. **Hacer commits frecuentes** en el nuevo proyecto
3. **Probar cada cambio** antes de continuar
4. **Documentar problemas** encontrados
5. **Hacer backups** antes de cambios grandes

---

**Última actualización:** Febrero 2026
**Tiempo estimado:** 7 días de trabajo
**Dificultad:** Media
