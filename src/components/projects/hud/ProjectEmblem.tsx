import { useId } from 'react';
import type { ExhibitShape } from '@/types/projects';
import { sanitizeAccentColor } from './project-meta';

interface ProjectEmblemSvgProps {
  shape: ExhibitShape;
  accentColor: string;
}

function renderShapeGeometry(shape: ExhibitShape, gradId: string) {
  switch (shape) {
    case 'prism':
      return (
        <g stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2">
          <polygon
            points="160,18 220,56 204,124 116,124 100,56"
            fill={`url(#${gradId})`}
            fillOpacity="0.32"
          />
          <polygon
            points="160,18 220,56 160,82 100,56"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <line x1="160" y1="18" x2="160" y2="124" />
          <line x1="100" y1="56" x2="220" y2="56" strokeDasharray="3 4" />
        </g>
      );
    case 'ribbons':
      return (
        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path
            d="M54,104 C98,28 148,128 196,46 C220,10 248,54 268,36"
            stroke={`url(#${gradId})`}
          />
          <path
            d="M46,118 C96,52 152,140 202,64 C228,28 252,70 274,54"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.4"
          />
          <circle cx="118" cy="64" r="5" fill={`url(#${gradId})`} />
          <circle cx="196" cy="46" r="6" fill={`url(#${gradId})`} />
          <circle
            cx="242"
            cy="52"
            r="4"
            fill="currentColor"
            fillOpacity="0.55"
          />
        </g>
      );
    case 'radar':
      return (
        <g fill="none" stroke="currentColor">
          <circle
            cx="160"
            cy="72"
            r="50"
            strokeOpacity="0.18"
            strokeDasharray="4 4"
          />
          <circle cx="160" cy="72" r="34" strokeOpacity="0.28" />
          <circle cx="160" cy="72" r="18" strokeOpacity="0.4" />
          <path
            d="M160,72 L203,47 A50,50 0 0,1 210,72 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.42"
            stroke="none"
          />
          <line x1="110" y1="72" x2="210" y2="72" strokeOpacity="0.2" />
          <line x1="160" y1="22" x2="160" y2="122" strokeOpacity="0.2" />
          <circle
            cx="186"
            cy="56"
            r="3.5"
            fill={`url(#${gradId})`}
            stroke="none"
          />
        </g>
      );
    case 'towers':
      return (
        <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.1">
          <rect
            x="92"
            y="76"
            width="24"
            height="46"
            rx="4"
            fill={`url(#${gradId})`}
            fillOpacity="0.24"
          />
          <rect
            x="126"
            y="48"
            width="26"
            height="74"
            rx="4"
            fill={`url(#${gradId})`}
            fillOpacity="0.4"
          />
          <rect
            x="162"
            y="30"
            width="28"
            height="92"
            rx="4"
            fill={`url(#${gradId})`}
            fillOpacity="0.52"
          />
          <rect
            x="200"
            y="60"
            width="24"
            height="62"
            rx="4"
            fill={`url(#${gradId})`}
            fillOpacity="0.3"
          />
          <line x1="78" y1="122" x2="242" y2="122" strokeOpacity="0.42" />
        </g>
      );
    case 'orb':
      return (
        <g fill="none">
          <circle
            cx="160"
            cy="72"
            r="38"
            fill={`url(#${gradId})`}
            fillOpacity="0.34"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.2"
          />
          <ellipse
            cx="160"
            cy="72"
            rx="64"
            ry="20"
            transform="rotate(-18 160 72)"
            stroke="currentColor"
            strokeOpacity="0.36"
            strokeWidth="1.3"
          />
          <ellipse
            cx="160"
            cy="72"
            rx="58"
            ry="18"
            transform="rotate(24 160 72)"
            stroke={`url(#${gradId})`}
            strokeOpacity="0.68"
            strokeWidth="1.4"
          />
          <circle cx="212" cy="54" r="4.5" fill={`url(#${gradId})`} />
        </g>
      );
    case 'monolith':
      return (
        <g stroke="currentColor" strokeOpacity="0.36" strokeWidth="1.2">
          <polygon
            points="140,22 184,22 194,122 130,122"
            fill={`url(#${gradId})`}
            fillOpacity="0.36"
          />
          <polygon
            points="140,22 162,22 156,122 130,122"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <line x1="146" y1="48" x2="178" y2="48" strokeOpacity="0.5" />
          <line x1="144" y1="68" x2="176" y2="68" strokeOpacity="0.35" />
          <line x1="142" y1="88" x2="174" y2="88" strokeOpacity="0.25" />
        </g>
      );
  }
}

export function ProjectEmblemSvg({
  shape,
  accentColor,
}: ProjectEmblemSvgProps) {
  const safeAccent = sanitizeAccentColor(accentColor);
  const uid = useId();
  const gradId = `emblem-grad-${uid}`;
  const glowId = `emblem-glow-${uid}`;

  return (
    <div className="relative h-full w-full text-foreground" aria-hidden="true">
      <svg
        viewBox="0 0 320 144"
        className="h-full w-full"
        aria-hidden="true"
        focusable="false">
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={safeAccent} stopOpacity="0.3" />
            <stop offset="65%" stopColor="#38a3db" stopOpacity="0.1" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="320" height="144" fill={`url(#${glowId})`} />
        <g opacity="0.14" stroke="currentColor" strokeWidth="0.7">
          <line x1="0" y1="36" x2="320" y2="36" />
          <line x1="0" y1="108" x2="320" y2="108" />
          <line x1="80" y1="0" x2="80" y2="144" />
          <line x1="240" y1="0" x2="240" y2="144" />
        </g>
      </svg>
      {/* FIXED: Animate HTML wrapper div instead of SVG <g> for GPU compositing. */}
      <div className="projects-crystal-pulse pointer-events-none absolute inset-0">
        <svg
          viewBox="0 0 320 144"
          className="h-full w-full"
          aria-hidden="true"
          focusable="false">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={safeAccent} />
              <stop offset="100%" stopColor="#38a3db" />
            </linearGradient>
          </defs>
          {renderShapeGeometry(shape, gradId)}
        </svg>
      </div>
    </div>
  );
}
