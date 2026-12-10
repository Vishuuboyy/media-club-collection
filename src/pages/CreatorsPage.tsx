import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Edit3, Shield, Users, Eye } from 'lucide-react';
import { fetchCreators } from '../lib/api.ts';
import type { MemberTier, UserProfile } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { MemberIdCardGallery } from '../components/MemberIdCardGallery.tsx';
import { EditIdCardModal } from '../components/EditIdCardModal.tsx';

type TierFilter = 'all' | MemberTier;

const SECTION_CONFIG: Array<{
  id: MemberTier;
  code: string;
  title: string;
  italicWord: string;
  subtitle: string;
  columns: 3 | 4;
  icon: typeof Shield;
  accent?: boolean;
}> = [
  {
    id: 'admin_panel',
    code: '01 · Core Leadership',
    title: 'Admin Panel &',
    italicWord: 'Coordinators',
    subtitle:
      'The 3-member leadership panel: Admin & Social Media Manager alongside the Male and Female Club Coordinators.',
    columns: 3,
    icon: Shield,
  },
  {
    id: 'club_member',
    code: '02 · Verified Studio Crew',
    title: 'Club',
    italicWord: 'Members',
    subtitle:
      'Active MEDIA CLUB creators across cinematography, photography, motion graphics, editing, and visual design.',
    columns: 4,
    icon: Users,
  },
  {
    id: 'general_viewer',
    code: '03 · Campus Community',
    title: 'General',
    italicWord: 'Viewers',
    subtitle:
      'Students and campus contributors exploring the public archive and submitting creative works for review.',
    columns: 4,
    icon: Eye,
  },
  {
    id: 'website_manager',
    code: 'Bonus · Platform Engineering',
    title: 'Website',
    italicWord: 'Manager',
    subtitle:
      'Dedicated digital platform steward maintaining the MEDIA CLUB Collection showcase, database, and deployments.',
    columns: 3,
    icon: Code2,
    accent: true,
  },
];

export function CreatorsPage() {
  const { profile, isAdmin, refreshProfile } = useAuth();
  const [creators, setCreators] = useState<UserProfile[]>([]);
  const [filter, setFilter] = useState<TierFilter>('all');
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

  const countByTier = (tier: MemberTier) =>
    creators.filter((c) => c.memberTier === tier).length;

  const sectionsToRender =
    filter === 'all'
      ? SECTION_CONFIG
      : SECTION_CONFIG.filter((section) => section.id === filter);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 mb-12 border-b border-[#FFF6F7]/14">
        <div className="space-y-2">
          <p className="text-xs font-mono tracking-[0.2em] text-[#FF6B73] uppercase">
            Our Collective · Segregated Roster
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.05]">
            Meet the crew{' '}
            <span className="block italic font-semibold text-[#FFE0E4]">
              behind the frame.
            </span>
          </h1>
          <p className="text-sm text-[#DFB4BA] max-w-xl pt-1">
            Organized into Admin Panel &amp; Coordinators, Club Members, General Viewers, and our
            Website Manager. Click or tap any hanging pass to flip for College ID and socials.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {profile && (
              <button
                type="button"
                onClick={() => setEditingTarget(profile)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-xs font-semibold shadow-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit My ID Card</span>
              </button>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="glass-cta-crimson inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-xs font-semibold whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Manage Roster</span>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface">
            {(
              [
                { id: 'all', label: `All (${creators.length})` },
                { id: 'admin_panel', label: `Admin & Coordinators (${countByTier('admin_panel')})` },
                { id: 'club_member', label: `Club Members (${countByTier('club_member')})` },
                { id: 'general_viewer', label: `General Viewers (${countByTier('general_viewer')})` },
                { id: 'website_manager', label: `Website Manager (${countByTier('website_manager')})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'glass-cta-crimson text-white'
                    : 'text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82] mb-8">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="aspect-[3/4] max-w-[300px] w-full mx-auto rounded-[22px] bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/12 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-20">
          {sectionsToRender.map((section) => {
            const members = creators.filter((c) => c.memberTier === section.id);
            const Icon = section.icon;
            return (
              <section
                key={section.id}
                className={`space-y-8 ${
                  section.accent
                    ? 'studio-surface glass-card-3d rounded-3xl border-[#FF5E67]/35 p-6 sm:p-10'
                    : ''
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#FFF6F7]/14">
                  <div className="space-y-1.5">
                    <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#FF6B73] uppercase">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{section.code}</span>
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                      {section.title}{' '}
                      <span className="italic font-semibold text-[#FFE0E4]">
                        {section.italicWord}
                      </span>
                    </h2>
                    <p className="text-sm text-[#DFB4BA] max-w-2xl">{section.subtitle}</p>
                  </div>
                  <p className="text-xs font-mono tabular-nums tracking-wider uppercase text-[#F0C8CE] shrink-0">
                    {members.length} {members.length === 1 ? 'Member' : 'Members'}
                  </p>
                </div>

                {members.length === 0 ? (
                  <div className="studio-surface glass-card-3d rounded-3xl p-10 text-center space-y-2">
                    <p className="font-display text-xl font-semibold text-white">
                      No members assigned here yet
                    </p>
                    <p className="text-xs text-[#DFB4BA]">
                      {isAdmin
                        ? 'Open Admin Panel → Members to add or assign someone to this category.'
                        : 'Members in this category will appear here once assigned by the club admin.'}
                    </p>
                  </div>
                ) : (
                  <MemberIdCardGallery
                    creators={members}
                    columns={section.columns}
                    currentUserId={profile?.id ?? null}
                    isAdmin={isAdmin}
                    onEditCard={(creator) => setEditingTarget(creator)}
                  />
                )}
              </section>
            );
          })}
        </div>
      )}

      <EditIdCardModal
        target={editingTarget}
        isAdminEdit={Boolean(isAdmin && editingTarget && editingTarget.id !== profile?.id)}
        onClose={() => setEditingTarget(null)}
        onSaved={handleCardSaved}
      />
    </div>
  );
}
