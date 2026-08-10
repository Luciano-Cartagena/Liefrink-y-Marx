// Datos de ejemplo para desarrollo y testing
import type { User } from '../types';

// Usuarios mock para desarrollo
export const mockUsers: User[] = [
  {
    id: '1',
    email: 'admin@liefrinkmarx.com',
    name: 'Administrador',
    role: 'admin',
    status: 'active',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    lastLogin: '2024-12-26T10:00:00Z'
  },
  {
    id: '2',
    email: 'juan.tecnico@liefrinkmarx.com',
    name: 'Juan Técnico',
    role: 'technician',
    status: 'active',
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
    lastLogin: '2024-12-26T09:30:00Z'
  }
];

// Funciones helper
export const getUserById = (id: string): User | undefined => {
  return mockUsers.find(user => user.id === id);
};
