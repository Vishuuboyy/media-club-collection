import type { UserProfile } from '../types.ts';
import { MemberIdCard } from './MemberIdCard.tsx';

interface MemberIdCardGalleryProps {
  creators: UserProfile[];
  columns?: 3 | 4;
  currentUserId?: number | null;
  isAdmin?: boolean;
  onEditCard?: (creator: UserProfile) => void;
}

export function MemberIdCardGallery({
  creators,
  columns = 4,
  currentUserId = null,
  isAdmin = false,
  onEditCard,
}: MemberIdCardGalleryProps) {
  const gridCols =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

  return (
    <div className="relative pt-2">
      {/* Overhead Catenary Suspension Wire (visible on sm+ layouts) */}
      <div
        className="hidden sm:block absolute inset-x-0 top-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1200 44"
          preserveAspectRatio="none"
          className="w-full h-11 block"
        >
          <path
            d="M 16 10 Q 600 36 1184 10"
            fill="none"
            stroke="rgba(255, 224, 228, 0.28)"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="10" r="3" fill="#FF545E" />
          <circle cx="1184" cy="10" r="3" fill="#FF545E" />
        </svg>
      </div>

      {/* Hanging ID Cards Grid */}
      <div className={`relative z-10 grid ${gridCols} gap-x-6 gap-y-12 items-start`}>
        {creators.map((creator, idx) => (
          <MemberIdCard
            key={creator.id}
            creator={creator}
            index={idx}
            showHanger
            staggerTilt
            canEdit={Boolean(onEditCard && (isAdmin || currentUserId === creator.id))}
            onEdit={onEditCard}
          />
        ))}
      </div>

      {/* Editorial Footer Hint Strip */}
      <div className="mt-12 pt-4 border-t border-[#FFF6F7]/14 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono tracking-[0.18em] uppercase text-[#DFB4BA]">
        <span>MEDIA CLUB Collection · Official Crew Passes</span>
        <span className="text-[#FFF6F7]/80">Hover to Shimmer · Click or Tap Any Card to Flip</span>
      </div>
    </div>
  );
}
