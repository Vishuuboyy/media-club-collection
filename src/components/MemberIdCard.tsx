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
import type { UserProfile } from '../types.ts';

interface MemberIdCardProps {
  creator: UserProfile;
  index: number;
  showHanger?: boolean;
  staggerTilt?: boolean;
  canEdit?: boolean;
  onEdit?: (creator: UserProfile) => void;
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
  if (parts.length === 0) return 'FM';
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

  const badgeNumber = String(index + 1).padStart(2, '0');
  const tilt = staggerTilt ? TILT_ANGLES[index % TILT_ANGLES.length] : 0;
  const hangerLength = staggerTilt ? HANGER_LENGTHS[index % HANGER_LENGTHS.length] : 28;

  const statusTag = creator.isPrimaryManager
    ? 'MEDIA CLUB · ADMIN'
    : creator.memberTier === 'website_manager'
      ? 'MEDIA CLUB · WEB'
      : creator.memberTier === 'admin_panel'
        ? 'MEDIA CLUB · COORD'
        : creator.memberTier === 'club_member'
          ? 'MEDIA CLUB · CREW'
          : 'MEDIA CLUB · VIEWER';

  const socialLinks = [
    creator.instagramUrl
      ? {
          id: 'instagram',
          label: 'Instagram',
          handle: formatHandle(creator.instagramUrl, 'Instagram'),
          url: creator.instagramUrl,
          icon: Instagram,
        }
      : null,
    creator.linkedinUrl
      ? {
          id: 'linkedin',
          label: 'LinkedIn',
          handle: formatHandle(creator.linkedinUrl, 'LinkedIn'),
          url: creator.linkedinUrl,
          icon: Linkedin,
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
    creator.portfolioUrl
      ? {
          id: 'portfolio',
          label: 'Portfolio',
          handle: formatHandle(creator.portfolioUrl, 'Portfolio'),
          url: creator.portfolioUrl,
          icon: Globe,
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
          <div className="w-2.5 h-2.5 rounded-full bg-[#FFF6F7]/40 border border-[#FFF6F7]/55 shadow-sm" />
          <div
            className="w-[1.5px] bg-gradient-to-b from-[#FFF6F7]/50 via-[#FFF6F7]/28 to-[#FF4B55]/75"
            style={{ height: `${hangerLength}px` }}
          />
          <div className="w-7 h-3.5 rounded-t-md border border-[#FFF6F7]/30 bg-gradient-to-b from-[#5C0D18] to-[#260308] flex items-center justify-center -mb-1.5 z-20 shadow-[0_6px_14px_rgba(12,0,2,0.8)]">
            <div className="w-3 h-1 rounded-full bg-[#160205] border border-[#FFF6F7]/25" />
          </div>
        </div>
      )}

      {/* 3D Rotating ID Badge — Fixed 3:4 Aspect Ratio */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${creator.name}, ${creator.clubTitle}. ${
          flipped ? 'Showing credentials and socials. Click to view photo.' : 'Click to flip ID card for College ID and social accounts.'
        }`}
        onClick={handleToggleFlip}
        onKeyDown={handleKeyDown}
        style={{
          transform: flipped ? 'rotate(0deg)' : `rotate(${tilt}deg)`,
        }}
        className="group id-card-perspective w-full aspect-[3/4] cursor-pointer transition-transform duration-300 ease-out hover:!rotate-0 hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4B55] rounded-[22px]"
      >
        <div className={`id-card-inner relative w-full h-full ${flipped ? 'is-flipped' : ''}`}>
          {/* FRONT PANEL: Full-Bleed Exact 3:4 Portrait + Name + Role */}
          <div className="id-card-face id-card-shimmer glass-card-3d absolute inset-0 rounded-[22px] overflow-hidden bg-[#220308] border border-[#FFF6F7]/24 group-hover:border-[#FF5E67]/70 transition-colors">
            {/* Full-Bleed 3:4 Portrait Layer */}
            <div className="absolute inset-0 bg-[#1B0205]">
              {creator.avatarUrl && !imgFailed ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#520813] via-[#2B0409] to-[#160104] flex flex-col items-center justify-center gap-2 pb-16">
                  <span className="font-display text-6xl font-bold text-[#FFF6F7]/90 tracking-tight drop-shadow-[0_8px_18px_rgba(10,0,2,0.75)]">
                    {getInitials(creator.name)}
                  </span>
                  <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#FF6B73]">
                    MEDIA CLUB · 3:4
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#240308]/85 via-[#240308]/35 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#1E0206] via-[#260309]/85 to-transparent pointer-events-none" />
            </div>

            {/* Foreground Pass Chrome */}
            <div className="relative z-10 h-full p-4 flex flex-col justify-between">
              <div>
                {/* Slot Punch */}
                <div
                  className="w-10 h-1.5 rounded-full bg-[#160104]/90 border border-[#FFF6F7]/30 mx-auto mb-2.5 shrink-0 shadow-inner"
                  aria-hidden="true"
                />

                {/* Header Row */}
                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.16em] uppercase">
                  <span className="px-2 py-0.5 rounded-md bg-[#2A0409]/70 backdrop-blur-md border border-[#FFF6F7]/20 text-[#FFF6F7]">
                    {statusTag}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#2A0409]/70 backdrop-blur-md border border-[#FFF6F7]/15 text-[#FFF6F7]/90 tabular-nums">
                    #{badgeNumber}
                  </span>
                </div>
              </div>

              <div>
                {creator.collegeId && (
                  <span className="inline-block mb-2 px-2 py-0.5 rounded-md bg-[#2A0409]/80 backdrop-blur-md border border-[#FFF6F7]/22 text-[10px] font-mono tracking-wider text-[#FFF6F7]">
                    {creator.collegeId}
                  </span>
                )}

                {/* Identity & Role */}
                <div className="space-y-0.5">
                  <h3 className="font-display text-xl font-bold text-white leading-tight truncate drop-shadow-[0_4px_12px_rgba(10,0,2,0.85)]">
                    {creator.name}
                  </h3>
                  <p className="text-xs font-medium text-[#FF6B73] truncate">{creator.clubTitle}</p>
                </div>

                {/* Front Footer */}
                <div className="mt-2.5 pt-2.5 border-t border-[#FFF6F7]/18 flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-[0.16em] uppercase text-[#F0C8CE] group-hover:text-white transition-colors">
                    Flip for ID &amp; Socials
                  </span>
                  <span className="w-7 h-7 rounded-full glass-cta-crimson text-white flex items-center justify-center shrink-0">
                    <RotateCw className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* BACK PANEL: College ID + Bio + Social Accounts + Portfolio Link + Pass QR */}
          <div className="id-card-face id-card-back glass-card-3d absolute inset-0 rounded-[22px] overflow-hidden border border-[#FF5E67]/50 p-3.5 sm:p-4 flex flex-col justify-between">
            {/* Slot Punch */}
            <div
              className="w-10 h-1.5 rounded-full bg-[#190205] border border-[#FFF6F7]/20 mx-auto mb-1.5 shrink-0 shadow-inner"
              aria-hidden="true"
            />

            {/* Back Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FFF6F7]/14">
              <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF6B73]">
                CREDENTIAL / {badgeNumber}
              </span>
              <div className="flex items-center gap-1.5">
                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(creator);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#FFF6F7]/18 bg-[#240308]/75 hover:border-[#FF5E67]/70 text-[10px] font-mono text-[#FFF6F7] cursor-pointer"
                    aria-label={`Edit ${creator.name} ID card`}
                  >
                    <Edit3 className="w-3 h-3 text-[#FF6B73]" />
                    <span>Edit</span>
                  </button>
                )}
                <span className="w-6 h-6 rounded-full border border-[#FFF6F7]/18 bg-[#240308]/75 text-[#FFF6F7]/85 flex items-center justify-center">
                  <RotateCcw className="w-3 h-3" />
                </span>
              </div>
            </div>

            {/* Mini Profile + College ID */}
            <div className="space-y-2 my-2 flex-1 min-h-0 flex flex-col justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 aspect-[3/4] rounded-lg overflow-hidden border border-[#FFF6F7]/20 bg-[#1F0206] shrink-0 flex items-center justify-center">
                  {creator.avatarUrl && !imgFailed ? (
                    <img
                      src={creator.avatarUrl}
                      alt={creator.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-display text-xs font-bold text-[#FFF6F7]/85">
                      {getInitials(creator.name)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-white leading-tight truncate">
                    {creator.name}
                  </p>
                  <p className="text-[11px] text-[#FF6B73] font-medium truncate">
                    {creator.clubTitle}
                  </p>
                </div>
              </div>

              {/* College ID & Department Grid */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#1D0206]/75 backdrop-blur-md border border-[#FFF6F7]/14 p-2 shadow-inner">
                <div className="min-w-0">
                  <p className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#DFB4BA]">
                    College ID
                  </p>
                  <p className="text-xs font-mono font-semibold text-white truncate mt-0.5">
                    {creator.collegeId || 'Pending ID'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#DFB4BA]">
                    Class &amp; Dept
                  </p>
                  <p className="text-[11px] text-[#FFF6F7]/90 truncate mt-0.5">
                    {creator.graduationYear} · {creator.branch}
                  </p>
                </div>
              </div>

              {creator.bio && (
                <p className="text-[11px] text-[#F0C8CE] leading-snug line-clamp-2">
                  {creator.bio}
                </p>
              )}

              {/* Social Media Accounts for Portfolio */}
              <div className="space-y-1.5">
                <p className="text-[9px] font-mono tracking-[0.16em] uppercase text-[#DFB4BA]">
                  Socials &amp; Portfolio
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
                  <p className="text-[11px] text-[#DFB4BA] italic">
                    No social links added yet.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Strip: Full Portfolio Link + Press Pass QR */}
            <div className="pt-2.5 border-t border-[#FFF6F7]/16 flex items-end justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-[10px] font-mono tabular-nums text-[#DFB4BA] uppercase">
                  {creator.projectCount ?? 0}{' '}
                  {creator.projectCount === 1 ? 'Credited Work' : 'Credited Works'}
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
              <PressPassQr seed={`${creator.id}-${creator.collegeId ?? creator.email}`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
