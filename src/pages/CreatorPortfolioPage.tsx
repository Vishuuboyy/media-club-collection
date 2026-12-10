import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Edit3,
  Github,
  Globe,
  Instagram,
  Linkedin,
} from 'lucide-react';
import { fetchCreatorPortfolio } from '../lib/api.ts';
import type { ProjectItem, UserProfile } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { MemberIdCard } from '../components/MemberIdCard.tsx';
import { ProjectCard } from '../components/ProjectCard.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';
import { EditIdCardModal } from '../components/EditIdCardModal.tsx';

export function CreatorPortfolioPage() {
  const { id } = useParams<{ id: string }>();
  const { profile, isAdmin, refreshProfile } = useAuth();
  const [creator, setCreator] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [editingOpen, setEditingOpen] = useState(false);

  useEffect(() => {
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      setError('Invalid creator profile.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchCreatorPortfolio(userId)
      .then((data) => {
        if (!active) return;
        setCreator(data.creator);
        setProjects(data.projects);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load creator portfolio.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const canEditThisCard = Boolean(
    creator && (isAdmin || (profile && profile.id === creator.id)),
  );

  const socialButtons = creator
    ? ([
        creator.instagramUrl
          ? { label: 'Instagram', url: creator.instagramUrl, icon: Instagram }
          : null,
        creator.linkedinUrl
          ? { label: 'LinkedIn', url: creator.linkedinUrl, icon: Linkedin }
          : null,
        creator.githubUrl ? { label: 'GitHub', url: creator.githubUrl, icon: Github } : null,
        creator.portfolioUrl
          ? { label: 'External Portfolio', url: creator.portfolioUrl, icon: Globe }
          : null,
      ].filter(Boolean) as Array<{ label: string; url: string; icon: typeof Globe }>)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <Link
        to="/team"
        className="inline-flex items-center gap-2 text-sm text-[#DFB4BA] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Creators Directory</span>
      </Link>

      {loading ? (
        <div className="h-64 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
      ) : error || !creator ? (
        <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-3">
          <p className="font-display text-2xl font-semibold text-white">Creator not found</p>
          <p className="text-sm text-[#DFB4BA]">{error}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-14">
            <div className="lg:col-span-4 flex justify-center">
              <MemberIdCard
                creator={{ ...creator, projectCount: projects.length }}
                index={Math.max(0, creator.id - 1)}
                showHanger={false}
                staggerTilt={false}
                canEdit={canEditThisCard}
                onEdit={() => setEditingOpen(true)}
              />
            </div>

            <div className="lg:col-span-8 studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium">
                    <span className="text-[#FF6B73]">{creator.clubTitle}</span>
                    {' · '}
                    <span className="text-[#DFB4BA]">
                      {creator.isPrimaryManager
                        ? 'Primary Social Media Manager'
                        : creator.role === 'admin'
                          ? 'Club Admin'
                          : creator.isClubMember
                            ? 'Verified Media Club Member'
                            : 'Campus Contributor'}
                    </span>
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight">
                    {creator.name}
                  </h1>
                </div>

                {canEditThisCard && (
                  <button
                    type="button"
                    onClick={() => setEditingOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-xs font-semibold shadow-lg transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit ID Card</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#220307]/75 border border-[#FFF6F7]/14 p-3.5 shadow-inner">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#DFB4BA]">
                    College ID
                  </p>
                  <p className="text-sm font-mono font-semibold text-white mt-1">
                    {creator.collegeId || 'Not Set'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#220307]/75 border border-[#FFF6F7]/14 p-3.5 shadow-inner">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#DFB4BA]">
                    Department &amp; Class
                  </p>
                  <p className="text-sm text-[#FFF6F7] mt-1 truncate">
                    {creator.branch} · {creator.graduationYear}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#220307]/75 border border-[#FFF6F7]/14 p-3.5 col-span-2 sm:col-span-1 shadow-inner">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#DFB4BA]">
                    Archive Credits
                  </p>
                  <p className="text-sm font-mono tabular-nums text-[#FF6B73] font-semibold mt-1">
                    {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
                  </p>
                </div>
              </div>

              {creator.bio && (
                <p className="text-sm text-[#F0C8CE] leading-relaxed">{creator.bio}</p>
              )}

              {socialButtons.length > 0 && (
                <div className="pt-2 border-t border-[#FFF6F7]/14 space-y-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-[#DFB4BA]">
                    Socials &amp; Portfolio Accounts
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {socialButtons.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.label}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-cta-frost inline-flex items-center gap-2 px-4 py-2 rounded-full text-[#FFF6F7] hover:bg-[#E51923] hover:border-[#FF5E67] text-xs font-medium"
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{item.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Credited <span className="italic font-semibold text-[#FFE0E4]">Works</span>
            </h2>

            {projects.length === 0 ? (
              <div className="studio-surface glass-card-3d rounded-3xl p-10 text-center text-sm text-[#DFB4BA]">
                No approved projects credited to {creator.name} yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project, idx) => {
                  const myRole = project.credits.find((c) => c.userId === creator.id)?.contributionRole;
                  return (
                    <div key={project.id} className="space-y-2">
                      {myRole && (
                        <p className="text-xs text-[#DFB4BA] px-1">
                          Role: <span className="text-[#FF6B73] font-medium">{myRole}</span>
                        </p>
                      )}
                      <ProjectCard
                        project={project}
                        onSelect={setSelectedProject}
                        plateNumber={String(idx + 1).padStart(2, '0')}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <EditIdCardModal
        target={editingOpen ? creator : null}
        isAdminEdit={Boolean(isAdmin && creator && creator.id !== profile?.id)}
        onClose={() => setEditingOpen(false)}
        onSaved={(updated) => {
          setCreator((prev) => (prev ? { ...prev, ...updated } : updated));
          if (profile && updated.id === profile.id) {
            refreshProfile().catch(() => undefined);
          }
        }}
      />
    </div>
  );
}
