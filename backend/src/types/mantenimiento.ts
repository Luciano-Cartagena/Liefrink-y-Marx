import { z } from 'zod';

// Enums para validación
export const MantenimientoEstado = z.enum(['PENDIENTE', 'REALIZADO', 'CANCELADO']);

// Schema para crear mantenimiento
export const createMantenimientoSchema = z.object({
  clientId: z.string()
    .min(1, 'El ID del cliente es obligatorio'),
  mes: z.string()
    .regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM')
    .min(1, 'El mes es obligatorio'),
  fechaProgramada: z.string()
    .datetime('Fecha programada inválida')
    .transform((str) => new Date(str)),
  tecnicoAsignado: z.string()
    .min(1, 'El técnico asignado es obligatorio')
    .optional(),
  descripcionTrabajo: z.string()
    .max(1000, 'La descripción no puede exceder 1000 caracteres')
    .optional(),
  observaciones: z.string()
    .max(1000, 'Las observaciones no pueden exceder 1000 caracteres')
    .optional(),
  estado: MantenimientoEstado.default('PENDIENTE')
});

// Schema para actualizar mantenimiento
export const updateMantenimientoSchema = z.object({
  fechaProgramada: z.string()
    .datetime('Fecha programada inválida')
    .transform((str) => new Date(str))
    .optional(),
  fechaRealizada: z.string()
    .datetime('Fecha realizada inválida')
    .transform((str) => new Date(str))
    .optional(),
  tecnicoAsignado: z.string()
    .min(1, 'El técnico asignado es obligatorio')
    .optional(),
  descripcionTrabajo: z.string()
    .max(1000, 'La descripción no puede exceder 1000 caracteres')
    .optional(),
  observaciones: z.string()
    .max(1000, 'Las observaciones no pueden exceder 1000 caracteres')
    .optional(),
  numeroRemito: z.string()
    .max(20, 'El número de remito no puede exceder 20 caracteres')
    .optional(),
  estado: MantenimientoEstado.optional()
});

// Schema para parámetros de ruta
export const mantenimientoParamsSchema = z.object({
  id: z.string().min(1, 'ID es requerido')
});

// Schema para generar mantenimientos mensuales
export const generateMonthlyMaintenanceSchema = z.object({
  mes: z.string()
    .regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM')
    .min(1, 'El mes es obligatorio')
});

// Tipos TypeScript
export type CreateMantenimientoInput = z.infer<typeof createMantenimientoSchema>;
export type UpdateMantenimientoInput = z.infer<typeof updateMantenimientoSchema>;
export type MantenimientoParams = z.infer<typeof mantenimientoParamsSchema>;
export type GenerateMonthlyMaintenanceInput = z.infer<typeof generateMonthlyMaintenanceSchema>;

// Tipo para mantenimiento con relaciones (para respuestas API)
export interface MantenimientoResponse {
  id: string;
  clientId: string;
  mes: string;
  fechaProgramada: Date;
  fechaRealizada: Date | null;
  estado: string;
  tecnicoAsignado: string | null;
  descripcionTrabajo: string | null;
  observaciones: string | null;
  numeroRemito: string | null;
  createdAt: Date;
  updatedAt: Date;
  
  // Relaciones
  client?: {
    id: string;
    name: string;
    email: string;
    company: string | null;
    address: string | null;
    tipoCentral: string | null;
    submodelo: string | null;
  };
  assignedTechnician?: {
    id: string;
    name: string;
    email: string;
    numeroTecnico: string | null;
  } | null;
}

// Constantes de estados
export const ESTADOS = {
  PENDIENTE: 'PENDIENTE',
  REALIZADO: 'REALIZADO',
  CANCELADO: 'CANCELADO'
} as const;

// Helper para obtener nombre de estado en español
export function getEstadoName(estado: string): string {
  switch (estado) {
    case 'PENDIENTE': return 'Pendiente';
    case 'REALIZADO': return 'Realizado';
    case 'CANCELADO': return 'Cancelado';
    default: return estado;
  }
}

// Helper para obtener clase CSS del estado
export function getEstadoClass(estado: string): string {
  switch (estado) {
    case 'PENDIENTE': return 'bg-yellow-100 text-yellow-800';
    case 'REALIZADO': return 'bg-green-100 text-green-800';
    case 'CANCELADO': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

// Helper para generar mes actual
export function getCurrentMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Helper para generar próximo mes
export function getNextMonth(): string {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const year = nextMonth.getFullYear();
  const month = String(nextMonth.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Helper para formatear mes para mostrar
export function formatMonth(mes: string): string {
  const [year, month] = mes.split('-');
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  return `${monthNames[parseInt(month) - 1]} ${year}`;
}