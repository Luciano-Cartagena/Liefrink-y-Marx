# Stack Backend Recomendado para Liefrink y Marx

## Arquitectura General

```
Frontend (Astro)  →  API Backend  →  Base de Datos
     ↓                    ↓              ↓
Landing Page         Node.js/TS      PostgreSQL
Admin Panel          + Fastify       + Prisma ORM
```

## Stack Tecnológico Recomendado

### Backend API
- **Node.js + TypeScript** - Consistencia con el frontend
- **Fastify** - Framework rápido y moderno (alternativa: Express)
- **Prisma ORM** - Type-safe database access
- **Zod** - Validación de datos runtime
- **JWT** - Autenticación stateless
- **bcrypt** - Hash de contraseñas

### Base de Datos
- **PostgreSQL** - Producción (robusta, ACID compliant)
- **SQLite** - Desarrollo local (simple setup)
- **Redis** - Cache y sesiones (opcional)

### Autenticación y Seguridad
- **JWT** con refresh tokens
- **bcrypt** para passwords
- **CORS** configurado
- **Rate limiting**
- **Helmet** para security headers

### Infraestructura y Deploy
- **Railway** / **Render** - Backend hosting
- **Supabase** / **PlanetScale** - Database hosting
- **Cloudinary** - File storage
- **Vercel** - Frontend hosting

## Estructura de Proyecto Backend

```
backend/
├── src/
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── clients.ts
│   │   ├── tickets.ts
│   │   ├── orders.ts
│   │   └── technicians.ts
│   │
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   └── errorHandler.ts
│   │
│   ├── services/
│   │   ├── authService.ts
│   │   ├── clientService.ts
│   │   └── ticketService.ts
│   │
│   ├── utils/
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   └── validation.ts
│   │
│   └── types/
│       └── index.ts (shared with frontend)
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── package.json
└── tsconfig.json
```

## Integración con Astro

### API Routes en Astro (Híbrido)
```typescript
// src/pages/api/auth/login.ts
export async function POST({ request }) {
  // Proxy to backend API
  const response = await fetch(`${BACKEND_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text()
  });
  
  return new Response(await response.text(), {
    status: response.status,
    headers: response.headers
  });
}
```

### Cliente HTTP para Admin Panel
```typescript
// src/lib/api.ts
class ApiClient {
  private baseURL = import.meta.env.PUBLIC_API_URL;
  
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return response.json();
  }
  
  async post<T>(endpoint: string, data: any): Promise<T> {
    // Implementation
  }
}

export const api = new ApiClient();
```

## Fases de Implementación

### Fase 1: Backend Básico (2-3 semanas)
1. Setup proyecto Node.js + Fastify + Prisma
2. Modelos de base de datos
3. Autenticación JWT
4. CRUD básico de clientes
5. Deploy inicial

### Fase 2: Core Features (3-4 semanas)
1. Sistema completo de tickets
2. Gestión de técnicos
3. Asignación de tickets
4. Sistema de pedidos
5. Notificaciones por email

### Fase 3: Features Avanzadas (2-3 semanas)
1. Dashboard con métricas
2. Reportes y analytics
3. File uploads
4. Audit logs
5. Backup automático

## Configuración de Desarrollo

### Variables de Entorno
```bash
# Backend
DATABASE_URL="postgresql://user:pass@localhost:5432/liefrink"
JWT_SECRET="your-super-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret"
CORS_ORIGIN="http://localhost:4321"
PORT=3000

# Frontend
PUBLIC_API_URL="http://localhost:3000"
```

### Docker Compose (Desarrollo)
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: liefrink
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

## Consideraciones de Seguridad

### Autenticación
- JWT con expiración corta (15 min)
- Refresh tokens con rotación
- Rate limiting en login
- Account lockout después de intentos fallidos

### Autorización
- Role-based access control (RBAC)
- Middleware de verificación de permisos
- Validación de ownership de recursos

### Datos
- Validación estricta con Zod
- Sanitización de inputs
- Prepared statements (Prisma)
- Audit logs para acciones críticas

## Próximos Pasos

1. **Decidir hosting** (Railway vs Render vs otros)
2. **Setup repositorio backend** separado
3. **Configurar CI/CD** pipeline
4. **Implementar autenticación** básica
5. **Crear primeros endpoints** de clientes

## Alternativas Consideradas

### Backend as a Service (BaaS)
- **Supabase** - PostgreSQL + Auth + Real-time
- **Firebase** - NoSQL + Auth + Hosting
- **Appwrite** - Open source BaaS

### Pros BaaS:
- Setup rápido
- Auth incluida
- Real-time features
- Menos código backend

### Cons BaaS:
- Vendor lock-in
- Menos control
- Costos escalables
- Limitaciones de customización

**Recomendación:** Empezar con backend custom para máximo control y flexibilidad.