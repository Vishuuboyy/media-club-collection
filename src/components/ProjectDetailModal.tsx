import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, FolderLock, Lock, X } from 'lucide-react';
import type { ProjectItem } from '../types.ts';
import { getYouTubeEmbedUrl } from '../lib/validation.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { MediaImage } from './MediaImage.tsx';
import { CreatorAvatar } from './CreatorAvatar.tsx';

interface ProjectDetailContentProps {
  project: ProjectItem;
  onClose?: () => void;
  isModal?: boolean;
}

export function ProjectDetailContent({
  project,
  onClose,
  isModal = false,
}: ProjectDetailContentProps) {
  const { isClubMember } = useAuth();
  const embedUrl = project.mediaType === 'youtube' ? getYouTubeEmbedUrl(project.mediaUrl) : null;
  const downloadHref =
    project.mediaType === 'image' ? project.mediaUrl : project.thumbnailUrl || project.mediaUrl;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-[#DFB4BA]">
            <span className="text-[#FF6B73] font-semibold">{project.category}</span>
            {project.eventName && project.eventSlug && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  to={`/events/${project.eventSlug}`}
                  onClick={onClose}
                  className="text-[#FFF6F7] hover:text-[#FF6B73] transition-colors"
                >
                  {project.eventName}
                </Link>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.academicYear}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.projectDate}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
            {project.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isModal && (
            <Link
              to={`/works/${project.id}`}
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#FFF6F7] glass-cta-frost rounded-xl whitespace-nowrap"
            >
              Open Full Plate
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl glass-cta-frost text-[#FFF6F7]/90 hover:text-white cursor-pointer"
              aria-label="Close project detail"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="w-full rounded-2xl overflow-hidden border border-[#FFF6F7]/16 bg-[#130104] shadow-[0_24px_54px_-16px_rgba(8,0,2,0.9)]">
        {project.mediaType === 'youtube' && embedUrl ? (
          <div className="aspect-video w-full">
            <iframe
              src={embedUrl}
              title={project.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="max-h-[68vh] w-full flex items-center justify-center bg-[#130104]">
            <MediaImage
              src={project.mediaUrl}
              alt={project.title}
              fallbackTitle={project.title}
              className="w-full max-h-[68vh] object-contain"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-white mb-2">
              Curatorial Notes
            </h3>
            <p className="text-[#F0C8CE] leading-relaxed text-[15px]">{project.description}</p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-[#FFF6F7]/14 text-xs">
            <div>
              <dt className="text-[#DFB4BA]">Edition</dt>
              <dd className="text-white font-mono tabular-nums mt-1">{project.academicYear}</dd>
            </div>
            <div>
              <dt className="text-[#DFB4BA]">Date</dt>
              <dd className="text-white font-mono tabular-nums mt-1">{project.projectDate}</dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-[#DFB4BA]">Format</dt>
              <dd className="text-white mt-1">
                {project.mediaType === 'youtube' ? 'Cinema Video Embed' : 'High-Res Still / Print'}
              </dd>
            </div>
          </dl>

          {project.toolsUsed.length > 0 && (
            <div className="pt-5 border-t border-[#FFF6F7]/14">
              <h3 className="font-display text-sm font-semibold text-white mb-2">
                Software & Tools
              </h3>
              <p className="text-sm text-[#DFB4BA] leading-relaxed">
                {project.toolsUsed.join(' · ')}
              </p>
            </div>
          )}

          <div className="pt-5 border-t border-[#FFF6F7]/14 flex flex-wrap items-center gap-3">
            {project.mediaType === 'image' ? (
              <a
                href={downloadHref}
                download={`${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download Preview</span>
              </a>
            ) : (
              <a
                href={project.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-lg transition-colors whitespace-nowrap"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Watch on YouTube</span>
              </a>
            )}

            {isClubMember && project.rawDriveUrl ? (
              <a
                href={project.rawDriveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-cta-crimson inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-sm font-semibold whitespace-nowrap"
              >
                <FolderLock className="w-4 h-4" />
                <span>Open Raw Source Files (Google Drive)</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            ) : project.hasRawDriveLink ? (
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#FFF6F7]/14 bg-[#260308]/60 text-xs text-[#DFB4BA]">
                <Lock className="w-3.5 h-3.5 text-[#FF6B73] shrink-0" />
                <span>Raw Google Drive source files unlock for verified Media Club Members.</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Creator Credits ({project.credits.length})
          </h3>

          <div className="divide-y divide-[#FFF6F7]/10 border border-[#FFF6F7]/14 rounded-2xl bg-[#220307]/75 backdrop-blur-md overflow-hidden shadow-[0_18px_36px_-14px_rgba(8,0,2,0.8)]">
            {project.credits.length === 0 ? (
              <p className="p-4 text-sm text-[#DFB4BA]">No creator credits listed yet.</p>
            ) : (
              project.credits.map((credit) => (
                <Link
                  key={credit.id}
                  to={`/team/${credit.user.id}`}
                  onClick={onClose}
                  className="flex items-center gap-3.5 p-3.5 hover:bg-[#FFF6F7]/[0.08] transition-colors group"
                >
                  <CreatorAvatar
                    name={credit.user.name}
                    avatarUrl={credit.user.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#FFF6F7] group-hover:text-white transition-colors truncate">
                      {credit.user.name}
                    </p>
                    <p className="text-xs text-[#DFB4BA] truncate mt-0.5">
                      <span className="text-[#FF6B73]">{credit.contributionRole}</span>
                      {' · '}
                      {credit.user.branch}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#DFB4BA] group-hover:text-white shrink-0 transition-colors" />
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ProjectDetailModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectDetailModal({ project, onClose }: ProjectDetailModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#140103]/80 backdrop-blur-lg"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto studio-surface glass-card-3d rounded-3xl p-6 sm:p-8">
        <ProjectDetailContent project={project} onClose={onClose} isModal />
      </div>
    </div>
  );
}
