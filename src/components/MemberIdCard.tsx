import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Edit3,
  Github,
  Globe,
  Instagram,
  Linkedin,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { resolveClubCraftRole, type UserProfile } from '../types.ts';
import { ClubRoleEmblem, CraftEmblemBadge } from './ClubRoleEmblem.tsx';

interface MemberIdCardProps {
  creator: UserProfile;
  index: number;
  showHanger?: boolean;
  staggerTilt?: boolean;
  canEdit?: boolean;
  onEdit?: (creator: UserProfile) => void;
  disableNavigation?: boolean;
}

function formatHandle(url: string, fallback: string): string {
  try {
    const parsed = new URL(url);
    const cleaned = parsed.pathname.replace(/^\/+|\/+$/g, '');
    if (!cleaned) return parsed.hostname.replace(/^www\./, '');
    const segments = cleaned.split('/');
    const last = segments[segments.length - 1];
    if (parsed.hostname.includes('instagram.com')) return `@${last}`;
    if (parsed.hostname.includes('github.com')) return `@${last}`;
    if (parsed.hostname.includes('linkedin.com')) return `in/${last}`;
    return last.length > 22 ? `${last.slice(0, 20)}…` : last;
  } catch {
    return fallback;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function PressPassQr({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: Array<{ x: number; y: number }> = [];
    const size = 7;
    const isFinder = (x: number, y: number) =>
      (x < 2 && y < 2) || (x >= size - 2 && y < 2) || (x < 2 && y >= size - 2);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (isFinder(x, y)) {
          grid.push({ x, y });
          continue;
        }
        hash = Math.imul(hash ^ (x * 31 + y * 17), 16777619);
        if ((hash >>> 0) % 2 === 0) {
          grid.push({ x, y });
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <div className="flex flex-col items-center gap-1 shrink-0">
      <div className="p-1.5 rounded-lg bg-[#FFF6F7] shadow-inner">
        <svg width="42" height="42" viewBox="0 0 7 7" aria-hidden="true" className="block">
          {cells.map((cell, idx) => (
            <rect
              key={idx}
              x={cell.x}
              y={cell.y}
              width="0.92"
              height="0.92"
              rx="0.12"
              fill="#1E0206"
            />
          ))}
        </svg>
      </div>
      <span className="text-[8px] font-mono tracking-[0.18em] text-[#DFB4BA] uppercase">
        PASS ID
      </span>
    </div>
  );
}

const TILT_ANGLES = [-1.8, 1.3, -1.1, 1.6, -1.4, 1.2];
const HANGER_LENGTHS = [30, 52, 26, 48, 34, 44];

export function MemberIdCard({
  creator,
  index,
  showHanger = true,
  staggerTilt = true,
  canEdit = false,
  onEdit,
}: MemberIdCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const craftRole = resolveClubCraftRole(creator.clubTitle, creator.role);
  const isAdminTier = Boolean(creator.isPrimaryManager || creator.role === 'admin');
  const accessBadge = creator.isPrimaryManager
    ? 'MAIN ADMIN'
    : creator.role === 'admin'
      ? 'ADMIN'
      : creator.role === 'coordinator'
        ? 'COORDINATOR'
        : null;
  const displayClgId = (creator.clgId ?? creator.collegeId ?? '').trim().toUpperCase();
  const serialId = displayClgId || `MC-${String(index + 1).padStart(2, '0')}`;
  const displayName = (creator.name || 'CREW MEMBER').trim().toUpperCase();
  const displayBranchYear = (creator.branchYear || creator.branch || 'MEDIA & DESIGN')
    .trim()
    .toUpperCase();
  const displayOtherLink = creator.otherLinkUrl ?? creator.portfolioUrl ?? null;
  const tilt = staggerTilt ? TILT_ANGLES[index % TILT_ANGLES.length] : 0;
  const hangerLength = staggerTilt ? HANGER_LENGTHS[index % HANGER_LENGTHS.length] : 28;

  const socialLinks = [
    creator.linkedinUrl
      ? {
          id: 'linkedin',
          label: 'LinkedIn',
          handle: formatHandle(creator.linkedinUrl, 'LinkedIn'),
          url: creator.linkedinUrl,
          icon: Linkedin,
        }
      : null,
    creator.instagramUrl
      ? {
          id: 'instagram',
          label: 'Instagram',
          handle: formatHandle(creator.instagramUrl, 'Instagram'),
          url: creator.instagramUrl,
          icon: Instagram,
        }
      : null,
    displayOtherLink
      ? {
          id: 'other',
          label: 'Portfolio / Link',
          handle: formatHandle(displayOtherLink, 'Link'),
          url: displayOtherLink,
          icon: Globe,
        }
      : null,
    creator.githubUrl
      ? {
          id: 'github',
          label: 'GitHub',
          handle: formatHandle(creator.githubUrl, 'GitHub'),
          url: creator.githubUrl,
          icon: Github,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    handle: string;
    url: string;
    icon: typeof Globe;
  }>;

  const handleToggleFlip = () => {
    setFlipped((prev) => !prev);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggleFlip();
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-[300px] mx-auto select-none">
      {/* Overhead Lanyard String + Metallic Press Clip */}
      {showHanger && (
        <div className="flex flex-col items-center pointer-events-none" aria-hidden="true">
          <div
            className={`w-2.5 h-2.5 rounded-full border shadow-sm ${
              isAdminTier
                ? 'bg-[#E2B761]/65 border-[#F6DFA2]/80'
                : 'bg-[#FFF6F7]/40 border-[#FFF6F7]/55'
            }`}
          />
          <div
            className={`w-[1.5px] ${
              isAdminTier
                ? 'bg-gradient-to-b from-[#F6DFA2]/60 via-[#FFF6F7]/30 to-[#E2B761]/80'
                : 'bg-gradient-to-b from-[#FFF6F7]/50 via-[#FFF6F7]/28 to-[#FF4B55]/75'
            }`}
            style={{ height: `${hangerLength}px` }}
          />
          <div
            className={`w-7 h-3.5 rounded-t-md border bg-gradient-to-b from-[#5C0D18] to-[#260308] flex items-center justify-center -mb-1.5 z-20 shadow-[0_6px_14px_rgba(12,0,2,0.8)] ${
              isAdminTier ? 'border-[#E2B761]/60' : 'border-[#FFF6F7]/30'
            }`}
          >
            <div className="w-3 h-1 rounded-full bg-[#160205] border border-[#FFF6F7]/25" />
          </div>
        </div>
      )}

      {/* 3D Flipping Velvet Oxblood & Crimson ID Pass — Fixed 3:4 Aspect Ratio */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${displayName}, ${craftRole}${accessBadge ? `, ${accessBadge}` : ''}. ${
          flipped
            ? 'Showing credentials and socials. Click to view front portrait.'
            : 'Click to flip ID card for College ID, social accounts, and full portfolio.'
        }`}
        onClick={handleToggleFlip}
        onKeyDown={handleKeyDown}
        style={{
          transform: flipped ? 'rotate(0deg)' : `rotate(${tilt}deg)`,
        }}
        className="group id-card-perspective w-full aspect-[3/4] cursor-pointer transition-transform duration-300 ease-out hover:!rotate-0 hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4B55] rounded-[22px]"
      >
        <div className={`id-card-inner relative w-full h-full ${flipped ? 'is-flipped' : ''}`}>
          {/* FRONT PANEL: Full-Bleed 3:4 Portrait + CLG ID Serial + Monochrome Craft Role Emblem */}
          <div
            className={`id-card-face id-card-shimmer glass-card-3d absolute inset-0 rounded-[22px] overflow-hidden bg-[#220308] border transition-colors ${
              isAdminTier
                ? 'id-card-admin-rim group-hover:border-[#F6DFA2]/85'
                : 'border-[#FFF6F7]/24 group-hover:border-[#FF5E67]/70'
            }`}
          >
            {/* Full-Bleed 3:4 Portrait Layer */}
            <div className="absolute inset-0 bg-[#1B0205]">
              {creator.avatarUrl && !imgFailed ? (
                <img
                  src={creator.avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#520813] via-[#2B0409] to-[#160104] flex flex-col items-center justify-center gap-2 pb-16">
                  <span className="font-display text-6xl font-bold text-[#FFF6F7]/90 tracking-tight drop-shadow-[0_8px_18px_rgba(10,0,2,0.75)]">
                    {getInitials(displayName)}
                  </span>
                  <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#FF6B73]">
                    {serialId} · MEDIA CLUB
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#240308]/88 via-[#240308]/40 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#1E0206] via-[#260309]/88 to-transparent pointer-events-none" />
            </div>

            {/* Subtle Craft Emblem Watermark */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-6 bottom-12 opacity-[0.07] select-none ${
                isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FFF6F7]'
              }`}
            >
              <ClubRoleEmblem craftRole={craftRole} className="w-36 h-36" strokeWidth={1.2} />
            </div>

            {/* Foreground Pass Chrome */}
            <div className="relative z-10 h-full p-4 flex flex-col justify-between">
              <div>
                {/* Lanyard Slot Punch */}
                <div
                  className={`w-10 h-1.5 rounded-full bg-[#160104]/90 mx-auto mb-2.5 shrink-0 shadow-inner ${
                    isAdminTier ? 'border border-[#E2B761]/55' : 'border border-[#FFF6F7]/30'
                  }`}
                  aria-hidden="true"
                />

                {/* Top Header Row: CLG ID Serial Left · Role Craft Emblem Badge Right */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#2A0409]/80 backdrop-blur-md border text-[10px] font-mono tabular-nums tracking-[0.18em] uppercase ${
                        isAdminTier
                          ? 'border-[#E2B761]/50 text-[#F6DFA2]'
                          : 'border-[#FFF6F7]/22 text-[#FFF6F7]'
                      }`}
                    >
                      {serialId}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#2A0409]/72 backdrop-blur-md border border-[#FFF6F7]/15 text-[9px] font-mono tracking-[0.14em] uppercase text-[#F0C8CE] w-fit">
                      {displayBranchYear}
                    </span>
                    {accessBadge && (
                      <span
                        className={`px-2 py-0.5 rounded-md backdrop-blur-md border text-[9px] font-mono font-semibold tracking-[0.16em] uppercase w-fit ${
                          isAdminTier
                            ? 'bg-[#3A0C12]/88 border-[#E2B761]/65 text-[#F6DFA2]'
                            : 'bg-[#450912]/85 border-[#FF5E67]/55 text-[#FFE0E4]'
                        }`}
                      >
                        {accessBadge}
                      </span>
                    )}
                  </div>

                  {/* Crisp Monochrome Craft Logo Emblem with Hover Tooltip */}
                  <div onClick={(e) => e.stopPropagation()}>
                    <CraftEmblemBadge craftRole={craftRole} isAdminTier={isAdminTier} />
                  </div>
                </div>
              </div>

              <div>
                {/* Member Identity + Subtle Craft Emblem Mark (ALL UPPERCASE) */}
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold text-white leading-tight uppercase tracking-wide line-clamp-2 drop-shadow-[0_4px_12px_rgba(10,0,2,0.85)]">
                    {displayName}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono tracking-wider uppercase min-w-0">
                    <ClubRoleEmblem
                      craftRole={craftRole}
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FF6B73]'
                      }`}
                      strokeWidth={1.7}
                    />
                    <span
                      className={`truncate ${
                        isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FF6B73]'
                      }`}
                    >
                      {craftRole}
                    </span>
                  </div>
                </div>

                {/* Front Footer: Social Icon Buttons (when filled) + Flip Trigger */}
                <div className="mt-2.5 pt-2.5 border-t border-[#FFF6F7]/18 flex items-center justify-between gap-2">
                  {socialLinks.length > 0 ? (
                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {socialLinks.slice(0, 3).map((social) => {
                        const Icon = social.icon;
                        return (
                          <a
                            key={social.id}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${social.label}: ${social.handle}`}
                            aria-label={`${displayName} ${social.label}`}
                            className="w-7 h-7 rounded-full bg-[#FFF6F7]/[0.1] hover:bg-[#E51923] border border-[#FFF6F7]/22 hover:border-[#FF5E67] text-[#FFF6F7] flex items-center justify-center transition-colors"
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono tracking-[0.16em] uppercase text-[#F0C8CE] group-hover:text-white transition-colors">
                      FLIP FOR DETAILS
                    </span>
                  )}
                  <span className="w-7 h-7 rounded-full glass-cta-crimson text-white flex items-center justify-center shrink-0">
                    <RotateCw className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* BACK PANEL: CLG ID + BRANCH & YEAR + Role Emblem + Bio + Social Accounts + Portfolio Link + Pass QR */}
          <div
            className={`id-card-face id-card-back glass-card-3d absolute inset-0 rounded-[22px] overflow-hidden border p-3.5 sm:p-4 flex flex-col justify-between ${
              isAdminTier ? 'border-[#E2B761]/60' : 'border-[#FF5E67]/50'
            }`}
          >
            {/* Craft Emblem Watermark on Back Face */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-8 top-1/2 -translate-y-1/2 opacity-[0.06] select-none ${
                isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FFF6F7]'
              }`}
            >
              <ClubRoleEmblem craftRole={craftRole} className="w-44 h-44" strokeWidth={1.15} />
            </div>

            {/* Slot Punch */}
            <div
              className={`relative z-10 w-10 h-1.5 rounded-full bg-[#190205] mx-auto mb-1.5 shrink-0 shadow-inner ${
                isAdminTier ? 'border border-[#E2B761]/45' : 'border border-[#FFF6F7]/20'
              }`}
              aria-hidden="true"
            />

            {/* Back Header */}
            <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-[#FFF6F7]/14">
              <span
                className={`text-[10px] font-mono tabular-nums tracking-[0.18em] uppercase ${
                  isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FF6B73]'
                }`}
              >
                {serialId} · CREW PASS
              </span>
              <div className="flex items-center gap-1.5">
                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(creator);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#FFF6F7]/18 bg-[#240308]/75 hover:border-[#FF5E67]/70 text-[10px] font-mono uppercase text-[#FFF6F7] cursor-pointer"
                    aria-label={`Edit ${displayName} crew pass`}
                  >
                    <Edit3 className="w-3 h-3 text-[#FF6B73]" />
                    <span>EDIT</span>
                  </button>
                )}
                <span className="w-6 h-6 rounded-full border border-[#FFF6F7]/18 bg-[#240308]/75 text-[#FFF6F7]/85 flex items-center justify-center">
                  <RotateCcw className="w-3 h-3" />
                </span>
              </div>
            </div>

            {/* Mini Profile + Role Craft Seal + CLG ID & Branch/Year */}
            <div className="relative z-10 space-y-2 my-2 flex-1 min-h-0 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 aspect-[3/4] rounded-lg overflow-hidden border border-[#FFF6F7]/20 bg-[#1F0206] shrink-0 flex items-center justify-center">
                    {creator.avatarUrl && !imgFailed ? (
                      <img
                        src={creator.avatarUrl}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-display text-xs font-bold text-[#FFF6F7]/85">
                        {getInitials(displayName)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white leading-tight uppercase truncate">
                      {displayName}
                    </p>
                    <p
                      className={`text-[10px] font-mono tracking-wider uppercase truncate mt-0.5 ${
                        isAdminTier ? 'text-[#F6DFA2]' : 'text-[#FF6B73]'
                      }`}
                    >
                      {craftRole}
                    </p>
                    {accessBadge && (
                      <p
                        className={`text-[9px] font-mono tracking-[0.16em] uppercase mt-0.5 ${
                          isAdminTier ? 'text-[#F6DFA2]/85' : 'text-[#FFE0E4]/90'
                        }`}
                      >
                        {accessBadge}
                      </p>
                    )}
                  </div>
                </div>

                {/* Matching Craft Emblem on Back Face */}
                <span
                  title={craftRole}
                  className={`flex items-center justify-center w-8 h-8 rounded-full border shrink-0 ${
                    isAdminTier
                      ? 'bg-[#2A060B]/85 border-[#E2B761]/55 text-[#F6DFA2]'
                      : 'bg-[#240308]/80 border-[#FFF6F7]/20 text-[#FFF6F7]'
                  }`}
                >
                  <ClubRoleEmblem craftRole={craftRole} className="w-4 h-4" />
                </span>
              </div>

              {/* CLG ID & BRANCH / YEAR Grid */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#1D0206]/75 backdrop-blur-md border border-[#FFF6F7]/14 p-2 shadow-inner">
                <div className="min-w-0">
                  <p className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#DFB4BA]">
                    CLG ID
                  </p>
                  <p className="text-xs font-mono font-semibold text-white uppercase truncate mt-0.5">
                    {displayClgId || 'PENDING'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#DFB4BA]">
                    BRANCH &amp; YEAR
                  </p>
                  <p className="text-[11px] font-mono text-[#FFF6F7]/95 uppercase truncate mt-0.5">
                    {displayBranchYear}
                  </p>
                </div>
              </div>

              {creator.bio && (
                <p className="text-[11px] text-[#F0C8CE] leading-snug line-clamp-2">
                  {creator.bio}
                </p>
              )}

              {/* Social Media Accounts */}
              <div className="space-y-1.5">
                <p className="text-[9px] font-mono tracking-[0.16em] uppercase text-[#DFB4BA]">
                  SOCIAL LINKS
                </p>
                {socialLinks.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {socialLinks.slice(0, 4).map((social) => {
                      const Icon = social.icon;
                      return (
                        <a
                          key={social.id}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#FFF6F7]/[0.08] hover:bg-[#E51923] border border-[#FFF6F7]/15 hover:border-[#FF5E67] text-[11px] text-[#FFF6F7] transition-colors min-w-0"
                          title={`${social.label}: ${social.handle}`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{social.handle}</span>
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#DFB4BA] italic">No social links added yet.</p>
                )}
              </div>
            </div>

            {/* Bottom Strip: Full Portfolio Link + Press Pass QR */}
            <div className="relative z-10 pt-2.5 border-t border-[#FFF6F7]/16 flex items-end justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-[10px] font-mono tabular-nums text-[#DFB4BA] uppercase">
                  {creator.projectCount ?? 0}{' '}
                  {creator.projectCount === 1 ? 'APPROVED WORK' : 'APPROVED WORKS'}
                </p>
                <Link
                  to={`/team/${creator.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#FFE6E9] text-[#280308] text-xs font-semibold shadow-md transition-colors whitespace-nowrap"
                >
                  <span>Full Portfolio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <PressPassQr seed={`${serialId}-${creator.id}-${displayClgId || creator.email}`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
