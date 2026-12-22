import React from 'react';
import { ArrowRight, Play, Sparkles, Clock, Users } from 'lucide-react';
import { TECCI_CONTACT } from '../data/tecciCatalog';
import { extractYouTubeEmbedUrl } from '../utils/scheduleEngine';
import { RevealOnScroll } from './MotionEffects';

interface HeroSectionProps {
  youtubeUrl: string;
  onExploreCatalog: () => void;
  onExploreSchedules: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  youtubeUrl,
  onExploreCatalog,
  onExploreSchedules,
}) => {
  const embedUrl = extractYouTubeEmbedUrl(youtubeUrl);

  return (
    <section
      id="inicio"
      className="relative overflow-hidden tecci-hero-bg pt-24 pb-14 sm:pt-32 sm:pb-20 lg:pt-40 lg:pb-28 border-b border-[#538BA8]/25"
    >
      {/* Subtle architectural dot grid & animated luminous TECCI aurora orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 tecci-dot-grid opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full bg-[#538BA8]/22 blur-3xl animate-tecci-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-[-60px] w-[480px] h-[480px] rounded-full bg-[#F7B519]/28 blur-3xl animate-tecci-float-reverse"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 sm:gap-12 lg:gap-16 items-center">
          {/* Left 6 cols: Luminous editorial typography with modern glass accents */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-7">
            <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-1.5 rounded-full tecci-glass text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E425E] shadow-2xs max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#F7B519] shrink-0" />
              <span className="text-[#0D1B2A]">E-TEC 360°</span>
              <span className="text-[#538BA8]" aria-hidden="true">•</span>
              <span>TecciNet Perú</span>
              <span className="text-[#538BA8]" aria-hidden="true">•</span>
              <span>Online y Manchay</span>
            </div>

            <h1 className="animate-hero-pop-title text-[1.95rem] sm:text-5xl lg:text-[3.45rem] font-bold tracking-[-0.03em] leading-[1.1] sm:leading-[1.06] text-[#0D1B2A] [text-wrap:balance]">
              Tecnología, IA y automatización para{' '}
              <span className="tecci-text-gradient">emprender con resultados</span>.
            </h1>

            <p className="animate-hero-pop-copy text-[15px] sm:text-[17px] leading-[1.68] sm:leading-[1.7] text-[#16324A] max-w-[58ch]">
              {TECCI_CONTACT.keyMessage}
            </p>

            {/* Elevated glass tariff pills */}
            <div className="pt-4 sm:pt-5 border-t border-[#538BA8]/30 flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#FEF2D0]/95 border border-[#F7B519] text-[#0D1B2A] text-[11px] sm:text-xs font-bold tabular-nums shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                Fin de Semana S/ 120
              </span>
              <span className="inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#DCECF4]/95 border border-[#538BA8] text-[#16324A] text-[11px] sm:text-xs font-bold tabular-nums shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                Personalizado L–V S/ 150
              </span>
              <span className="inline-flex items-center px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/95 border border-[#22C55E] text-[#0D1B2A] text-[11px] sm:text-xs font-bold tabular-nums shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                Recuperación S/ 20
              </span>
            </div>

            {/* Shimmer primary + floating secondary actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="tecci-btn-primary min-h-[50px] px-7 rounded-full font-extrabold text-[13px] tracking-[0.03em] uppercase inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span>Ver programación</span>
                <ArrowRight className="w-4 h-4 stroke-[2.4]" />
              </button>
              <button
                type="button"
                onClick={onExploreSchedules}
                className="tecci-btn-secondary min-h-[50px] px-6 rounded-full font-semibold text-[13px] tracking-[0.03em] uppercase inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
              >
                Horarios enero 2027
              </button>
            </div>
          </div>

          {/* Right 6 cols: Glowing ambient video showcase + floating glass stat badges */}
          <RevealOnScroll delayMs={140} className="lg:col-span-6 relative">
            {/* Soft TECCI steel + amber ambient halo behind video */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 sm:-inset-4 rounded-[28px] sm:rounded-[32px] opacity-60 blur-2xl"
              style={{
                background:
                  'linear-gradient(135deg, rgba(83,139,168,0.42) 0%, rgba(255,255,255,0.2) 50%, rgba(247,181,25,0.45) 100%)',
              }}
            />

            <div className="relative p-[2.5px] rounded-[24px] tecci-top-bar shadow-[0_26px_60px_-24px_rgba(13,27,42,0.32)]">
              <div className="bg-white rounded-[21.5px] overflow-hidden">
                <div className="relative w-full aspect-video bg-[#F7FAFC] overflow-hidden">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title="Presentación Metodología E-TEC 360° — TECCI Perú"
                      className="absolute inset-0 w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#F7FAFC]">
                      <div className="w-16 h-16 rounded-full border border-[#538BA8]/40 bg-white flex items-center justify-center mb-4 shadow-md">
                        <Play className="w-6 h-6 text-[#538BA8] ml-0.5" />
                      </div>
                      <p className="text-sm font-bold text-[#0D1B2A]">
                        Video Institucional E-TEC 360° · 30 s
                      </p>
                      <p className="text-xs text-[#1E425E] mt-1">
                        Configurable desde el Panel Administrativo TECCI
                      </p>
                    </div>
                  )}
                </div>
                <div className="px-5 py-3.5 bg-white/95 border-t border-[#538BA8]/20 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#1E425E]">
                  <span className="font-semibold text-[#0D1B2A]">
                    Metodología E-TEC 360° · 30 s
                  </span>
                  <span>Google NotebookLM · Serious Gaming · Cloud/VR</span>
                </div>
              </div>
            </div>

            {/* Floating Glassmorphic Highlights below video */}
            <div className="relative z-10 mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="tecci-glass rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm animate-tecci-bob">
                <div className="w-9 h-9 rounded-xl bg-[#DCECF4] flex items-center justify-center text-[#538BA8] shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0D1B2A] leading-tight">
                    9 horas prácticas
                  </p>
                  <p className="text-[11px] text-[#1E425E] truncate">
                    3 sesiones en vivo × 3 h
                  </p>
                </div>
              </div>

              <div
                className="tecci-glass rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm animate-tecci-bob"
                style={{ animationDelay: '1.4s' }}
              >
                <div className="w-9 h-9 rounded-xl bg-[#FEF2D0] flex items-center justify-center text-[#0D1B2A] shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0D1B2A] leading-tight">
                    Grupos de 10 cupos
                  </p>
                  <p className="text-[11px] text-[#1E425E] truncate">
                    Atención personalizada PET
                  </p>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
};
