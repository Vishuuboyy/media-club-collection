import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Shield } from 'lucide-react';
import { fetchCreators } from '../lib/api.ts';
import {
  CLUB_CRAFT_ROLES,
  resolveClubCraftRole,
  type ClubCraftRole,
  type UserProfile,
} from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { MemberIdCardGallery } from '../components/MemberIdCardGallery.tsx';
import { EditIdCardModal } from '../components/EditIdCardModal.tsx';
import { ClubRoleEmblem } from '../components/ClubRoleEmblem.tsx';

type CraftFilter = 'all' | ClubCraftRole;

export function CreatorsPage() {
  const { profile, isAdmin, isMainAdmin, refreshProfile } = useAuth();
  const [creators, setCreators] = useState<UserProfile[]>([]);
  const [filter, setFilter] = useState<CraftFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingTarget, setEditingTarget] = useState<UserProfile | null>(null);

  useEffect(() => {
    let active = true;
    fetchCreators()
      .then((items) => {
        if (!active) return;
        setCreators(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load creator directory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCardSaved = (updated: UserProfile) => {
    setCreators((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)),
    );
    if (profile && updated.id === profile.id) {
      refreshProfile().catch(() => undefined);
    }
  };

  // Assign stable MC-01, MC-02... serial indices across the full roster (Main Admin -> Admin -> Coordinator -> Member)
  const sortedRoster = useMemo(() => {
    const rank = (u: UserProfile) => {
      if (u.isPrimaryManager) return 0;
      if (u.role === 'admin') return 1;
      if (u.role === 'coordinator') return 2;
      return 3;
    };
    return [...creators].sort((a, b) => {
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return a.id - b.id;
    });
  }, [creators]);

  const serialOffsetMap = useMemo(() => {
    const map = new Map<number, number>();
    sortedRoster.forEach((member, idx) => {
      map.set(member.id, idx);
    });
    return map;
  }, [sortedRoster]);

  const countByCraft = (craft: ClubCraftRole) =>
    sortedRoster.filter((c) => resolveClubCraftRole(c.clubTitle, c.role) === craft).length;

  const filteredCreators =
    filter === 'all'
      ? sortedRoster
      : sortedRoster.filter((c) => resolveClubCraftRole(c.clubTitle, c.role) === filter);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#FFF6F7]/14">
        <div className="space-y-2">
          <p className="text-xs font-mono tracking-[0.2em] text-[#FF6B73] uppercase">
            Backstage Crew Directory
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.05]">
            Meet the crew{' '}
            <span className="block italic font-semibold text-[#FFE0E4]">
              behind the frame.
            </span>
          </h1>
          <p className="text-sm text-[#DFB4BA] max-w-xl pt-1 leading-relaxed">
            One unified collective across seven creative disciplines. Hover any role emblem to view
            their craft, or click any hanging pass to flip for College ID, socials, and portfolio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {profile && (
            <button
              type="button"
              onClick={() => setEditingTarget(profile)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-xs font-semibold shadow-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit My Pass / Social Links</span>
            </button>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="glass-cta-crimson inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-xs font-semibold whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Manage Members</span>
            </Link>
          )}
        </div>
      </div>

      {/* Craft Discipline Filter Bar + Subtle 2-Tier Pass Key */}
      <div className="flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="Filter crew by discipline"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              filter === 'all'
                ? 'glass-cta-crimson text-white font-semibold'
                : 'text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08]'
            }`}
          >
            <span>All Crew</span>
            <span className="font-mono tabular-nums opacity-80">{sortedRoster.length}</span>
          </button>

          {CLUB_CRAFT_ROLES.map((craft) => {
            const count = countByCraft(craft.id);
            const active = filter === craft.id;
            const isAdminCraft = craft.id === 'ADMIN';
            return (
              <button
                key={craft.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(craft.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? isAdminCraft
                      ? 'bg-[#3A0C12] text-[#F6DFA2] border border-[#E2B761]/60 font-semibold shadow-md'
                      : 'glass-cta-crimson text-white font-semibold'
                    : 'text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08] border border-transparent'
                }`}
              >
                <ClubRoleEmblem
                  craftRole={craft.id}
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active && isAdminCraft ? 'text-[#F6DFA2]' : ''
                  }`}
                />
                <span>{craft.shortLabel}</span>
                <span className="font-mono tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Quiet 2-Tier Pass Key */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#DFB4BA]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-3.5 h-2.5 rounded-[3px] bg-[#260308] border border-[#E2B761]/75"
              />
              <span className="text-[#F6DFA2]">Admin Pass</span>
            </span>
            <span aria-hidden="true" className="text-[#DFB4BA]/45">
              ·
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-3.5 h-2.5 rounded-[3px] bg-[#260308] border border-[#FFF6F7]/30"
              />
              <span className="text-[#FFF6F7]/90">Club Crew Pass (All Creative Specialties)</span>
            </span>
          </div>
          <span className="font-mono tabular-nums text-[#DFB4BA]">
            Showing {filteredCreators.length} of {sortedRoster.length}
          </span>
        </div>
      </div>

      {error && (
        <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-[3/4] max-w-[300px] w-full mx-auto rounded-[22px] bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/12 animate-pulse"
            />
          ))}
        </div>
      ) : filteredCreators.length === 0 ? (
        <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-2.5">
          <p className="font-display text-2xl font-semibold text-white">
            No crew passes assigned to {filter} yet
          </p>
          <p className="text-sm text-[#DFB4BA] max-w-md mx-auto">
            {isAdmin
              ? 'Open Admin Dashboard → Manage Members to assign a member to this craft role.'
              : 'Members in this specialty will appear here once added by the club admin.'}
          </p>
        </div>
      ) : (
        <MemberIdCardGallery
          creators={filteredCreators}
          columns={4}
          currentUserId={profile?.id ?? null}
          isAdmin={isAdmin}
          isMainAdmin={isMainAdmin}
          onEditCard={(creator) => setEditingTarget(creator)}
          serialOffsetMap={serialOffsetMap}
        />
      )}

      <EditIdCardModal
        target={editingTarget}
        isAdminEdit={isAdmin}
        isMainAdmin={isMainAdmin}
        onClose={() => setEditingTarget(null)}
        onSaved={handleCardSaved}
      />
    </div>
  );
}
