import { prisma } from '../lib/prisma';
import type { CreateClientInput, UpdateClientInput } from '../types/client';
import * as XLSX from 'xlsx';
import csv from 'csv-parser';
import { Readable } from 'stream';

interface ImportColumn {
  original: string;
  mapped?: string;
  suggested?: string;
  confidence?: number;
}

interface ImportPreview {
  columns: ImportColumn[];
  sampleData: Record<string, any>[];
  totalRows: number;
  detectedFormat: 'csv' | 'excel';
}

interface ImportResult {
  success: number;
  errors: number;
  duplicates: number;
  details: {
    created: any[];
    errors: { row: number; error: string; data: any }[];
    duplicates: { row: number; email: string; data: any }[];
  };
}

export class ClientService {
  
  // Obtener todos los clientes
  async getAllClients() {
    return prisma.client.findMany({
      include: {
        centrales: {
          include: {
            tipoCentral: true
          },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Obtener cliente por ID
  async getClientById(id: string) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        centrales: {
          include: {
            tipoCentral: true
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });
    
    if (!client) {
      throw new Error('Cliente no encontrado');
    }
    
    // Parsear submodelos de JSON
    if (client.centrales) {
      client.centrales = client.centrales.map(central => ({
        ...central,
        tipoCentral: {
          ...central.tipoCentral,
          submodelos: JSON.parse(central.tipoCentral.submodelos as any)
        }
      })) as any;
    }
    
    return client;
  }

  // Crear nuevo cliente
  async createClient(data: CreateClientInput) {
    // Verificar que el email no exista
    const existingClient = await prisma.client.findUnique({
      where: { email: data.email }
    });
    
    if (existingClient) {
      throw new Error('Ya existe un cliente con ese email');
    }
    
    return prisma.client.create({
      data: {
        ...data,
        status: data.status || 'active'
      }
    });
  }

  // Actualizar cliente
  async updateClient(id: string, data: UpdateClientInput) {
    // Verificar que el cliente existe
    await this.getClientById(id);
    
    // Si se está actualizando el email, verificar que no exista
    if (data.email) {
      const existingClient = await prisma.client.findUnique({
        where: { email: data.email }
      });
      
      if (existingClient && existingClient.id !== id) {
        throw new Error('Ya existe un cliente con ese email');
      }
    }
    
    return prisma.client.update({
      where: { id },
      data
    });
  }

  // Eliminar cliente
  async deleteClient(id: string) {
    // Verificar que el cliente existe
    await this.getClientById(id);
    
    return prisma.client.delete({
      where: { id }
    });
  }

  // Buscar clientes
  async searchClients(query: string) {
    return prisma.client.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { email: { contains: query } },
          { company: { contains: query } }
        ]
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Vista previa de importación
  async previewImport(file: any): Promise<ImportPreview> {
    const buffer = await file.toBuffer();
    const filename = file.filename.toLowerCase();
    
    let data: any[] = [];
    let detectedFormat: 'csv' | 'excel' = 'csv';
    
    if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      detectedFormat = 'excel';
      const workbook = XLSX.read(buffer);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    } else {
      // Assume CSV
      data = await this.parseCSV(buffer);
    }
    
    if (data.length === 0) {
      throw new Error('El archivo está vacío o no se pudo procesar');
    }
    
    const columns = Object.keys(data[0]).map(col => ({
      original: col,
      ...this.suggestMapping(col)
    }));
    
    return {
      columns,
      sampleData: data.slice(0, 5), // First 5 rows for preview
      totalRows: data.length,
      detectedFormat
    };
  }

  // Importar clientes
  async importClients(file: any, columnMapping?: Record<string, string>): Promise<ImportResult> {
    const buffer = await file.toBuffer();
    const filename = file.filename.toLowerCase();
    
    console.log('📁 Iniciando importación:', filename);
    console.log('🗺️ Mapeo de columnas recibido:', columnMapping);
    
    let data: any[] = [];
    
    if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      console.log('📊 Procesando archivo Excel...');
      const workbook = XLSX.read(buffer);
      const sheetName = workbook.SheetNames[0];
      console.log('📋 Hoja seleccionada:', sheetName);
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    } else {
      console.log('📄 Procesando archivo CSV...');
      data = await this.parseCSV(buffer);
    }
    
    console.log(`📊 Datos extraídos: ${data.length} filas`);
    
    if (data.length > 0) {
      console.log('📋 Columnas detectadas:', Object.keys(data[0]));
      console.log('📝 Primera fila de ejemplo:', data[0]);
    }
    
    const result: ImportResult = {
      success: 0,
      errors: 0,
      duplicates: 0,
      details: {
        created: [],
        errors: [],
        duplicates: []
      }
    };
    
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 1;
      
      console.log(`\n🔄 Procesando fila ${rowNumber}:`, row);
      
      try {
        const clientData = this.mapRowToClient(row, columnMapping);
        
        if (!clientData.name || !clientData.email) {
          console.log(`❌ Fila ${rowNumber}: Faltan campos obligatorios - name: "${clientData.name || 'VACÍO'}", email: "${clientData.email || 'VACÍO'}"`);
          result.errors++;
          result.details.errors.push({
            row: rowNumber,
            error: 'Nombre y email son obligatorios',
            data: row
          });
          continue;
        }
        
        // Check for duplicates
        const existingClient = await prisma.client.findUnique({
          where: { email: clientData.email }
        });
        
        if (existingClient) {
          console.log(`⚠️ Fila ${rowNumber}: Cliente duplicado con email ${clientData.email}`);
          result.duplicates++;
          result.details.duplicates.push({
            row: rowNumber,
            email: clientData.email,
            data: row
          });
          continue;
        }
        
        const newClient = await prisma.client.create({
          data: {
            ...clientData,
            status: clientData.status || 'active'
          }
        });
        
        console.log(`✅ Fila ${rowNumber}: Cliente creado exitosamente - ${newClient.name} (${newClient.email})`);
        result.success++;
        result.details.created.push(newClient);
        
      } catch (error) {
        console.log(`❌ Fila ${rowNumber}: Error en procesamiento:`, error);
        result.errors++;
        result.details.errors.push({
          row: rowNumber,
          error: error instanceof Error ? error.message : 'Error desconocido',
          data: row
        });
      }
    }
    
    console.log('\n📊 RESUMEN DE IMPORTACIÓN:');
    console.log(`✅ Exitosos: ${result.success}`);
    console.log(`⚠️ Duplicados: ${result.duplicates}`);
    console.log(`❌ Errores: ${result.errors}`);
    
    return result;
  }

  // Parsear CSV
  private async parseCSV(buffer: Buffer): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];
      const stream = Readable.from(buffer.toString());
      
      stream
        .pipe(csv())
        .on('data', (data: any) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', reject);
    });
  }

  // Sugerir mapeo de columnas
  private suggestMapping(columnName: string): { mapped?: string; suggested?: string; confidence?: number } {
    // Limpiar el nombre de la columna más agresivamente
    const col = columnName
      .toLowerCase()
      .trim()
      .replace(/[_\-\s]+/g, '') // Remover espacios, guiones y guiones bajos
      .replace(/[áàäâ]/g, 'a')
      .replace(/[éèëê]/g, 'e')
      .replace(/[íìïî]/g, 'i')
      .replace(/[óòöô]/g, 'o')
      .replace(/[úùüû]/g, 'u')
      .replace(/[ñ]/g, 'n');
    
    // Mapeos comunes para TANGO y otros sistemas (más variaciones)
    const mappings: Record<string, { field: string; confidence: number }> = {
      // Nombre - muchas variaciones + TANGO específicos
      'nombre': { field: 'name', confidence: 0.9 },
      'name': { field: 'name', confidence: 0.9 },
      'cliente': { field: 'name', confidence: 0.8 },
      'razonsocial': { field: 'name', confidence: 0.95 }, // TANGO: RAZON_SOCI
      'razonsoci': { field: 'name', confidence: 0.95 }, // TANGO: RAZON_SOCI
      'razon': { field: 'name', confidence: 0.7 },
      'denominacion': { field: 'name', confidence: 0.8 },
      'apellidoynombre': { field: 'name', confidence: 0.8 },
      'nombreyapellido': { field: 'name', confidence: 0.8 },
      'nombrecompleto': { field: 'name', confidence: 0.9 },
      'fullname': { field: 'name', confidence: 0.9 },
      'clientname': { field: 'name', confidence: 0.8 },
      'nomcomerc': { field: 'name', confidence: 0.8 }, // TANGO: NOM_COMERC
      
      // Email - variaciones + TANGO específicos
      'email': { field: 'email', confidence: 0.9 },
      'mail': { field: 'email', confidence: 0.8 },
      'correo': { field: 'email', confidence: 0.8 },
      'correoelectronico': { field: 'email', confidence: 0.9 },
      'emailaddress': { field: 'email', confidence: 0.9 },
      'e-mail': { field: 'email', confidence: 0.8 },
      'emailcont': { field: 'email', confidence: 0.9 }, // TANGO: EMAIL_CONT
      
      // Teléfono - muchas variaciones + TANGO específicos
      'telefono': { field: 'phone', confidence: 0.9 },
      'phone': { field: 'phone', confidence: 0.9 },
      'tel': { field: 'phone', confidence: 0.8 },
      'telefonofijo': { field: 'phone', confidence: 0.9 },
      'telefonoparticular': { field: 'phone', confidence: 0.8 },
      'telefonocasa': { field: 'phone', confidence: 0.8 },
      'fijo': { field: 'phone', confidence: 0.7 },
      'linea': { field: 'phone', confidence: 0.7 },
      'telefono1': { field: 'phone', confidence: 0.95 }, // TANGO: TELEFONO_1
      'telcontac': { field: 'phone', confidence: 0.9 }, // TANGO: TEL_CONTAC
      
      // Celular + TANGO específicos
      'celular': { field: 'mobile', confidence: 0.9 },
      'mobile': { field: 'mobile', confidence: 0.9 },
      'movil': { field: 'mobile', confidence: 0.8 },
      'telefonocelular': { field: 'mobile', confidence: 0.9 },
      'telefonoportatil': { field: 'mobile', confidence: 0.8 },
      'cel': { field: 'mobile', confidence: 0.8 },
      'telefono2': { field: 'mobile', confidence: 0.8 }, // TANGO: TELEFONO_2 (puede ser celular)
      
      // Empresa - variaciones
      'empresa': { field: 'company', confidence: 0.9 },
      'company': { field: 'company', confidence: 0.9 },
      'compania': { field: 'company', confidence: 0.8 },
      'organizacion': { field: 'company', confidence: 0.8 },
      'entidad': { field: 'company', confidence: 0.7 },
      'negocio': { field: 'company', confidence: 0.7 },
      
      // Dirección - muchas variaciones + TANGO específicos
      'direccion': { field: 'address', confidence: 0.9 },
      'address': { field: 'address', confidence: 0.9 },
      'domicilio': { field: 'address', confidence: 0.95 }, // TANGO: DOMICILIO
      'direccioncompleta': { field: 'address', confidence: 0.9 },
      'direccionparticular': { field: 'address', confidence: 0.8 },
      'calle': { field: 'address', confidence: 0.7 },
      'ubicacion': { field: 'address', confidence: 0.7 },
      'dircomerc': { field: 'address', confidence: 0.8 }, // TANGO: DIR_COMERC
      
      // Ciudad + TANGO específicos
      'ciudad': { field: 'city', confidence: 0.9 },
      'city': { field: 'city', confidence: 0.9 },
      'localidad': { field: 'city', confidence: 0.95 }, // TANGO: LOCALIDAD
      'municipio': { field: 'city', confidence: 0.7 },
      
      // Provincia/Estado + TANGO específicos
      'provincia': { field: 'state', confidence: 0.9 },
      'state': { field: 'state', confidence: 0.9 },
      'estado': { field: 'state', confidence: 0.8 },
      'region': { field: 'state', confidence: 0.7 },
      'codprovin': { field: 'state', confidence: 0.8 }, // TANGO: COD_PROVIN (código de provincia)
      
      // Código Postal + TANGO específicos
      'cp': { field: 'zipCode', confidence: 0.9 },
      'codigopostal': { field: 'zipCode', confidence: 0.9 },
      'zip': { field: 'zipCode', confidence: 0.8 },
      'postal': { field: 'zipCode', confidence: 0.8 },
      'zipcode': { field: 'zipCode', confidence: 0.8 },
      'cpostal': { field: 'zipCode', confidence: 0.95 }, // TANGO: C_POSTAL
      
      // Contacto + TANGO específicos
      'contacto': { field: 'contactPerson', confidence: 0.9 },
      'contact': { field: 'contactPerson', confidence: 0.9 },
      'personacontacto': { field: 'contactPerson', confidence: 0.8 },
      'responsable': { field: 'contactPerson', confidence: 0.7 },
      'nomcontac': { field: 'contactPerson', confidence: 0.95 }, // TANGO: NOM_CONTAC
      
      // Notas + TANGO específicos
      'notas': { field: 'notes', confidence: 0.9 },
      'notes': { field: 'notes', confidence: 0.9 },
      'observaciones': { field: 'notes', confidence: 0.8 },
      'comentarios': { field: 'notes', confidence: 0.8 },
      'descripcion': { field: 'notes', confidence: 0.7 },
      'observacio': { field: 'notes', confidence: 0.9 }, // TANGO: OBSERVACIO
      'obscontac': { field: 'notes', confidence: 0.8 } // TANGO: OBS_CONTAC
    };
    
    const match = mappings[col];
    if (match) {
      return {
        mapped: match.field,
        suggested: match.field,
        confidence: match.confidence
      };
    }
    
    // Búsqueda parcial más agresiva
    for (const [key, value] of Object.entries(mappings)) {
      if (col.includes(key) || key.includes(col)) {
        return {
          suggested: value.field,
          confidence: value.confidence * 0.6 // Menor confianza para matches parciales
        };
      }
    }
    
    return {};
  }

  // Mapear fila a datos de cliente
  private mapRowToClient(row: any, columnMapping?: Record<string, string>): CreateClientInput {
    const clientData: any = {};
    
    console.log('🔍 Mapeando fila:', row);
    console.log('📋 Mapeo de columnas:', columnMapping);
    
    for (const [originalCol, value] of Object.entries(row)) {
      if (!value || value === '') continue;
      
      let targetField = originalCol;
      
      // Use custom mapping if provided
      if (columnMapping && columnMapping[originalCol]) {
        targetField = columnMapping[originalCol];
        console.log(`📌 Mapeo personalizado: "${originalCol}" → "${targetField}"`);
      } else {
        // Use auto-suggestion
        const suggestion = this.suggestMapping(originalCol);
        if (suggestion.mapped) {
          targetField = suggestion.mapped;
          console.log(`🤖 Mapeo automático: "${originalCol}" → "${targetField}" (confianza: ${suggestion.confidence})`);
        } else {
          console.log(`❌ Sin mapeo para: "${originalCol}"`);
          continue;
        }
      }
      
      // Clean and assign value
      const cleanValue = typeof value === 'string' ? value.trim() : value;
      
      switch (targetField) {
        case 'name':
        case 'email':
        case 'phone':
        case 'mobile':
        case 'company':
        case 'address':
        case 'city':
        case 'state':
        case 'zipCode':
        case 'contactPerson':
        case 'notes':
        case 'tipoCentral':
        case 'submodelo':
          clientData[targetField] = cleanValue;
          console.log(`✅ Asignado ${targetField}: "${cleanValue}"`);
          break;
        case 'tieneMantenimiento':
          clientData[targetField] = this.parseBoolean(cleanValue);
          console.log(`✅ Asignado ${targetField}: ${clientData[targetField]}`);
          break;
        case 'status':
          clientData[targetField] = this.normalizeStatus(cleanValue);
          console.log(`✅ Asignado ${targetField}: ${clientData[targetField]}`);
          break;
        default:
          console.log(`⚠️ Campo desconocido ignorado: ${targetField}`);
      }
    }
    
    // NUEVO: Generar email automático si está vacío pero hay nombre
    if (clientData.name && !clientData.email) {
      // Generar email basado en el nombre y código de cliente si existe
      const codClient = row['COD_CLIENT'] || row['CODIGO'] || row['ID'] || Math.random().toString(36).substr(2, 6);
      const emailSafe = clientData.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 20);
      
      clientData.email = `${emailSafe}.${codClient}@tango.local`;
      console.log(`🔧 Email generado automáticamente: "${clientData.email}"`);
    }
    
    console.log('📊 Resultado del mapeo:', clientData);
    console.log(`🔍 Validación: name="${clientData.name || 'VACÍO'}", email="${clientData.email || 'VACÍO'}"`);
    
    return clientData;
  }

  // Parsear valores booleanos
  private parseBoolean(value: any): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const lower = value.toLowerCase().trim();
      return ['true', '1', 'si', 'sí', 'yes', 'y', 'activo'].includes(lower);
    }
    return Boolean(value);
  }

  // Normalizar estado
  private normalizeStatus(value: any): string {
    if (!value) return 'active';
    
    const lower = value.toString().toLowerCase().trim();
    
    if (['activo', 'active', '1', 'si', 'sí', 'yes'].includes(lower)) {
      return 'active';
    }
    
    if (['inactivo', 'inactive', '0', 'no'].includes(lower)) {
      return 'inactive';
    }
    
    if (['suspendido', 'suspended', 'suspend'].includes(lower)) {
      return 'suspended';
    }
    
    return 'active'; // Default
  }
}