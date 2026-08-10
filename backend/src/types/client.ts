import { z } from 'zod';

// Zod schemas para validación
export const createClientSchema = z.object({
  name: z.string().min(1, 'Nombre de empresa es requerido').max(100),
  email: z.string().email('Email inválido'),
  phone: z.string().nullable().optional(),
  mobile: z.string().nullable().optional(),
  address: z.string().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zipCode: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  contactPerson: z.string().nullable().optional(),
  contactoTelefono: z.string().nullable().optional(),
  contactoCelular: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  
  // Información técnica de la central (DEPRECATED - usar cliente_centrales)
  tipoCentral: z.string().nullable().optional(),
  submodelo: z.string().nullable().optional(),
  
  // Mantenimiento
  tieneMantenimiento: z.boolean().optional(),
  frecuenciaMantenimiento: z.enum(['SEMANAL', 'QUINCENAL', 'MENSUAL', 'BIMESTRAL', 'TRIMESTRAL', 'CUATRIMESTRAL']).nullable().optional(),
  diaPreferidoMantenimiento: z.number().int().min(0).max(31).nullable().optional(),
  mesInicioMantenimiento: z.number().int().min(1).max(12).nullable().optional(),
  
  status: z.enum(['active', 'inactive', 'suspended']).optional()
});

export const updateClientSchema = createClientSchema.partial();

export const clientParamsSchema = z.object({
  id: z.string().cuid('ID inválido')
});

// Types derivados
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type ClientParams = z.infer<typeof clientParamsSchema>;