import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, MessageCircle, Search, X } from 'lucide-react';
import { OFFICIAL_COURSES } from '../data/tecciCatalog';
import type { Cohorte, Course, CourseFilterTab } from '../types/tecci';
import {
  buildWhatsAppLink,
  formatShortCohortDates,
  formatSoles,
  getBlockLabel,
} from '../utils/scheduleEngine';
import { CourseCover } from './CourseCover';
import { RevealOnScroll, SpotlightTiltCard } from './MotionEffects';

interface CatalogSectionProps {
  cohortes: Cohorte[];
  flyersPorCurso: Record<string, string>;
  onSelectCourse: (course: Course, preselectedCohorteId?: string) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  cohortes,
  flyersPorCurso,
  onSelectCourse,
}) => {
  const [activeTab, setActiveTab] = useState<CourseFilterTab>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [selectedModality, setSelectedModality] = useState('todas');
  const [expandedSyllabus, setExpandedSyllabus] = useState<Record<string, boolean>>({});
  const [lightboxFlyer, setLightboxFlyer] = useState<{
    url: string;
    course: Course;
  } | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(OFFICIAL_COURSES.map((c) => c.category))),
    [],
  );

  const saturdayCohortes = useMemo(
    () =>
      cohortes
        .filter((c) => c.diaEtiqueta === 'Sábado' && c.activa)
        .sort((a, b) => a.ordenPromocional - b.ordenPromocional),
    [cohortes],
  );

  const sundayCohortes = useMemo(
    () =>
      cohortes
        .filter((c) => c.diaEtiqueta === 'Domingo' && c.activa)
        .sort((a, b) => a.ordenPromocional - b.ordenPromocional),
    [cohortes],
  );

  const filteredCourses = useMemo(() => {
    return OFFICIAL_COURSES.filter((course) => {
      if (activeTab === 'sabados' && !course.weekendDays.includes('Sábado')) return false;
      if (activeTab === 'domingos' && !course.weekendDays.includes('Domingo')) return false;
      if (activeTab === 'personalizados' && course.supportsWeekend) return false;

      if (selectedCategory !== 'todas' && course.category !== selectedCategory) return false;
      if (
        selectedModality !== 'todas' &&
        !course.modalities.includes(selectedModality as 'Online en vivo' | 'Presencial Manchay')
      ) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const haystack =
          `${course.title} ${course.subtitle} ${course.category} ${course.excerpt} ${course.sessions.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [activeTab, searchTerm, selectedCategory, selectedModality]);

  const toggleSyllabus = (courseId: string) => {
    setExpandedSyllabus((prev) => ({ ...prev, [courseId]: !prev[courseId] }));
  };

  return (
    <section
      id="programacion"
      className="relative tecci-band-clean py-14 sm:py-20 lg:py-28 border-b border-[#538BA8]/25 overflow-hidden"
    >
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10 sm:space-y-16">
        {/* Header + Frosted Rounded Pill Tabs */}
        <RevealOnScroll className="space-y-6 sm:space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 pb-5 sm:pb-6 border-b border-[#538BA8]/20">
            <div className="space-y-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#538BA8]">
                Agenda Académica · Enero 2027
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold uppercase tracking-[0.02em] text-[#0D1B2A]">
                Programación y Catálogo
              </h2>
            </div>

            {/* Modern Glass Filter Switcher (2x2 clean grid on mobile, rounded pill bar on sm+) */}
            <div
              className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl sm:rounded-full tecci-glass shadow-xs w-full sm:w-auto"
              role="tablist"
              aria-label="Filtrar programación"
            >
              {(
                [
                  { id: 'todos', label: 'Todos (12)' },
                  { id: 'sabados', label: 'Sábados · S/ 120' },
                  { id: 'domingos', label: 'Domingos · S/ 120' },
                  { id: 'personalizados', label: 'Personalizados L–V' },
                ] as { id: CourseFilterTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[42px] px-2.5 sm:px-4 rounded-xl sm:rounded-full text-[11px] sm:text-[12px] tracking-[0.02em] sm:tracking-[0.03em] uppercase transition-all duration-200 leading-tight text-center cursor-pointer ${
                      isActive
                        ? 'bg-[#0D1B2A] text-white font-bold shadow-sm'
                        : 'text-[#16324A] hover:bg-[#DCECF4]/70 hover:text-[#0D1B2A] font-semibold'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Glass Timetable Cards: Sábados (5) & Domingos (2) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 pt-2">
            {/* Sábados */}
            <div className="lg:col-span-7 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#538BA8]/30 shadow-xs overflow-hidden">
              <div className="h-1 tecci-top-bar" />
              <div className="p-4 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#538BA8]/20">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-[#0D1B2A]">
                      Sábados — 9, 16 y 23 de enero 2027
                    </h3>
                    <p className="text-xs text-[#1E425E] mt-0.5">
                      3 semanas consecutivas · Aforo 10 alumnos · Hora peruana (PET)
                    </p>
                  </div>
                  <span className="px-3.5 py-1 rounded-full bg-[#F7B519] text-[#0D1B2A] text-xs font-extrabold tabular-nums shadow-2xs">
                    S/ 120.00
                  </span>
                </div>

                <div className="divide-y divide-[#538BA8]/15">
                  {saturdayCohortes.map((coh, idx) => {
                    const course = OFFICIAL_COURSES.find((c) => c.id === coh.cursoId);
                    const pct = Math.max(
                      6,
                      Math.round((coh.cuposDisponibles / Math.max(1, coh.aforoMaximo)) * 100),
                    );
                    return (
                      <React.Fragment key={coh.id}>
                        {idx === 2 && (
                          <div className="my-2 py-2.5 px-3.5 sm:px-4 rounded-2xl bg-[#FEF2D0]/85 border border-[#F7B519]/40 flex flex-wrap items-center justify-between gap-1.5 text-xs text-[#0D1B2A]">
                            <span className="font-semibold tabular-nums">
                              01:00 p. m. – 02:00 p. m.
                            </span>
                            <span className="uppercase tracking-[0.06em] text-[11px] font-bold text-[#1E425E]">
                              Pausa obligatoria bloqueada
                            </span>
                          </div>
                        )}
                        <div className="py-3.5 px-1.5 sm:px-2.5 sm:-mx-2.5 rounded-2xl hover:bg-[#DCECF4]/35 transition-colors grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-4 items-center">
                          <div className="sm:col-span-4 text-xs tabular-nums">
                            <span className="font-bold text-[#538BA8] mr-2">{coh.id}</span>
                            <span className="font-semibold text-[#0D1B2A]">
                              {getBlockLabel(coh.bloqueHorario)}
                            </span>
                          </div>
                          <div className="sm:col-span-5 space-y-1.5">
                            <p className="text-sm font-semibold text-[#0D1B2A] leading-snug">
                              {coh.cursoTitulo}
                            </p>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 rounded-full bg-[#DCECF4] overflow-hidden">
                                <div
                                  className="h-full rounded-full tecci-top-bar transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-[#1E425E] tabular-nums">
                                {coh.cuposDisponibles}/{coh.aforoMaximo} cupos
                              </span>
                            </div>
                          </div>
                          <div className="sm:col-span-3 sm:text-right pt-1 sm:pt-0">
                            {course && (
                              <button
                                type="button"
                                disabled={coh.cuposDisponibles <= 0}
                                onClick={() => onSelectCourse(course, coh.id)}
                                className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#538BA8]/40 text-xs font-bold uppercase tracking-[0.05em] text-[#0D1B2A] hover:bg-[#22C55E] hover:border-[#22C55E] disabled:opacity-40 transition-all cursor-pointer"
                              >
                                <span>{coh.cuposDisponibles > 0 ? 'Reservar' : 'Agotado'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Domingos */}
            <div className="lg:col-span-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#538BA8]/30 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-1 tecci-top-bar" />
                <div className="p-4 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F7B519]/50">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-[#0D1B2A]">
                        Domingos — 10, 17 y 24 ene 2027
                      </h3>
                      <p className="text-xs text-[#1E425E] mt-0.5">
                        Política dominical · Cierre 01:00 p. m. PET
                      </p>
                    </div>
                    <span className="px-3.5 py-1 rounded-full bg-[#F7B519] text-[#0D1B2A] text-xs font-extrabold tabular-nums shadow-2xs">
                      S/ 120.00
                    </span>
                  </div>

                  <div className="divide-y divide-[#538BA8]/15">
                    {sundayCohortes.map((coh) => {
                      const course = OFFICIAL_COURSES.find((c) => c.id === coh.cursoId);
                      const pct = Math.max(
                        6,
                        Math.round((coh.cuposDisponibles / Math.max(1, coh.aforoMaximo)) * 100),
                      );
                      return (
                        <div
                          key={coh.id}
                          className="py-4 px-1.5 sm:px-2.5 sm:-mx-2.5 rounded-2xl hover:bg-[#FEF2D0]/45 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <p className="text-xs tabular-nums">
                              <span className="font-bold text-[#538BA8] mr-2">{coh.id}</span>
                              <span className="font-semibold text-[#0D1B2A]">
                                {getBlockLabel(coh.bloqueHorario)}
                              </span>
                            </p>
                            <p className="text-sm font-semibold text-[#0D1B2A] leading-snug">
                              {coh.cursoTitulo}
                            </p>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 rounded-full bg-[#DCECF4] overflow-hidden">
                                <div
                                  className="h-full rounded-full tecci-top-bar transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-[#1E425E] tabular-nums">
                                {coh.cuposDisponibles}/{coh.aforoMaximo} cupos
                              </span>
                            </div>
                          </div>
                          {course && (
                            <button
                              type="button"
                              disabled={coh.cuposDisponibles <= 0}
                              onClick={() => onSelectCourse(course, coh.id)}
                              className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#538BA8]/40 text-xs font-bold uppercase tracking-[0.05em] text-[#0D1B2A] hover:bg-[#22C55E] hover:border-[#22C55E] disabled:opacity-40 transition-all shrink-0 cursor-pointer"
                            >
                              <span>{coh.cuposDisponibles > 0 ? 'Reservar' : 'Agotado'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mx-4 sm:mx-6 mb-4 sm:mb-6 p-4 rounded-2xl bg-[#DCECF4]/45 border border-[#538BA8]/25 text-xs text-[#16324A] leading-relaxed">
                Todos los cursos de fin de semana también pueden tomarse en modalidad{' '}
                <strong className="text-[#0D1B2A]">Personalizado L–V por S/ 150.00</strong>{' '}
                eligiendo 3 fechas y bloques propios.
              </div>
            </div>
          </div>
        </RevealOnScroll>

        {/* Clean Rounded Glass Filter & Search Bar */}
        <RevealOnScroll>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 p-3 rounded-2xl tecci-glass shadow-xs">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#538BA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar curso, Python, Odoo, NotebookLM, docentes..."
                aria-label="Buscar cursos"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white border border-[#538BA8]/30 text-sm text-[#0D1B2A] placeholder:text-[#1E425E]/70 focus:outline-none focus:border-[#538BA8] transition-colors"
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filtrar por categoría"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border border-[#538BA8]/30 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8] transition-colors"
              >
                <option value="todas">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={selectedModality}
                onChange={(e) => setSelectedModality(e.target.value)}
                aria-label="Filtrar por modalidad"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border border-[#538BA8]/30 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8] transition-colors"
              >
                <option value="todas">Online y Presencial</option>
                <option value="Online en vivo">Online en vivo</option>
                <option value="Presencial Manchay">Presencial (Manchay)</option>
              </select>
            </div>
          </div>
        </RevealOnScroll>

        {/* 3-Column Interactive 3D Spotlight Course Grid */}
        {filteredCourses.length === 0 ? (
          <div className="py-16 text-center space-y-4 border-t border-[#538BA8]/20">
            <p className="text-base font-semibold text-[#0D1B2A]">
              No se encontraron cursos con los filtros actuales.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('todos');
                setSearchTerm('');
                setSelectedCategory('todas');
                setSelectedModality('todas');
              }}
              className="tecci-btn-secondary min-h-[44px] px-6 rounded-full text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {filteredCourses.map((course, idx) => {
              const matchingCohortes = cohortes.filter(
                (c) => c.cursoId === course.id && c.activa,
              );
              const isExpanded = Boolean(expandedSyllabus[course.id]);
              const dayText = course.supportsWeekend
                ? course.weekendDays.join(' / ')
                : 'Lunes a Viernes';
              const dateText =
                matchingCohortes.length > 0
                  ? formatShortCohortDates(matchingCohortes[0].fechas)
                  : '3 sesiones × 3 h';

              const waQueryUrl = buildWhatsAppLink(
                `Hola TECCI, deseo consultar información sobre el curso "${course.title}".`,
              );
              const themeIdx = idx % 4;

              return (
                <RevealOnScroll key={course.id} delayMs={(idx % 3) * 75} className="flex">
                  <SpotlightTiltCard className="flex flex-col w-full">
                    {/* Signature 4px TECCI gradient bar */}
                    <div className="h-1 w-full tecci-top-bar" />

                    <CourseCover
                      course={course}
                      customFlyerUrl={flyersPorCurso[course.id]}
                      onPreviewFlyer={(url) => setLightboxFlyer({ url, course })}
                    />

                    <div className="relative z-20 p-4 sm:p-6 lg:p-7 flex-1 flex flex-col justify-between space-y-5 sm:space-y-6">
                      <div className="space-y-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1E425E]">
                          <span className="text-[#538BA8]">{dayText}</span>
                          {' / '}
                          <span>{course.category}</span>
                          {' · '}
                          <span>{dateText}</span>
                          {' · '}
                          <span>Online / Manchay</span>
                        </p>

                        <div className="space-y-1.5">
                          <h3 className="text-[20px] font-bold tracking-[-0.015em] leading-snug text-[#0D1B2A]">
                            {course.title}
                          </h3>
                          <p
                            className={`text-[13.5px] font-bold leading-snug course-subtitle-grad-${themeIdx}`}
                          >
                            {course.subtitle}
                          </p>
                        </div>

                        {/* Colorful gradient description box + gradient text */}
                        <div className={`rounded-2xl p-4 space-y-2 course-desc-box-${themeIdx}`}>
                          <div
                            className={`h-1 w-12 rounded-full course-badge-grad-${themeIdx}`}
                            aria-hidden="true"
                          />
                          <p
                            className={`text-[14px] leading-[1.68] font-medium course-desc-text-${themeIdx}`}
                          >
                            {course.excerpt}
                          </p>
                        </div>

                        {/* Expandable 3-session temario with colorful gradient badges */}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => toggleSyllabus(course.id)}
                            className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[#1E425E] hover:text-[#0D1B2A] transition-colors cursor-pointer"
                          >
                            <span>Temario · 3 sesiones (9 h)</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {isExpanded && (
                            <ol
                              className={`mt-3 space-y-2.5 text-[13px] leading-relaxed rounded-2xl p-3.5 course-desc-box-${themeIdx}`}
                            >
                              {course.sessions.map((ses, index) => (
                                <li key={index} className="flex items-start gap-2.5">
                                  <span
                                    className={`mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-extrabold text-white tabular-nums shrink-0 shadow-2xs course-badge-grad-${themeIdx}`}
                                  >
                                    0{index + 1}
                                  </span>
                                  <span className={`font-medium course-desc-text-${themeIdx}`}>
                                    {ses}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      </div>

                      {/* Bottom editorial price + shimmer actions */}
                      <div className="pt-5 border-t border-[#538BA8]/20 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          {course.supportsWeekend && course.weekendPriceSoles !== null ? (
                            <>
                              <span className="px-3.5 py-1 rounded-full bg-[#FEF2D0] border border-[#F7B519] text-[#0D1B2A] font-bold tabular-nums">
                                Fin de Semana {formatSoles(course.weekendPriceSoles)}
                              </span>
                              <span className="text-[#1E425E] font-medium tabular-nums">
                                o L–V {formatSoles(course.personalizedPriceSoles)}
                              </span>
                            </>
                          ) : (
                            <span className="px-3.5 py-1 rounded-full bg-[#DCECF4] border border-[#538BA8] text-[#16324A] font-bold tabular-nums">
                              Personalizado L–V {formatSoles(course.personalizedPriceSoles)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 sm:gap-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="tecci-btn-primary flex-1 min-h-[46px] sm:min-h-[48px] px-3.5 sm:px-5 rounded-full font-extrabold text-xs sm:text-[13px] uppercase tracking-[0.03em] cursor-pointer"
                          >
                            Matricular
                          </button>
                          <a
                            href={waQueryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Consultar ${course.title} por WhatsApp`}
                            className="tecci-btn-secondary min-h-[46px] sm:min-h-[48px] px-3.5 sm:px-4 rounded-full font-semibold text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
                          >
                            <MessageCircle className="w-4 h-4 text-[#538BA8]" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </SpotlightTiltCard>
                </RevealOnScroll>
              );
            })}
          </div>
        )}
      </div>

      {/* Glassmorphic Flyer Zoom Lightbox Modal */}
      {lightboxFlyer && (
        <div
          className="fixed inset-0 z-50 bg-[#0D1B2A]/65 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${lightboxFlyer.course.title}`}
          onClick={() => setLightboxFlyer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-tecci-modal relative bg-white rounded-3xl border border-[#538BA8]/40 shadow-2xl max-w-lg w-full overflow-hidden my-auto"
          >
            <div className="h-1.5 tecci-top-bar" />
            <button
              type="button"
              onClick={() => setLightboxFlyer(null)}
              aria-label="Cerrar vista ampliada"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/95 backdrop-blur-md border border-[#538BA8]/35 text-[#0D1B2A] inline-flex items-center justify-center shadow-md hover:bg-[#DCECF4] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-4 pb-2">
              <div className="rounded-2xl overflow-hidden bg-[#F7FAFC] border border-[#538BA8]/20">
                <img
                  src={lightboxFlyer.url}
                  alt={`Flyer oficial ${lightboxFlyer.course.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[68vh] object-contain rounded-2xl"
                />
              </div>
            </div>

            <div className="px-5 py-4 space-y-3 bg-[#F7FAFC] border-t border-[#538BA8]/20">
              <div className="rounded-2xl p-3 course-desc-box-0">
                <p className="text-xs leading-relaxed font-medium course-desc-text-0">
                  {lightboxFlyer.course.excerpt}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0D1B2A] truncate">
                    {lightboxFlyer.course.title}
                  </p>
                  <p className="text-xs font-semibold course-subtitle-grad-0">
                    {lightboxFlyer.course.supportsWeekend
                      ? `Fin de Semana S/ 120 · Personalizado L–V S/ 150`
                      : `Personalizado L–V S/ 150 · 9 horas en vivo`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const target = lightboxFlyer.course;
                    setLightboxFlyer(null);
                    onSelectCourse(target);
                  }}
                  className="tecci-btn-primary min-h-[44px] px-5 rounded-full font-extrabold text-xs uppercase tracking-[0.04em] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Matricular ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
