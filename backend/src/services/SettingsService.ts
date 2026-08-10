import { PrismaClient } from '@prisma/client';
import { SettingsInput } from '../types/settings';

const prisma = new PrismaClient();

export class SettingsService {
  // Obtener configuración (siempre hay una sola instancia con id="default")
  async getSettings() {
    let settings = await prisma.settings.findUnique({
      where: { id: 'default' }
    });

    // Si no existe, crear con valores por defecto
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          id: 'default',
          diaGeneracionMantenimientos: 1,
          diasAnticipacionRecordatorio: 7,
          nombreEmpresa: 'Liefrink y Marx',
          emailNotificaciones: 'admin@liefrinkmarx.com',
        }
      });
    }

    return settings;
  }

  // Actualizar configuración
  async updateSettings(data: SettingsInput) {
    // Asegurar que existe el registro
    await this.getSettings();

    const settings = await prisma.settings.update({
      where: { id: 'default' },
      data: {
        diaGeneracionMantenimientos: data.diaGeneracionMantenimientos,
        diasAnticipacionRecordatorio: data.diasAnticipacionRecordatorio,
        nombreEmpresa: data.nombreEmpresa,
        emailNotificaciones: data.emailNotificaciones,
      }
    });

    return settings;
  }
}
