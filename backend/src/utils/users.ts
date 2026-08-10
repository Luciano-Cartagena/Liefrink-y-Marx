import { prisma } from '../lib/prisma';
import { hashPassword } from './password';
import type { AuthenticatedUser } from '../types/auth';

// Función para obtener usuario por email (con password para login)
export const getUserByEmail = async (email: string): Promise<(AuthenticatedUser & { password: string }) | null> => {
  try {
    const user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      return null;
    }
    
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      password: user.password
    };
  } catch (error) {
    console.error('Error getting user by email:', error);
    return null;
  }
};

// Función para obtener usuario por ID (sin password)
export const getUserById = async (id: string): Promise<AuthenticatedUser | null> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    });
    
    return user;
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return null;
  }
};

// Función para generar hash de password (para testing)
export const generatePasswordHash = async (password: string): Promise<string> => {
  return hashPassword(password);
};

// Credenciales por defecto para desarrollo
export const DEFAULT_CREDENTIALS = {
  email: 'admin@liefrinkmarx.com',
  password: 'admin123'
};