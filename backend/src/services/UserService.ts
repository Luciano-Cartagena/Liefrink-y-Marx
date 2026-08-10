import { BaseService } from './BaseService';
import { prisma } from '../lib/prisma';
import bcrypt from 'bcrypt';
import type { CreateUserInput, UpdateUserInput, UserResponse, ChangePasswordInput } from '../types/user';
import { ROLES } from '../types/user';

export class UserService extends BaseService<UserResponse, CreateUserInput, UpdateUserInput> {
  constructor() {
    super(prisma.user, 'Usuario');
  }

  // Sobrescribir getAll para excluir contraseñas
  async getAll(orderBy: any = { createdAt: 'desc' }): Promise<UserResponse[]> {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy
    });
  }

  // Sobrescribir getById para excluir contraseña
  async getById(id: string): Promise<UserResponse> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      }
    });
    
    if (!user) {
      throw new Error('Usuario no encontrado');
    }
    
    return user;
  }

  // Sobrescribir search para excluir contraseñas
  async search(query: string, searchFields: string[] = []): Promise<UserResponse[]> {
    if (searchFields.length === 0) {
      return this.getAll();
    }

    return prisma.user.findMany({
      where: {
        OR: searchFields.map(field => ({
          [field]: { contains: query }
        }))
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Validaciones específicas para crear usuario
  protected async validateCreate(data: CreateUserInput): Promise<void> {
    // Verificar que el email no exista
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email }
    });
    
    if (existingUser) {
      throw new Error('Ya existe un usuario con este email');
    }

    // Validar rol
    if (!Object.values(ROLES).includes(data.role as any)) {
      throw new Error('Rol inválido');
    }
  }

  // Validaciones específicas para actualizar usuario
  protected async validateUpdate(id: string, data: UpdateUserInput): Promise<void> {
    // Si se está cambiando el email, verificar que no exista
    if (data.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email }
      });
      
      if (existingUser && existingUser.id !== id) {
        throw new Error('Ya existe un usuario con este email');
      }
    }

    // Validar rol si se está cambiando
    if (data.role && !Object.values(ROLES).includes(data.role as any)) {
      throw new Error('Rol inválido');
    }
  }

  // Validaciones específicas para eliminar usuario
  protected async validateDelete(id: string): Promise<void> {
    // No permitir eliminar el último administrador
    const user = await this.getById(id);
    
    if (user.role === ROLES.ADMIN) {
      const adminCount = await prisma.user.count({
        where: { role: ROLES.ADMIN }
      });
      
      if (adminCount <= 1) {
        throw new Error('No se puede eliminar el último administrador del sistema');
      }
    }
  }

  // Crear usuario con contraseña hasheada
  async create(data: CreateUserInput): Promise<UserResponse> {
    await this.validateCreate(data);
    
    // Hashear contraseña
    const hashedPassword = await bcrypt.hash(data.password, 12);
    
    const user = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      }
    });
    
    return user;
  }

  // Actualizar usuario
  async update(id: string, data: UpdateUserInput): Promise<UserResponse> {
    await this.validateUpdate(id, data);
    
    const updateData: any = { ...data };
    
    // Si se está actualizando la contraseña, hashearla
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 12);
    }
    
    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      }
    });
    
    return user;
  }

  // Cambiar contraseña
  async changePassword(id: string, data: ChangePasswordInput): Promise<void> {
    // Obtener usuario con contraseña
    const user = await prisma.user.findUnique({
      where: { id }
    });
    
    if (!user) {
      throw new Error('Usuario no encontrado');
    }
    
    // Verificar contraseña actual
    const isValidPassword = await bcrypt.compare(data.currentPassword, user.password);
    
    if (!isValidPassword) {
      throw new Error('La contraseña actual es incorrecta');
    }
    
    // Actualizar contraseña
    const hashedPassword = await bcrypt.hash(data.newPassword, 12);
    
    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword }
    });
  }

  // Actualizar último login
  async updateLastLogin(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { lastLogin: new Date() }
    });
  }

  // Obtener usuarios por rol
  async getUsersByRole(role: string): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { role },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { name: 'asc' }
    });
  }

  // Obtener usuarios activos
  async getActiveUsers(): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { name: 'asc' }
    });
  }

  // Obtener técnicos disponibles
  async getAvailableTechnicians(): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { 
        role: ROLES.TECH,
        status: 'active'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatar: true,
        numeroTecnico: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { name: 'asc' }
    });
  }

  // Obtener estadísticas de usuarios
  async getUserStats() {
    const [
      totalUsers,
      usersByRole,
      usersByStatus,
      activeUsers
    ] = await Promise.all([
      prisma.user.count(),
      
      prisma.user.groupBy({
        by: ['role'],
        _count: { role: true }
      }),
      
      prisma.user.groupBy({
        by: ['status'],
        _count: { status: true }
      }),
      
      prisma.user.count({
        where: { status: 'active' }
      })
    ]);

    const roleCounts = {
      ADMIN: 0,
      TECH: 0,
      CLIENT: 0
    };

    usersByRole.forEach(item => {
      roleCounts[item.role as keyof typeof roleCounts] = item._count.role;
    });

    const statusCounts = {
      active: 0,
      inactive: 0,
      suspended: 0
    };

    usersByStatus.forEach(item => {
      statusCounts[item.status as keyof typeof statusCounts] = item._count.status;
    });

    return {
      totalUsers,
      activeUsers,
      usersByRole: roleCounts,
      usersByStatus: statusCounts
    };
  }
}