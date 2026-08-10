/**
 * Script de migración de datos para el nuevo sistema de mantenimientos
 * 
 * Este script:
 * 1. Hace backup de la base de datos
 * 2. Migra clientes con tieneMantenimiento=true a frecuenciaMantenimiento='MENSUAL'
 * 3. Asigna valores por defecto a los nuevos campos
 * 4. Verifica la migración
 */

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Iniciando migración de datos de mantenimientos...\n');

  try {
    // 1. Hacer backup
    console.log('📦 Paso 1: Creando backup de la base de datos...');
    await crearBackup();
    console.log('✅ Backup creado exitosamente\n');

    // 2. Verificar estado actual
    console.log('📊 Paso 2: Verificando estado actual...');
    const clientesConMantenimiento = await prisma.client.count({
      where: { tieneMantenimiento: true }
    });
    console.log(`   Clientes con mantenimiento activo: ${clientesConMantenimiento}`);

    if (clientesConMantenimiento === 0) {
      console.log('ℹ️  No hay clientes para migrar\n');
      return;
    }

    // 3. Migrar datos
    console.log('\n🔄 Paso 3: Migrando datos...');
    
    const resultado = await prisma.client.updateMany({
      where: {
        tieneMantenimiento: true,
        frecuenciaMantenimiento: null
      },
      data: {
        frecuenciaMantenimiento: 'MENSUAL',
        mesInicioMantenimiento: 1
      }
    });

    console.log(`✅ Migrados ${resultado.count} clientes a frecuencia MENSUAL`);

    // 4. Asignar día preferido a los que no tienen
    console.log('\n🔄 Paso 4: Asignando días preferidos...');
    
    const sinDia = await prisma.client.updateMany({
      where: {
        frecuenciaMantenimiento: 'MENSUAL',
        diaPreferidoMantenimiento: null
      },
      data: {
        diaPreferidoMantenimiento: 1
      }
    });

    console.log(`✅ Asignado día 1 a ${sinDia.count} clientes`);

    // 5. Verificar migración
    console.log('\n📊 Paso 5: Verificando migración...');
    
    const migrados = await prisma.client.count({
      where: {
        frecuenciaMantenimiento: 'MENSUAL'
      }
    });

    const conDia = await prisma.client.count({
      where: {
        frecuenciaMantenimiento: 'MENSUAL',
        diaPreferidoMantenimiento: { not: null }
      }
    });

    console.log(`   Clientes con frecuencia MENSUAL: ${migrados}`);
    console.log(`   Clientes con día asignado: ${conDia}`);

    if (migrados === clientesConMantenimiento && conDia === migrados) {
      console.log('\n✅ Migración completada exitosamente!');
    } else {
      console.log('\n⚠️  Advertencia: Algunos clientes pueden no haberse migrado correctamente');
    }

    // 6. Mostrar resumen
    console.log('\n📋 Resumen de la migración:');
    console.log('─'.repeat(50));
    console.log(`   Clientes originales con mantenimiento: ${clientesConMantenimiento}`);
    console.log(`   Clientes migrados a MENSUAL: ${migrados}`);
    console.log(`   Clientes con configuración completa: ${conDia}`);
    console.log('─'.repeat(50));

  } catch (error) {
    console.error('\n❌ Error durante la migración:', error);
    console.error('\n⚠️  Se recomienda restaurar el backup y revisar el error');
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function crearBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(__dirname, '..', 'backups');
  const dbPath = path.join(__dirname, '..', 'prisma', 'dev.db');
  const backupPath = path.join(backupDir, `backup-migration-${timestamp}.db`);

  // Crear directorio de backups si no existe
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  // Copiar base de datos
  fs.copyFileSync(dbPath, backupPath);

  console.log(`   Backup guardado en: ${backupPath}`);
}

// Ejecutar migración
main()
  .then(() => {
    console.log('\n✅ Script de migración finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });
