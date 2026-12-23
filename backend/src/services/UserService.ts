import { prisma } from '../lib/prisma';
import bcrypt from 'bcrypt';
import type { CreateUserInput, UpdateUserInput, UserResponse, ChangePasswordInput } from '../types/user';
import { ROLES } from '../types/user';

const userSelect = {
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
};

export class UserService {

  async getAll(): Promise<UserResponse[]> {
    return prisma.user.findMany({
      select: userSelect,
      orderBy: { createdAt: 'desc' }
    });
  }

  async getById(id: string): Promise<UserResponse> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: userSelect
    });
    if (!user) throw new Error('Usuario no encontrado');
    return user;
  }

  async search(query: string): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { email: { contains: query } }
        ]
      },
      select: userSelect,
      orderBy: { createdAt: 'desc' }
    });
  }

  async create(data: CreateUserInput): Promise<UserResponse> {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new Error('Ya existe un usuario con este email');
    if (!Object.values(ROLES).includes(data.role as any)) throw new Error('Rol inválido');

    const hashedPassword = await bcrypt.hash(data.password, 12);
    return prisma.user.create({
      data: { ...data, password: hashedPassword },
      select: userSelect
    });
  }

  async update(id: string, data: UpdateUserInput): Promise<UserResponse> {
    await this.getById(id);

    if (data.email) {
      const existing = await prisma.user.findUnique({ where: { email: data.email } });
      if (existing && existing.id !== id) throw new Error('Ya existe un usuario con este email');
    }
    if (data.role && !Object.values(ROLES).includes(data.role as any)) throw new Error('Rol inválido');

    const updateData: any = { ...data };
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 12);
    }

    return prisma.user.update({
      where: { id },
      data: updateData,
      select: userSelect
    });
  }

  async delete(id: string): Promise<void> {
    const user = await this.getById(id);
    if (user.role === ROLES.ADMIN) {
      const adminCount = await prisma.user.count({ where: { role: ROLES.ADMIN } });
      if (adminCount <= 1) throw new Error('No se puede eliminar el último administrador del sistema');
    }
    await prisma.user.delete({ where: { id } });
  }

  async changePassword(id: string, data: ChangePasswordInput): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('Usuario no encontrado');

    const isValid = await bcrypt.compare(data.currentPassword, user.password);
    if (!isValid) throw new Error('La contraseña actual es incorrecta');

    const hashed = await bcrypt.hash(data.newPassword, 12);
    await prisma.user.update({ where: { id }, data: { password: hashed } });
  }

  async updateLastLogin(id: string): Promise<void> {
    await prisma.user.update({ where: { id }, data: { lastLogin: new Date() } });
  }

  async getUsersByRole(role: string): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { role },
      select: userSelect,
      orderBy: { name: 'asc' }
    });
  }

  async getActiveUsers(): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { status: 'active' },
      select: userSelect,
      orderBy: { name: 'asc' }
    });
  }

  async getAvailableTechnicians(): Promise<UserResponse[]> {
    return prisma.user.findMany({
      where: { role: ROLES.TECH, status: 'active' },
      select: userSelect,
      orderBy: { name: 'asc' }
    });
  }

  async getUserStats() {
    const [totalUsers, usersByRole, usersByStatus, activeUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({ by: ['role'], _count: { role: true } }),
      prisma.user.groupBy({ by: ['status'], _count: { status: true } }),
      prisma.user.count({ where: { status: 'active' } })
    ]);

    const roleCounts: Record<string, number> = {};
    usersByRole.forEach(item => { roleCounts[item.role] = item._count.role; });

    const statusCounts: Record<string, number> = {};
    usersByStatus.forEach(item => { statusCounts[item.status] = item._count.status; });

    return { totalUsers, activeUsers, usersByRole: roleCounts, usersByStatus: statusCounts };
  }
}
