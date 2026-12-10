import { useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { fetchEvents, fetchProjects } from '../lib/api.ts';
import { ACADEMIC_YEARS, PROJECT_CATEGORIES, type EventSummary, type ProjectItem } from '../types.ts';
import { ProjectCard } from '../components/ProjectCard.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';

export function ExploreWorksPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [academicYear, setAcademicYear] = useState<string>('All');
  const [eventId, setEventId] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    fetchEvents()
      .then(setEvents)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchProjects({
        category,
        academicYear,
        eventId: eventId !== 'All' ? Number(eventId) : undefined,
        search,
      })
        .then((items) => {
          if (!active) return;
          setProjects(items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Unable to load works.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, academicYear, eventId, search]);

  const hasActiveFilters =
    category !== 'All' || academicYear !== 'All' || eventId !== 'All' || search.trim().length > 0;

  const resetFilters = () => {
    setCategory('All');
    setAcademicYear('All');
    setEventId('All');
    setSearch('');
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 mb-8 border-b border-[#FFF6F7]/14">
        <div className="space-y-1.5">
          <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
            Curatorial Index
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Explore <span className="italic font-semibold text-[#FFE0E4]">Works</span>
          </h1>
          <p className="text-sm text-[#DFB4BA]">
            Browse approved posters, aftermovies, event photography, motion pieces, and brand kits.
          </p>
        </div>
        <p className="text-sm font-mono tabular-nums text-[#DFB4BA]">
          {loading ? 'Updating...' : `${projects.length} ${projects.length === 1 ? 'plate' : 'plates'}`}
        </p>
      </div>

      {/* Real-Time Multi-Filter Bar */}
      <div className="studio-surface glass-card-3d rounded-3xl p-4 sm:p-5 mb-10 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...PROJECT_CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'glass-cta-crimson text-white'
                    : 'bg-[#FFF6F7]/[0.06] text-[#DFB4BA] hover:bg-[#FFF6F7]/[0.12] hover:text-white border border-[#FFF6F7]/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-3 border-t border-[#FFF6F7]/12">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-[#DFB4BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, software tool, or creator name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by academic year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
            >
              <option value="All">All Academic Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
            >
              <option value="All">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={String(ev.id)}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-center justify-end">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl glass-cta-frost text-xs font-medium text-[#FFF6F7]/85 hover:text-white disabled:opacity-35 whitespace-nowrap cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="lg:hidden">Reset</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82] mb-8">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/12 animate-pulse"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-white">
            No matching plates found
          </p>
          <p className="text-sm text-[#DFB4BA] max-w-md mx-auto">
            Try clearing a filter or searching by a different creator, campus event, or tool.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {projects.map((project, idx) => (
            <div key={project.id} className="break-inside-avoid">
              <ProjectCard
                project={project}
                onSelect={setSelectedProject}
                plateNumber={String(idx + 1).padStart(2, '0')}
              />
            </div>
          ))}
        </div>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
