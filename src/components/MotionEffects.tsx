import React, { useEffect, useRef, useState } from 'react';

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Smoothly reveals children with vertical glide + blur clear when entering viewport.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`tecci-reveal ${visible ? 'tecci-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

interface SpotlightTiltCardProps {
  children: React.ReactNode;
  className?: string;
  tiltStrength?: number;
}

/**
 * Modern interactive card with subtle 3D pointer tilt and TECCI steel/amber radial cursor spotlight.
 */
export const SpotlightTiltCard: React.FC<SpotlightTiltCardProps> = ({
  children,
  className = '',
  tiltStrength = 3.2,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const ry = ((px - 50) / 50) * tiltStrength;
    const rx = -((py - 50) / 50) * tiltStrength;
    setSpot({ x: px, y: py, active: true });
    setTilt({ rx, ry });
  };

  const handleMouseLeave = () => {
    setSpot((prev) => ({ ...prev, active: false }));
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: spot.active
          ? `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-5px)`
          : undefined,
      }}
      className={`group tecci-card overflow-hidden ${className}`}
    >
      {/* Dynamic TECCI cursor spotlight overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 rounded-[22px]"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(83, 139, 168, 0.14), rgba(247, 181, 25, 0.08) 45%, transparent 72%)`,
        }}
      />
      {children}
    </div>
  );
};

/**
 * Live scroll reading progress bar in official TECCI gradient.
 */
export const ScrollProgressBar: React.FC = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="h-[3px] w-full bg-[#DCECF4]/60 overflow-hidden" aria-hidden="true">
      <div
        className="h-full transition-[width] duration-150 ease-out"
        style={{
          width: `${progress}%`,
          background: 'linear-gradient(90deg, #538BA8 0%, #F7B519 65%, #22C55E 100%)',
        }}
      />
    </div>
  );
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  phase: number;
  phaseSpeed: number;
  color: readonly [number, number, number];
  kind: 'orb' | 'dot' | 'spark';
}

const PARTICLE_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  // Azules vibrantes y acero
  [37, 99, 235],   // #2563EB azul eléctrico
  [59, 130, 246],  // #3B82F6 azul brillante
  [14, 165, 233],  // #0EA5E9 azul celeste luminoso
  [83, 139, 168],  // #538BA8 azul acero TECCI
  // Moradas luminosas
  [124, 58, 237],  // #7C3AED morado intenso
  [147, 51, 234],  // #9333EA morado vibrante
  [168, 85, 247],  // #A855F7 púrpura radiante
  // Fucsias luminosas
  [217, 70, 239],  // #D946EF fucsia brillante
  [236, 72, 153],  // #EC4899 fucsia rosado
  [225, 29, 143],  // #E11D8F fucsia vivo
];

/**
 * Full-viewport ambient floating particle field in blue, purple, and fuchsia hues.
 * Renders cleanly between section backgrounds and foreground content (z-[5]).
 */
export const AmbientParticlesBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let rafId = 0;

    const pointer = { x: -9999, y: -9999, active: false };

    const createParticles = (w: number, h: number): Particle[] => {
      const count = w < 640 ? 44 : w < 1024 ? 64 : 88;
      const list: Particle[] = [];

      for (let i = 0; i < count; i++) {
        const roll = Math.random();
        const kind: Particle['kind'] = roll < 0.2 ? 'orb' : roll < 0.72 ? 'dot' : 'spark';
        const color = PARTICLE_PALETTE[i % PARTICLE_PALETTE.length];

        const radius =
          kind === 'orb'
            ? 2.3 + Math.random() * 4.025
            : kind === 'dot'
              ? 0.6325 + Math.random() * 0.9775
              : 0.43125 + Math.random() * 0.60375;

        const speedScale = kind === 'orb' ? 0.22 : kind === 'dot' ? 0.48 : 0.62;
        const angle = Math.random() * Math.PI * 2;

        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speedScale * (0.4 + Math.random() * 0.7),
          vy: (Math.sin(angle) * speedScale - 0.14) * (0.4 + Math.random() * 0.7),
          radius,
          baseAlpha:
            kind === 'orb'
              ? 0.22 + Math.random() * 0.16
              : kind === 'dot'
                ? 0.45 + Math.random() * 0.32
                : 0.55 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2,
          phaseSpeed: 0.014 + Math.random() * 0.022,
          color,
          kind,
        });
      }
      return list;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Update positions & draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (animate) {
          p.phase += p.phaseSpeed;
          p.x += p.vx + Math.sin(p.phase * 0.6) * 0.16;
          p.y += p.vy + Math.cos(p.phase * 0.5) * 0.12;

          // Subtle cursor repulsion/swirl for interactive feel
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const maxR = 165;
            if (distSq > 1 && distSq < maxR * maxR) {
              const dist = Math.sqrt(distSq);
              const force = ((maxR - dist) / maxR) * 0.35;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          // Wrap softly around viewport edges
          const pad = p.radius + 24;
          if (p.x < -pad) p.x = width + pad;
          if (p.x > width + pad) p.x = -pad;
          if (p.y < -pad) p.y = height + pad;
          if (p.y > height + pad) p.y = -pad;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(p.phase);
        const alpha = p.baseAlpha * twinkle;
        const [r, g, b] = p.color;

        if (p.kind === 'orb') {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.95).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.42).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'spark') {
          // Soft glow halo + crisp 4-point star sparkle
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3.4);
          halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.7).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 3.4, 0, Math.PI * 2);
          ctx.fill();

          const arm = p.radius * 2.2;
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.92, alpha + 0.12).toFixed(3)})`;
          ctx.lineWidth = 0.69;
          ctx.beginPath();
          ctx.moveTo(p.x - arm, p.y);
          ctx.lineTo(p.x + arm, p.y);
          ctx.moveTo(p.x, p.y - arm);
          ctx.lineTo(p.x, p.y + arm);
          ctx.stroke();
        } else {
          // Glowing crisp particle dot
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2.8);
          halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
          halo.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.35).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.9, alpha + 0.15).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Delicate gradient constellation threads between nearby non-orb particles
      const linkDist = 115;
      const linkDistSq = linkDist * linkDist;
      ctx.lineWidth = 0.85;

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        if (a.kind === 'orb') continue;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          if (b.kind === 'orb') continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < linkDistSq) {
            const dist = Math.sqrt(dSq);
            const opacity = (1 - dist / linkDist) * 0.22;
            const lineGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            lineGrad.addColorStop(
              0,
              `rgba(${a.color[0]}, ${a.color[1]}, ${a.color[2]}, ${opacity.toFixed(3)})`,
            );
            lineGrad.addColorStop(
              1,
              `rgba(${b.color[0]}, ${b.color[1]}, ${b.color[2]}, ${opacity.toFixed(3)})`,
            );
            ctx.strokeStyle = lineGrad;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handleMouseLeave = () => {
      pointer.active = false;
    };

    resize();

    if (prefersReducedMotion) {
      drawFrame(false);
    } else {
      const loop = () => {
        drawFrame(true);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
};

