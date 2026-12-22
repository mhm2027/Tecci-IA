import React, { useState } from 'react';

interface TecciLogoProps {
  size?: number;
  customLogoDataUrl?: string;
  className?: string;
}

const DEFAULT_OFFICIAL_LOGO_URL = '/src/assets/images/tecci/logo-tecci-circle.png';

export const TecciLogo: React.FC<TecciLogoProps> = ({
  size = 44,
  customLogoDataUrl,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const src =
    customLogoDataUrl && customLogoDataUrl.startsWith('data:image/')
      ? customLogoDataUrl
      : !imgFailed
        ? DEFAULT_OFFICIAL_LOGO_URL
        : null;

  if (src) {
    return (
      <img
        src={src}
        alt="Logotipo institucional TECCI"
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        className={`object-contain rounded-full shrink-0 ${className}`}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logotipo TECCI"
      className={`rounded-full shrink-0 ${className}`}
    >
      {/* Left semicircle: official TECCI steel blue #538BA8 */}
      <path d="M50 4 A46 46 0 0 0 50 96 L50 82 A32 32 0 0 1 50 18 Z" fill="#538BA8" />
      {/* Right semicircle: official TECCI amber #F7B519 */}
      <path d="M50 4 A46 46 0 0 1 50 96 L50 82 A32 32 0 0 0 50 18 Z" fill="#F7B519" />
      {/* Subtle crisp inner ring */}
      <circle cx="50" cy="50" r="32" fill="#FFFFFF" fillOpacity="0.92" />
      <circle cx="50" cy="50" r="32" stroke="#538BA8" strokeOpacity="0.22" strokeWidth="1" />
      {/* Centered TECCI wordmark in #0D1B2A */}
      <text
        x="50"
        y="55.5"
        textAnchor="middle"
        fill="#0D1B2A"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="17"
        fontWeight="800"
        letterSpacing="0.06em"
      >
        TECCI
      </text>
    </svg>
  );
};
