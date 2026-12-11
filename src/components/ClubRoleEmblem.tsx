import { useId } from 'react';
import type { ClubCraftRole } from '../types.ts';

interface ClubRoleEmblemProps {
  craftRole: ClubCraftRole;
  className?: string;
  strokeWidth?: number;
}

/**
 * Monochrome minimalist SVG craft emblems for the exact 7 Media Club roles.
 * Uses `currentColor` so it renders identically in crisp silver/off-white
 * on the corner pass seal, brushed gold/silver on Admin passes, and at 5% opacity
 * as a subtle darkroom card watermark.
 */
export function ClubRoleEmblem({
  craftRole,
  className = 'w-5 h-5',
  strokeWidth = 1.5,
}: ClubRoleEmblemProps) {
  switch (craftRole) {
    case 'ADMIN':
      // Minimalist Crowned Aperture Seal
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimalist 3-peak crown seated above aperture */}
          <path d="M7.6 6.8L8.9 3.6L12 5.5L15.1 3.6L16.4 6.8Z" />
          {/* Precision 6-blade aperture seal */}
          <circle cx="12" cy="14.2" r="6.4" />
          <line x1="12" y1="7.8" x2="14.7" y2="12.5" />
          <line x1="17.5" y1="11" x2="12.1" y2="11" />
          <line x1="17.5" y1="17.4" x2="14.8" y2="12.7" />
          <line x1="12" y1="20.6" x2="9.3" y2="15.9" />
          <line x1="6.5" y1="17.4" x2="11.9" y2="17.4" />
          <line x1="6.5" y1="11" x2="9.2" y2="15.7" />
        </svg>
      );

    case 'GRAPHIC DESIGNER':
      // Vector Pen Tool nib with a Bezier curve path
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Pen nib body */}
          <path d="M12 3.2L16.4 10.6L14.3 14.3H9.7L7.6 10.6L12 3.2Z" />
          <line x1="12" y1="3.2" x2="12" y2="9.4" />
          <circle cx="12" cy="10.4" r="1.05" fill="currentColor" stroke="none" />
          {/* Bezier curve path with tangent nodes */}
          <path d="M3.5 20C6.2 15.8 17.8 15.8 20.5 20" />
          <line x1="6.4" y1="16.6" x2="17.6" y2="16.6" strokeOpacity="0.6" />
          <rect x="2.6" y="19" width="2.2" height="2.2" rx="0.4" />
          <rect x="19.2" y="19" width="2.2" height="2.2" rx="0.4" />
          <circle cx="6.2" cy="16.6" r="1" fill="currentColor" stroke="none" />
          <circle cx="17.8" cy="16.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'VIDEOGRAPHER & VIDEO EDITOR':
      // Minimalist Clapperboard diagonal bars combined with a timeline scrubber playhead
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Clapperboard slate strip with diagonal bars */}
          <rect x="3.2" y="3.8" width="17.6" height="4.4" rx="1" />
          <line x1="7.8" y1="3.8" x2="6.2" y2="8.2" />
          <line x1="12.6" y1="3.8" x2="11" y2="8.2" />
          <line x1="17.4" y1="3.8" x2="15.8" y2="8.2" />
          {/* Timeline tracks */}
          <line x1="3.2" y1="14.8" x2="20.8" y2="14.8" strokeOpacity="0.55" />
          <rect x="4" y="16.8" width="6.2" height="2.8" rx="0.7" />
          <rect x="13.8" y="16.8" width="6.2" height="2.8" rx="0.7" />
          {/* Scrubber playhead */}
          <path d="M9.8 10.6H14.2L12 13.3Z" />
          <line x1="12" y1="13.3" x2="12" y2="21" />
        </svg>
      );

    case 'PHOTOGRAPHER':
      // 6-blade Camera Aperture shutter iris with viewfinder corner brackets
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Viewfinder corner brackets */}
          <path d="M3 7V4.2A1.2 1.2 0 0 1 4.2 3H7" />
          <path d="M17 3H19.8A1.2 1.2 0 0 1 21 4.2V7" />
          <path d="M21 17V19.8A1.2 1.2 0 0 1 19.8 21H17" />
          <path d="M7 21H4.2A1.2 1.2 0 0 1 3 19.8V17" />
          {/* 6-blade shutter iris */}
          <circle cx="12" cy="12" r="5.9" />
          <line x1="12" y1="6.1" x2="14.5" y2="10.4" />
          <line x1="17.1" y1="9.1" x2="12.1" y2="9.1" />
          <line x1="17.1" y1="14.9" x2="14.6" y2="10.6" />
          <line x1="12" y1="17.9" x2="9.5" y2="13.6" />
          <line x1="6.9" y1="14.9" x2="11.9" y2="14.9" />
          <line x1="6.9" y1="9.1" x2="9.4" y2="13.4" />
        </svg>
      );

    case 'CAMPUS SPEAKER':
      // Sleek Stage Microphone with subtle circular soundwave arcs
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Stage microphone capsule */}
          <rect x="9.3" y="3.5" width="5.4" height="9.2" rx="2.7" />
          <line x1="10.8" y1="6.6" x2="13.2" y2="6.6" strokeOpacity="0.65" />
          <line x1="10.8" y1="9.1" x2="13.2" y2="9.1" strokeOpacity="0.65" />
          {/* Cradle & stand */}
          <path d="M7.2 10.6A4.8 4.8 0 0 0 16.8 10.6" />
          <line x1="12" y1="15.4" x2="12" y2="20.2" />
          <line x1="9" y1="20.2" x2="15" y2="20.2" />
          {/* Subtle circular soundwave arcs */}
          <path d="M5.1 7.2A5.8 5.8 0 0 0 5.1 12.8" />
          <path d="M2.8 5.4A8.6 8.6 0 0 0 2.8 14.6" strokeOpacity="0.55" />
          <path d="M18.9 7.2A5.8 5.8 0 0 1 18.9 12.8" />
          <path d="M21.2 5.4A8.6 8.6 0 0 1 21.2 14.6" strokeOpacity="0.55" />
        </svg>
      );

    case 'CONTENT CREATOR':
      // Vertical Smartphone viewfinder frame with a spark/play icon
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Vertical 9:16 smartphone outline */}
          <rect x="6" y="2.8" width="12" height="18.4" rx="2.3" />
          <line x1="10.4" y1="5.2" x2="13.6" y2="5.2" strokeOpacity="0.65" />
          <line x1="10.2" y1="18.7" x2="13.8" y2="18.7" strokeOpacity="0.65" />
          {/* Centered play icon */}
          <path d="M9.8 10.1L14.4 12.6L9.8 15.1Z" />
          {/* Subtle 4-point spark in upper-right viewfinder */}
          <path
            d="M15.4 6.5L15.85 7.65L17 8.1L15.85 8.55L15.4 9.7L14.95 8.55L13.8 8.1L14.95 7.65Z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );

    case 'WEBSITE MANAGER':
      // Minimalist Code brackets (</>) integrated with a network/globe node
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Code brackets */}
          <polyline points="6.2 8.4 2.6 12 6.2 15.6" />
          <polyline points="17.8 8.4 21.4 12 17.8 15.6" />
          {/* Integrated network/globe sphere */}
          <circle cx="12" cy="12" r="4.6" />
          <ellipse cx="12" cy="12" rx="2" ry="4.6" strokeOpacity="0.65" />
          <line x1="7.5" y1="12" x2="16.5" y2="12" strokeOpacity="0.65" />
          {/* Slash node accent */}
          <line x1="13.5" y1="6.4" x2="10.5" y2="17.6" />
          <circle cx="13.5" cy="6.4" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="10.5" cy="17.6" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

interface CraftEmblemBadgeProps {
  craftRole: ClubCraftRole;
  isAdminTier: boolean;
}

/**
 * Interactive top-right pass emblem with clean hover/focus tooltip displaying the exact craft role.
 * Strictly avoids plain-text visible badges on the ID card.
 */
export function CraftEmblemBadge({ craftRole, isAdminTier }: CraftEmblemBadgeProps) {
  const tooltipId = useId();

  return (
    <div className="relative group/emblem shrink-0">
      <span
        tabIndex={0}
        role="img"
        aria-label={craftRole}
        aria-describedby={tooltipId}
        title={craftRole}
        className={`flex items-center justify-center w-9 h-9 rounded-full border backdrop-blur-md transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 ${
          isAdminTier
            ? 'bg-[#2A060B]/88 border-[#E2B761]/65 text-[#F6DFA2] shadow-[inset_0_1px_0_rgba(246,223,162,0.35),0_6px_16px_rgba(12,0,2,0.75)] focus-visible:ring-[#E2B761]'
            : 'bg-[#2A0409]/82 border-[#FFF6F7]/26 text-[#FFF6F7] shadow-[inset_0_1px_0_rgba(255,246,247,0.22),0_6px_16px_rgba(12,0,2,0.75)] focus-visible:ring-[#FF5E67]'
        }`}
      >
        <ClubRoleEmblem craftRole={craftRole} className="w-[18px] h-[18px]" strokeWidth={1.6} />
      </span>

      {/* Clean tooltip displayed on hover / keyboard focus */}
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute right-0 top-[calc(100%+8px)] z-30 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium tracking-wide opacity-0 translate-y-1 transition-all duration-150 group-hover/emblem:opacity-100 group-hover/emblem:translate-y-0 group-focus-within/emblem:opacity-100 group-focus-within/emblem:translate-y-0 shadow-[0_12px_26px_rgba(8,0,2,0.9)] ${
          isAdminTier
            ? 'bg-[#24060A]/95 border border-[#E2B761]/55 text-[#F6DFA2]'
            : 'bg-[#240308]/95 border border-[#FFF6F7]/25 text-[#FFF6F7]'
        }`}
      >
        {craftRole}
      </span>
    </div>
  );
}
