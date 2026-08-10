// Tipos base del sistema
export type ID = string;
export type Timestamp = string; // ISO string
export type Status = 'active' | 'inactive' | 'suspended';

// Enums para roles de usuario
export enum UserRole {
  ADMIN = 'admin',
  SUPERVISOR_TECNICO = 'supervisor',
  TECH = 'technician',
  CLIENT = 'client'
}

// Interfaces principales
export interface User {
  id: ID;
  email: string;
  name: string;
  role: UserRole | string;
  status: Status;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastLogin?: Timestamp;
}

export interface Client {
  id: ID;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  contactPerson?: string;
  notes?: string;
  status: Status;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// DTOs para formularios
export interface CreateClientDTO {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  contactPerson?: string;
  notes?: string;
}

// Tipos para respuestas de API
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Filtros para listados
export interface ClientFilters {
  search?: string;
  status?: Status;
  company?: string;
}
