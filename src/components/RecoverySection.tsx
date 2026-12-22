import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { OFFICIAL_COURSES } from '../data/tecciCatalog';
import type { BloqueHorarioId, CartItem } from '../types/tecci';
import {
  formatIsoDateSpanish,
  getAllowedBlocksForDate,
  getBlockLabel,
  isBlockAllowedForDate,
  isSundayIso,
  parseIsoDateLocal,
} from '../utils/scheduleEngine';
import { RevealOnScroll } from './MotionEffects';

interface RecoverySectionProps {
  politicaDominicalActiva: boolean;
  prefilledCode?: string;
  prefilledCourseId?: string;
  onAddRecoveryToCart: (item: CartItem) => void;
}

export const RecoverySection: React.FC<RecoverySectionProps> = ({
  politicaDominicalActiva,
  prefilledCode,
  prefilledCourseId,
  onAddRecoveryToCart,
}) => {
  const [cursoId, setCursoId] = useState(prefilledCourseId || OFFICIAL_COURSES[0].id);
  const [codigoRelacionado, setCodigoRelacionado] = useState(prefilledCode || '');
  const [sesionPerdida, setSesionPerdida] = useState<1 | 2 | 3>(1);
  const [fecha, setFecha] = useState('2027-01-25');
  const [bloque, setBloque] = useState<BloqueHorarioId>('14:00-17:00');
  const [errorMsg, setErrorMsg] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (prefilledCode) setCodigoRelacionado(prefilledCode);
  }, [prefilledCode]);

  useEffect(() => {
    if (prefilledCourseId) setCursoId(prefilledCourseId);
  }, [prefilledCourseId]);

  const allowedBlocks = getAllowedBlocksForDate(fecha, politicaDominicalActiva);
  const sundayRestricted = Boolean(fecha && isSundayIso(fecha) && politicaDominicalActiva);

  useEffect(() => {
    if (!isBlockAllowedForDate(fecha, bloque, politicaDominicalActiva)) {
      setBloque(allowedBlocks[0]?.id ?? '07:00-10:00');
    }
  }, [fecha, bloque, politicaDominicalActiva, allowedBlocks]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!parseIsoDateLocal(fecha)) {
      setErrorMsg('Selecciona una fecha válida para recuperar tu sesión.');
      return;
    }

    if (!isBlockAllowedForDate(fecha, bloque, politicaDominicalActiva)) {
      setErrorMsg(
        'La política dominical cierra a la 01:00 p. m. Elige un bloque matutino o cambia la fecha.',
      );
      return;
    }

    const course = OFFICIAL_COURSES.find((c) => c.id === cursoId);
    if (!course) {
      setErrorMsg('Selecciona un curso válido.');
      return;
    }

    const cleanRefCode = codigoRelacionado.trim().toUpperCase();
    const item: CartItem = {
      id: `rec-${course.id}-s${sesionPerdida}-${fecha}-${bloque}-${Date.now()}`,
      kind: 'recuperacion',
      cursoId: course.id,
      cursoTitulo: `Recuperación Sesión ${sesionPerdida}: ${course.title}`,
      precioSoles: 20,
      fechasResumen: `Sesión ${sesionPerdida} · ${formatIsoDateSpanish(fecha)} · ${getBlockLabel(bloque)} PET`,
      sesionPerdida,
      codigoMatriculaRelacionado: cleanRefCode || undefined,
    };

    onAddRecoveryToCart(item);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 3000);
  };

  return (
    <section
      id="recuperacion"
      className="relative overflow-hidden tecci-band-clean py-14 sm:py-20 lg:py-28 border-b border-[#538BA8]/25"
    >
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-start">
          {/* Left 4 cols */}
          <RevealOnScroll className="lg:col-span-4 space-y-5 sm:space-y-6">
            <div className="space-y-2.5 sm:space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#538BA8]">
                Servicios Académicos
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-[0.02em] text-[#0D1B2A]">
                Recuperación de Sesión
              </h2>
            </div>

            <div>
              <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white border border-[#22C55E] text-[#0D1B2A] text-xs font-bold tabular-nums shadow-2xs">
                1 sesión perdida (3 h) · S/ 20.00
              </span>
            </div>

            <p className="text-[15px] leading-[1.7] text-[#16324A]">
              Si no pudiste asistir a una de las sesiones de tu programa, reserva una clase de
              recuperación de 3 horas completas. Al confirmar tu matrícula se genera tu código{' '}
              <strong className="text-[#0D1B2A]">REC-XXXX</strong>.
            </p>

            <div className="p-5 rounded-2xl tecci-glass divide-y divide-[#538BA8]/20 text-xs text-[#1E425E]">
              <p className="pb-3">Pausa 01:00 p. m. – 02:00 p. m. bloqueada automáticamente.</p>
              <p className="pt-3">
                Política dominical:{' '}
                <strong className="text-[#0D1B2A]">
                  {politicaDominicalActiva
                    ? 'cierre obligatorio 01:00 p. m.'
                    : 'todos los bloques activos'}
                </strong>
              </p>
            </div>
          </RevealOnScroll>

          {/* Right 8 cols: Elevated rounded form sheet */}
          <RevealOnScroll delayMs={100} className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#538BA8]/35 rounded-3xl overflow-hidden shadow-[0_18px_40px_-24px_rgba(22,50,74,0.22)]"
            >
              <div className="h-1 tecci-top-bar" />
              <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#0D1B2A]/15">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#0D1B2A]">
                    Solicitud de recuperación (3 horas)
                  </h3>
                  <span className="text-xs font-semibold text-[#1E425E] tabular-nums">
                    Tarifa única · S/ 20.00
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2 space-y-2">
                    <label
                      htmlFor="rec-curso"
                      className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#1E425E]"
                    >
                      Curso a recuperar
                    </label>
                    <select
                      id="rec-curso"
                      value={cursoId}
                      onChange={(e) => setCursoId(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                    >
                      {OFFICIAL_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {String(c.orderNumber).padStart(2, '0')}. {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="rec-codigo"
                      className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#1E425E]"
                    >
                      Código de matrícula (opcional)
                    </label>
                    <input
                      id="rec-codigo"
                      type="text"
                      value={codigoRelacionado}
                      onChange={(e) => setCodigoRelacionado(e.target.value.toUpperCase())}
                      placeholder="Ej. TEC-8K4P"
                      maxLength={24}
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] placeholder:text-[#1E425E]/60 focus:outline-none focus:border-[#538BA8]"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#1E425E]">
                      Sesión perdida
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                      {([1, 2, 3] as const).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setSesionPerdida(num)}
                          className={`min-h-[46px] px-1 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-[0.03em] transition-colors cursor-pointer ${
                            sesionPerdida === num
                              ? 'bg-[#538BA8] text-white'
                              : 'bg-white border border-[#538BA8]/35 text-[#16324A] hover:bg-[#DCECF4]'
                          }`}
                        >
                          Sesión {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="rec-fecha"
                      className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#1E425E]"
                    >
                      Fecha de recuperación
                    </label>
                    <input
                      id="rec-fecha"
                      type="date"
                      value={fecha}
                      onChange={(e) => setFecha(e.target.value)}
                      required
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] bg-white focus:outline-none focus:border-[#538BA8]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="rec-bloque"
                      className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#1E425E]"
                    >
                      Bloque de 3 horas (PET)
                    </label>
                    <select
                      id="rec-bloque"
                      value={bloque}
                      onChange={(e) => setBloque(e.target.value as BloqueHorarioId)}
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                    >
                      {allowedBlocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label} PET
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {sundayRestricted && (
                  <p className="text-xs text-[#0D1B2A] bg-[#FEF2D0] border border-[#F7B519] rounded-xl px-4 py-3">
                    La fecha seleccionada cae <strong>domingo</strong>: por política dominical solo
                    están habilitados los bloques hasta la 01:00 p. m.
                  </p>
                )}

                {errorMsg && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {addedFeedback && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0D1B2A] bg-[#DCECF4] border border-[#538BA8] rounded-xl px-4 py-3">
                    <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                    <span>Recuperación agregada al carrito de matrícula.</span>
                  </div>
                )}

                <div className="pt-4 border-t border-[#538BA8]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="text-xs text-[#1E425E]">
                    Genera código <strong className="text-[#0D1B2A]">REC-XXXX</strong> en el
                    checkout
                  </span>
                  <button
                    type="submit"
                    className="tecci-btn-primary w-full sm:w-auto min-h-[48px] px-5 sm:px-7 rounded-full font-extrabold text-xs sm:text-[13px] uppercase tracking-[0.04em] cursor-pointer text-center"
                  >
                    Agregar recuperación · S/ 20.00
                  </button>
                </div>
              </div>
            </form>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
};
