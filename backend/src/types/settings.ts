import { z } from 'zod';

// Schema de validación para Settings
export const SettingsSchema = z.object({
  diaGeneracionMantenimientos: z.number().int().min(1).max(28),
  diasAnticipacionRecordatorio: z.number().int().min(1).max(30),
  nombreEmpresa: z.string().min(1).max(100),
  emailNotificaciones: z.string().email(),
});

export type SettingsInput = z.infer<typeof SettingsSchema>;

export interface Settings {
  id: string;
  diaGeneracionMantenimientos: number;
  diasAnticipacionRecordatorio: number;
  nombreEmpresa: string;
  emailNotificaciones: string;
  createdAt: Date;
  updatedAt: Date;
}
