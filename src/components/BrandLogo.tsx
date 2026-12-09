import React, { useId } from "react";

interface BrandLogoProps {
  readonly className?: string;
}

export function BrandLogo({ className = "h-8 w-8" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `em-bg-${uid}`;
  const foldId = `em-fold-${uid}`;
  const braceId = `em-brace-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={foldId} x1="40" y1="6" x2="54" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={braceId} x1="32" y1="18" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D1FAE5" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
      </defs>
      <path
        d="M16 6 H40 L54 20 V50 C54 54.418 50.418 58 46 58 H16 C11.582 58 8 54.418 8 50 V14 C8 9.582 11.582 6 16 6 Z"
        fill={`url(#${bgId})`}
      />
      <path
        d="M16 6.75 H39.69 L53.25 20.31 V50 C53.25 54.004 50.004 57.25 46 57.25 H16 C11.996 57.25 8.75 54.004 8.75 50 V14 C8.75 9.996 11.996 6.75 16 6.75 Z"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <g fill="#022C22" fillOpacity="0.22">
        <rect x="14" y="15" width="13" height="5" rx="2" />
        <rect x="14" y="24" width="13" height="5" rx="2" />
        <rect x="33" y="24" width="15" height="5" rx="2" />
        <rect x="14" y="33" width="13" height="5" rx="2" />
        <rect x="33" y="33" width="15" height="5" rx="2" />
        <rect x="14" y="42" width="13" height="5" rx="2" />
        <rect x="33" y="42" width="15" height="5" rx="2" />
      </g>
      <path d="M40 20 L54 20 L54 25 L43 20 Z" fill="#022C22" fillOpacity="0.25" />
      <path d="M40 6 V16 C40 18.209 41.791 20 44 20 H54 L40 6 Z" fill={`url(#${foldId})`} />
      <path
        d="M17.5 20 C23 20 24.5 22.5 24.5 27 C24.5 31.2 26.2 33.5 30.2 33.5 C26.2 33.5 24.5 35.8 24.5 40 C24.5 44.5 23 47 17.5 47"
        stroke="#FFFFFF"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44.5 20 C39 20 37.5 22.5 37.5 27 C37.5 31.2 35.8 33.5 31.8 33.5 C35.8 33.5 37.5 35.8 37.5 40 C37.5 44.5 39 47 44.5 47"
        stroke={`url(#${braceId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="31" cy="33.5" r="2.3" fill="#FFFFFF" />
    </svg>
  );
}
