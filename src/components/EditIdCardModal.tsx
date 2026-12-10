import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Crop, Upload, X } from 'lucide-react';
import { MEMBER_TIERS, type MemberTier, type UserProfile } from '../types.ts';
import { patchAdminUser, updateMyProfile, uploadPreviewImage } from '../lib/api.ts';
import { useToast } from '../context/ToastContext.tsx';
import { PortraitCropper } from './PortraitCropper.tsx';

interface EditIdCardModalProps {
  target: UserProfile | null;
  isAdminEdit: boolean;
  onClose: () => void;
  onSaved: (updated: UserProfile) => void;
}

export function EditIdCardModal({
  target,
  isAdminEdit,
  onClose,
  onSaved,
}: EditIdCardModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [clubTitle, setClubTitle] = useState('');
  const [memberTier, setMemberTier] = useState<MemberTier>('club_member');
  const [collegeId, setCollegeId] = useState('');
  const [branch, setBranch] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [cropSource, setCropSource] = useState<{ url: string; isObjectUrl: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  const clearCropSource = () => {
    setCropSource((prev) => {
      if (prev?.isObjectUrl) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  };

  useEffect(() => {
    if (!target) {
      clearCropSource();
      return;
    }
    setName(target.name ?? '');
    setClubTitle(target.clubTitle ?? '');
    setMemberTier(target.memberTier ?? 'general_viewer');
    setCollegeId(target.collegeId ?? '');
    setBranch(target.branch ?? '');
    setGraduationYear(target.graduationYear ?? '');
    setBio(target.bio ?? '');
    setAvatarUrl(target.avatarUrl ?? '');
    setInstagramUrl(target.instagramUrl ?? '');
    setLinkedinUrl(target.linkedinUrl ?? '');
    setGithubUrl(target.githubUrl ?? '');
    setPortfolioUrl(target.portfolioUrl ?? '');
    clearCropSource();
  }, [target]);

  useEffect(() => {
    return () => {
      if (cropSource?.isObjectUrl) {
        URL.revokeObjectURL(cropSource.url);
      }
    };
  }, [cropSource]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cropSource) {
          clearCropSource();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, cropSource, onClose]);

  if (!target) return null;

  const handlePhotoSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCropSource((prev) => {
      if (prev?.isObjectUrl) URL.revokeObjectURL(prev.url);
      return { url: objectUrl, isObjectUrl: true };
    });
  };

  const handleOpenExistingCropper = () => {
    const trimmed = avatarUrl.trim();
    if (!trimmed) return;
    setCropSource((prev) => {
      if (prev?.isObjectUrl) URL.revokeObjectURL(prev.url);
      return { url: trimmed, isObjectUrl: false };
    });
  };

  const handleCroppedUpload = async (croppedFile: File) => {
    setUploadingPhoto(true);
    try {
      const url = await uploadPreviewImage(croppedFile);
      setAvatarUrl(url);
      clearCropSource();
      showToast('Cropped 3:4 portrait uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const basePatch = {
        name: name.trim(),
        collegeId: collegeId.trim() || null,
        branch: branch.trim() || 'Media & Design',
        graduationYear: graduationYear.trim() || '2027',
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() || null,
        instagramUrl: instagramUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        githubUrl: githubUrl.trim() || null,
        portfolioUrl: portfolioUrl.trim() || null,
      };

      const updated = isAdminEdit
        ? await patchAdminUser(target.id, {
            ...basePatch,
            clubTitle: clubTitle.trim() || target.clubTitle,
            ...(target.isPrimaryManager ? {} : { memberTier }),
          })
        : await updateMyProfile(basePatch);

      onSaved(updated);
      showToast(`Saved ID card details for ${updated.name}.`);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save ID card.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || target.name || 'FM')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120103]/82 backdrop-blur-lg"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ID card for ${target.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          clearCropSource();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto studio-surface glass-card-3d rounded-3xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#FFF6F7]/14">
          <div className="space-y-1">
            <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
              Press Pass Credentials · 3:4 Portrait
            </p>
            <h2 className="font-display text-2xl font-bold text-white">
              {cropSource ? 'Crop & Rotate ID Photo' : 'Edit Member ID Card'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              clearCropSource();
              onClose();
            }}
            className="p-2 rounded-xl glass-cta-frost text-[#F0C8CE] hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {cropSource ? (
          <PortraitCropper
            imageSrc={cropSource.url}
            onCancel={clearCropSource}
            onCropped={handleCroppedUpload}
            busy={uploadingPhoto}
          />
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Portrait Row (Fixed 3:4 Preview + Upload + Crop & Rotate) */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#1F0206]/75 backdrop-blur-md border border-[#FFF6F7]/14 shadow-inner">
            <div className="relative w-16 aspect-[3/4] rounded-xl overflow-hidden border border-[#FFF6F7]/22 bg-[#2B0409] shrink-0 flex items-center justify-center">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || target.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="font-display text-lg font-bold text-[#FFF6F7]/85">
                  {initials || 'MC'}
                </span>
              )}
              <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-[#1E0206]/90 text-[8px] font-mono text-[#FF6B73]">
                3:4
              </span>
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white">
                  Front Panel Portrait Photo
                </p>
                <span className="text-[10px] font-mono text-[#DFB4BA] uppercase">
                  Fixed 3:4 Ratio
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-xs font-semibold shadow-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload & Crop'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelected}
                    className="hidden"
                  />
                </label>
                {avatarUrl.trim() && (
                  <button
                    type="button"
                    onClick={handleOpenExistingCropper}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#FF5E67]/50 bg-[#E51923]/20 hover:bg-[#E51923] text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Crop &amp; Rotate</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Or paste photo URL..."
                className="w-full px-3 py-1.5 rounded-xl bg-[#270308]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="card-name" className="text-xs text-[#F0C8CE] block">
                Full Name
              </label>
              <input
                id="card-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="card-clg-id" className="text-xs text-[#F0C8CE] block">
                College ID / Roll No.
              </label>
              <input
                id="card-clg-id"
                type="text"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                placeholder="e.g., S230743 or 22CS1042"
                className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {isAdminEdit && (
              <>
                <div className="space-y-1 sm:col-span-3">
                  <label htmlFor="card-tier" className="text-xs text-[#F0C8CE] block">
                    Club Category / Tier
                  </label>
                  <select
                    id="card-tier"
                    value={memberTier}
                    disabled={Boolean(target.isPrimaryManager)}
                    onChange={(e) => setMemberTier(e.target.value as MemberTier)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] disabled:opacity-65"
                  >
                    {MEMBER_TIERS.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {tier.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-3">
                  <label htmlFor="card-role" className="text-xs text-[#F0C8CE] block">
                    Club Role / Title (Front Panel)
                  </label>
                  <input
                    id="card-role"
                    type="text"
                    value={clubTitle}
                    onChange={(e) => setClubTitle(e.target.value)}
                    placeholder="e.g., Male Coordinator, Female Coordinator, Photographer, Website Manager"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                  />
                </div>
              </>
            )}

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="card-branch" className="text-xs text-[#F0C8CE] block">
                Branch / Department
              </label>
              <input
                id="card-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="e.g., Computer Science"
                className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="card-year" className="text-xs text-[#F0C8CE] block">
                Grad Year
              </label>
              <input
                id="card-year"
                type="text"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="2027"
                className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="card-bio" className="text-xs text-[#F0C8CE] block">
              Short Bio (Back Panel)
            </label>
            <textarea
              id="card-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Visual storytelling, concert photography, and aftermovie editing..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
            />
          </div>

          <div className="pt-2 border-t border-[#FFF6F7]/14 space-y-3">
            <p className="text-xs font-mono uppercase tracking-wider text-[#FF6B73]">
              Social Media &amp; Portfolio Accounts (Back Panel)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="card-ig" className="text-xs text-[#DFB4BA] block">
                  Instagram URL
                </label>
                <input
                  id="card-ig"
                  type="text"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/username"
                  className="w-full px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="card-li" className="text-xs text-[#DFB4BA] block">
                  LinkedIn URL
                </label>
                <input
                  id="card-li"
                  type="text"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="card-gh" className="text-xs text-[#DFB4BA] block">
                  GitHub URL
                </label>
                <input
                  id="card-gh"
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="card-port" className="text-xs text-[#DFB4BA] block">
                  Portfolio / Behance / Vimeo
                </label>
                <input
                  id="card-port"
                  type="text"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://behance.net/username"
                  className="w-full px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#F0C8CE] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="glass-cta-crimson px-6 py-2 rounded-full disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save ID Card'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
