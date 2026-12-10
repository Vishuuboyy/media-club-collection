import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { fetchEvents } from '../lib/api.ts';
import type { EventSummary } from '../types.ts';
import { MediaImage } from '../components/MediaImage.tsx';

export function EventsPage() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchEvents()
      .then((items) => {
        if (!active) return;
        setEvents(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <div className="space-y-1.5 pb-8 mb-10 border-b border-[#FFF6F7]/14">
        <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
          Festival Editions
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Events <span className="italic font-semibold text-[#FFE0E4]">Archive</span>
        </h1>
        <p className="text-sm text-[#DFB4BA] max-w-2xl">
          Every flagship campus festival, symposium, and concert night—select an edition to browse
          its complete posters, teasers, and documentary galleries.
        </p>
      </div>

      {error && (
        <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82] mb-8">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/12 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => (
            <Link
              key={ev.id}
              to={`/events/${ev.slug}`}
              className="group studio-surface studio-surface-hover glass-card-3d rounded-3xl overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#220307]">
                <MediaImage
                  src={ev.coverImageUrl}
                  alt={ev.name}
                  fallbackTitle={ev.name}
                  className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206]/90 via-transparent to-transparent" />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#DFB4BA]">
                    <Calendar className="w-3.5 h-3.5 text-[#FF6B73]" />
                    <span className="font-mono tabular-nums">{ev.academicYear}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ev.eventDate}</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#FFF6F7] group-hover:text-white transition-colors">
                    {ev.name}
                  </h2>
                  <p className="text-sm text-[#DFB4BA] leading-relaxed">{ev.description}</p>
                </div>

                <div className="pt-4 border-t border-[#FFF6F7]/12 flex items-center justify-between text-xs font-medium">
                  <span className="font-mono tabular-nums text-[#F0C8CE]">
                    {ev.projectCount ?? 0} archived {ev.projectCount === 1 ? 'work' : 'works'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FF6B73] group-hover:text-white transition-colors">
                    <span>Open Collection</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
