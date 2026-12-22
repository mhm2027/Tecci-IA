import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, Clock, Users, X } from 'lucide-react';
import type { BloqueHorarioId, CartItem, Cohorte, Course, PersonalizedSlot } from '../types/tecci';
import {
  BLOCKED_LUNCH_LABEL,
  formatIsoDateSpanish,
  formatShortCohortDates,
  formatSoles,
  getBlockLabel,
  getNextWeekdays,
  VALID_TIME_BLOCKS,
  validatePersonalizedSchedule,
} from '../utils/scheduleEngine';

interface ScheduleModalProps {
  course: Course | null;
  cohortes: Cohorte[];
  preselectedCohorteId?: string;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  course,
  cohortes,
  preselectedCohorteId,
  onClose,
  onAddToCart,
}) => {
  const courseCohortes = useMemo(() => {
    if (!course) return [];
    return cohortes
      .filter((c) => c.cursoId === course.id && c.activa)
      .sort((a, b) => a.ordenPromocional - b.ordenPromocional);
  }, [course, cohortes]);

  const [mode, setMode] = useState<'fin_de_semana' | 'personalizado'>('fin_de_semana');
  const [selectedCohorteId, setSelectedCohorteId] = useState<string>('');
  const [slots, setSlots] = useState<PersonalizedSlot[]>(() => {
    const [d1, d2, d3] = getNextWeekdays('2027-01-11');
    return [
      { fecha: d1, bloque: '17:00-20:00' },
      { fecha: d2, bloque: '17:00-20:00' },
      { fecha: d3, bloque: '17:00-20:00' },
    ];
  });
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!course) return;
    setErrorMsg('');
    if (course.supportsWeekend && courseCohortes.length > 0) {
      setMode('fin_de_semana');
      const target =
        courseCohortes.find((c) => c.id === preselectedCohorteId && c.cuposDisponibles > 0) ??
        courseCohortes.find((c) => c.cuposDisponibles > 0) ??
        courseCohortes[0];
      setSelectedCohorteId(target?.id ?? '');
    } else {
      setMode('personalizado');
      setSelectedCohorteId('');
    }
  }, [course, courseCohortes, preselectedCohorteId]);

  if (!course) return null;

  const updateSlot = (index: number, patch: Partial<PersonalizedSlot>) => {
    setErrorMsg('');
    setSlots((prev) => prev.map((s, idx) => (idx === index ? { ...s, ...patch } : s)));
  };

  const handleConfirm = () => {
    setErrorMsg('');

    if (mode === 'fin_de_semana') {
      const chosen = courseCohortes.find((c) => c.id === selectedCohorteId);
      if (!chosen) {
        setErrorMsg('Selecciona una cohorte disponible.');
        return;
      }
      if (chosen.cuposDisponibles <= 0) {
        setErrorMsg('Esta cohorte no tiene cupos disponibles. Puedes elegir Personalizado L–V.');
        return;
      }

      onAddToCart({
        id: `wk-${chosen.id}-${Date.now()}`,
        kind: 'fin_de_semana',
        cursoId: course.id,
        cursoTitulo: course.title,
        precioSoles: chosen.precioSoles,
        cohorteId: chosen.id,
        cohorteLabel: `${chosen.id} · ${chosen.diaEtiqueta}`,
        fechasResumen: `${chosen.id} (${chosen.diaEtiqueta}) · ${formatShortCohortDates(chosen.fechas)} · ${getBlockLabel(chosen.bloqueHorario)} PET`,
      });
      onClose();
      return;
    }

    const validation = validatePersonalizedSchedule(slots);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Revisa las fechas y bloques seleccionados.');
      return;
    }

    const resumen = slots
      .map((s, i) => `S${i + 1}: ${formatIsoDateSpanish(s.fecha)} (${getBlockLabel(s.bloque)})`)
      .join(' | ');

    onAddToCart({
      id: `per-${course.id}-${Date.now()}`,
      kind: 'personalizado',
      cursoId: course.id,
      cursoTitulo: course.title,
      precioSoles: course.personalizedPriceSoles,
      fechasResumen: `Personalizado L–V · ${resumen}`,
      slots,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1B2A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-schedule-title"
    >
      <div className="animate-tecci-modal bg-white rounded-3xl border border-[#538BA8]/40 max-w-2xl w-full overflow-hidden shadow-2xl my-auto">
        <div className="h-1.5 tecci-top-bar" />

        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-[#538BA8]/20 flex items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#538BA8]">
              Selector de Horarios · {course.durationLabel}
            </p>
            <h3 id="modal-schedule-title" className="text-lg sm:text-xl font-extrabold text-[#0D1B2A]">
              {course.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de horarios"
            className="min-h-[40px] min-w-[40px] rounded-full border border-[#538BA8]/30 inline-flex items-center justify-center text-[#16324A] hover:bg-[#DCECF4] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 max-h-[68vh] sm:max-h-[72vh] overflow-y-auto">
          {/* Mode selector if weekend course */}
          {course.supportsWeekend && courseCohortes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMode('fin_de_semana');
                  setErrorMsg('');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  mode === 'fin_de_semana'
                    ? 'bg-[#FEF2D0] border-[#F7B519] ring-1 ring-[#F7B519]'
                    : 'bg-white border-[#538BA8]/35 hover:bg-[#F7FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                    Fin de Semana
                  </span>
                  <span className="text-sm font-extrabold text-[#0D1B2A] tabular-nums">
                    S/ 120.00
                  </span>
                </div>
                <p className="text-xs text-[#16324A] mt-1">
                  Cohorte fija de enero 2027 (3 semanas consecutivas, aforo 10).
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('personalizado');
                  setErrorMsg('');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  mode === 'personalizado'
                    ? 'bg-[#DCECF4] border-[#538BA8] ring-1 ring-[#538BA8]'
                    : 'bg-white border-[#538BA8]/35 hover:bg-[#F7FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                    Personalizado L–V
                  </span>
                  <span className="text-sm font-extrabold text-[#0D1B2A] tabular-nums">
                    S/ 150.00
                  </span>
                </div>
                <p className="text-xs text-[#16324A] mt-1">
                  Elige tus propias 3 fechas de lunes a viernes y bloques de 3 h.
                </p>
              </button>
            </div>
          )}

          {/* Weekend Cohort List */}
          {mode === 'fin_de_semana' && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1E425E]">
                Elige tu cohorte fija disponible
              </p>
              {courseCohortes.map((coh) => {
                const selected = coh.id === selectedCohorteId;
                const soldOut = coh.cuposDisponibles <= 0;
                return (
                  <button
                    key={coh.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedCohorteId(coh.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-[#FEF2D0]/70 border-[#F7B519]'
                        : 'bg-[#F7FAFC] border-[#538BA8]/30 hover:border-[#538BA8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#0D1B2A] tabular-nums">
                        {coh.id} · {coh.diaEtiqueta} · {getBlockLabel(coh.bloqueHorario)} PET
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#538BA8] tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        {soldOut
                          ? 'Sin cupos'
                          : `${coh.cuposDisponibles} de ${coh.aforoMaximo} cupos`}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#16324A]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#538BA8]" />
                        {formatShortCohortDates(coh.fechas)}
                      </span>
                      <span>Especialista: {coh.docente}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Personalized L-V Scheduler */}
          {mode === 'personalizado' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#DCECF4]/60 border border-[#538BA8]/35 text-xs text-[#16324A] space-y-1">
                <p className="font-bold text-[#0D1B2A]">
                  Reglas de Personalizado L–V ({formatSoles(course.personalizedPriceSoles)}):
                </p>
                <p>
                  · Solo días de <strong>lunes a viernes</strong>, en orden cronológico (S1 ≤ S2 ≤
                  S3) y sin repetir fecha + bloque.
                </p>
                <p className="inline-flex items-center gap-1.5 text-[#1E425E]">
                  <Clock className="w-3.5 h-3.5 text-[#538BA8]" />
                  {BLOCKED_LUNCH_LABEL}
                </p>
              </div>

              <div className="space-y-3">
                {slots.map((slot, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-[#F7FAFC] border border-[#538BA8]/30 items-center"
                  >
                    <div className="sm:col-span-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#538BA8]">
                        Sesión 0{idx + 1}
                      </span>
                    </div>
                    <div className="sm:col-span-5">
                      <label className="sr-only" htmlFor={`per-date-${idx}`}>
                        Fecha Sesión {idx + 1}
                      </label>
                      <input
                        id={`per-date-${idx}`}
                        type="date"
                        value={slot.fecha}
                        onChange={(e) => updateSlot(idx, { fecha: e.target.value })}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label className="sr-only" htmlFor={`per-block-${idx}`}>
                        Bloque Sesión {idx + 1}
                      </label>
                      <select
                        id={`per-block-${idx}`}
                        value={slot.bloque}
                        onChange={(e) =>
                          updateSlot(idx, { bloque: e.target.value as BloqueHorarioId })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                      >
                        {VALID_TIME_BLOCKS.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label} PET
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 bg-[#F7FAFC] border-t border-[#538BA8]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#1E425E]">Importe del curso</p>
            <p className="text-xl font-extrabold text-[#0D1B2A] tabular-nums">
              {formatSoles(
                mode === 'fin_de_semana'
                  ? (course.weekendPriceSoles ?? 120)
                  : course.personalizedPriceSoles,
              )}
            </p>
          </div>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] sm:min-h-[48px] px-5 rounded-full bg-white border border-[#538BA8] text-[#16324A] font-semibold text-sm hover:bg-[#DCECF4] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="tecci-btn-primary min-h-[46px] sm:min-h-[48px] px-6 rounded-full font-extrabold text-sm cursor-pointer whitespace-nowrap"
            >
              Agregar al carrito
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
