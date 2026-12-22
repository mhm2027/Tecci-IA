export type BloqueHorarioId =
  | '07:00-10:00'
  | '10:00-13:00'
  | '14:00-17:00'
  | '17:00-20:00'
  | '20:00-23:00';

export type ModalidadAlumno = 'Online en vivo' | 'Presencial (Manchay, Lima)';
export type ModalidadCohorte = 'Online y Presencial' | 'Online en vivo' | 'Presencial Manchay';
export type MetodoPago = 'Yape' | 'Plin' | 'Transferencia Bancaria';
export type EstadoMatricula = 'Pre-inscrito' | 'Pago Verificado' | 'Matriculado';
export type TipoMatricula = 'fin_de_semana' | 'personalizado' | 'recuperacion' | 'mixto';
export type DiaEtiqueta = 'Sábado' | 'Domingo' | 'Lunes a Viernes';

export type CourseFilterTab = 'todos' | 'sabados' | 'domingos' | 'personalizados';

export type CourseVisualMotif =
  | 'data'
  | 'desktop-auto'
  | 'cloud'
  | 'agents'
  | 'odoo'
  | 'docentes-pro';

export interface Course {
  id: string;
  orderNumber: number;
  title: string;
  subtitle: string;
  category: string;
  audience: string;
  excerpt: string;
  sessions: [string, string, string];
  durationLabel: string;
  modalities: ('Online en vivo' | 'Presencial Manchay')[];
  supportsWeekend: boolean;
  weekendDays: ('Sábado' | 'Domingo')[];
  weekendPriceSoles: number | null;
  personalizedPriceSoles: number;
  defaultCoverUrl?: string;
  visualMotif?: CourseVisualMotif;
  accentTag: string;
}

export interface Cohorte {
  id: string;
  cursoId: string;
  cursoTitulo: string;
  diaEtiqueta: DiaEtiqueta;
  fechas: [string, string, string];
  bloqueHorario: BloqueHorarioId;
  docente: string;
  aforoMaximo: number;
  cuposDisponibles: number;
  precioSoles: number;
  modalidad: ModalidadCohorte;
  activa: boolean;
  ordenPromocional: number;
  isFromFirestore?: boolean;
}

export interface PersonalizedSlot {
  fecha: string; // YYYY-MM-DD
  bloque: BloqueHorarioId;
}

export interface CartItem {
  id: string;
  kind: 'fin_de_semana' | 'personalizado' | 'recuperacion';
  cursoId: string;
  cursoTitulo: string;
  precioSoles: number;
  cohorteId?: string;
  cohorteLabel?: string;
  fechasResumen: string;
  slots?: PersonalizedSlot[];
  sesionPerdida?: 1 | 2 | 3;
  codigoMatriculaRelacionado?: string;
}

export interface MatriculaItemRecord {
  kind: 'fin_de_semana' | 'personalizado' | 'recuperacion';
  cursoId: string;
  cursoTitulo: string;
  precioSoles: number;
  cohorteId: string | null;
  fechasResumen: string;
  sesionPerdida: number | null;
  codigoMatriculaRelacionado: string | null;
}

export interface Matricula {
  codigo: string;
  tipo: TipoMatricula;
  nombreCompleto: string;
  whatsapp: string;
  correo: string;
  modalidad: ModalidadAlumno;
  metodoPago: MetodoPago;
  items: MatriculaItemRecord[];
  totalSoles: number;
  estado: EstadoMatricula;
  userId: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface ConsultaCodigo {
  codigo: string;
  primerNombre: string;
  tipo: TipoMatricula;
  modalidad: ModalidadAlumno;
  metodoPago: MetodoPago;
  totalSoles: number;
  estado: EstadoMatricula;
  resumenItems: {
    kind: 'fin_de_semana' | 'personalizado' | 'recuperacion';
    cursoTitulo: string;
    fechasResumen: string;
    precioSoles: number;
  }[];
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface ConfigInstitucional {
  youtubeHeroUrl: string;
  yapeNumero: string;
  yapeTitular: string;
  plinNumero: string;
  plinTitular: string;
  bancoNombre: string;
  bancoCuenta: string;
  bancoCci: string;
  bancoTitular: string;
  politicaDominicalActiva: boolean;
  flyersPorCurso: Record<string, string>;
  logoPersonalizadoDataUrl: string;
  updatedAt?: unknown;
}

export interface TeamSpecialist {
  id: string;
  name: string;
  initials: string;
  credentials: string;
  focusAreas: string[];
  institution: string;
}
