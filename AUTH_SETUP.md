# 🔐 Autenticación Implementada - Liefrink y Marx

## ✅ Errores Corregidos

### Problemas encontrados y solucionados:
1. **Tipo `password` faltante** en Form.astro - ✅ Agregado
2. **Decorator de Fastify** - ✅ Tipos extendidos correctamente
3. **JWT SignOptions** - ✅ Tipos corregidos
4. **Import de middleware** - ✅ Importado en rutas

### Estado actual: ✅ **FUNCIONANDO**

## ✅ Lo que se implementó

### Backend (Node.js + Fastify + JWT)
- **Servidor API** en `backend/` con TypeScript
- **Endpoint `/auth/login`** con validación Zod
- **JWT tokens** con expiración de 24h
- **Usuario hardcodeado** para desarrollo
- **Middleware de autenticación** para rutas protegidas
- **CORS configurado** para Astro frontend

### Frontend (Astro + TypeScript)
- **Cliente API** en `src/lib/api.ts`
- **Utilidades de auth** en `src/lib/auth.ts`
- **Login funcional** conectado al backend
- **Protección de rutas** admin automática
- **Gestión de tokens** en localStorage
- **UI de usuario** con dropdown y logout

## 🚀 Cómo usar

### 1. Iniciar Backend
```bash
cd backend
npm install
npm run dev
```
El servidor estará en `http://localhost:3000`

### 2. Iniciar Frontend
```bash
# En la raíz del proyecto
npm run dev
```
El frontend estará en `http://localhost:4321` (no 4322)

### 3. Probar Autenticación
1. Ir a `http://localhost:4321/admin/login`
2. Usar credenciales:
   - **Email:** `admin@liefrinkmarx.com`
   - **Password:** `admin123`
3. Serás redirigido a `/admin/dashboard`
4. Todas las rutas `/admin/*` están protegidas

### 4. URLs importantes
- **Frontend:** `http://localhost:4321`
- **Backend API:** `http://localhost:3000`
- **Health check:** `http://localhost:3000/health`
- **Login endpoint:** `http://localhost:3000/auth/login`
- **Admin login:** `http://localhost:4321/admin/login`

## 🔑 Credenciales de Desarrollo

```
Email: admin@liefrinkmarx.com
Password: admin123
```

## 📁 Estructura Implementada

```
backend/
├── src/
│   ├── routes/auth.ts      # Login, verify, logout
│   ├── middleware/auth.ts  # JWT verification
│   ├── utils/
│   │   ├── jwt.ts         # Token generation/verification
│   │   ├── password.ts    # bcrypt utilities
│   │   └── users.ts       # Hardcoded user data
│   └── index.ts           # Fastify server
├── package.json
└── .env

src/
├── lib/
│   ├── api.ts            # API client
│   └── auth.ts           # Auth utilities
├── layouts/
│   └── AdminLayout.astro # Protected layout
└── pages/admin/
    └── login.astro       # Login page
```

## 🔒 Seguridad Implementada

### JWT Tokens
- **Algoritmo:** HS256
- **Expiración:** 24 horas
- **Payload:** userId, email, role
- **Secret:** Configurable via ENV

### Password Hashing
- **Algoritmo:** bcrypt
- **Salt rounds:** 12
- **Hash almacenado:** `$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXIG.JjixgXu`

### Validación
- **Zod schemas** para request validation
- **Email format** validation
- **Required fields** validation
- **Error handling** completo

## 🛡️ Protección de Rutas

### Automática
- Todas las páginas que usan `AdminLayout` verifican auth
- Redirección automática a `/admin/login` si no autenticado
- Token verification en cada carga de página admin

### Manual
```typescript
import { checkAuth } from '../lib/auth';

const { isAuthenticated } = await checkAuth();
if (!isAuthenticated) {
  window.location.href = '/admin/login';
}
```

## 📊 Flujo de Autenticación

```
1. Usuario va a /admin/dashboard
2. AdminLayout verifica token en localStorage
3. Si no hay token → redirect a /admin/login
4. Usuario ingresa credenciales
5. Frontend envía POST /auth/login al backend
6. Backend valida credenciales y genera JWT
7. Frontend guarda token en localStorage
8. Redirect a /admin/dashboard
9. AdminLayout verifica token con backend
10. Si válido → muestra contenido
11. Si inválido → redirect a login
```

## 🔄 Gestión de Tokens

### LocalStorage vs Cookies

**Implementado: LocalStorage**
✅ Pros:
- Simple implementación
- No requiere configuración server-side
- Funciona con SPA/client-side routing
- No se envía automáticamente (menos riesgo CSRF)

❌ Contras:
- Vulnerable a XSS
- No expira automáticamente
- Accesible desde JavaScript

**Alternativa: HTTP-Only Cookies**
✅ Pros:
- Más seguro contra XSS
- Expira automáticamente
- No accesible desde JavaScript

❌ Contras:
- Más complejo de implementar
- Requiere configuración CORS
- Vulnerable a CSRF (requiere tokens adicionales)

## 🚧 Próximos Pasos

### Seguridad
- [ ] Implementar refresh tokens
- [ ] Rate limiting en login
- [ ] Account lockout después de intentos fallidos
- [ ] Logs de seguridad
- [ ] HTTPS en producción

### Funcionalidad
- [ ] "Recordarme" functionality
- [ ] Recuperación de contraseña
- [ ] Cambio de contraseña
- [ ] Múltiples usuarios
- [ ] Roles y permisos

### UX
- [ ] Loading states mejorados
- [ ] Mensajes de error más específicos
- [ ] Auto-logout en token expiration
- [ ] Session timeout warnings

## 🐛 Troubleshooting

### Si el login funciona pero te redirige inmediatamente de vuelta:

**Problema:** El AdminLayout está fallando en la verificación del token.

**Solución:**
1. **Limpiar storage:** Abrir `clear-storage.html` y hacer click en "Clear All Storage"
2. **Probar flujo completo:** Abrir `test-verify.html` para verificar que login + verify funcionen
3. **Revisar Console:** Abrir DevTools en `/admin/dashboard` y ver los logs del AdminLayout

**Logs esperados en Console:**
```
AdminLayout: Checking authentication...
AdminLayout: Auth result: {isAuthenticated: true, user: {...}}
AdminLayout: Authenticated, updating UI...
```

**Si ves errores diferentes:**
- `Auth check failed: ...` → Problema de conexión con backend
- `isAuthenticated: false` → Token inválido o expirado
- `Network error` → Backend no responde

1. **Abrir DevTools** (F12) en el navegador
2. **Ir a Console** para ver errores JavaScript
3. **Ir a Network** para ver requests HTTP
4. **Probar con archivo debug:** Abrir `debug-login.html` en el navegador

### Pasos de debugging:
1. Abrir `http://localhost:4321/admin/login`
2. Abrir DevTools (F12)
3. Intentar login con credenciales correctas
4. Revisar Console tab para errores
5. Revisar Network tab para ver si el request llega al backend

### Errores comunes:

**"admin123" aparece como mensaje de error:**
- Problema con el script del login
- Verificar en Console si hay errores de JavaScript
- Verificar que el backend esté corriendo en puerto 3000

**CORS errors:**
- Verificar que el backend esté corriendo en puerto 3000
- Verificar configuración CORS en `backend/src/index.ts`

**Network errors:**
- Verificar que ambos servidores estén corriendo
- Backend: `http://localhost:3000`
- Frontend: `http://localhost:4321`

### Backend no inicia
```bash
cd backend
npm install
# Verificar que el puerto 3000 esté libre
npm run dev
```

### Token inválido
- Limpiar localStorage: `localStorage.clear()`
- Verificar que JWT_SECRET sea consistente
- Verificar que el backend esté corriendo

### Login no funciona
- Verificar credenciales: `admin@liefrinkmarx.com` / `admin123`
- Abrir DevTools → Network para ver requests
- Verificar que backend responda en `/auth/login`

## 📝 Variables de Entorno

### Backend (.env)
```bash
PORT=3000
HOST=localhost
JWT_SECRET=liefrink-marx-super-secret-key-2024
JWT_EXPIRES_IN=24h
CORS_ORIGINS=http://localhost:4321,http://localhost:4322
LOG_LEVEL=info
```

### Frontend
No requiere variables adicionales por ahora.

## ✨ Características Implementadas

✅ **Login funcional** con backend real
✅ **JWT authentication** con expiración
✅ **Protección automática** de rutas admin
✅ **UI completa** con estados de loading/error
✅ **Logout funcional** con limpieza de tokens
✅ **User menu** con información del usuario
✅ **Redirecciones automáticas** según estado auth
✅ **Validación robusta** en frontend y backend
✅ **Error handling** completo
✅ **CORS configurado** correctamente

La autenticación está **100% funcional** y lista para usar. El sistema es seguro para desarrollo y puede escalarse fácilmente para producción.