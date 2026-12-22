import React from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { TECCI_CONTACT } from '../data/tecciCatalog';
import { buildWhatsAppLink } from '../utils/scheduleEngine';
import { TecciLogo } from './TecciLogo';
import type { ActiveView } from './Header';

interface FooterProps {
  customLogoDataUrl?: string;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ customLogoDataUrl, onNavigateView }) => {
  const waGeneralUrl = buildWhatsAppLink(
    'Hola TECCI, deseo recibir información sobre la programación de cursos y horarios en Perú.',
  );

  return (
    <>
      <footer className="relative overflow-hidden tecci-hero-bg border-t border-[#538BA8]/30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 tecci-dot-grid opacity-30"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 pt-14 pb-24 sm:py-16 lg:py-20 space-y-10 sm:space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-9 sm:gap-12">
            {/* Brand column */}
            <div className="md:col-span-5 space-y-5">
              <div className="flex items-center gap-3.5">
                <TecciLogo size={46} customLogoDataUrl={customLogoDataUrl} />
                <div>
                  <p className="text-lg font-bold tracking-[0.06em] uppercase text-[#0D1B2A]">
                    {TECCI_CONTACT.brandName}
                  </p>
                  <p className="text-xs font-medium text-[#1E425E]">
                    {TECCI_CONTACT.brandSubtitle}
                  </p>
                </div>
              </div>
              <p className="text-[14px] text-[#16324A] leading-[1.7] max-w-md">
                {TECCI_CONTACT.ecosystem}. Formación práctica en inteligencia artificial,
                programación, automatización y análisis de datos orientada a resultados en el Perú.
              </p>
            </div>

            {/* Sede Física y Contacto */}
            <div className="md:col-span-4 space-y-4 text-[14px] text-[#16324A]">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D1B2A]">
                Sede Física y Contacto
              </h3>
              <div className="space-y-2.5 leading-relaxed">
                <p>{TECCI_CONTACT.address}</p>
                <p>
                  <a
                    href={waGeneralUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link font-semibold text-[#0D1B2A] tabular-nums"
                  >
                    <span>WhatsApp {TECCI_CONTACT.whatsappDisplay}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${TECCI_CONTACT.email}`}
                    className="editorial-link hover:text-[#0D1B2A]"
                  >
                    {TECCI_CONTACT.email}
                  </a>
                </p>
                <p>
                  <a
                    href={TECCI_CONTACT.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link hover:text-[#0D1B2A]"
                  >
                    <span>{TECCI_CONTACT.websiteDisplay}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </p>
              </div>
            </div>

            {/* Accesos Rápidos */}
            <div className="md:col-span-3 space-y-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D1B2A]">
                Accesos Rápidos
              </h3>
              <ul className="divide-y divide-[#538BA8]/20 text-[13px] font-medium text-[#16324A]">
                {[
                  { label: 'Programación y Catálogo', view: 'home' as ActiveView, section: 'programacion' },
                  { label: 'Horarios Fijos Enero 2027', view: 'home' as ActiveView, section: 'horarios' },
                  { label: 'Recuperación de Sesión', view: 'home' as ActiveView, section: 'recuperacion' },
                  { label: 'Mis Inscripciones', view: 'mis-inscripciones' as ActiveView },
                  { label: 'Panel Administrativo', view: 'admin' as ActiveView },
                ].map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      onClick={() => onNavigateView(link.view, link.section)}
                      className="w-full text-left py-2.5 hover:text-[#0D1B2A] transition-colors cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[#538BA8]/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1E425E]">
            <p>© {new Date().getFullYear()} TECCI — Ciencia y Tecnología Educativa · Perú.</p>
            <p>Precios en Soles Peruanos (S/) · Horario PET (UTC-5).</p>
          </div>
        </div>
      </footer>

      {/* Permanent Floating WhatsApp Button (#22C55E) with subtle radar pulse */}
      <a
        href={waGeneralUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar a TECCI por WhatsApp"
        className="tecci-btn-primary fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 min-h-[48px] min-w-[48px] sm:min-h-[50px] px-3.5 sm:px-5 rounded-full font-extrabold text-xs uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 sm:gap-2.5"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0D1B2A] opacity-40" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0D1B2A]" />
        </span>
        <MessageCircle className="w-4 h-4 stroke-[2.4]" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </>
  );
};
