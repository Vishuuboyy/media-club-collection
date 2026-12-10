import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchProjectById } from '../lib/api.ts';
import type { ProjectItem } from '../types.ts';
import { ProjectDetailContent } from '../components/ProjectDetailModal.tsx';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const projectId = Number(id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      setError('Invalid project ID.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchProjectById(projectId)
      .then((item) => {
        if (!active) return;
        setProject(item);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Project not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <Link
        to="/works"
        className="inline-flex items-center gap-2 text-sm text-[#DFB4BA] hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore Works</span>
      </Link>

      {loading ? (
        <div className="space-y-6">
          <div className="h-10 w-2/3 rounded-xl bg-[#FFF6F7]/[0.07] animate-pulse" />
          <div className="aspect-video w-full rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
        </div>
      ) : error || !project ? (
        <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-white">Project unavailable</p>
          <p className="text-sm text-[#DFB4BA]">{error || 'This project could not be located.'}</p>
          <Link
            to="/works"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-lg"
          >
            Return to Archive
          </Link>
        </div>
      ) : (
        <div className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8">
          <ProjectDetailContent project={project} />
        </div>
      )}
    </div>
  );
}
