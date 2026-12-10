import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { fetchEventCollection } from '../lib/api.ts';
import type { EventSummary, ProjectItem } from '../types.ts';
import { MediaImage } from '../components/MediaImage.tsx';
import { ProjectCard } from '../components/ProjectCard.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    fetchEventCollection(slug)
      .then((data) => {
        if (!active) return;
        setEvent(data.event);
        setProjects(data.projects);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load event collection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category)))];
  const visibleProjects =
    categoryFilter === 'All' ? projects : projects.filter((p) => p.category === categoryFilter);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm text-[#DFB4BA] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Events Archive</span>
      </Link>

      {loading ? (
        <div className="h-72 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
      ) : error || !event ? (
        <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-white">Event not found</p>
          <p className="text-sm text-[#DFB4BA]">{error}</p>
        </div>
      ) : (
        <>
          <div className="relative rounded-3xl overflow-hidden border border-[#FFF6F7]/18 glass-card-3d mb-10 min-h-[280px] flex items-end">
            <MediaImage
              src={event.coverImageUrl}
              alt={event.name}
              fallbackTitle={event.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206] via-[#260308]/75 to-[#1E0206]/25" />
            <div className="relative z-10 p-6 sm:p-10 max-w-3xl space-y-3">
              <div className="flex items-center gap-2.5 text-xs text-[#F2CCD1]">
                <Calendar className="w-3.5 h-3.5 text-[#FF6B73]" />
                <span className="font-mono tabular-nums">{event.academicYear}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{event.eventDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{projects.length} works</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
                {event.name}
              </h1>
              <p className="text-sm sm:text-base text-[#F0C8CE] leading-relaxed">
                {event.description}
              </p>
            </div>
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'glass-cta-crimson text-white'
                      : 'bg-[#FFF6F7]/[0.06] text-[#DFB4BA] hover:bg-[#FFF6F7]/[0.12] hover:text-white border border-[#FFF6F7]/12'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {visibleProjects.length === 0 ? (
            <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-3">
              <p className="font-display text-xl font-semibold text-white">
                No works archived for this event yet
              </p>
              <Link
                to="/submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-lg"
              >
                Submit Work for {event.name}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProjects.map((project, idx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onSelect={setSelectedProject}
                  plateNumber={String(idx + 1).padStart(2, '0')}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
