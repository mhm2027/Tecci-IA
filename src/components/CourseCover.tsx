import React, { useEffect, useState } from 'react';
import type { Course, CourseVisualMotif } from '../types/tecci';
import { normalizeDriveImageUrl } from '../services/googleDriveService';

interface CourseCoverProps {
  course: Course;
  customFlyerUrl?: string;
  onPreviewFlyer?: (url: string) => void;
}

const MotifGraphic: React.FC<{ motif?: CourseVisualMotif; orderNumber: number; label: string }> = ({
  motif,
  orderNumber,
  label,
}) => {
  const numStr = String(orderNumber).padStart(2, '0');
  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col justify-between p-5"
      style={{
        background:
          orderNumber % 2 === 0
            ? 'linear-gradient(135deg, #DCECF4 0%, #F7FAFC 55%, #FEF2D0 100%)'
            : 'linear-gradient(135deg, #FEF2D0 0%, #FFFFFF 50%, #DCECF4 100%)',
      }}
    >
      <svg
        viewBox="0 0 320 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full opacity-90 pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${orderNumber}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#538BA8" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="200" fill={`url(#grid-${orderNumber})`} />

        {motif === 'data' && (
          <g>
            <rect x="176" y="108" width="18" height="58" rx="2" fill="#538BA8" fillOpacity="0.28" />
            <rect x="202" y="84" width="18" height="82" rx="2" fill="#538BA8" fillOpacity="0.55" />
            <rect x="228" y="64" width="18" height="102" rx="2" fill="#538BA8" />
            <rect x="254" y="44" width="18" height="122" rx="2" fill="#F7B519" />
            <path d="M178 96 L210 76 L236 58 L264 36" stroke="#0D1B2A" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="264" cy="36" r="4.5" fill="#0D1B2A" />
          </g>
        )}

        {motif === 'desktop-auto' && (
          <g>
            <rect x="155" y="42" width="128" height="86" rx="4" fill="#FFFFFF" stroke="#538BA8" strokeWidth="1.5" />
            <rect x="167" y="56" width="52" height="10" rx="1" fill="#DCECF4" />
            <rect x="167" y="74" width="98" height="8" rx="1" fill="#538BA8" fillOpacity="0.3" />
            <rect x="167" y="90" width="76" height="8" rx="1" fill="#F7B519" fillOpacity="0.7" />
            <rect x="167" y="106" width="44" height="8" rx="1" fill="#538BA8" />
            <circle cx="272" cy="128" r="24" fill="#F7B519" fillOpacity="0.25" stroke="#F7B519" strokeWidth="1.5" />
            <path d="M262 128 L270 136 L284 120" stroke="#0D1B2A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {motif === 'cloud' && (
          <g>
            <path
              d="M178 118 H266 C279 118 288 109 288 97 C288 86 280 77 269 75 C265 56 248 44 228 44 C209 44 193 57 189 75 C175 77 164 88 164 102 C164 111 170 118 178 118 Z"
              fill="#FFFFFF"
              stroke="#538BA8"
              strokeWidth="2"
            />
            <circle cx="204" cy="148" r="7" fill="#538BA8" />
            <circle cx="232" cy="148" r="7" fill="#F7B519" />
            <circle cx="260" cy="148" r="7" fill="#538BA8" />
            <path d="M204 118 V141 M232 118 V141 M260 118 V141" stroke="#538BA8" strokeWidth="1.5" strokeDasharray="3 3" />
          </g>
        )}

        {motif === 'agents' && (
          <g>
            <circle cx="226" cy="96" r="24" fill="#FFFFFF" stroke="#538BA8" strokeWidth="2" />
            <circle cx="226" cy="96" r="10" fill="#F7B519" />
            <circle cx="170" cy="58" r="14" fill="#DCECF4" stroke="#538BA8" strokeWidth="1.5" />
            <circle cx="282" cy="58" r="14" fill="#FEF2D0" stroke="#F7B519" strokeWidth="1.5" />
            <circle cx="176" cy="144" r="14" fill="#FEF2D0" stroke="#F7B519" strokeWidth="1.5" />
            <circle cx="278" cy="144" r="14" fill="#DCECF4" stroke="#538BA8" strokeWidth="1.5" />
            <path d="M182 66 L206 82 M270 66 L246 82 M188 134 L208 114 M266 134 L244 114" stroke="#16324A" strokeWidth="1.4" strokeOpacity="0.45" />
          </g>
        )}

        {motif === 'odoo' && (
          <g>
            <rect x="160" y="46" width="54" height="44" rx="2" fill="#FFFFFF" stroke="#538BA8" strokeWidth="1.6" />
            <rect x="228" y="46" width="54" height="44" rx="2" fill="#FEF2D0" stroke="#F7B519" strokeWidth="1.6" />
            <rect x="160" y="108" width="54" height="44" rx="2" fill="#DCECF4" stroke="#538BA8" strokeWidth="1.6" />
            <rect x="228" y="108" width="54" height="44" rx="2" fill="#FFFFFF" stroke="#538BA8" strokeWidth="1.6" />
            <path d="M214 68 H228 M187 90 V108 M255 90 V108 M214 130 H228" stroke="#0D1B2A" strokeWidth="1.8" />
          </g>
        )}

        {motif === 'docentes-pro' && (
          <g>
            <rect x="162" y="44" width="122" height="110" rx="2" fill="#FFFFFF" stroke="#538BA8" strokeWidth="1.5" />
            <rect x="176" y="60" width="42" height="34" rx="1" fill="#DCECF4" />
            <rect x="228" y="60" width="42" height="34" rx="1" fill="#FEF2D0" />
            <rect x="176" y="104" width="42" height="34" rx="1" fill="#FCE09B" />
            <rect x="228" y="104" width="42" height="34" rx="1" fill="#B5D3E3" />
          </g>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#1E425E]">
          TECCI · {numStr}
        </span>
      </div>

      <div className="relative z-10 max-w-[60%]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#538BA8]">
          E-TEC 360°
        </p>
        <p className="text-sm font-bold text-[#0D1B2A] leading-snug mt-0.5">{label}</p>
      </div>
    </div>
  );
};

export const CourseCover: React.FC<CourseCoverProps> = ({
  course,
  customFlyerUrl,
  onPreviewFlyer,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const normalizedCustom = customFlyerUrl ? normalizeDriveImageUrl(customFlyerUrl) : '';
  const resolvedUrl = normalizedCustom || course.defaultCoverUrl;

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  const canZoom = Boolean(resolvedUrl && !imgFailed && onPreviewFlyer);

  return (
    <div className="p-3.5 pb-0 relative z-20">
      <div
        onClick={() => {
          if (canZoom && resolvedUrl && onPreviewFlyer) {
            onPreviewFlyer(resolvedUrl);
          }
        }}
        role={canZoom ? 'button' : undefined}
        tabIndex={canZoom ? 0 : undefined}
        onKeyDown={(e) => {
          if (canZoom && (e.key === 'Enter' || e.key === ' ') && resolvedUrl && onPreviewFlyer) {
            e.preventDefault();
            onPreviewFlyer(resolvedUrl);
          }
        }}
        aria-label={canZoom ? `Ampliar flyer de ${course.title}` : undefined}
        className={`relative w-full aspect-[3/4] rounded-2xl bg-[#DCECF4]/35 overflow-hidden border border-[#538BA8]/20 shadow-xs ${
          canZoom ? 'cursor-zoom-in' : ''
        }`}
      >
        {resolvedUrl && !imgFailed ? (
          <>
            <img
              src={resolvedUrl}
              alt={`Portada del curso ${course.title}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover rounded-2xl transition-transform duration-500 ease-out group-hover:scale-[1.035]"
            />
            {/* Soft diagonal glass sheen on hover */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent opacity-0 -translate-x-full group-hover:opacity-100 group-hover:translate-x-full transition-all duration-700 ease-out"
            />
            {canZoom && (
              <span className="pointer-events-none absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md border border-[#538BA8]/35 text-[11px] font-bold text-[#0D1B2A] shadow-md opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                Ver flyer completo
              </span>
            )}
          </>
        ) : (
          <MotifGraphic
            motif={course.visualMotif}
            orderNumber={course.orderNumber}
            label={course.accentTag}
          />
        )}
      </div>
    </div>
  );
};
