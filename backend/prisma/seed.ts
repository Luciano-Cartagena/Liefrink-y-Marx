import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Crear usuario system para mantenimientos automáticos
  const systemPassword = await bcrypt.hash('system-no-login', 12);
  const systemUser = await prisma.user.upsert({
    where: { email: 'system@liefrinkmarx.com' },
    update: {},
    create: {
      id: 'system',
      email: 'system@liefrinkmarx.com',
      name: 'Sistema Automático',
      role: 'ADMIN',
      password: systemPassword,
      status: 'active'
    }
  });
  console.log('✅ Usuario system creado');

  // Crear usuarios con diferentes roles (sin CLIENT)
  const users = [
    {
      email: 'admin@liefrinkmarx.com',
      name: 'Administrador Principal',
      role: 'ADMIN',
      password: 'admin123',
      phone: '+54 11 1234-5678',
      status: 'active'
    },
    {
      email: 'supervisor@liefrinkmarx.com',
      name: 'Carlos Supervisor',
      role: 'SUPERVISOR_TECNICO',
      password: 'supervisor123',
      phone: '+54 11 1111-2222',
      status: 'active'
    },
    {
      email: 'tech1@liefrinkmarx.com',
      name: 'Juan Carlos Técnico',
      role: 'TECH',
      password: 'tech123',
      phone: '+54 11 2345-6789',
      status: 'active'
    },
    {
      email: 'tech2@liefrinkmarx.com',
      name: 'María Elena Soporte',
      role: 'TECH',
      password: 'tech123',
      phone: '+54 11 3456-7890',
      status: 'active'
    }
  ];

  const createdUsers = [];
  for (const userData of users) {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        role: userData.role, // Update role to new format
        status: userData.status,
        phone: userData.phone
      },
      create: {
        ...userData,
        password: hashedPassword
      }
    });
    createdUsers.push(user);
    console.log('✅ User created:', user.name, `(${user.role})`);
  }

  // Crear clientes de ejemplo
  const clients = [
    {
      name: 'Juan Pérez',
      email: 'juan.perez@empresaabc.com',
      phone: '+54 11 1234-5678',
      mobile: '+54 9 11 1234-5678',
      company: 'Empresa ABC',
      address: 'Av. Corrientes 1234, Piso 5, Oficina 502',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1043',
      country: 'Argentina',
      contactPerson: 'Juan Pérez',
      notes: 'Cliente desde 2020, muy satisfecho con el servicio',
      tipoCentral: 'H2020',
      submodelo: 'M',
      status: 'active'
    },
    {
      name: 'María González',
      email: 'maria.gonzalez@techsolutions.com',
      phone: '+54 11 9876-5432',
      mobile: '+54 9 11 9876-5432',
      company: 'Tech Solutions',
      address: 'Av. Santa Fe 5678, 3er Piso',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1425',
      country: 'Argentina',
      contactPerson: 'María González',
      notes: 'Empresa de desarrollo de software',
      tipoCentral: 'YEASTAR',
      submodelo: 'S100',
      status: 'active'
    },
    {
      name: 'Carlos Rodriguez',
      email: 'carlos@innovacorp.com',
      phone: '+54 11 5555-1234',
      mobile: '+54 9 11 5555-1234',
      company: 'Innova Corp',
      address: 'Av. Libertador 9876, Torre Norte, Piso 12',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1640',
      country: 'Argentina',
      contactPerson: 'Carlos Rodriguez',
      notes: 'Interesado en soluciones de seguridad',
      tipoCentral: 'PANASONIC',
      submodelo: 'HTS32',
      status: 'active'
    },
    {
      name: 'Ana Martínez',
      email: 'ana.martinez@logisticaplus.com',
      phone: '+54 11 7777-8888',
      mobile: '+54 9 11 7777-8888',
      company: 'Logística Plus',
      address: 'Av. Rivadavia 2468, Local 15',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1034',
      country: 'Argentina',
      contactPerson: 'Ana Martínez',
      notes: 'Empresa de logística y transporte',
      tipoCentral: 'YEASTAR',
      submodelo: 'S20',
      status: 'active'
    },
    {
      name: 'Roberto Silva',
      email: 'roberto@constructorasilva.com',
      phone: '+54 11 4444-3333',
      mobile: '+54 9 11 4444-3333',
      company: 'Constructora Silva',
      address: 'Av. Belgrano 1357, Oficina 8B',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1092',
      country: 'Argentina',
      contactPerson: 'Roberto Silva',
      notes: 'Constructora con múltiples obras',
      tipoCentral: 'H2020',
      submodelo: 'IXP',
      status: 'active'
    }
  ];

  const createdClients = [];
  for (const clientData of clients) {
    const client = await prisma.client.upsert({
      where: { email: clientData.email },
      update: {},
      create: clientData
    });
    createdClients.push(client);
    console.log('✅ Client created:', client.name);
  }

  // Crear reclamos de ejemplo con asignaciones
  const reclamos = [
    {
      numero: 'REC-20241228-001',
      clientId: createdClients[0].id,
      tipoCentral: 'H2020',
      submodelo: 'M',
      quienReclamo: 'Juan Pérez',
      telefonoContacto: '+54 11 1234-5678',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Central telefónica no responde. Los teléfonos internos no tienen tono de marcado desde esta mañana.',
      observaciones: 'Cliente reporta que el problema comenzó después de un corte de luz',
      tecnicoAsignado: createdUsers[2].id, // Juan Carlos Técnico (index 2)
      urgencia: 'ALTA',
      estado: 'EN_PROCESO',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-002',
      clientId: createdClients[0].id,
      tipoCentral: 'YEASTAR',
      submodelo: 'S100',
      quienReclamo: 'Secretaria María',
      telefonoContacto: '+54 11 1234-5678',
      medioReclamo: 'CORREO_ELECTRONICO',
      descripcionProblema: 'Necesidad de agregar nuevas extensiones al sistema telefónico para el área de ventas.',
      observaciones: null,
      tecnicoAsignado: null, // Sin asignar
      urgencia: 'MEDIA',
      estado: 'PENDIENTE',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-003',
      clientId: createdClients[1].id,
      tipoCentral: 'PANASONIC',
      submodelo: 'HTS32',
      quienReclamo: 'María González',
      telefonoContacto: '+54 11 9876-5432',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Error intermitente en las llamadas salientes. Se corta la comunicación después de 2-3 minutos.',
      observaciones: 'Problema resuelto mediante actualización de firmware',
      tecnicoAsignado: createdUsers[3].id, // María Elena Soporte (index 3)
      urgencia: 'CRITICA',
      estado: 'RESUELTO',
      fechaResolucion: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // Resuelto hace 2 días
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-004',
      clientId: createdClients[1].id,
      tipoCentral: 'H2020',
      submodelo: 'IXP',
      quienReclamo: 'Asistente Carlos',
      telefonoContacto: '+54 11 9876-5432',
      medioReclamo: 'CORREO_ELECTRONICO',
      descripcionProblema: 'Solicitud de configuración de buzón de voz para el gerente general.',
      observaciones: null,
      tecnicoAsignado: null, // Sin asignar
      urgencia: 'BAJA',
      estado: 'PENDIENTE',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-005',
      clientId: createdClients[2].id,
      tipoCentral: 'YEASTAR',
      submodelo: 'S300',
      quienReclamo: 'Carlos Rodriguez',
      telefonoContacto: '+54 11 5555-1234',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Integración con sistema CRM. Necesitan que las llamadas se registren automáticamente.',
      observaciones: 'Proyecto completado exitosamente. Cliente muy satisfecho.',
      tecnicoAsignado: createdUsers[2].id, // Juan Carlos Técnico
      urgencia: 'MEDIA',
      estado: 'RESUELTO',
      fechaResolucion: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Resuelto hace 5 días
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-006',
      clientId: createdClients[2].id,
      tipoCentral: 'PANASONIC',
      submodelo: 'NS500',
      quienReclamo: 'Recepcionista Ana',
      telefonoContacto: '+54 11 5555-1234',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Mantenimiento preventivo mensual de la central telefónica.',
      observaciones: 'En proceso de ejecución según cronograma',
      tecnicoAsignado: createdUsers[3].id, // María Elena Soporte
      urgencia: 'MEDIA',
      estado: 'EN_PROCESO',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    }
  ];

  for (const reclamoData of reclamos) {
    const reclamo = await prisma.reclamo.create({
      data: reclamoData
    });
    console.log('✅ Reclamo created:', reclamo.numero, reclamoData.tecnicoAsignado ? '(Asignado)' : '(Sin asignar)');
  }

  // Crear tipos de centrales iniciales
  const tiposCentral = [
    {
      nombre: 'H2020',
      descripcion: 'Central telefónica H2020',
      submodelos: JSON.stringify(['M', 'IXP', 'Pro', 'Lite']),
      activo: true
    },
    {
      nombre: 'YEASTAR',
      descripcion: 'Central telefónica Yeastar',
      submodelos: JSON.stringify(['S20', 'S50', 'S100', 'S300', 'P570', 'P560', 'TA400', 'TA800']),
      activo: true
    },
    {
      nombre: 'PANASONIC',
      descripcion: 'Central telefónica Panasonic',
      submodelos: JSON.stringify(['HTS32', 'NS500', 'NS700', 'TDE600', 'TDE100', 'TDE200', 'KX-NS320']),
      activo: true
    }
  ];

  for (const tipoCentralData of tiposCentral) {
    const tipoCentral = await prisma.tipoCentral.upsert({
      where: { nombre: tipoCentralData.nombre },
      update: {},
      create: tipoCentralData
    });
    console.log('✅ Tipo de Central created:', tipoCentral.nombre);
  }

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });