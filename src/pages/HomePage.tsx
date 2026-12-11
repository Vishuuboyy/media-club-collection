import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calendar, Play, Upload, X } from 'lucide-react';
import { fetchArchiveStats, fetchCreators, fetchEvents, fetchProjects } from '../lib/api.ts';
import type { ArchiveStats, EventSummary, ProjectItem, UserProfile } from '../types.ts';
import { getYouTubeEmbedUrl } from '../lib/validation.ts';
import { MediaImage } from '../components/MediaImage.tsx';
import { MemberIdCardGallery } from '../components/MemberIdCardGallery.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';
import { BrandLogo } from '../components/BrandLogo.tsx';

const SHOWREEL_URL = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
const STORY_BACKDROP = '/src/assets/images/editorial_story_cinema_1796885967289.jpg';

const HERO_PANELS = [
  {
    src: '/src/assets/images/poster_techfest_2026_1796884013930.jpg',
    alt: 'TechFest 2026 Official Poster',
  },
  {
    src: '/src/assets/images/photo_pulse_concert_1796884022881.jpg',
    alt: 'Pulse Cultural Night Live Stage',
  },
  {
    src: '/src/assets/images/editorial_story_cinema_1796885967289.jpg',
    alt: 'MEDIA CLUB Filmmaker Darkroom Silhouette',
  },
  {
    src: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
    alt: 'Qiskit Fall Fest Exhibition Poster',
  },
  {
    src: '/src/assets/images/brand_identity_mockup_1796884017231.jpg',
    alt: 'Festival Press Pass Identity System',
  },
];

export function HomePage() {
  const [stats, setStats] = useState<ArchiveStats | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [creators, setCreators] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showreelOpen, setShowreelOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeArcIndex, setActiveArcIndex] = useState(0);
  const arcContainerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [arcWidth, setArcWidth] = useState(896);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchArchiveStats(), fetchProjects(), fetchEvents(), fetchCreators()])
      .then(([statsData, projectsData, eventsData, creatorsData]) => {
        if (!active) return;
        setStats(statsData);
        setProjects(projectsData);
        setEvents(eventsData);
        setCreators(creatorsData);
        if (projectsData.length > 0) {
          setActiveArcIndex(Math.floor(Math.min(projectsData.length, 8) / 2));
        }
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load studio showcase.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showreelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowreelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showreelOpen]);

  useEffect(() => {
    const el = arcContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setArcWidth(next);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showreelEmbed = getYouTubeEmbedUrl(SHOWREEL_URL);

  // Prioritize featured items first, filling up to 6 tiles for the framed cinema showcase window
  const featuredFirst = [
    ...projects.filter((p) => p.isFeatured),
    ...projects.filter((p) => !p.isFeatured),
  ];
  const showcaseTiles = featuredFirst.slice(0, 6);
  const arcProjects = projects.slice(0, 8);
  const activeArcProject = arcProjects[activeArcIndex] ?? arcProjects[0] ?? null;

  const isCompactArc = arcWidth < 640;
  const isMediumArc = arcWidth >= 640 && arcWidth < 768;
  const arcCardSize = isCompactArc ? (arcWidth < 350 ? 50 : 56) : isMediumArc ? 76 : 96;
  const arcRadiusX = isCompactArc
    ? Math.max(114, arcWidth / 2 - arcCardSize * 0.62)
    : isMediumArc
      ? Math.min(265, arcWidth / 2 - arcCardSize * 0.64)
      : Math.min(330, arcWidth / 2 - arcCardSize * 0.62);
  const arcRadiusY = isCompactArc
    ? Math.round(arcRadiusX * 0.68)
    : isMediumArc
      ? Math.round(arcRadiusX * 0.7)
      : 230;
  const arcTopOffset = isCompactArc ? 12 : 18;
  const isStackedSpotlight = arcWidth < 768;
  const stackedSpotlightPadding = isCompactArc
    ? Math.round(arcTopOffset + arcRadiusY * 0.62 + arcCardSize * 0.85)
    : Math.round(arcTopOffset + arcRadiusY * 0.68 + arcCardSize * 0.55);

  return (
    <div className="bg-transparent text-[#FFF6F7] overflow-x-hidden">
      {/* CHAPTER 1: Full-Bleed 5-Panel Vertical Collage Hero + Sculpted Crimson Edge */}
      <section className="relative min-h-[86vh] sm:min-h-[92vh] w-full flex flex-col justify-center items-center overflow-hidden pt-24 pb-24">
        {/* 5 Vertical Full-Bleed Artwork Strips */}
        <div
          className="absolute inset-0 grid grid-cols-3 md:grid-cols-5 gap-[2px] bg-[#220307]"
          aria-hidden="true"
        >
          {HERO_PANELS.map((panel, index) => (
            <div
              key={panel.src}
              className={`relative w-full h-full overflow-hidden ${
                index === 0 || index === 4 ? 'hidden md:block' : ''
              }`}
            >
              <MediaImage
                src={panel.src}
                alt={panel.alt}
                className="w-full h-full object-cover scale-[1.03] brightness-[0.58] contrast-[1.1] saturate-[0.95]"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#2B0308]/75 via-[#4A0810]/30 to-[#1D0206]/90" />
            </div>
          ))}
        </div>

        {/* Central Velvet Oxblood Vignette + Luminous Imperial Crimson Studio Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 72% 66% at 50% 46%, rgba(44, 4, 10, 0.86) 0%, rgba(30, 3, 7, 0.56) 54%, rgba(22, 2, 5, 0.9) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-1/4 h-80 pointer-events-none opacity-65 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(229, 25, 35, 0.55) 0%, rgba(168, 12, 24, 0.25) 45%, transparent 72%)',
          }}
        />

        {/* Centered Magazine Cover Masthead */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <BrandLogo size="lg" variant="white-on-black" />
            <p className="text-xs font-mono tracking-[0.22em] text-[#F2CCD1]/90 uppercase drop-shadow-[0_4px_14px_rgba(10,0,2,0.75)]">
              Campus Cinema · Editorial Design · Visual Archive
            </p>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-[1.03] drop-shadow-[0_14px_34px_rgba(14,0,3,0.85)]">
            MEDIA CLUB{' '}
            <span className="italic font-semibold text-[#FFE0E4]">Collection</span>
          </h1>

          <p className="text-sm sm:text-base text-[#F0C8CE] max-w-xl mx-auto leading-relaxed drop-shadow-[0_6px_18px_rgba(12,0,2,0.7)]">
            Enter the campus darkroom where student filmmakers, photographers, and graphic
            designers craft every poster, aftermovie, and festival frame.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setShowreelOpen(true)}
              className="glass-cta-crimson inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Watch Showreel</span>
            </button>

            <Link
              to="/works"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-sm font-semibold shadow-[0_18px_36px_-10px_rgba(10,0,2,0.85),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
            >
              <span>Explore Archive</span>
              <ArrowRight className="w-4 h-4 text-[#C91420]" />
            </Link>

            <Link
              to="/submit"
              className="glass-cta-frost inline-flex items-center gap-2 px-5 py-3 rounded-full text-[#FFF6F7] text-sm font-medium whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-[#FF6B73]" />
              <span>Submit Work</span>
            </Link>
          </div>
        </div>

        {/* Organic Torn-Paper Editorial Collage Edge tinted for Velvet Crimson Glass */}
        <div className="absolute inset-x-0 bottom-0 z-20 pointer-events-none leading-none">
          <svg
            viewBox="0 0 1440 72"
            preserveAspectRatio="none"
            className="w-full h-10 sm:h-14 block drop-shadow-[0_-10px_24px_rgba(229,25,35,0.28)]"
            aria-hidden="true"
          >
            <path
              d="M0,34 L38,24 L76,38 L118,18 L164,36 L208,22 L254,40 L306,15 L358,34 L412,20 L466,39 L518,17 L572,33 L626,19 L684,38 L738,14 L792,35 L848,21 L904,37 L960,16 L1018,35 L1076,22 L1132,39 L1188,18 L1246,34 L1302,20 L1358,36 L1404,24 L1440,32 L1440,72 L0,72 Z"
              fill="#FF6B73"
              fillOpacity="0.28"
            />
            <path
              d="M0,44 L44,33 L88,47 L136,28 L184,46 L232,31 L282,49 L334,26 L386,44 L442,30 L496,48 L552,27 L606,43 L660,29 L718,47 L772,25 L828,45 L884,31 L940,46 L996,26 L1054,45 L1112,32 L1168,48 L1224,28 L1282,44 L1338,30 L1394,45 L1440,36 L1440,72 L0,72 Z"
              fill="#260308"
            />
          </svg>
        </div>
      </section>

      {error && (
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82] border-[#FF5E67]/40">
            {error}
          </div>
        </div>
      )}

      {/* CHAPTER 2: Full-Bleed Atmospheric "The Story" Section + Live Archive Metrics */}
      <section className="relative w-full min-h-[76vh] flex items-center justify-center py-24 sm:py-32 overflow-hidden">
        <div className="absolute inset-0" aria-hidden="true">
          <MediaImage
            src={STORY_BACKDROP}
            alt="Student filmmaker behind cinema camera"
            className="w-full h-full object-cover object-center brightness-[0.5] contrast-[1.06] saturate-[0.8]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#260308] via-[#3A050C]/55 to-[#210206]" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 65% at 50% 50%, rgba(74, 8, 16, 0.5) 0%, rgba(28, 2, 6, 0.92) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-10">
          <div className="space-y-4">
            <div className="leading-none">
              <p className="font-display italic text-xl sm:text-2xl text-[#FF545E] mb-1">The</p>
              <h2 className="font-display text-5xl sm:text-6xl font-bold text-white tracking-tight drop-shadow-[0_10px_28px_rgba(10,0,2,0.75)]">
                Story
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#F2CCD1] max-w-2xl mx-auto leading-relaxed pt-2">
              MEDIA CLUB Collection began in a single campus edit bay—turning late-night stage
              rehearsals, robotics arenas, and auditorium keynotes into lasting cinema. Today our
              archive preserves every approved poster, aftermovie, and photographic essay with full
              student credit and a dedicated Club Vault for raw studio assets.
            </p>
          </div>

          {/* 3D Frosted Glass Live Archive Metrics Strip */}
          <div className="max-w-3xl mx-auto grid grid-cols-3 divide-x divide-[#FFF6F7]/18 py-7 studio-surface glass-card-3d rounded-3xl">
            <div className="px-4">
              <p className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-white">
                {loading ? '—' : stats?.totalApprovedWorks ?? 0}
              </p>
              <p className="text-xs text-[#DFB4BA] mt-1.5">Approved Works</p>
            </div>
            <div className="px-4">
              <p className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#FF4B55]">
                {loading ? '—' : stats?.eventsCovered ?? 0}
              </p>
              <p className="text-xs text-[#DFB4BA] mt-1.5">Events Covered</p>
            </div>
            <div className="px-4">
              <p className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-white">
                {loading ? '—' : stats?.activeCreators ?? 0}
              </p>
              <p className="text-xs text-[#DFB4BA] mt-1.5">Active Creators</p>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 3: "The Collective" Crew Spotlight */}
      <section className="relative w-full py-24 sm:py-28 overflow-hidden border-t border-[#FFF6F7]/12">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 58% at 50% 42%, rgba(229, 25, 35, 0.28) 0%, rgba(56, 6, 12, 0.45) 48%, transparent 85%)',
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="text-center space-y-2">
            <p className="font-display italic text-xl sm:text-2xl text-[#FF545E]">The</p>
            <h2 className="font-display text-5xl sm:text-6xl font-bold text-white tracking-tight drop-shadow-[0_10px_28px_rgba(10,0,2,0.75)]">
              Collective
            </h2>
            <p className="text-sm text-[#DFB4BA] max-w-lg mx-auto pt-2">
              Hover any role emblem to see their craft, or click any hanging pass to flip for
              College ID, socials, and full portfolio.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-8">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[3/4] max-w-[300px] w-full mx-auto rounded-[22px] studio-surface animate-pulse"
                />
              ))}
            </div>
          ) : (
            <MemberIdCardGallery creators={creators.slice(0, 4)} columns={4} />
          )}

          <div className="text-center">
            <Link
              to="/team"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full glass-cta-frost text-xs font-medium tracking-wide text-[#FFF6F7] hover:text-white"
            >
              <span>View All Crew ID Passes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* CHAPTER 4: Framed Asymmetric 3D Glass Cinema Showcase Window */}
      <section className="relative w-full py-24 sm:py-28 overflow-hidden border-t border-[#FFF6F7]/12">
        <div className="absolute inset-0 opacity-25 blur-2xl scale-110 pointer-events-none" aria-hidden="true">
          <MediaImage
            src="/src/assets/images/photo_pulse_concert_1796884022881.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-[#250308]/82 pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono tracking-wider text-[#FF545E] uppercase">
                Curated Exhibition Plates
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Featured Works
              </h2>
            </div>
            <Link
              to="/works"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#FFF6F7] hover:text-white whitespace-nowrap"
            >
              <span>Explore Full Archive</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Floating 3D Frosted Crimson Glass Cinema Mosaic Container */}
          <div className="studio-surface glass-card-3d rounded-3xl p-3.5 sm:p-5">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-56 rounded-2xl bg-[#FFF6F7]/[0.06] animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Top Row: 3 Equal Cinema Frames */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {showcaseTiles.slice(0, 3).map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#1B0205] border border-[#FFF6F7]/18 glass-card-3d text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#FF454E]"
                    >
                      <MediaImage
                        src={project.thumbnailUrl || project.mediaUrl}
                        alt={project.title}
                        isVideo={project.mediaType === 'youtube'}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206]/95 via-[#1E0206]/30 to-transparent" />
                      {project.mediaType === 'youtube' && (
                        <span className="absolute top-3 right-3 w-8 h-8 rounded-full glass-cta-crimson text-white flex items-center justify-center">
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-4 space-y-0.5">
                        <p className="text-[11px] text-[#FF6B73] font-medium">
                          {project.category}
                          {project.eventName ? ` · ${project.eventName}` : ''}
                        </p>
                        <h3 className="font-display text-base font-bold text-white truncate">
                          {project.title}
                        </h3>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Bottom Row: 1 Wide Hero Plate (2 cols) + 2 Stacked Right Plates (1 col) */}
                {showcaseTiles.length > 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {showcaseTiles[3] && (
                      <button
                        type="button"
                        onClick={() => setSelectedProject(showcaseTiles[3])}
                        className="md:col-span-2 group relative min-h-[260px] md:min-h-[360px] rounded-2xl overflow-hidden bg-[#1B0205] border border-[#FFF6F7]/18 glass-card-3d text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#FF454E]"
                      >
                        <MediaImage
                          src={showcaseTiles[3].thumbnailUrl || showcaseTiles[3].mediaUrl}
                          alt={showcaseTiles[3].title}
                          isVideo={showcaseTiles[3].mediaType === 'youtube'}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206]/95 via-[#1E0206]/30 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-6 space-y-1">
                          <p className="text-xs text-[#FF6B73] font-medium">
                            {showcaseTiles[3].category}
                            {showcaseTiles[3].eventName ? ` · ${showcaseTiles[3].eventName}` : ''}
                            {' · '}
                            <span className="font-mono text-[#FFF6F7]/80">
                              {showcaseTiles[3].academicYear}
                            </span>
                          </p>
                          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                            {showcaseTiles[3].title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#F0C8CE] max-w-xl line-clamp-2">
                            {showcaseTiles[3].description}
                          </p>
                        </div>
                      </button>
                    )}

                    <div className="flex flex-col gap-4">
                      {showcaseTiles.slice(4, 6).map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="flex-1 group relative min-h-[170px] rounded-2xl overflow-hidden bg-[#1B0205] border border-[#FFF6F7]/18 glass-card-3d text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#FF454E]"
                        >
                          <MediaImage
                            src={project.thumbnailUrl || project.mediaUrl}
                            alt={project.title}
                            isVideo={project.mediaType === 'youtube'}
                            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206]/95 via-[#1E0206]/30 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-4 space-y-0.5">
                            <p className="text-[11px] text-[#FF6B73] font-medium">
                              {project.category}
                            </p>
                            <h3 className="font-display text-base font-bold text-white truncate">
                              {project.title}
                            </h3>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CHAPTER 5: Interactive Semi-Circular Arc Selector (Responsive Mobile + Tablet + Desktop) */}
      <section className="relative w-full py-20 sm:py-24 md:py-32 overflow-hidden border-t border-[#FFF6F7]/12">
        <div className="absolute inset-0 arc-perspective-grid pointer-events-none" aria-hidden="true" />
        <div
          className="absolute inset-x-0 top-1/3 h-72 pointer-events-none opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(229, 25, 35, 0.52) 0%, transparent 65%)',
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-8">
          <div
            ref={arcContainerRef}
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const startX = touchStartXRef.current;
              const endX = e.changedTouches[0]?.clientX ?? null;
              touchStartXRef.current = null;
              if (startX === null || endX === null || arcProjects.length < 2) return;
              const delta = endX - startX;
              if (Math.abs(delta) < 36) return;
              setActiveArcIndex((prev) =>
                delta < 0
                  ? Math.min(arcProjects.length - 1, prev + 1)
                  : Math.max(0, prev - 1),
              );
            }}
            className="relative max-w-4xl mx-auto md:h-[350px]"
          >
            {arcProjects.map((project, index) => {
              const total = Math.max(arcProjects.length - 1, 1);
              const t = index / total;
              const angleDeg = -68 + t * 136;
              const angleRad = (angleDeg * Math.PI) / 180;
              const x = Math.sin(angleRad) * arcRadiusX;
              const y = (1 - Math.cos(angleRad)) * arcRadiusY;
              const isSelected = index === activeArcIndex;

              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => setActiveArcIndex(index)}
                  onFocus={() => setActiveArcIndex(index)}
                  onClick={() => setActiveArcIndex(index)}
                  style={{
                    width: `${arcCardSize}px`,
                    height: `${arcCardSize}px`,
                    left: `calc(50% + ${x.toFixed(1)}px)`,
                    top: `${(arcTopOffset + y).toFixed(1)}px`,
                    transform: `translate(-50%, 0) rotate(${(angleDeg * 0.42).toFixed(1)}deg) scale(${
                      isSelected ? (isCompactArc ? 1.2 : 1.18) : 1
                    })`,
                    zIndex: isSelected ? 30 : 10 + index,
                  }}
                  className={`absolute rounded-xl md:rounded-2xl overflow-hidden border-2 transition-all duration-200 cursor-pointer touch-manipulation ${
                    isSelected
                      ? 'border-[#FF4B55] shadow-[0_28px_56px_-10px_rgba(8,0,2,0.95),0_0_28px_rgba(229,25,35,0.48)] ring-4 ring-[#FF3640]/25'
                      : 'border-[#FFF6F7]/25 shadow-[0_20px_38px_-10px_rgba(8,0,2,0.88)] opacity-85 hover:opacity-100'
                  }`}
                  aria-label={`Select ${project.title}`}
                  aria-pressed={isSelected}
                >
                  <MediaImage
                    src={project.thumbnailUrl || project.mediaUrl}
                    alt={project.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}

            {/* Centered Spotlight Underneath the Arc */}
            <div
              style={isStackedSpotlight ? { paddingTop: `${stackedSpotlightPadding}px` } : undefined}
              className="md:absolute md:inset-x-0 md:bottom-0 flex flex-col items-center text-center px-4 sm:px-6 space-y-2.5 sm:space-y-3"
            >
              <p className="text-[11px] sm:text-xs font-mono tracking-widest text-[#FF5E67] uppercase max-w-[200px] sm:max-w-none">
                {activeArcProject
                  ? `${activeArcProject.category} · ${activeArcProject.academicYear}`
                  : 'Pick a Frame'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-white max-w-lg leading-tight drop-shadow-[0_10px_24px_rgba(10,0,2,0.8)]">
                {activeArcProject ? activeArcProject.title : 'Pick Your Frame'}
              </h2>
              <p className="text-xs sm:text-sm text-[#DFB4BA] max-w-md line-clamp-2">
                {activeArcProject
                  ? activeArcProject.description
                  : 'Choose any work in the arc to inspect its credits, tools, and high-res source.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                {activeArcProject && (
                  <button
                    type="button"
                    onClick={() => setSelectedProject(activeArcProject)}
                    className="px-6 py-2.5 rounded-full glass-cta-crimson text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Open Project
                  </button>
                )}
                <Link
                  to="/works"
                  className="px-5 py-2.5 rounded-full glass-cta-frost text-[#FFF6F7] text-sm font-medium whitespace-nowrap"
                >
                  Browse All
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 6: Recent Events Exhibition Strip */}
      <section className="w-full py-20 border-t border-[#FFF6F7]/12 bg-gradient-to-b from-[#2A0308]/50 to-[#180204]/75">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono tracking-wider text-[#FF545E] uppercase">
                Campus Editions
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Recent Events
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#FFF6F7] hover:text-white whitespace-nowrap"
            >
              <span>All Event Collections</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading
              ? [1, 2, 3].map((i) => (
                  <div key={i} className="h-64 rounded-2xl studio-surface animate-pulse" />
                ))
              : events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="group relative h-64 rounded-2xl overflow-hidden border border-[#FFF6F7]/18 hover:border-[#FF5E67]/60 glass-card-3d transition-all duration-200 hover:-translate-y-1.5"
                  >
                    <MediaImage
                      src={ev.coverImageUrl}
                      alt={ev.name}
                      fallbackTitle={ev.name}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1E0206] via-[#240308]/60 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#F2CCD1]">
                        <Calendar className="w-3.5 h-3.5 text-[#FF545E]" />
                        <span className="font-mono tabular-nums">{ev.academicYear}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {ev.projectCount ?? 0} works
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white transition-colors">
                        {ev.name}
                      </h3>
                      <p className="text-xs text-[#DFB4BA] line-clamp-2">{ev.description}</p>
                    </div>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* Cinema Showreel Modal */}
      {showreelOpen && showreelEmbed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-[#120103]/85 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="MEDIA CLUB Collection 2026 Showreel"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowreelOpen(false);
          }}
        >
          <div className="w-full max-w-5xl studio-surface glass-card-3d rounded-3xl p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#FF6B73] uppercase tracking-[0.16em]">
                  Official Club Reel
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  MEDIA CLUB Collection — 2026 Showreel
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowreelOpen(false)}
                className="p-2 rounded-xl glass-cta-frost text-[#FFF6F7] cursor-pointer"
                aria-label="Close showreel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[#FFF6F7]/18 bg-black shadow-[0_28px_60px_-14px_rgba(8,0,2,0.92)]">
              <iframe
                src={`${showreelEmbed}&autoplay=1`}
                title="MEDIA CLUB Collection 2026 Showreel"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
