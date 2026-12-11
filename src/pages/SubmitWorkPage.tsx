import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Link2,
  LogIn,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  fetchCreators,
  fetchEvents,
  submitProject,
  uploadPreviewImage,
} from '../lib/api.ts';
import {
  ACADEMIC_YEARS,
  COMMON_TOOLS,
  CONTRIBUTION_ROLES,
  PROJECT_CATEGORIES,
  type EventSummary,
  type UserProfile,
} from '../types.ts';
import { getYouTubeEmbedUrl } from '../lib/validation.ts';
import { MediaImage } from '../components/MediaImage.tsx';

interface CreditDraft {
  userId: number;
  contributionRole: string;
}

export function SubmitWorkPage() {
  const {
    firebaseUser,
    profile,
    accessDeniedError,
    loading: authLoading,
    signingIn,
    isAdmin,
    signIn,
    signOut,
  } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [creators, setCreators] = useState<UserProfile[]>([]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(PROJECT_CATEGORIES[0]);
  const [eventId, setEventId] = useState<string>('');
  const [academicYear, setAcademicYear] = useState<string>(ACADEMIC_YEARS[0]);
  const [mediaSourceMode, setMediaSourceMode] = useState<'upload' | 'url' | 'youtube'>('upload');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [rawDriveUrl, setRawDriveUrl] = useState('');
  const [toolsUsed, setToolsUsed] = useState<string[]>(['Photoshop']);
  const [customTool, setCustomTool] = useState('');
  const [description, setDescription] = useState('');
  const [credits, setCredits] = useState<CreditDraft[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchEvents(), fetchCreators()])
      .then(([evData, crData]) => {
        setEvents(evData);
        setCreators(crData);
        if (evData.length > 0) {
          setEventId(String(evData[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (profile && credits.length === 0) {
      setCredits([{ userId: profile.id, contributionRole: 'Lead Editor' }]);
    }
  }, [profile, credits.length]);

  const toggleTool = (tool: string) => {
    setToolsUsed((prev) =>
      prev.includes(tool) ? prev.filter((item) => item !== tool) : [...prev, tool],
    );
  };

  const addCustomTool = () => {
    const clean = customTool.trim();
    if (!clean) return;
    if (!toolsUsed.includes(clean)) {
      setToolsUsed((prev) => [...prev, clean]);
    }
    setCustomTool('');
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const uploadedUrl = await uploadPreviewImage(file);
      setMediaUrl(uploadedUrl);
      showToast('Preview image uploaded.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image upload failed.';
      setFormError(message);
      showToast(message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const addCreditRow = () => {
    const fallbackUser =
      creators.find((c) => !credits.some((cr) => cr.userId === c.id)) ?? creators[0];
    if (!fallbackUser) return;
    setCredits((prev) => [
      ...prev,
      { userId: fallbackUser.id, contributionRole: CONTRIBUTION_ROLES[0] },
    ]);
  };

  const updateCreditRow = (index: number, patch: Partial<CreditDraft>) => {
    setCredits((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const removeCreditRow = (index: number) => {
    setCredits((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Please enter a project title (at least 3 characters).');
      return;
    }
    if (!mediaUrl.trim()) {
      setFormError(
        mediaSourceMode === 'youtube'
          ? 'Please enter a valid YouTube video URL.'
          : 'Please upload an image or provide an image URL.',
      );
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please include a brief project description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitProject({
        title: title.trim(),
        category,
        eventId: eventId ? Number(eventId) : null,
        academicYear,
        mediaType: mediaSourceMode === 'youtube' ? 'youtube' : 'image',
        mediaUrl: mediaUrl.trim(),
        rawDriveUrl: rawDriveUrl.trim() || undefined,
        toolsUsed,
        description: description.trim(),
        credits: credits.filter((c) => c.userId > 0 && c.contributionRole.trim().length > 0),
      });
      setSubmittedTitle(created.title);
      setTitle('');
      setMediaUrl('');
      setRawDriveUrl('');
      setDescription('');
      showToast('Submitted to the Admin Moderation Queue.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Submission failed.';
      setFormError(message);
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14">
        <div className="h-72 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20">
        <div className="studio-surface glass-card-3d rounded-3xl p-8 sm:p-12 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#E51923]/20 border border-[#FF5E67]/40 flex items-center justify-center mx-auto text-[#FF6B73] shadow-lg">
            <Upload className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {firebaseUser ? 'Club Membership Required' : 'Sign in to Submit Your Work'}
            </h1>
            <p className="text-sm text-[#DFB4BA] max-w-md mx-auto leading-relaxed">
              {firebaseUser
                ? accessDeniedError ||
                  'Only registered Media Club Members, Coordinators, and Admins can submit works. Ask an Admin to add your email under Manage Members.'
                : 'Media Club Members, Coordinators, and Admins must sign in before uploading posters, aftermovies, or event photography. Public visitors can freely browse the showcase without logging in.'}
            </p>
          </div>
          {!firebaseUser ? (
            <button
              type="button"
              onClick={() => signIn().catch(() => showToast('Sign-in cancelled.', 'error'))}
              disabled={signingIn}
              className="glass-cta-crimson inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Signing in...' : 'Sign In with Google'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signOut()}
              className="glass-cta-frost inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-semibold cursor-pointer"
            >
              <span>Sign Out ({firebaseUser.email})</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const youtubePreview =
    mediaSourceMode === 'youtube' && mediaUrl.trim() ? getYouTubeEmbedUrl(mediaUrl.trim()) : null;

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 pb-24">
      <div className="space-y-1.5 pb-8 mb-8 border-b border-[#FFF6F7]/14">
        <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
          Contributor Portal
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Submit <span className="italic font-semibold text-[#FFE0E4]">Creative Work</span>
        </h1>
        <p className="text-sm text-[#DFB4BA]">
          Upload posters, aftermovies, photography, motion design, or campus brand work.
          Submissions save as Pending until approved by a Media Club admin.
        </p>
      </div>

      {submittedTitle && (
        <div className="studio-surface glass-card-3d rounded-3xl p-6 mb-8 border-[#FF5E67]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#FF6B73] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                "{submittedTitle}" is now in the moderation queue
              </p>
              <p className="text-xs text-[#DFB4BA] mt-1">
                Once approved by an admin, it will appear live across Explore Works and linked
                creator portfolios.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && (
              <Link
                to="/admin"
                className="glass-cta-crimson px-4 py-2 rounded-full text-white text-xs font-semibold whitespace-nowrap"
              >
                Review in Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSubmittedTitle(null)}
              className="px-3.5 py-2 rounded-full glass-cta-frost text-xs text-[#F0C8CE] hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-7">
        {formError && (
          <div className="rounded-xl border border-[#FF5E67]/45 bg-[#E51923]/15 px-4 py-3 text-sm text-[#FFF6F7]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="work-title" className="block text-xs font-medium text-[#F0C8CE]">
              Project Title
            </label>
            <input
              id="work-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., TechFest 2026 Robotics Arena Aftermovie"
              className="w-full px-4 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="work-category" className="block text-xs font-medium text-[#F0C8CE]">
              Category
            </label>
            <select
              id="work-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
            >
              {PROJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="work-year" className="block text-xs font-medium text-[#F0C8CE]">
              Academic Year
            </label>
            <select
              id="work-year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
            >
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="work-event" className="block text-xs font-medium text-[#F0C8CE]">
              College Event
            </label>
            <select
              id="work-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
            >
              <option value="">Standalone / General Club Work</option>
              {events.map((ev) => (
                <option key={ev.id} value={String(ev.id)}>
                  {ev.name} ({ev.academicYear})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Media Attachment */}
        <div className="pt-6 border-t border-[#FFF6F7]/14 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Preview Media</h2>
              <p className="text-xs text-[#DFB4BA] mt-0.5">
                Upload an image directly, link an image URL, or embed a YouTube video.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 self-start">
              {(
                [
                  { id: 'upload', label: 'Upload Image', icon: ImageIcon },
                  { id: 'url', label: 'Image URL', icon: Link2 },
                  { id: 'youtube', label: 'YouTube Link', icon: Film },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMediaSourceMode(id);
                    setMediaUrl('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    mediaSourceMode === id
                      ? 'glass-cta-crimson text-white'
                      : 'text-[#DFB4BA] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {mediaSourceMode === 'upload' ? (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#FFF6F7]/24 bg-[#220307]/75 px-6 py-8 text-center cursor-pointer hover:border-[#FF5E67]/75 transition-colors">
                <Upload className="w-5 h-5 text-[#FF6B73]" />
                <span className="text-sm font-medium text-white">
                  {uploading ? 'Uploading preview...' : 'Choose a JPG, PNG, or WebP poster/photo'}
                </span>
                <span className="text-xs text-[#DFB4BA]">Maximum size 8 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {mediaUrl && (
                <div className="rounded-2xl overflow-hidden border border-[#FFF6F7]/15 max-h-64 bg-[#160205]">
                  <MediaImage
                    src={mediaUrl}
                    alt="Uploaded preview"
                    className="w-full max-h-64 object-contain"
                  />
                </div>
              )}
            </div>
          ) : mediaSourceMode === 'url' ? (
            <div className="space-y-3">
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://example.com/poster-preview.jpg"
                className="w-full px-4 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
              />
              {mediaUrl.trim() && (
                <div className="rounded-2xl overflow-hidden border border-[#FFF6F7]/15 max-h-64 bg-[#160205]">
                  <MediaImage
                    src={mediaUrl.trim()}
                    alt="Linked preview"
                    className="w-full max-h-64 object-contain"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
              />
              {youtubePreview && (
                <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[#FFF6F7]/15 bg-black">
                  <iframe
                    src={youtubePreview}
                    title="YouTube video preview"
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5 pt-2">
            <label htmlFor="raw-drive" className="block text-xs font-medium text-[#F0C8CE]">
              Raw Google Drive Source Folder Link (Visible only to verified Club Members)
            </label>
            <input
              id="raw-drive"
              type="url"
              value={rawDriveUrl}
              onChange={(e) => setRawDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
            />
          </div>
        </div>

        {/* Software / Tools Used */}
        <div className="pt-6 border-t border-[#FFF6F7]/14 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Tools & Software Used
          </h2>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...COMMON_TOOLS, ...toolsUsed])).map((tool) => {
              const selected = toolsUsed.includes(tool);
              return (
                <button
                  key={tool}
                  type="button"
                  onClick={() => toggleTool(tool)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    selected
                      ? 'glass-cta-crimson text-white'
                      : 'bg-[#220307]/75 border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white'
                  }`}
                >
                  {tool}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 max-w-sm pt-1">
            <input
              type="text"
              value={customTool}
              onChange={(e) => setCustomTool(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomTool();
                }
              }}
              placeholder="Add another tool..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomTool}
              className="px-3.5 py-2 rounded-xl glass-cta-frost text-xs font-medium text-[#FFF6F7] cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>

        {/* Description */}
        <div className="pt-6 border-t border-[#FFF6F7]/14 space-y-1.5">
          <label htmlFor="work-desc" className="block text-xs font-medium text-[#F0C8CE]">
            Project Description
          </label>
          <textarea
            id="work-desc"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share creative direction, camera or lighting setup, typography decisions, or event context..."
            className="w-full px-4 py-3 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none resize-y"
          />
        </div>

        {/* Multi-Creator Credit Picker */}
        <div className="pt-6 border-t border-[#FFF6F7]/14 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Creator Credits</h2>
              <p className="text-xs text-[#DFB4BA] mt-0.5">
                Credit every student who contributed and assign their specific role.
              </p>
            </div>
            <button
              type="button"
              onClick={addCreditRow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#FFF6F7] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Creator</span>
            </button>
          </div>

          <div className="space-y-3">
            {credits.map((row, idx) => (
              <div
                key={`${idx}-${row.userId}`}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
              >
                <div className="sm:col-span-5">
                  <select
                    aria-label="Select creator"
                    value={row.userId}
                    onChange={(e) => updateCreditRow(idx, { userId: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none"
                  >
                    {creators.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.branch})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    list="contribution-roles-list"
                    value={row.contributionRole}
                    onChange={(e) => updateCreditRow(idx, { contributionRole: e.target.value })}
                    placeholder="Role (e.g., Lead Editor, Color Grading)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60 focus:border-[#FF5E67] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeCreditRow(idx)}
                    disabled={credits.length <= 1}
                    className="p-2.5 rounded-xl border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08] disabled:opacity-30 cursor-pointer"
                    aria-label="Remove credit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            <datalist id="contribution-roles-list">
              {CONTRIBUTION_ROLES.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="pt-6 border-t border-[#FFF6F7]/14 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting || uploading}
            className="glass-cta-crimson inline-flex items-center gap-2 px-6 py-3 rounded-full disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit for Moderation'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
