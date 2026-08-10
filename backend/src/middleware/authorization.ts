import type { FastifyRequest, FastifyReply } from 'fastify';
import { hasPermission, PERMISSIONS_MATRIX } from '../types/user';

// Middleware para verificar permisos específicos
export function requirePermission(permission: keyof typeof PERMISSIONS_MATRIX) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    // El usuario ya debe estar autenticado (middleware de auth debe ejecutarse antes)
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        message: 'No autenticado'
      });
    }

    // Verificar si el usuario tiene el permiso requerido
    if (!hasPermission(request.user.role, permission)) {
      return reply.status(403).send({
        success: false,
        message: 'No tienes permisos para realizar esta acción'
      });
    }
  };
}

// Middleware para verificar roles específicos
export function requireRole(...allowedRoles: ('ADMIN' | 'SUPERVISOR_TECNICO' | 'TECH' | 'CLIENT')[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        message: 'No autenticado'
      });
    }

    if (!allowedRoles.includes(request.user.role as any)) {
      return reply.status(403).send({
        success: false,
        message: 'No tienes el rol necesario para acceder a este recurso'
      });
    }
  };
}

// Middleware para verificar que el usuario solo acceda a sus propios datos o sea admin/supervisor
export function requireOwnershipOrAdmin(userIdParam: string = 'id') {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        message: 'No autenticado'
      });
    }

    const targetUserId = (request.params as any)[userIdParam];
    
    // Los admins y supervisores pueden acceder a cualquier recurso
    if (request.user.role === 'ADMIN' || request.user.role === 'SUPERVISOR_TECNICO') {
      return;
    }

    // Los usuarios solo pueden acceder a sus propios datos
    if (request.user.id !== targetUserId) {
      return reply.status(403).send({
        success: false,
        message: 'Solo puedes acceder a tus propios datos'
      });
    }
  };
}

// Middleware para verificar acceso a recursos asignados (tickets/orders)
export function requireAssignedOrAdmin(resourceIdParam: string = 'id', resourceType: 'ticket' | 'order' = 'ticket') {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        message: 'No autenticado'
      });
    }

    // Los admins y supervisores pueden acceder a cualquier recurso
    if (request.user.role === 'ADMIN' || request.user.role === 'SUPERVISOR_TECNICO') {
      return;
    }

    // Para técnicos y clientes, verificar asignación/propiedad
    // Esta verificación se debe hacer en el servicio específico
    // ya que requiere consulta a la base de datos
  };
}

// Helper para verificar si el usuario actual es admin
export function isAdmin(request: FastifyRequest): boolean {
  return request.user?.role === 'ADMIN';
}

// Helper para verificar si el usuario actual es supervisor técnico
export function isSupervisor(request: FastifyRequest): boolean {
  return request.user?.role === 'SUPERVISOR_TECNICO';
}

// Helper para verificar si el usuario actual es admin o supervisor
export function isAdminOrSupervisor(request: FastifyRequest): boolean {
  return request.user?.role === 'ADMIN' || request.user?.role === 'SUPERVISOR_TECNICO';
}

// Helper para verificar si el usuario actual es técnico
export function isTechnician(request: FastifyRequest): boolean {
  return request.user?.role === 'TECH';
}

// Helper para verificar si el usuario actual es cliente
export function isClient(request: FastifyRequest): boolean {
  return request.user?.role === 'CLIENT';
}