import { z } from 'zod';

// Schema para crear tipo de central
export const createTipoCentralSchema = z.object({
  nombre: z.string()
    .min(1, 'El nombre es obligatorio')
    .max(50, 'El nombre no puede exceder 50 caracteres')
    .toUpperCase(),
  
  descripcion: z.string()
    .max(200, 'La descripción no puede exceder 200 caracteres')
    .optional(),
  
  submodelos: z.array(z.string())
    .min(1, 'Debe especificar al menos un submodelo')
    .max(50, 'No puede exceder 50 submodelos'),
  
  activo: z.boolean().optional()
});

// Schema para actualizar tipo de central
export const updateTipoCentralSchema = z.object({
  nombre: z.string()
    .min(1, 'El nombre es obligatorio')
    .max(50, 'El nombre no puede exceder 50 caracteres')
    .toUpperCase()
    .optional(),
  
  descripcion: z.string()
    .max(200, 'La descripción no puede exceder 200 caracteres')
    .optional(),
  
  submodelos: z.array(z.string())
    .min(1, 'Debe especificar al menos un submodelo')
    .max(50, 'No puede exceder 50 submodelos')
    .optional(),
  
  activo: z.boolean().optional()
});

// Tipos TypeScript
export type CreateTipoCentralInput = z.infer<typeof createTipoCentralSchema>;
export type UpdateTipoCentralInput = z.infer<typeof updateTipoCentralSchema>;

export interface TipoCentralResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
  submodelos: string[];
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}
