export interface ServiceItem {
  id: string;
  code: string;
  category: string;
  title: string;
  description: string;
  capabilities: string[];
  featured?: boolean;
  span?: 'wide' | 'standard';
  /** Radio telemetry metadata shown on the DEH-R6400 OEL display */
  freq: string;
  bitrate: string;
  loadProfile: number[];
}

export interface EngineeringStandard {
  metric: string;
  code: string;
  label: string;
  detail: string;
  level: number;
}

export interface BenefitItem {
  number: string;
  code: string;
  title: string;
  description: string;
  accent?: boolean;
}

export type ChannelId =
  | 'inicio'
  | 'servicios'
  | 'estandar'
  | 'enfoque'
  | 'contacto'
  | 'demo';

export interface RadioChannel {
  preset: number;
  id: ChannelId;
  shortLabel: string;
  band: 'FM1' | 'CD' | 'FM2' | 'FM3' | 'AUX' | 'OEL';
  freq: string;
  unit: 'MHz' | 'TRK' | 'SYS' | 'BUS' | 'OEL';
  rdsText: string;
  marquee: string;
}

export type OelModeId =
  | 'dolphin'
  | 'spectrum'
  | 'vumeter'
  | 'cubes'
  | 'f1'
  | 'clock';

export interface OelModeConfig {
  id: OelModeId;
  code: string;
  label: string;
  osdTitle: string;
}

export type EqPresetId =
  | 'sbass'
  | 'powerful'
  | 'natural'
  | 'vocal'
  | 'flat'
  | 'custom';

export interface EqPresetConfig {
  id: EqPresetId;
  label: string;
  short: string;
  /** 7-band normalized values [0..1] for OLED EQ curve & spectrum shaping */
  curve: [number, number, number, number, number, number, number];
  /** Web Audio 3-band EQ gains in dB */
  lowDb: number;
  midDb: number;
  highDb: number;
}

export type IllumThemeId = 'blue-red' | 'green-cyan' | 'amber-ice';

export interface IllumThemeConfig {
  id: IllumThemeId;
  label: string;
  osdTitle: string;
}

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

export const HERO_HIGHLIGHTS = [
  'Trato directo con ingenieros',
  'Avances cada semana',
  'De la idea al lanzamiento',
] as const;

export const RADIO_CHANNELS: RadioChannel[] = [
  {
    preset: 1,
    id: 'inicio',
    shortLabel: 'INICIO',
    band: 'FM1',
    freq: '88.1',
    unit: 'MHz',
    rdsText: 'RELICWARE // ENG',
    marquee:
      'RELICWARE DEH-R6400  *  SOFTWARE A MEDIDA HECHO PARA DURAR Y ESCALAR  *  WEB  •  APPS MOVILES  •  IA & AGENTES  •  CLOUD & DEVOPS  *  DISPONIBLES PARA NUEVOS PROYECTOS  *  ',
  },
  {
    preset: 2,
    id: 'servicios',
    shortLabel: 'SERVICIOS',
    band: 'CD',
    freq: 'TRK 01',
    unit: 'TRK',
    rdsText: 'MULTI-CD // 5 TRACKS',
    marquee:
      'CD-TEXT: 01 WEB Y PRODUCTO  //  02 SOFTWARE EMPRESARIAL Y APIS  //  03 APPS MOVILES IOS & ANDROID  //  04 IA Y AUTOMATIZACION  //  05 CIBERSEGURIDAD CLOUD & DEVOPS  *  ',
  },
  {
    preset: 3,
    id: 'estandar',
    shortLabel: 'ESTANDAR',
    band: 'FM2',
    freq: '98.7',
    unit: 'MHz',
    rdsText: 'STACK // PROD SPEC',
    marquee:
      'ESTANDARES DE INGENIERIA: 99.9% ALTA DISPONIBILIDAD  •  CI/CD DESPLIEGUE CONTINUO  •  ZERO-TRUST SEGURIDAD  •  100% EL CODIGO ES TUYO  •  TYPESCRIPT  •  REACT  •  NODE  •  PYTHON  •  AWS  *  ',
  },
  {
    preset: 4,
    id: 'enfoque',
    shortLabel: 'ENFOQUE',
    band: 'FM3',
    freq: '102.3',
    unit: 'MHz',
    rdsText: 'METODO // 4 PILARES',
    marquee:
      'POR QUE RELICWARE: 01 CODIGO PENSADO PARA CRECER  •  02 AVANCES REALES CADA SEMANA  •  03 ESTABILIDAD EN PRODUCCION  •  04 CRITERIO TECNICO Y DE NEGOCIO  *  ',
  },
  {
    preset: 5,
    id: 'contacto',
    shortLabel: 'CONTACTO',
    band: 'AUX',
    freq: '107.9',
    unit: 'BUS',
    rdsText: 'IP-BUS // DIRECT LINK',
    marquee:
      'CANAL DIRECTO RELICWARE: AGENDA REUNION EN CAL.COM/RELICWARE  •  WHATSAPP RESPUESTA RAPIDA  •  CONTACTO@RELICWARE.CO  •  SIN INTERMEDIARIOS  *  ',
  },
  {
    preset: 6,
    id: 'demo',
    shortLabel: 'OEL DEMO',
    band: 'OEL',
    freq: '64.00',
    unit: 'OEL',
    rdsText: 'ORGANIC EL CINEMA',
    marquee:
      'PIONEER-SPEC ORGANIC EL DISPLAY  *  DOLPHIN MOVIE  •  24-BAND SPECTRUM  •  DUAL ANALOG VU METERS  •  3D WIREFRAME CUBES  •  F1 TURBO CIRCUIT  •  ENTERTAINMENT CLOCK  *  ',
  },
];

export const OEL_MODES: OelModeConfig[] = [
  { id: 'dolphin', code: 'OEL-01', label: 'DOLPHIN', osdTitle: 'ENT : DOLPHIN MOVIE' },
  { id: 'spectrum', code: 'OEL-02', label: 'SPECTRUM', osdTitle: 'ENT : 24-BAND SPECTRUM' },
  { id: 'vumeter', code: 'OEL-03', label: 'VU METER', osdTitle: 'ENT : DUAL VU METER' },
  { id: 'cubes', code: 'OEL-04', label: '3D CUBES', osdTitle: 'ENT : 3D WIREFRAME' },
  { id: 'f1', code: 'OEL-05', label: 'F1 TURBO', osdTitle: 'ENT : F1 CIRCUIT' },
  { id: 'clock', code: 'OEL-06', label: 'CLOCK', osdTitle: 'ENT : PENDULUM CLOCK' },
];

export const EQ_PRESETS: EqPresetConfig[] = [
  {
    id: 'powerful',
    label: 'POWERFUL',
    short: 'PWR',
    curve: [0.88, 0.76, 0.56, 0.48, 0.62, 0.78, 0.86],
    lowDb: 6,
    midDb: -1,
    highDb: 5,
  },
  {
    id: 'sbass',
    label: 'SUPER BASS',
    short: 'S.BS',
    curve: [0.96, 0.9, 0.68, 0.44, 0.42, 0.5, 0.58],
    lowDb: 9,
    midDb: -2,
    highDb: 1,
  },
  {
    id: 'natural',
    label: 'NATURAL',
    short: 'NAT',
    curve: [0.58, 0.64, 0.62, 0.56, 0.64, 0.72, 0.66],
    lowDb: 2,
    midDb: 1,
    highDb: 3,
  },
  {
    id: 'vocal',
    label: 'VOCAL',
    short: 'VOC',
    curve: [0.38, 0.46, 0.72, 0.88, 0.82, 0.58, 0.44],
    lowDb: -3,
    midDb: 6,
    highDb: 1,
  },
  {
    id: 'flat',
    label: 'FLAT',
    short: 'FLT',
    curve: [0.52, 0.52, 0.52, 0.52, 0.52, 0.52, 0.52],
    lowDb: 0,
    midDb: 0,
    highDb: 0,
  },
  {
    id: 'custom',
    label: 'CUSTOM EEQ',
    short: 'CST',
    curve: [0.84, 0.62, 0.46, 0.64, 0.82, 0.92, 0.74],
    lowDb: 5,
    midDb: 2,
    highDb: 7,
  },
];

export const ILLUM_THEMES: IllumThemeConfig[] = [
  { id: 'blue-red', label: 'BLUE/RED', osdTitle: 'ILLUM : PIONEER BLUE/RED' },
  { id: 'green-cyan', label: 'GRN/CYAN', osdTitle: 'ILLUM : OEM GREEN/CYAN' },
  { id: 'amber-ice', label: 'AMB/ICE', osdTitle: 'ILLUM : AMBER/ICE' },
];

export const ENGINEERING_STANDARDS: EngineeringStandard[] = [
  {
    metric: '99.9%',
    code: 'SLA-01',
    label: 'Alta disponibilidad',
    detail: 'Infraestructura en la nube con monitoreo continuo y respaldos automáticos.',
    level: 0.99,
  },
  {
    metric: 'CI/CD',
    code: 'OPS-02',
    label: 'Despliegue continuo',
    detail: 'Publicamos mejoras con pruebas automatizadas y sin detener tu servicio.',
    level: 0.92,
  },
  {
    metric: 'ZERO-TRUST',
    code: 'SEC-03',
    label: 'Seguridad desde la base',
    detail: 'Datos cifrados, control de accesos y auditoría en cada capa.',
    level: 0.96,
  },
  {
    metric: '100%',
    code: 'OWN-04',
    label: 'El código es tuyo',
    detail: 'Repositorios limpios, documentación clara y control total, sin ataduras.',
    level: 1.0,
  },
];

export const TECH_STACK = [
  { name: 'TypeScript', band: 'CORE', freq: '01' },
  { name: 'React & Next.js', band: 'WEB', freq: '02' },
  { name: 'Node.js', band: 'API', freq: '03' },
  { name: 'Python', band: 'DATA', freq: '04' },
  { name: 'React Native', band: 'APP', freq: '05' },
  { name: 'PostgreSQL', band: 'DB', freq: '06' },
  { name: 'AWS & Cloudflare', band: 'CLD', freq: '07' },
  { name: 'Docker & Kubernetes', band: 'OPS', freq: '08' },
  { name: 'LLMs & Agentes IA', band: 'AI', freq: '09' },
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
    freq: '94.1',
    bitrate: '60FPS',
    loadProfile: [0.92, 0.86, 0.95, 0.88, 0.94, 0.9, 0.98],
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
    freq: '94.5',
    bitrate: '99.9%',
    loadProfile: [0.85, 0.95, 0.92, 0.98, 0.9, 0.86, 0.92],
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
    freq: '95.3',
    bitrate: 'NATIVE',
    loadProfile: [0.88, 0.9, 0.84, 0.92, 0.96, 0.88, 0.91],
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
    freq: '96.7',
    bitrate: 'LLM-OS',
    loadProfile: [0.96, 0.94, 0.98, 0.91, 0.95, 0.97, 0.93],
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
    freq: '97.9',
    bitrate: 'Z-TRST',
    loadProfile: [0.98, 0.95, 0.93, 0.97, 0.99, 0.96, 0.98],
  },
];

export const BENEFITS_LIST: BenefitItem[] = [
  {
    number: '01',
    code: 'ARCH',
    title: 'Código pensado para crecer',
    description:
      'No entregamos prototipos desechables. Escribimos código modular y probado para que sumes usuarios y funciones sin tener que rehacerlo todo.',
  },
  {
    number: '02',
    code: 'SYNC',
    title: 'Avances reales cada semana',
    description:
      'Hablas directo con quienes escriben el código. Cada semana ves entregas funcionando, sin reportes vacíos ni sorpresas al final.',
  },
  {
    number: '03',
    code: 'PROD',
    title: 'Estabilidad en producción',
    description:
      'Cada versión sale con pruebas automatizadas, controles de seguridad y monitoreo activo. Menos caídas, datos protegidos y despliegues tranquilos.',
    accent: true,
  },
  {
    number: '04',
    code: 'BIZ',
    title: 'Criterio técnico y de negocio',
    description:
      'Primero entendemos tu negocio; después escribimos código. Te ayudamos a priorizar lo importante, evitar sobrecostos y lanzar antes con menos riesgo.',
  },
];
