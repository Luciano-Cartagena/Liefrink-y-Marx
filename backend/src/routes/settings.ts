import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { SettingsService } from '../services/SettingsService';
import { SettingsSchema } from '../types/settings';

const settingsService = new SettingsService();

export default async function settingsRoutes(fastify: FastifyInstance) {
  // Obtener configuración
  fastify.get('/', {
    onRequest: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const settings = await settingsService.getSettings();
      
      reply.send({
        success: true,
        data: settings
      });
    } catch (error: any) {
      fastify.log.error('Error getting settings:', error);
      reply.status(500).send({
        success: false,
        message: 'Error al obtener configuración',
        error: error.message
      });
    }
  });

  // Actualizar configuración (solo ADMIN)
  fastify.put('/', {
    onRequest: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Verificar que sea ADMIN
      const user = (request as any).user;
      if (user.role !== 'ADMIN') {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para modificar la configuración'
        });
      }
      
      // Validar datos
      const validatedData = SettingsSchema.parse(request.body);
      
      const settings = await settingsService.updateSettings(validatedData);
      
      reply.send({
        success: true,
        message: 'Configuración actualizada correctamente',
        data: settings
      });
    } catch (error: any) {
      fastify.log.error('Error updating settings:', error);
      
      if (error.name === 'ZodError') {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: error.errors
        });
      }
      
      reply.status(500).send({
        success: false,
        message: 'Error al actualizar configuración',
        error: error.message
      });
    }
  });
}
