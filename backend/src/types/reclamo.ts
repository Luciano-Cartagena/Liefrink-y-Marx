import { z } from 'zod';

// Enums para validación
export const TipoCentral = z.enum(['H2020', 'YEASTAR', 'PANASONIC']);
export const MedioReclamo = z.enum(['TELEFONICO', 'CORREO_ELECTRONICO', 'WEB']);
export const EstadoReclamo = z.enum(['PENDIENTE', 'EN_PROCESO', 'RESUELTO', 'CANCELADO']);
export const UrgenciaReclamo = z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']);

// Submodelos por tipo de central
export const SubmodelosH2020 = ['M', 'IXP', 'Pro', 'Lite'];
export const SubmodelosYeastar = ['S20', 'S50', 'S100', 'S300', 'P570', 'P560', 'TA400', 'TA800'];
export const SubmodelosPanasonic = ['HTS32', 'NS500', 'NS700', 'TDE600', 'TDE100', 'TDE200', 'KX-NS320'];

// Schema para crear reclamo
export const createReclamoSchema = z.object({
  clientId: z.string()
    .min(1, 'El cliente es obligatorio'),
  
  // Información técnica (puede venir del cliente o ser especificada)
  tipoCentral: TipoCentral.optional(),
  submodelo: z.string()
    .max(50, 'El submodelo no puede exceder 50 caracteres')
    .optional(),
  
  // Información del reclamo
  quienReclamo: z.string()
    .min(1, 'Debe especificar quién hizo el reclamo')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  
  telefonoContacto: z.string()
    .min(1, 'El teléfono de contacto es obligatorio')
    .max(20, 'El teléfono no puede exceder 20 caracteres'),
  
  medioReclamo: MedioReclamo,
  
  descripcionProblema: z.string()
    .min(10, 'La descripción debe tener al menos 10 caracteres')
    .max(1000, 'La descripción no puede exceder 1000 caracteres'),
  
  observaciones: z.string()
    .max(500, 'Las observaciones no pueden exceder 500 caracteres')
    .optional(),
  
  tecnicoAsignado: z.string()
    .optional(),
  
  urgencia: UrgenciaReclamo.optional(),
  
  estado: EstadoReclamo.optional(),
  
  fechaResolucion: z.string()
    .datetime()
    .optional()
});

// Schema para actualizar reclamo
export const updateReclamoSchema = z.object({
  clientId: z.string()
    .min(1, 'El cliente es obligatorio')
    .optional(),
  
  tipoCentral: TipoCentral.optional(),
  submodelo: z.string()
    .max(50, 'El submodelo no puede exceder 50 caracteres')
    .optional(),
  
  quienReclamo: z.string()
    .min(1, 'Debe especificar quién hizo el reclamo')
    .max(100, 'El nombre no puede exceder 100 caracteres')
    .optional(),
  
  telefonoContacto: z.string()
    .min(1, 'El teléfono de contacto es obligatorio')
    .max(20, 'El teléfono no puede exceder 20 caracteres')
    .optional(),
  
  medioReclamo: MedioReclamo.optional(),
  
  descripcionProblema: z.string()
    .min(10, 'La descripción debe tener al menos 10 caracteres')
    .max(1000, 'La descripción no puede exceder 1000 caracteres')
    .optional(),
  
  observaciones: z.string()
    .max(500, 'Las observaciones no pueden exceder 500 caracteres')
    .optional(),
  
  tecnicoAsignado: z.string()
    .optional(),
  
  urgencia: UrgenciaReclamo.optional(),
  
  fechaResolucion: z.string()
    .datetime()
    .optional(),
  
  estado: EstadoReclamo.optional()
});

// Schema para asignar técnico
export const assignReclamoSchema = z.object({
  tecnicoAsignado: z.string()
    .min(1, 'El ID del técnico es obligatorio')
});

// Schema para parámetros de ruta
export const reclamoParamsSchema = z.object({
  id: z.string().min(1, 'ID es requerido')
});

// Tipos TypeScript
export type CreateReclamoInput = z.infer<typeof createReclamoSchema>;
export type UpdateReclamoInput = z.infer<typeof updateReclamoSchema>;
export type AssignReclamoInput = z.infer<typeof assignReclamoSchema>;
export type ReclamoParams = z.infer<typeof reclamoParamsSchema>;

// Tipo para reclamo con datos relacionados (para respuestas API)
export interface ReclamoResponse {
  id: string;
  numero: string;
  clientId: string;
  client: {
    id: string;
    name: string;
    company: string | null;
    email: string;
    phone: string | null;
    mobile: string | null;
    address: string | null;
    tipoCentral: string | null;
    submodelo: string | null;
  };
  tipoCentral: string | null;
  submodelo: string | null;
  quienReclamo: string;
  telefonoContacto: string;
  medioReclamo: string;
  descripcionProblema: string;
  observaciones: string | null;
  tecnicoAsignado: string | null;
  urgencia: string;
  assignedTechnician: {
    id: string;
    name: string;
    email: string;
  } | null;
  fechaPedido: Date;
  fechaResolucion: Date | null;
  estado: string;
  creadoPor: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// Constantes para la UI
export const TIPOS_CENTRAL = [
  { value: 'H2020', label: 'H2020', submodelos: SubmodelosH2020 },
  { value: 'YEASTAR', label: 'YEASTAR', submodelos: SubmodelosYeastar },
  { value: 'PANASONIC', label: 'PANASONIC', submodelos: SubmodelosPanasonic }
];

export const MEDIOS_RECLAMO = [
  { value: 'TELEFONICO', label: 'Telefónico' },
  { value: 'CORREO_ELECTRONICO', label: 'Correo Electrónico' },
  { value: 'WEB', label: 'Página Web' }
];

export const ESTADOS_RECLAMO = [
  { value: 'pendiente', label: 'Pendiente', color: 'yellow' },
  { value: 'en_proceso', label: 'En Proceso', color: 'blue' },
  { value: 'resuelto', label: 'Resuelto', color: 'green' },
  { value: 'cerrado', label: 'Cerrado', color: 'gray' }
];

export const URGENCIAS_RECLAMO = [
  { value: 'BAJA', label: 'Baja', color: 'green', priority: 1, icon: '🟢' },
  { value: 'MEDIA', label: 'Media', color: 'yellow', priority: 2, icon: '🟡' },
  { value: 'ALTA', label: 'Alta', color: 'orange', priority: 3, icon: '🟠' },
  { value: 'CRITICA', label: 'Crítica', color: 'red', priority: 4, icon: '🔴' }
];

// Helper para generar número de reclamo
export function generateReclamoNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const timestamp = now.getTime().toString().slice(-4);
  
  return `REC-${year}${month}${day}-${timestamp}`;
}

// Helper para obtener submodelos por tipo de central
export function getSubmodelosByTipo(tipoCentral: string): string[] {
  switch (tipoCentral) {
    case 'H2020': return SubmodelosH2020;
    case 'YEASTAR': return SubmodelosYeastar;
    case 'PANASONIC': return SubmodelosPanasonic;
    default: return [];
  }
}

// Helper para obtener color del estado
export function getEstadoColor(estado: string): string {
  const estadoObj = ESTADOS_RECLAMO.find(e => e.value === estado);
  return estadoObj?.color || 'gray';
}

// Helper para obtener label del estado
export function getEstadoLabel(estado: string): string {
  const estadoObj = ESTADOS_RECLAMO.find(e => e.value === estado);
  return estadoObj?.label || estado;
}

// Helper para obtener información de urgencia
export function getUrgenciaInfo(urgencia: string) {
  const urgenciaObj = URGENCIAS_RECLAMO.find(u => u.value === urgencia);
  return urgenciaObj || URGENCIAS_RECLAMO[1]; // Default: MEDIA
}

// Helper para obtener color de urgencia
export function getUrgenciaColor(urgencia: string): string {
  const urgenciaObj = URGENCIAS_RECLAMO.find(u => u.value === urgencia);
  return urgenciaObj?.color || 'yellow';
}

// Helper para obtener prioridad numérica (para ordenamiento)
export function getUrgenciaPriority(urgencia: string): number {
  const urgenciaObj = URGENCIAS_RECLAMO.find(u => u.value === urgencia);
  return urgenciaObj?.priority || 2;
}