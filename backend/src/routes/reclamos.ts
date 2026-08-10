import type { FastifyInstance } from 'fastify';
import { ReclamoService } from '../services/ReclamoService';
import { z } from 'zod';
import { 
  createReclamoSchema, 
  updateReclamoSchema, 
  reclamoParamsSchema
} from '../types/reclamo';
import { requirePermission, requireRole } from '../middleware/authorization';

const reclamoService = new ReclamoService();

export default async function reclamoRoutes(fastify: FastifyInstance) {

  // POST /reclamos/public - Crear reclamo desde web pública (SIN autenticación)
  fastify.post('/public', {
    preHandler: [fastify.rateLimiter] // Aplicar rate limiting
  }, async (request, reply) => {
    try {
      // Schema específico para reclamos públicos
      const publicReclamoSchema = z.object({
        // Datos del cliente (NO se creará automáticamente)
        nombreCliente: z.string().min(1, 'El nombre es obligatorio').max(100),
        emailCliente: z.string().email('Email inválido'),
        empresaCliente: z.string().max(100).optional(),
        direccionCliente: z.string().min(1, 'La dirección es obligatoria').max(200),
        ciudadCliente: z.string().max(50).optional(),
        provinciaCliente: z.string().max(50).optional(),
        telefonoContacto: z.string().min(1, 'El teléfono de contacto es obligatorio').max(20),
        
        // Información técnica opcional
        tipoCentral: z.enum(['H2020', 'YEASTAR', 'PANASONIC']).optional(),
        submodelo: z.string().max(50).optional(),
        
        // Información del reclamo
        quienReclamo: z.string().min(1, 'Debe especificar quién hizo el reclamo').max(100),
        descripcionProblema: z.string().min(10, 'La descripción debe tener al menos 10 caracteres').max(1000),
        observaciones: z.string().max(500).optional(),
        urgencia: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional()
      });

      const validation = publicReclamoSchema.safeParse(request.body);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: validation.error.errors
        });
      }

      const reclamo = await reclamoService.createPublicReclamo(validation.data);
      
      return reply.status(201).send({
        success: true,
        data: reclamo,
        message: 'Reclamo enviado exitosamente. Nos contactaremos a la brevedad.'
      });
      
    } catch (error) {
      console.error('Create public reclamo error:', error);
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor'
      });
    }
  });

  // GET /reclamos/public/consultar/:numero - Consultar estado de reclamo (SIN autenticación)
  fastify.get<{ Params: { numero: string } }>('/public/consultar/:numero', {
    preHandler: [fastify.rateLimiter] // Aplicar rate limiting
  }, async (request, reply) => {
    try {
      const { numero } = request.params;
      
      if (!numero || numero.trim().length === 0) {
        return reply.status(400).send({
          success: false,
          message: 'Debe proporcionar un número de reclamo'
        });
      }

      const reclamo = await reclamoService.getByNumeroPublic(numero.trim());
      
      if (!reclamo) {
        return reply.status(404).send({
          success: false,
          message: 'No se encontró ningún reclamo con ese número'
        });
      }

      // Retornar solo información pública (sin datos sensibles)
      return reply.send({
        success: true,
        data: {
          numero: reclamo.numero,
          estado: reclamo.estado,
          urgencia: reclamo.urgencia,
          descripcionProblema: reclamo.descripcionProblema,
          fechaPedido: reclamo.fechaPedido,
          fechaResolucion: reclamo.fechaResolucion,
          // Información limitada del técnico (solo si está asignado)
          tecnicoAsignado: reclamo.assignedTechnician ? {
            nombre: reclamo.assignedTechnician.name
          } : null,
          // Estadísticas de tiempo
          diasDesdeCreacion: Math.floor((new Date().getTime() - new Date(reclamo.fechaPedido).getTime()) / (1000 * 60 * 60 * 24))
        }
      });
      
    } catch (error) {
      console.error('Consultar reclamo público error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error al consultar el reclamo'
      });
    }
  });

  // Rutas CRUD básicas para reclamos
  
  // GET /reclamos - Obtener todos los reclamos
  fastify.get('/', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const { search } = request.query as { search?: string };
      
      let reclamos;
      if (search) {
        reclamos = await reclamoService.search(search, ['numero', 'descripcionProblema']);
      } else {
        // Pasar información del usuario para filtrar según rol
        reclamos = await reclamoService.getAll(request.user.id, request.user.role);
      }
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get reclamos error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /reclamos/:id - Obtener reclamo por ID
  fastify.get<{ Params: { id: string } }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:view_all')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const reclamo = await reclamoService.getById(id);
      
      return reply.send({
        success: true,
        data: reclamo
      });
      
    } catch (error) {
      console.error('Get reclamo error:', error);
      return reply.status(404).send({
        success: false,
        message: error instanceof Error ? error.message : 'Reclamo no encontrado'
      });
    }
  });

  // POST /reclamos - Crear reclamo
  fastify.post<{ Body: any }>('/', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:create')]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const reclamoData = request.body as any;
      const reclamo = await reclamoService.create(reclamoData, request.user.id);
      
      return reply.status(201).send({
        success: true,
        data: reclamo,
        message: 'Reclamo creado exitosamente'
      });
      
    } catch (error) {
      console.error('Create reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al crear reclamo'
      });
    }
  });

  // PUT /reclamos/:id - Actualizar reclamo
  fastify.put<{ Params: { id: string }, Body: any }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:edit_all')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const updateData = request.body as any;
      
      const reclamo = await reclamoService.update(id, updateData);
      
      return reply.send({
        success: true,
        data: reclamo,
        message: 'Reclamo actualizado exitosamente'
      });
      
    } catch (error) {
      console.error('Update reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al actualizar reclamo'
      });
    }
  });

  // DELETE /reclamos/:id - Eliminar reclamo
  fastify.delete<{ Params: { id: string } }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:delete')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      await reclamoService.delete(id);
      
      return reply.send({
        success: true,
        message: 'Reclamo eliminado exitosamente'
      });
      
    } catch (error) {
      console.error('Delete reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al eliminar reclamo'
      });
    }
  });

  // Rutas adicionales específicas de reclamos
  
  // GET /reclamos/client/:clientId - Obtener reclamos por cliente
  fastify.get<{ Params: { clientId: string } }>('/client/:clientId', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:view_all')]
  }, async (request, reply) => {
    try {
      const { clientId } = request.params;
      const reclamos = await reclamoService.getReclamosByClient(clientId);
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get reclamos by client error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /reclamos/estado/:estado - Obtener reclamos por estado
  fastify.get<{ Params: { estado: string } }>('/estado/:estado', {
    preHandler: [fastify.authenticateToken, requirePermission('reclamos:view_all')]
  }, async (request, reply) => {
    try {
      const { estado } = request.params;
      const reclamos = await reclamoService.getReclamosByEstado(estado);
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get reclamos by estado error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /reclamos/technician/:technicianId - Obtener reclamos asignados a un técnico
  fastify.get<{ Params: { technicianId: string } }>('/technician/:technicianId', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')]
  }, async (request, reply) => {
    try {
      const { technicianId } = request.params;
      
      // Los técnicos solo pueden ver sus propios reclamos, los admins y supervisores pueden ver todos
      if (request.user?.role === 'TECH' && request.user.id !== technicianId) {
        return reply.status(403).send({
          success: false,
          message: 'Solo puedes ver tus propios reclamos asignados'
        });
      }
      
      const reclamos = await reclamoService.getReclamosByTechnician(technicianId);
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get reclamos by technician error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /reclamos/my - Obtener reclamos del usuario actual
  fastify.get('/my', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      let reclamos: any[] = [];
      
      // Diferentes lógicas según el rol
      if (request.user.role === 'ADMIN' || request.user.role === 'SUPERVISOR_TECNICO') {
        // ADMIN y SUPERVISOR pueden ver todos los reclamos asignados a ellos, o todos si no tienen ninguno asignado
        reclamos = await reclamoService.getReclamosByTechnician(request.user.id);
        
        // Si no tienen reclamos asignados, mostrar todos los reclamos
        if (reclamos.length === 0) {
          reclamos = await reclamoService.getAll();
        }
      } else if (request.user.role === 'TECH') {
        // TECH solo ve sus reclamos asignados
        reclamos = await reclamoService.getReclamosByTechnician(request.user.id);
      }
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get my reclamos error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // PUT /reclamos/my/:id - Actualizar mis propios reclamos (para técnicos)
  fastify.put<{ Params: { id: string }, Body: any }>('/my/:id', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const { id } = request.params;
      const updateData = request.body as any;
      
      // Verificar que el reclamo esté asignado al usuario actual (solo para TECH)
      if (request.user.role === 'TECH') {
        const reclamo = await reclamoService.getById(id);
        
        if (reclamo.tecnicoAsignado !== request.user.id) {
          return reply.status(403).send({
            success: false,
            message: 'No tienes permisos para actualizar este reclamo'
          });
        }
        
        // Los técnicos solo pueden actualizar estado y observaciones
        const allowedFields = {
          estado: updateData.estado,
          observaciones: updateData.observaciones
        };
        
        const updatedReclamo = await reclamoService.update(id, allowedFields);
        
        return reply.send({
          success: true,
          data: updatedReclamo,
          message: 'Servicio actualizado exitosamente'
        });
      }
      
      // ADMIN y SUPERVISOR pueden actualizar cualquier campo
      const updatedReclamo = await reclamoService.update(id, updateData);
      
      return reply.send({
        success: true,
        data: updatedReclamo,
        message: 'Reclamo actualizado exitosamente'
      });
      
    } catch (error) {
      console.error('Update my reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al actualizar reclamo'
      });
    }
  });

  // GET /reclamos/unassigned - Obtener reclamos sin asignar
  fastify.get('/unassigned', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO')]
  }, async (request, reply) => {
    try {
      const reclamos = await reclamoService.getUnassignedReclamos();
      
      return reply.send({
        success: true,
        data: reclamos
      });
      
    } catch (error) {
      console.error('Get unassigned reclamos error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // POST /reclamos/:id/assign - Asignar reclamo a técnico
  fastify.post<{ 
    Params: { id: string }, 
    Body: { tecnicoAsignado: string } 
  }>('/:id/assign', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { tecnicoAsignado } = request.body;
      
      if (!tecnicoAsignado) {
        return reply.status(400).send({
          success: false,
          message: 'El ID del técnico es obligatorio'
        });
      }
      
      const reclamo = await reclamoService.assignTechnician(id, tecnicoAsignado);
      
      return reply.send({
        success: true,
        data: reclamo,
        message: 'Reclamo asignado exitosamente'
      });
      
    } catch (error) {
      console.error('Assign reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al asignar reclamo'
      });
    }
  });

  // POST /reclamos/:id/unassign - Desasignar reclamo
  fastify.post<{ Params: { id: string } }>('/:id/unassign', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      const reclamo = await reclamoService.unassignTechnician(id);
      
      return reply.send({
        success: true,
        data: reclamo,
        message: 'Reclamo desasignado exitosamente'
      });
      
    } catch (error) {
      console.error('Unassign reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al desasignar reclamo'
      });
    }
  });

  // POST /reclamos/:id/resolve - Resolver reclamo
  fastify.post<{ 
    Params: { id: string }, 
    Body: { observaciones?: string } 
  }>('/:id/resolve', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { observaciones } = request.body;
      
      // Verificar que el técnico puede resolver este reclamo
      if (request.user?.role === 'TECH') {
        const reclamo = await reclamoService.getById(id);
        if (reclamo.tecnicoAsignado !== request.user.id) {
          return reply.status(403).send({
            success: false,
            message: 'Solo puedes resolver reclamos asignados a ti'
          });
        }
      }
      
      const reclamo = await reclamoService.resolveReclamo(id, observaciones);
      
      return reply.send({
        success: true,
        data: reclamo,
        message: 'Reclamo resuelto exitosamente'
      });
      
    } catch (error) {
      console.error('Resolve reclamo error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al resolver reclamo'
      });
    }
  });

  // GET /reclamos/stats - Estadísticas de reclamos
  fastify.get('/stats', {
    preHandler: [fastify.authenticateToken, requirePermission('stats:view_all')]
  }, async (request, reply) => {
    try {
      const stats = await reclamoService.getReclamoStats();
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get reclamo stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });
}