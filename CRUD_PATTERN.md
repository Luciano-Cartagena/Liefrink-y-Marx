# Patrón CRUD Reutilizable - Liefrink y Marx

## 📋 Resumen del Patrón

Este documento describe el patrón CRUD reutilizable implementado para el sistema de administración, basado en la implementación exitosa de la gestión de Clientes.

## 🏗️ Arquitectura del Patrón

### **Frontend (Astro + JavaScript)**
```
src/
├── components/admin/
│   ├── StatusMessages.astro    # Mensajes de estado reutilizables
│   ├── CrudModal.astro         # Modal reutilizable para CRUD
│   └── DataTable.astro         # Tabla de datos reutilizable
├── lib/
│   └── crudUtils.js           # Clase CrudManager y utilidades
└── pages/admin/
    └── [entity].astro        # Página específica de entidad
```

### **Backend (Node.js + Fastify + Prisma)**
```
backend/src/
├── services/
│   ├── BaseService.ts         # Servicio base reutilizable
│   └── [Entity]Service.ts     # Servicio específico de entidad
├── routes/
│   ├── BaseRoutes.ts          # Generador de rutas CRUD
│   └── [entity].ts           # Rutas específicas de entidad
└── types/
    └── [entity].ts           # Schemas y tipos específicos
```

## 🔧 Componentes Reutilizables

### **1. StatusMessages.astro**
- **Propósito**: Mostrar mensajes de éxito, error y loading
- **Reutilización**: 100% - No requiere modificaciones
- **Elementos**: `successMessage`, `error`, `loading`

### **2. CrudModal.astro**
- **Propósito**: Modal para crear/editar registros
- **Reutilización**: 95% - Solo cambiar contenido del slot
- **Props**: `id`, `title`
- **Elementos**: Modal con botones save/cancel

### **3. DataTable.astro**
- **Propósito**: Tabla de datos con estado vacío
- **Reutilización**: 90% - Solo cambiar header del slot
- **Props**: `id`, `emptyMessage`, `emptyButtonText`

### **4. CrudManager (JavaScript)**
- **Propósito**: Lógica completa de CRUD
- **Reutilización**: 80% - Extender clase base
- **Métodos a sobrescribir**:
  - `validateForm(data)`
  - `populateForm(item)`
  - `renderData()`
  - `getItemName(item)`

### **5. BaseService (Backend)**
- **Propósito**: Operaciones CRUD genéricas
- **Reutilización**: 85% - Extender clase base
- **Métodos a sobrescribir**:
  - `validateCreate(data)`
  - `validateUpdate(id, data)`
  - `validateDelete(id)`

### **6. BaseRoutes (Backend)**
- **Propósito**: Rutas CRUD estándar
- **Reutilización**: 95% - Solo configuración
- **Parámetros**: `service`, `schemas`, `config`

## 📝 Implementación para Nueva Entidad

### **Paso 1: Backend**

1. **Crear Servicio Específico**:
```typescript
// backend/src/services/TicketService.ts
import { BaseService } from './BaseService';
import type { CreateTicketInput, UpdateTicketInput } from '../types/ticket';

export class TicketService extends BaseService<Ticket, CreateTicketInput, UpdateTicketInput> {
  constructor() {
    super(prisma.ticket, 'Ticket');
  }

  protected async validateCreate(data: CreateTicketInput): Promise<void> {
    // Validaciones específicas de tickets
  }

  // Sobrescribir otros métodos según necesidad
}
```

2. **Crear Rutas Específicas**:
```typescript
// backend/src/routes/tickets.ts
import { createCrudRoutes } from './BaseRoutes';
import { TicketService } from '../services/TicketService';
import { createTicketSchema, updateTicketSchema, ticketParamsSchema } from '../types/ticket';

const ticketService = new TicketService();

export default async function ticketRoutes(fastify: FastifyInstance) {
  createCrudRoutes(fastify, ticketService, {
    create: createTicketSchema,
    update: updateTicketSchema,
    params: ticketParamsSchema
  }, {
    entityName: 'Ticket',
    entityNamePlural: 'Tickets',
    searchFields: ['title', 'description', 'clientName']
  });
}
```

### **Paso 2: Frontend**

1. **Crear Clase CRUD Específica**:
```javascript
// En la página tickets.astro
import { CrudManager } from '../../lib/crudUtils.js';

class TicketManager extends CrudManager {
  constructor() {
    super({
      apiBase: 'http://localhost:3000',
      endpoint: '/tickets',
      entityName: 'Ticket',
      entityNamePlural: 'Tickets'
    });
  }

  validateForm(data) {
    if (!data.title || !data.clientId) {
      throw new Error('Título y cliente son obligatorios');
    }
  }

  populateForm(ticket) {
    this.elements.form.title.value = ticket.title || '';
    this.elements.form.description.value = ticket.description || '';
    this.elements.form.clientId.value = ticket.clientId || '';
    this.elements.form.priority.value = ticket.priority || 'medium';
    this.elements.form.status.value = ticket.status || 'open';
  }

  renderData() {
    if (this.data.length === 0) {
      this.showEmpty();
      return;
    }

    this.showData();
    
    this.elements.dataTableBody.innerHTML = this.data.map(ticket => `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="text-sm font-medium text-gray-900">${escapeHtml(ticket.title)}</div>
          <div class="text-sm text-gray-500">#${ticket.id.slice(0, 8)}</div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          ${escapeHtml(ticket.clientName)}
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <span class="px-2 py-1 text-xs rounded-full ${this.getPriorityClass(ticket.priority)}">
            ${this.getPriorityText(ticket.priority)}
          </span>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <span class="px-2 py-1 text-xs rounded-full ${this.getStatusClass(ticket.status)}">
            ${this.getStatusText(ticket.status)}
          </span>
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
          <button onclick="ticketManager.openModal(${JSON.stringify(ticket).replace(/"/g, '&quot;')})" 
                  class="text-blue-600 hover:text-blue-900">Editar</button>
          <button onclick="ticketManager.deleteData('${ticket.id}')" 
                  class="text-red-600 hover:text-red-900">Eliminar</button>
        </td>
      </tr>
    `).join('');
  }

  getItemName(ticket) {
    return `el ticket "${ticket.title}"`;
  }

  // Métodos específicos de tickets
  getPriorityClass(priority) {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusClass(status) {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}
```

2. **Crear Página Específica**:
```astro
---
// src/pages/admin/tickets.astro
import SimpleAdminLayout from '../../layouts/SimpleAdminLayout.astro';
import StatusMessages from '../../components/admin/StatusMessages.astro';
import DataTable from '../../components/admin/DataTable.astro';
import CrudModal from '../../components/admin/CrudModal.astro';
---

<SimpleAdminLayout title="Gestión de Tickets">
  
  <div class="space-y-6">
    
    <!-- Header -->
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Tickets</h1>
        <p class="text-gray-600">Gestiona los tickets de soporte</p>
      </div>
      <button id="newBtn" class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
        + Nuevo Ticket
      </button>
    </div>

    <StatusMessages />

    <!-- Content Area -->
    <div class="bg-white rounded-lg shadow p-6">
      <DataTable id="dataTable" emptyMessage="No hay tickets registrados" emptyButtonText="Crear Primer Ticket">
        <tr slot="header">
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ticket</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prioridad</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
        </tr>
      </DataTable>
    </div>

  </div>

  <CrudModal id="modal" title="Ticket">
    <form id="form" class="space-y-4">
      <!-- Campos específicos del formulario de tickets -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Título *</label>
        <input type="text" name="title" required 
               class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors">
        <div class="hidden text-red-600 text-sm mt-1" data-error="title"></div>
      </div>
      
      <!-- Más campos... -->
    </form>
  </CrudModal>

</SimpleAdminLayout>

<script>
  import { CrudManager } from '../../lib/crudUtils.js';
  
  // Implementar TicketManager como se mostró arriba
  
  const ticketManager = new TicketManager();
  window.ticketManager = ticketManager;
  ticketManager.init();
</script>
```

## 📊 Reutilización Estimada

| Componente | Reutilización | Esfuerzo Nuevo |
|------------|---------------|----------------|
| StatusMessages | 100% | 0% |
| CrudModal | 95% | 5% |
| DataTable | 90% | 10% |
| CrudManager | 80% | 20% |
| BaseService | 85% | 15% |
| BaseRoutes | 95% | 5% |
| **TOTAL** | **87%** | **13%** |

## ✅ Beneficios del Patrón

1. **Consistencia**: Todas las entidades siguen el mismo patrón
2. **Mantenibilidad**: Cambios en un lugar se propagan a todas las entidades
3. **Velocidad**: Nuevas entidades se implementan en 20% del tiempo
4. **Calidad**: Menos bugs por reutilización de código probado
5. **UX Uniforme**: Experiencia consistente en toda la aplicación

## 🚀 Próximos Pasos

1. **Implementar Tickets** usando este patrón
2. **Refactorizar Clientes** para usar los componentes base
3. **Documentar casos especiales** que requieran desviaciones del patrón
4. **Crear generadores de código** para automatizar la creación de nuevas entidades