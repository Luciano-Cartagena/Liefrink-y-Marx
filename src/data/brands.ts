// Datos de marcas y partners tecnológicos
export interface Brand {
  id: string;
  name: string;
  logo: string;
  category: 'telecom' | 'network' | 'security' | 'software';
  description?: string;
  website?: string;
}

export const brands: Brand[] = [
  // Telecomunicaciones
  {
    id: 'cisco',
    name: 'Cisco',
    logo: '/assets/brands/cisco.svg',
    category: 'telecom',
    description: 'Líder mundial en networking y comunicaciones',
    website: 'https://cisco.com'
  },
  {
    id: 'avaya',
    name: 'Avaya',
    logo: '/assets/brands/avaya.svg',
    category: 'telecom',
    description: 'Soluciones de comunicaciones empresariales'
  },
  {
    id: 'yealink',
    name: 'Yealink',
    logo: '/assets/brands/yealink.svg',
    category: 'telecom',
    description: 'Teléfonos IP y videoconferencia'
  },
  {
    id: 'grandstream',
    name: 'Grandstream',
    logo: '/assets/brands/grandstream.svg',
    category: 'telecom',
    description: 'Equipos de comunicación IP'
  },

  // Networking
  {
    id: 'ubiquiti',
    name: 'Ubiquiti',
    logo: '/assets/brands/ubiquiti.svg',
    category: 'network',
    description: 'Soluciones de red empresarial'
  },
  {
    id: 'mikrotik',
    name: 'MikroTik',
    logo: '/assets/brands/mikrotik.svg',
    category: 'network',
    description: 'Routers y equipos de red'
  },
  {
    id: 'tp-link',
    name: 'TP-Link',
    logo: '/assets/brands/tp-link.svg',
    category: 'network',
    description: 'Equipos de red y conectividad'
  },
  {
    id: 'fortinet',
    name: 'Fortinet',
    logo: '/assets/brands/fortinet.svg',
    category: 'security',
    description: 'Ciberseguridad y firewalls'
  },

  // Software y Servicios
  {
    id: 'microsoft',
    name: 'Microsoft',
    logo: '/assets/brands/microsoft.svg',
    category: 'software',
    description: 'Teams, Office 365 y Azure'
  },
  {
    id: 'vmware',
    name: 'VMware',
    logo: '/assets/brands/vmware.svg',
    category: 'software',
    description: 'Virtualización y cloud'
  },
  {
    id: 'sophos',
    name: 'Sophos',
    logo: '/assets/brands/sophos.svg',
    category: 'security',
    description: 'Seguridad endpoint y red'
  },
  {
    id: 'asterisk',
    name: 'Asterisk',
    logo: '/assets/brands/asterisk.svg',
    category: 'telecom',
    description: 'PBX open source'
  }
];

// Categorías para filtros futuros
export const brandCategories = {
  telecom: 'Telecomunicaciones',
  network: 'Networking',
  security: 'Seguridad',
  software: 'Software'
} as const;