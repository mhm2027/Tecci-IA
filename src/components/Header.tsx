import React, { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { TecciLogo } from './TecciLogo';
import { ScrollProgressBar } from './MotionEffects';

export type ActiveView = 'home' | 'mis-inscripciones' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
  customLogoDataUrl?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigateView,
  cartCount,
  onOpenCart,
  isAdmin,
  customLogoDataUrl,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleLinkClick = (view: ActiveView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 w-full bg-[#538BA8] border-b transition-all duration-300 ${
          scrolled
            ? 'border-white/25 shadow-[0_14px_34px_-16px_rgba(13,27,42,0.42)]'
            : 'border-white/15'
        }`}
      >
        {/* Official 4px full-width TECCI gradient top strip */}
        <div className="h-1 w-full tecci-top-bar" />

        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-12 h-[64px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Institutional brand lockup inside crisp white rectangle */}
          <button
            type="button"
            onClick={() => handleLinkClick('home', 'inicio')}
            className="group flex items-center gap-1.5 sm:gap-2.5 bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg border border-white/90 shadow-[0_6px_18px_-8px_rgba(13,27,42,0.35)] text-left whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-200 hover:shadow-[0_10px_24px_-10px_rgba(13,27,42,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7B519]"
          >
            <TecciLogo
              size={38}
              customLogoDataUrl={customLogoDataUrl}
              className="w-7 h-7 sm:w-[38px] sm:h-[38px] transition-transform duration-300 group-hover:scale-105"
            />
            <span className="text-[15px] sm:text-[19px] font-bold tracking-[0.06em] uppercase text-[#0D1B2A]">
              TECCI
            </span>
          </button>

          {/* Zone 2: Horizontal navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-8 text-[13px] font-medium tracking-[0.04em] uppercase text-white/90"
          >
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'programacion')}
              className="editorial-link editorial-link-light py-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Programación
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'horarios')}
              className="editorial-link editorial-link-light py-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Horarios
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'recuperacion')}
              className="editorial-link editorial-link-light py-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Recuperación
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('mis-inscripciones')}
              className={`editorial-link editorial-link-light py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'mis-inscripciones'
                  ? 'text-white font-bold'
                  : 'hover:text-white'
              }`}
            >
              Mis Inscripciones
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className={`editorial-link editorial-link-light py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin'
                  ? 'text-white font-bold'
                  : isAdmin
                    ? 'text-[#FEF2D0] font-semibold hover:text-white'
                    : 'hover:text-white'
              }`}
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: Shimmer rounded Matrícula CTA + mobile toggle */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Abrir carrito de matrícula (${cartCount})`}
              className="tecci-btn-primary min-h-[42px] sm:min-h-[48px] px-3 sm:px-5 rounded-full font-extrabold text-[11px] sm:text-[13px] tracking-[0.02em] uppercase inline-flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ring-1 ring-white/25"
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.2] shrink-0" />
              <span>Matrícula</span>
              <span className="tabular-nums text-[11px] sm:text-[12px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-[#0D1B2A] text-white leading-none">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-menu"
              className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center border border-white/60 text-white bg-[#0D1B2A]/25 hover:bg-[#0D1B2A]/40 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
            >
              {mobileOpen ? <X className="w-5 h-5 stroke-[2.4]" /> : <Menu className="w-5 h-5 stroke-[2.4]" />}
            </button>
          </div>
        </div>

        {/* Live reading progress bar in TECCI gradient */}
        <ScrollProgressBar />

        {/* Clean editorial mobile menu */}
        {mobileOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Menú móvil"
            className="lg:hidden border-t border-white/25 bg-[#467A96] px-4 py-3 divide-y divide-white/15 shadow-2xl max-h-[calc(100dvh-72px)] overflow-y-auto"
          >
            {[
              { label: 'Programación y Catálogo', view: 'home' as ActiveView, section: 'programacion' },
              { label: 'Horarios Fijos', view: 'home' as ActiveView, section: 'horarios' },
              { label: 'Recuperación de Sesión', view: 'home' as ActiveView, section: 'recuperacion' },
              { label: 'Mis Inscripciones', view: 'mis-inscripciones' as ActiveView },
              { label: 'Panel Administrativo', view: 'admin' as ActiveView },
            ].map((item) => {
              const isCurrent =
                (item.view === 'mis-inscripciones' && activeView === 'mis-inscripciones') ||
                (item.view === 'admin' && activeView === 'admin');
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLinkClick(item.view, item.section)}
                  className={`w-full min-h-[48px] px-2 text-left py-3 text-[13px] uppercase tracking-[0.07em] flex items-center justify-between transition-colors cursor-pointer ${
                    isCurrent
                      ? 'text-[#FEF2D0] font-extrabold'
                      : 'text-white/95 font-semibold hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isCurrent && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-[#FEF2D0]">
                      Actual
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Tap-outside backdrop when mobile menu is open */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-[#0D1B2A]/40 backdrop-blur-[1px] lg:hidden"
        />
      )}
    </>
  );
};
