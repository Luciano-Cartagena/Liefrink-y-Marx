import { z } from 'zod';

// Enums para validación
export const UserRole = z.enum(['ADMIN', 'SUPERVISOR_TECNICO', 'TECH']);
export const UserStatus = z.enum(['active', 'inactive', 'suspended']);

// Schema para crear usuario
export const createUserSchema = z.object({
  email: z.string()
    .email('Email inválido')
    .min(1, 'El email es obligatorio'),
  name: z.string()
    .min(1, 'El nombre es obligatorio')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  role: UserRole.default('TECH'),
  password: z.string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .max(100, 'La contraseña no puede exceder 100 caracteres'),
  phone: z.string()
    .max(20, 'El teléfono no puede exceder 20 caracteres')
    .optional(),
  numeroTecnico: z.string()
    .max(10, 'El número de técnico no puede exceder 10 caracteres')
    .optional(),
  status: UserStatus.default('active')
});

// Schema para actualizar usuario
export const updateUserSchema = z.object({
  email: z.string()
    .email('Email inválido')
    .min(1, 'El email es obligatorio')
    .optional(),
  name: z.string()
    .min(1, 'El nombre es obligatorio')
    .max(100, 'El nombre no puede exceder 100 caracteres')
    .optional(),
  role: UserRole.optional(),
  password: z.string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .max(100, 'La contraseña no puede exceder 100 caracteres')
    .optional(),
  phone: z.string()
    .max(20, 'El teléfono no puede exceder 20 caracteres')
    .optional(),
  numeroTecnico: z.string()
    .max(10, 'El número de técnico no puede exceder 10 caracteres')
    .optional(),
  status: UserStatus.optional()
});

// Schema para cambiar contraseña
export const changePasswordSchema = z.object({
  currentPassword: z.string()
    .min(1, 'La contraseña actual es obligatoria'),
  newPassword: z.string()
    .min(6, 'La nueva contraseña debe tener al menos 6 caracteres')
    .max(100, 'La contraseña no puede exceder 100 caracteres'),
  confirmPassword: z.string()
    .min(1, 'Confirmar contraseña es obligatorio')
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"]
});

// Schema para parámetros de ruta
export const userParamsSchema = z.object({
  id: z.string().min(1, 'ID es requerido')
});

// Tipos TypeScript
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UserParams = z.infer<typeof userParamsSchema>;

// Tipo para usuario sin contraseña (para respuestas API)
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  avatar: string | null;
  numeroTecnico: string | null;
  status: string;
  lastLogin: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Constantes de roles
export const ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR_TECNICO: 'SUPERVISOR_TECNICO',
  TECH: 'TECH'
} as const;

// Matriz de permisos simplificada para reclamos
export const PERMISSIONS_MATRIX = {
  // === GESTIÓN DE USUARIOS ===
  'users:view': ['ADMIN'],
  'users:create': ['ADMIN'],
  'users:edit': ['ADMIN'],
  'users:delete': ['ADMIN'],

  // === GESTIÓN DE CLIENTES ===
  'clients:view': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'clients:create': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'clients:edit': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'clients:delete': ['ADMIN'],

  // === GESTIÓN DE RECLAMOS ===
  'reclamos:view_all': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'reclamos:view_own': ['TECH'],
  'reclamos:create': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'reclamos:edit_all': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'reclamos:edit_own': ['TECH'],
  'reclamos:delete': ['ADMIN'],
  'reclamos:assign': ['ADMIN', 'SUPERVISOR_TECNICO'],

  // === GESTIÓN DE MANTENIMIENTOS ===
  'mantenimientos:view_all': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'mantenimientos:view_own': ['TECH'],
  'mantenimientos:create': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'mantenimientos:edit_all': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'mantenimientos:edit_own': ['TECH'],
  'mantenimientos:delete': ['ADMIN'],
  'mantenimientos:assign': ['ADMIN', 'SUPERVISOR_TECNICO'],

  // === DASHBOARD Y REPORTES ===
  'dashboard:view': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
  'stats:view_all': ['ADMIN', 'SUPERVISOR_TECNICO'],
  'stats:view_own': ['TECH'],

  // === CONFIGURACIÓN ===
  'settings:view': ['ADMIN'],
  'settings:edit': ['ADMIN']
} as const;

// Permisos por rol (compatibilidad con sistema anterior)
export const ROLE_PERMISSIONS = {
  ADMIN: [
    'users:read', 'users:create', 'users:update', 'users:delete',
    'clients:read', 'clients:create', 'clients:update', 'clients:delete',
    'reclamos:read', 'reclamos:create', 'reclamos:update', 'reclamos:delete',
    'stats:read'
  ],
  SUPERVISOR_TECNICO: [
    'clients:read', 'clients:create', 'clients:update',
    'reclamos:read', 'reclamos:create', 'reclamos:update',
    'stats:read'
  ],
  TECH: [
    'reclamos:read', 'reclamos:update'
  ]
} as const;

// Helper para verificar permisos (nueva matriz)
export function hasPermission(userRole: string, permission: keyof typeof PERMISSIONS_MATRIX): boolean {
  const allowedRoles = PERMISSIONS_MATRIX[permission];
  return (allowedRoles as readonly string[]).includes(userRole);
}

// Helper para verificar permisos (sistema anterior - compatibilidad)
export function hasLegacyPermission(userRole: string, permission: string): boolean {
  const rolePermissions = ROLE_PERMISSIONS[userRole as keyof typeof ROLE_PERMISSIONS];
  return rolePermissions ? rolePermissions.includes(permission as any) : false;
}

// Helper para verificar si es supervisor o admin
export function isSupervisorOrAdmin(userRole: string): boolean {
  return userRole === 'ADMIN' || userRole === 'SUPERVISOR_TECNICO';
}

// Helper para verificar si puede gestionar usuarios
export function canManageUsers(userRole: string): boolean {
  return userRole === 'ADMIN';
}

// Helper para verificar si puede asignar tareas
export function canAssignTasks(userRole: string): boolean {
  return userRole === 'ADMIN' || userRole === 'SUPERVISOR_TECNICO';
}

// Helper para obtener nombre de rol en español
export function getRoleName(role: string): string {
  switch (role) {
    case 'ADMIN': return 'Administrador';
    case 'SUPERVISOR_TECNICO': return 'Supervisor Técnico';
    case 'TECH': return 'Técnico';
    default: return role;
  }
}

// Helper para obtener nombre de estado en español
export function getStatusName(status: string): string {
  switch (status) {
    case 'active': return 'Activo';
    case 'inactive': return 'Inactivo';
    case 'suspended': return 'Suspendido';
    default: return status;
  }
}