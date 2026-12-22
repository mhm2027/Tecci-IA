import type { BloqueHorarioId, Cohorte, PersonalizedSlot } from '../types/tecci';
import { TECCI_CONTACT } from '../data/tecciCatalog';

export interface TimeBlockMeta {
  id: BloqueHorarioId;
  label: string;
  shortLabel: string;
  startMinutes: number;
  endMinutes: number;
  allowedOnSundayPolicy: boolean;
}

export const VALID_TIME_BLOCKS: TimeBlockMeta[] = [
  {
    id: '07:00-10:00',
    label: '07:00 – 10:00 a. m.',
    shortLabel: '07:00 – 10:00 a. m.',
    startMinutes: 420,
    endMinutes: 600,
    allowedOnSundayPolicy: true,
  },
  {
    id: '10:00-13:00',
    label: '10:00 a. m. – 01:00 p. m.',
    shortLabel: '10:00 a. m. – 01:00 p. m.',
    startMinutes: 600,
    endMinutes: 780,
    allowedOnSundayPolicy: true,
  },
  {
    id: '14:00-17:00',
    label: '02:00 – 05:00 p. m.',
    shortLabel: '02:00 – 05:00 p. m.',
    startMinutes: 840,
    endMinutes: 1020,
    allowedOnSundayPolicy: false,
  },
  {
    id: '17:00-20:00',
    label: '05:00 – 08:00 p. m.',
    shortLabel: '05:00 – 08:00 p. m.',
    startMinutes: 1020,
    endMinutes: 1200,
    allowedOnSundayPolicy: false,
  },
  {
    id: '20:00-23:00',
    label: '08:00 – 11:00 p. m.',
    shortLabel: '08:00 – 11:00 p. m.',
    startMinutes: 1200,
    endMinutes: 1380,
    allowedOnSundayPolicy: false,
  },
];

export const BLOCKED_LUNCH_LABEL = '01:00 p. m. – 02:00 p. m. (Pausa obligatoria bloqueada)';

export function getBlockLabel(id: BloqueHorarioId): string {
  return VALID_TIME_BLOCKS.find((b) => b.id === id)?.label ?? id;
}

export function getBlockStartMinutes(id: BloqueHorarioId): number {
  return VALID_TIME_BLOCKS.find((b) => b.id === id)?.startMinutes ?? 0;
}

/** Parse YYYY-MM-DD cleanly without UTC timezone drift */
export function parseIsoDateLocal(isoDate: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

export function getDayOfWeek(isoDate: string): number | null {
  const date = parseIsoDateLocal(isoDate);
  return date ? date.getDay() : null; // 0 = Sunday, 1..5 = Mon..Fri, 6 = Saturday
}

export function isWeekdayIso(isoDate: string): boolean {
  const dow = getDayOfWeek(isoDate);
  return dow !== null && dow >= 1 && dow <= 5;
}

export function isSundayIso(isoDate: string): boolean {
  return getDayOfWeek(isoDate) === 0;
}

export function formatIsoDateSpanish(isoDate: string): string {
  const date = parseIsoDateLocal(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat('es-PE', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortCohortDates(fechas: [string, string, string]): string {
  const parsed = fechas.map(parseIsoDateLocal);
  if (parsed.some((d) => !d)) return fechas.join(', ');
  const d0 = parsed[0]!;
  const d1 = parsed[1]!;
  const d2 = parsed[2]!;
  const sameMonthYear =
    d0.getMonth() === d1.getMonth() &&
    d1.getMonth() === d2.getMonth() &&
    d0.getFullYear() === d2.getFullYear();

  if (sameMonthYear) {
    const monthName = new Intl.DateTimeFormat('es-PE', { month: 'long' }).format(d0);
    return `${d0.getDate()}, ${d1.getDate()} y ${d2.getDate()} de ${monthName} ${d0.getFullYear()}`;
  }
  return fechas.map((f) => formatIsoDateSpanish(f)).join(' · ');
}

export function getAllowedBlocksForDate(
  isoDate: string,
  politicaDominicalActiva: boolean,
): TimeBlockMeta[] {
  if (isoDate && isSundayIso(isoDate) && politicaDominicalActiva) {
    return VALID_TIME_BLOCKS.filter((b) => b.allowedOnSundayPolicy);
  }
  return VALID_TIME_BLOCKS;
}

export function isBlockAllowedForDate(
  isoDate: string,
  bloque: BloqueHorarioId,
  politicaDominicalActiva: boolean,
): boolean {
  if (isoDate && isSundayIso(isoDate) && politicaDominicalActiva) {
    const meta = VALID_TIME_BLOCKS.find((b) => b.id === bloque);
    return Boolean(meta?.allowedOnSundayPolicy);
  }
  return true;
}

export function validatePersonalizedSchedule(slots: PersonalizedSlot[]): {
  valid: boolean;
  error?: string;
} {
  if (slots.length !== 3) {
    return { valid: false, error: 'Debes seleccionar exactamente 3 sesiones de 3 horas.' };
  }

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (!slot.fecha) {
      return { valid: false, error: `Selecciona una fecha válida para la Sesión ${i + 1}.` };
    }
    if (!isWeekdayIso(slot.fecha)) {
      return {
        valid: false,
        error: `La Sesión ${i + 1} (${formatIsoDateSpanish(slot.fecha)}) debe ser de lunes a viernes.`,
      };
    }
  }

  // Unique date + block check
  const seen = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    const key = `${slots[i].fecha}|${slots[i].bloque}`;
    if (seen.has(key)) {
      return {
        valid: false,
        error: 'No puedes repetir la misma fecha y bloque horario en dos sesiones.',
      };
    }
    seen.add(key);
  }

  // Chronological order S1 <= S2 <= S3 (with block order if same day)
  for (let i = 0; i < slots.length - 1; i++) {
    const curr = slots[i];
    const next = slots[i + 1];
    if (curr.fecha > next.fecha) {
      return {
        valid: false,
        error: `Las fechas deben ir en orden cronológico (Sesión ${i + 1} ≤ Sesión ${i + 2}).`,
      };
    }
    if (
      curr.fecha === next.fecha &&
      getBlockStartMinutes(curr.bloque) >= getBlockStartMinutes(next.bloque)
    ) {
      return {
        valid: false,
        error: `Si programas dos sesiones el mismo día, el bloque de la Sesión ${i + 2} debe ser posterior al de la Sesión ${i + 1}.`,
      };
    }
  }

  return { valid: true };
}

export function validateCohortSchedule(
  fechas: [string, string, string],
  bloque: BloqueHorarioId,
  docente: string,
  existingCohortes: Cohorte[],
  politicaDominicalActiva: boolean,
): { valid: boolean; error?: string } {
  if (fechas.some((f) => !parseIsoDateLocal(f))) {
    return { valid: false, error: 'Completa las 3 fechas válidas en formato AAAA-MM-DD.' };
  }

  if (fechas[0] >= fechas[1] || fechas[1] >= fechas[2]) {
    return {
      valid: false,
      error: 'Las 3 sesiones de la cohorte deben estar en fechas distintas y en orden cronológico estricto (S1 < S2 < S3).',
    };
  }

  for (let i = 0; i < fechas.length; i++) {
    if (!isBlockAllowedForDate(fechas[i], bloque, politicaDominicalActiva)) {
      return {
        valid: false,
        error: `Política dominical activa: la Sesión ${i + 1} (${fechas[i]}) cae domingo y no permite bloques después de la 01:00 p. m.`,
      };
    }
  }

  // Teacher clash detection across all active cohorts
  for (const coh of existingCohortes) {
    if (!coh.activa) continue;
    if (coh.docente.trim().toLowerCase() !== docente.trim().toLowerCase()) continue;
    if (coh.bloqueHorario !== bloque) continue;
    const overlap = coh.fechas.find((f) => fechas.includes(f));
    if (overlap) {
      return {
        valid: false,
        error: `Choque de docente detectado: ${docente} ya tiene asignada la cohorte ${coh.id} (${coh.cursoTitulo}) el ${formatIsoDateSpanish(overlap)} en el bloque ${getBlockLabel(bloque)}.`,
      };
    }
  }

  return { valid: true };
}

export function formatSoles(amount: number): string {
  return `S/ ${amount.toFixed(2)}`;
}

export function generateEnrollmentCode(prefix: 'TEC' | 'REC'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) {
      return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1`;
    }
  }
  return null;
}

export function buildWhatsAppLink(message: string): string {
  return `https://wa.me/${TECCI_CONTACT.whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export function getNextWeekdays(startDateIso = '2027-01-11'): [string, string, string] {
  const base = parseIsoDateLocal(startDateIso) ?? new Date(2027, 0, 11);
  const found: string[] = [];
  const cursor = new Date(base.getTime());
  while (found.length < 3) {
    const dow = cursor.getDay();
    if (dow >= 1 && dow <= 5) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      found.push(`${y}-${m}-${d}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return [found[0], found[1], found[2]];
}
