import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OFFICIAL_COURSES } from '../data/tecciCatalog';
import type { Cohorte, Course } from '../types/tecci';
import {
  formatShortCohortDates,
  formatSoles,
  getBlockLabel,
  VALID_TIME_BLOCKS,
} from '../utils/scheduleEngine';
import { RevealOnScroll, SpotlightTiltCard } from './MotionEffects';

interface SchedulesSectionProps {
  cohortes: Cohorte[];
  politicaDominicalActiva: boolean;
  onSelectCourse: (course: Course, cohorteId: string) => void;
  onJumpToRecovery: () => void;
}

export const SchedulesSection: React.FC<SchedulesSectionProps> = ({
  cohortes,
  politicaDominicalActiva,
  onSelectCourse,
  onJumpToRecovery,
}) => {
  const activeCohortes = cohortes
    .filter((c) => c.activa)
    .sort((a, b) => a.ordenPromocional - b.ordenPromocional);

  return (
    <section
      id="horarios"
      className="relative overflow-hidden tecci-band-soft py-14 sm:py-20 lg:py-28 border-b border-[#538BA8]/25"
    >
      {/* Subtle luminous TECCI ambient glow orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -right-24 w-[380px] h-[380px] rounded-full bg-[#F7B519]/20 blur-3xl animate-tecci-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -left-24 w-[360px] h-[360px] rounded-full bg-[#538BA8]/18 blur-3xl animate-tecci-float-reverse"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-start">
          {/* Left 4 columns: Sticky editorial chapter column */}
          <RevealOnScroll className="lg:col-span-4 space-y-5 sm:space-y-6 lg:sticky lg:top-28">
            <div className="space-y-2.5 sm:space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#538BA8]">
                Hora Peruana · PET (UTC-5)
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-[0.02em] text-[#0D1B2A]">
                Horarios Fijos
              </h2>
            </div>

            <p className="text-[15px] leading-[1.7] text-[#16324A]">
              Cada programa se desarrolla en 3 sesiones de 3 horas exactas (9 horas totales),
              respetando la pausa obligatoria de almuerzo y la disponibilidad de cupos en vivo.
            </p>

            {/* Hairline vertical links inside clean glass card */}
            <div className="p-4 sm:p-5 rounded-2xl tecci-glass divide-y divide-[#538BA8]/20 text-[13px] font-semibold text-[#0D1B2A] shadow-2xs">
              <div className="py-3 first:pt-0 flex items-center justify-between gap-2">
                <span className="text-[#1E425E] font-medium">Jornada operativa</span>
                <span className="tabular-nums text-right">07:00 – 23:00 PET</span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-[#1E425E] font-medium">Pausa bloqueada</span>
                <span className="tabular-nums text-right">01:00 – 02:00 p. m.</span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-[#1E425E] font-medium">Política dominical</span>
                <span className="text-right">{politicaDominicalActiva ? 'Cierre 01:00 p. m.' : 'Extendida'}</span>
              </div>
              <a
                href="#programacion"
                className="py-3.5 flex items-center justify-between hover:text-[#538BA8] transition-colors"
              >
                <span>Ver catálogo completo</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onJumpToRecovery}
                className="w-full pt-3.5 pb-0 flex items-center justify-between hover:text-[#538BA8] transition-colors cursor-pointer"
              >
                <span>Recuperar una sesión perdida</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </RevealOnScroll>

          {/* Right 8 columns: Modern rounded timetable + interactive 3D cohort cards */}
          <div className="lg:col-span-8 space-y-12">
            <RevealOnScroll>
              <div className="bg-white/95 backdrop-blur-sm border border-[#538BA8]/35 rounded-3xl overflow-hidden shadow-sm">
                <div className="h-1 tecci-top-bar" />
                <div className="p-4 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#0D1B2A]/12">
                    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0D1B2A]">
                      Bloques válidos de 3 horas · PET
                    </h3>
                    <span className="text-xs text-[#1E425E]">5 franjas diarias oficiales</span>
                  </div>

                  <div className="divide-y divide-[#538BA8]/15">
                    {VALID_TIME_BLOCKS.map((block, idx) => (
                      <React.Fragment key={block.id}>
                        {idx === 2 && (
                          <div className="my-2 py-3 px-3.5 sm:px-4 rounded-2xl bg-[#FEF2D0]/85 border border-[#F7B519]/40 flex flex-wrap items-center justify-between gap-1.5 text-xs">
                            <span className="font-bold text-[#0D1B2A] tabular-nums">
                              01:00 p. m. – 02:00 p. m.
                            </span>
                            <span className="font-semibold uppercase tracking-[0.06em] text-[#0D1B2A]">
                              Pausa obligatoria bloqueada permanentemente
                            </span>
                          </div>
                        )}
                        <div className="py-3.5 px-2 sm:px-3 sm:-mx-3 rounded-xl hover:bg-[#DCECF4]/35 transition-colors grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-2 items-center text-sm">
                          <span className="sm:col-span-2 text-xs font-bold text-[#538BA8] tabular-nums uppercase tracking-wider">
                            Bloque 0{idx + 1}
                          </span>
                          <span className="sm:col-span-5 font-bold text-[#0D1B2A] tabular-nums">
                            {block.label}
                          </span>
                          <span className="sm:col-span-5 sm:text-right text-xs text-[#1E425E]">
                            {block.allowedOnSundayPolicy
                              ? 'Lunes a Viernes · Sábados · Domingos'
                              : politicaDominicalActiva
                                ? 'Lunes a Viernes y Sábados (Cerrado Dom.)'
                                : 'Lunes a Viernes · Sábados · Domingos'}
                          </span>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </RevealOnScroll>

            {/* 7 Fixed Cohorts — Interactive 2-Column Spotlight Grid */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#0D1B2A]/12">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0D1B2A]">
                  Cohortes fijas abiertas — Enero 2027 ({activeCohortes.length})
                </h3>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#1E425E] shrink-0">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
                  </span>
                  <span>Cupos en vivo</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {activeCohortes.map((coh, idx) => {
                  const course = OFFICIAL_COURSES.find((c) => c.id === coh.cursoId);
                  const seatsLeft = coh.cuposDisponibles;
                  const pct = Math.max(
                    6,
                    Math.round((seatsLeft / Math.max(1, coh.aforoMaximo)) * 100),
                  );

                  return (
                    <RevealOnScroll key={coh.id} delayMs={(idx % 2) * 80} className="flex">
                      <SpotlightTiltCard
                        tiltStrength={2.5}
                        className="w-full flex flex-col justify-between"
                      >
                        <div className="h-1 tecci-top-bar" />
                        <div className="relative z-20 p-4 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="px-2.5 py-1 rounded-full bg-[#DCECF4]/75 font-bold uppercase tracking-[0.06em] text-[#16324A] tabular-nums">
                                {coh.id} · {coh.diaEtiqueta}
                              </span>
                              <span className="px-2.5 py-1 rounded-full bg-[#FEF2D0] border border-[#F7B519]/70 font-extrabold text-[#0D1B2A] tabular-nums">
                                {formatSoles(coh.precioSoles)}
                              </span>
                            </div>

                            <h4 className="text-[17px] font-bold text-[#0D1B2A] leading-snug">
                              {coh.cursoTitulo}
                            </h4>

                            <div className="space-y-1 text-xs text-[#1E425E] leading-relaxed">
                              <p className="font-semibold text-[#0D1B2A] tabular-nums">
                                {getBlockLabel(coh.bloqueHorario)} PET
                              </p>
                              <p>{formatShortCohortDates(coh.fechas)}</p>
                              <p>Especialista: {coh.docente}</p>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-[#538BA8]/20 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="space-y-1">
                                <span className="text-xs font-semibold text-[#16324A] tabular-nums">
                                  {seatsLeft} / {coh.aforoMaximo} cupos
                                </span>
                                <div className="h-1.5 w-24 rounded-full bg-[#DCECF4] overflow-hidden">
                                  <div
                                    className="h-full rounded-full tecci-top-bar transition-all duration-500"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                              {course && (
                                <button
                                  type="button"
                                  disabled={seatsLeft <= 0}
                                  onClick={() => onSelectCourse(course, coh.id)}
                                  className="tecci-btn-primary min-h-[42px] px-5 rounded-full disabled:opacity-45 font-extrabold text-xs uppercase tracking-[0.04em] cursor-pointer"
                                >
                                  {seatsLeft > 0 ? 'Matricular' : 'Agotado'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </SpotlightTiltCard>
                    </RevealOnScroll>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
