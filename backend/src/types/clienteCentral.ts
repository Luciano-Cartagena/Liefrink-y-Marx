import { z } from 'zod';

// Schema para crear central de cliente
export const createClienteCentralSchema = z.object({
  clientId: z.string()
    .min(1, 'El ID del cliente es obligatorio'),
  
  tipoCentralId: z.string()
    .min(1, 'El tipo de central es obligatorio'),
  
  submodelo: z.string()
    .max(50, 'El submodelo no puede exceder 50 caracteres')
    .nullable()
    .optional(),
  
  numeroSerie: z.string()
    .max(100, 'El número de serie no puede exceder 100 caracteres')
    .nullable()
    .optional(),
  
  ubicacion: z.string()
    .max(200, 'La ubicación no puede exceder 200 caracteres')
    .nullable()
    .optional(),
  
  observaciones: z.string()
    .max(500, 'Las observaciones no pueden exceder 500 caracteres')
    .nullable()
    .optional()
});

// Schema para actualizar central de cliente
export const updateClienteCentralSchema = z.object({
  tipoCentralId: z.string()
    .min(1, 'El tipo de central es obligatorio')
    .optional(),
  
  submodelo: z.string()
    .max(50, 'El submodelo no puede exceder 50 caracteres')
    .nullable()
    .optional(),
  
  numeroSerie: z.string()
    .max(100, 'El número de serie no puede exceder 100 caracteres')
    .nullable()
    .optional(),
  
  ubicacion: z.string()
    .max(200, 'La ubicación no puede exceder 200 caracteres')
    .nullable()
    .optional(),
  
  observaciones: z.string()
    .max(500, 'Las observaciones no pueden exceder 500 caracteres')
    .nullable()
    .optional()
});

// Tipos TypeScript
export type CreateClienteCentralInput = z.infer<typeof createClienteCentralSchema>;
export type UpdateClienteCentralInput = z.infer<typeof updateClienteCentralSchema>;

export interface ClienteCentralResponse {
  id: string;
  clientId: string;
  tipoCentralId: string;
  tipoCentral: {
    id: string;
    nombre: string;
    descripcion: string | null;
    submodelos: string[];
  };
  submodelo: string | null;
  numeroSerie: string | null;
  ubicacion: string | null;
  observaciones: string | null;
  createdAt: Date;
  updatedAt: Date;
}
