export interface ServiceItem {
  id: string;
  code: string;
  category: string;
  title: string;
  description: string;
  capabilities: string[];
  featured?: boolean;
  span?: 'wide' | 'standard';
}

export interface EngineeringStandard {
  metric: string;
  label: string;
  detail: string;
}

export interface BenefitItem {
  number: string;
  title: string;
  description: string;
  accent?: boolean;
}

/**
 * Datos de contacto directo de Relicware.
 * Actualiza aquí tu correo, enlace de WhatsApp y agenda (Calendly / Cal.com)
 * para que todos los botones de la landing apunten a tus canales reales.
 */
export const CONTACT_CONFIG = {
  email: 'contacto@relicware.co',
  emailSubject: 'Consulta de proyecto — Relicware',
  whatsappUrl:
    'https://wa.me/573000000000?text=Hola%20Relicware%2C%20me%20gustar%C3%ADa%20conversar%20sobre%20un%20proyecto%20de%20software.',
  calendarUrl: 'https://cal.com/relicware',
  githubUrl: 'https://github.com/RelicWare-Co',
  availabilityLabel: 'Disponibles para nuevos proyectos',
} as const;

export const MAILTO_HREF = `mailto:${CONTACT_CONFIG.email}?subject=${encodeURIComponent(
  CONTACT_CONFIG.emailSubject,
)}`;

export const NAV_LINKS = [
  { href: '#hero', label: 'Inicio' },
  { href: '#estandar', label: 'Tecnología' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#beneficios', label: 'Enfoque' },
] as const;

export const ENGINEERING_STANDARDS: EngineeringStandard[] = [
  {
    metric: '99.9%',
    label: 'Alta disponibilidad',
    detail: 'Infraestructura en la nube con monitoreo continuo y respaldos automáticos.',
  },
  {
    metric: 'CI/CD',
    label: 'Despliegue continuo',
    detail: 'Publicamos mejoras con pruebas automatizadas y sin detener tu servicio.',
  },
  {
    metric: 'ZERO-TRUST',
    label: 'Seguridad desde la base',
    detail: 'Datos cifrados, control de accesos y auditoría en cada capa.',
  },
  {
    metric: '100%',
    label: 'El código es tuyo',
    detail: 'Repositorios limpios, documentación clara y control total, sin ataduras.',
  },
];

export const TECH_STACK = [
  'TypeScript',
  'React & Next.js',
  'Node.js',
  'Python',
  'React Native',
  'PostgreSQL',
  'AWS & Cloudflare',
  'Docker & Kubernetes',
  'LLMs & Agentes IA',
] as const;

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'web',
    code: '01',
    category: 'WEB Y PRODUCTO',
    title: 'Sitios y Aplicaciones Web',
    description:
      'Creamos sitios corporativos y aplicaciones web rápidos, claros y pensados para convertir.',
    capabilities: [
      'Desarrollo con React, Next.js y TypeScript',
      'Diseño adaptable, accesible y optimizado para SEO',
      'Integración con pagos, CRM y analítica',
    ],
    span: 'wide',
  },
  {
    id: 'software',
    code: '02',
    category: 'BACKEND Y OPERACIÓN',
    title: 'Software Empresarial y APIs',
    description:
      'Plataformas internas que centralizan tus procesos, conectan tus herramientas y eliminan los cuellos de botella.',
    capabilities: [
      'Sistemas de gestión, portales de clientes y paneles internos',
      'APIs REST y GraphQL e integraciones con terceros',
      'Modernización y migración de sistemas legados',
    ],
    span: 'wide',
  },
  {
    id: 'mobile',
    code: '03',
    category: 'IOS Y ANDROID',
    title: 'Aplicaciones Móviles',
    description:
      'Apps rápidas y estables para tus clientes o equipos en campo, pensadas para el uso diario.',
    capabilities: [
      'Desarrollo multiplataforma con fluidez nativa',
      'Sincronización en tiempo real, notificaciones y uso sin conexión',
      'Publicación y mantenimiento en App Store y Google Play',
    ],
    span: 'standard',
  },
  {
    id: 'ai',
    code: '04',
    category: 'PROCESOS E IA',
    title: 'IA y Automatización',
    description:
      'Automatizamos tareas repetitivas e integramos IA sobre tus datos para responder más rápido y liberar a tu equipo.',
    capabilities: [
      'Automatización de soporte, reportes y tareas internas',
      'Agentes de IA conectados a tu información y tus sistemas',
      'Lectura de documentos, clasificación y extracción de datos',
    ],
    span: 'standard',
  },
  {
    id: 'security',
    code: '05',
    category: 'CLOUD Y SEGURIDAD',
    title: 'Ciberseguridad, Cloud y DevOps',
    description:
      'Blindamos y ordenamos tu infraestructura en la nube para reducir caídas, controlar costos y proteger tus datos.',
    capabilities: [
      'Hardening, cifrado y auditoría de vulnerabilidades',
      'Infraestructura como código, contenedores y pipelines CI/CD',
      'Monitoreo, alertas tempranas y planes de recuperación',
    ],
    featured: true,
    span: 'standard',
  },
];

export const BENEFITS_LIST: BenefitItem[] = [
  {
    number: '01',
    title: 'Código pensado para crecer',
    description:
      'No entregamos prototipos desechables. Escribimos código modular y probado para que sumes usuarios y funciones sin tener que rehacerlo todo.',
  },
  {
    number: '02',
    title: 'Avances reales cada semana',
    description:
      'Hablas directo con quienes escriben el código. Cada semana ves entregas funcionando, sin reportes vacíos ni sorpresas al final.',
  },
  {
    number: '03',
    title: 'Estabilidad en producción',
    description:
      'Cada versión sale con pruebas automatizadas, controles de seguridad y monitoreo activo. Menos caídas, datos protegidos y despliegues tranquilos.',
    accent: true,
  },
  {
    number: '04',
    title: 'Criterio técnico y de negocio',
    description:
      'Primero entendemos tu negocio; después escribimos código. Te ayudamos a priorizar lo importante, evitar sobrecostos y lanzar antes con menos riesgo.',
  },
];
