import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Minimalist Swiss architectural geometric monogram for KeepMoving.
 * Composed of an anchored vertical pillar + forward-angled precision chevron
 * forming an abstract "K" and kinetic forward motion symbol.
 */
export function BrandMark({ className = 'h-5 w-5' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Vertical structural pillar */}
      <rect x="2.5" y="3" width="3.5" height="18" fill="currentColor" />
      {/* Upper kinetic chevron blade */}
      <path d="M9 12L17.5 3H22L13.5 12H9Z" fill="currentColor" />
      {/* Lower grounded structural foot */}
      <path d="M13.5 12L22 21H17.5L9 12H13.5Z" fill="currentColor" fillOpacity="0.62" />
    </svg>
  );
}
