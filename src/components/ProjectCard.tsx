import { Play, Star } from 'lucide-react';
import type { ProjectItem } from '../types.ts';
import { MediaImage } from './MediaImage.tsx';

interface ProjectCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
  plateNumber?: string;
}

export function ProjectCard({ project, onSelect, plateNumber }: ProjectCardProps) {
  const isPoster = project.category === 'Posters';
  const previewSrc = project.thumbnailUrl || project.mediaUrl;
  const leadCreators = project.credits.slice(0, 2).map((c) => c.user.name);

  return (
    <button
      type="button"
      onClick={() => onSelect(project)}
      className="group text-left w-full studio-surface studio-surface-hover glass-card-3d rounded-2xl overflow-hidden flex flex-col cursor-pointer hover:-translate-y-1.5 focus-visible:ring-2 focus-visible:ring-[#FF4B55]"
    >
      <div
        className={`relative w-full overflow-hidden bg-[#1D0206] ${
          isPoster ? 'aspect-[3/4]' : 'aspect-[4/3]'
        }`}
      >
        <MediaImage
          src={previewSrc}
          alt={project.title}
          fallbackTitle={project.title}
          isVideo={project.mediaType === 'youtube'}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206]/90 via-[#1E0206]/20 to-transparent opacity-85 group-hover:opacity-65 transition-opacity" />

        {project.mediaType === 'youtube' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="w-12 h-12 rounded-full glass-cta-crimson text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </span>
          </div>
        )}

        {project.isFeatured && (
          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 text-xs font-medium text-white bg-[#2E040A]/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-[#FF5E67]/55 shadow-lg shadow-black/50">
            <Star className="w-3 h-3 fill-[#FF4B55] text-[#FF4B55]" />
            <span>Featured</span>
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col gap-2">
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#DFB4BA]">
          {plateNumber && (
            <>
              <span className="font-mono tabular-nums text-[#FFF6F7]/75">Fig. {plateNumber}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="text-[#FF5E67] font-medium">{project.category}</span>
          {project.eventName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{project.eventName}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{project.academicYear}</span>
        </div>

        <h3 className="font-display text-xl font-semibold text-white leading-snug transition-colors">
          {project.title}
        </h3>

        <p className="text-sm text-[#DFB4BA] line-clamp-2 leading-relaxed">{project.description}</p>

        {leadCreators.length > 0 && (
          <p className="text-xs text-[#DFB4BA] pt-2.5 mt-1 border-t border-[#FFF6F7]/12 truncate">
            Credit: <span className="text-white">{leadCreators.join(', ')}</span>
            {project.credits.length > 2 ? ` +${project.credits.length - 2}` : ''}
          </p>
        )}
      </div>
    </button>
  );
}
