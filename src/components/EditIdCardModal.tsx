import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Crop, Upload, X } from 'lucide-react';
import {
  CLUB_CRAFT_ROLES,
  resolveClubCraftRole,
  USER_ROLES,
  type ClubCraftRole,
  type UserProfile,
  type UserRole,
} from '../types.ts';
import { patchAdminUser, updateMyProfile, uploadPreviewImage } from '../lib/api.ts';
import { useToast } from '../context/ToastContext.tsx';
import { PortraitCropper } from './PortraitCropper.tsx';
import { ClubRoleEmblem } from './ClubRoleEmblem.tsx';

interface EditIdCardModalProps {
  target: UserProfile | null;
  isAdminEdit: boolean;
  isMainAdmin?: boolean;
  onClose: () => void;
  onSaved: (updated: UserProfile) => void;
}

export function EditIdCardModal({
  target,
  isAdminEdit,
  isMainAdmin = false,
  onClose,
  onSaved,
}: EditIdCardModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [craftRole, setCraftRole] = useState<ClubCraftRole>('CONTENT CREATOR');
  const [role, setRole] = useState<UserRole>('member');
  const [collegeId, setCollegeId] = useState('');
  const [branchYear, setBranchYear] = useState('');
  const [clgMail, setClgMail] = useState('');
  const [personalMail, setPersonalMail] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [otherLinkUrl, setOtherLinkUrl] = useState('');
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
    setName((target.name ?? '').toUpperCase());
    setCraftRole(resolveClubCraftRole(target.clubTitle, target.role));
    setRole(target.role ?? 'member');
    setCollegeId((target.clgId ?? target.collegeId ?? '').toUpperCase());
    setBranchYear((target.branchYear ?? target.branch ?? '').toUpperCase());
    setClgMail((target.clgMail ?? target.email ?? '').toLowerCase());
    setPersonalMail((target.personalMail ?? '').toLowerCase());
    setMobileNo(target.mobileNo ?? '');
    setBio(target.bio ?? '');
    setAvatarUrl(target.avatarUrl ?? '');
    setInstagramUrl(target.instagramUrl ?? '');
    setLinkedinUrl(target.linkedinUrl ?? '');
    setOtherLinkUrl(target.otherLinkUrl ?? target.portfolioUrl ?? '');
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

  const handleSelectCraftRole = (nextCraft: ClubCraftRole) => {
    setCraftRole(nextCraft);
  };

  const canChangeAccessRole = Boolean(
    isAdminEdit && !target.isPrimaryManager && (isMainAdmin || target.role !== 'admin'),
  );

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
      const commonPatch = {
        personalMail: personalMail.trim().toLowerCase() || null,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        instagramUrl: instagramUrl.trim() || null,
        otherLinkUrl: otherLinkUrl.trim() || null,
        portfolioUrl: otherLinkUrl.trim() || null,
      };

      const nextAccessRole: UserRole = !isMainAdmin && role === 'admin' ? 'member' : role;

      const updated = isAdminEdit
        ? await patchAdminUser(target.id, {
            ...commonPatch,
            name: name.trim().toUpperCase(),
            clgId: collegeId.trim().toUpperCase() || null,
            collegeId: collegeId.trim().toUpperCase() || null,
            branchYear: branchYear.trim().toUpperCase() || 'MEDIA & DESIGN',
            branch: branchYear.trim().toUpperCase() || 'MEDIA & DESIGN',
            clgMail: clgMail.trim().toLowerCase(),
            mobileNo: mobileNo.trim() || null,
            clubTitle: craftRole,
            ...(canChangeAccessRole ? { role: nextAccessRole } : {}),
          })
        : await updateMyProfile(commonPatch);

      onSaved(updated);
      showToast(`Saved crew pass details for ${updated.name}.`);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save crew pass.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || target.name || 'MC')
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
      aria-label={`Edit crew pass for ${target.name}`}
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
              {isAdminEdit ? 'ADMIN ROSTER EDITOR · ALL UPPERCASE' : 'MEMBER SELF-SERVICE · CREW PASS'}
            </p>
            <h2 className="font-display text-2xl font-bold text-white uppercase">
              {cropSource
                ? 'CROP & ROTATE ID PHOTO'
                : isAdminEdit
                  ? 'EDIT MEMBER CREW PASS'
                  : 'EDIT MY PASS / SOCIAL LINKS'}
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
                  <p className="text-xs font-medium text-white">Front Panel Portrait Photo</p>
                  <span className="text-[10px] font-mono text-[#DFB4BA] uppercase">
                    FIXED 3:4 RATIO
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

            {/* Roster Identity Fields: Editable for Admins, Read-only Summary for Members */}
            {isAdminEdit ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1">
                    <label htmlFor="card-clg-id" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      CLG ID
                    </label>
                    <input
                      id="card-clg-id"
                      type="text"
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value.toUpperCase())}
                      placeholder="S230744"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono uppercase text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="card-name" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      NAME *
                    </label>
                    <input
                      id="card-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value.toUpperCase())}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm uppercase text-[#FFF6F7]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label htmlFor="card-branch" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      BRANCH &amp; YEAR
                    </label>
                    <input
                      id="card-branch"
                      type="text"
                      value={branchYear}
                      onChange={(e) => setBranchYear(e.target.value.toUpperCase())}
                      placeholder="CSE - E2"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono uppercase text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="card-mobile" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      MOBILE NO (ADMIN ONLY)
                    </label>
                    <input
                      id="card-mobile"
                      type="text"
                      value={mobileNo}
                      onChange={(e) => setMobileNo(e.target.value)}
                      placeholder="9014988896"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label htmlFor="card-clg-mail" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      CLG MAIL (GOOGLE SIGN-IN) *
                    </label>
                    <input
                      id="card-clg-mail"
                      type="email"
                      required
                      value={clgMail}
                      onChange={(e) => setClgMail(e.target.value.toLowerCase())}
                      placeholder="s230744@rguktsklm.ac.in"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="card-personal-mail" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      PERSONAL MAIL (OPTIONAL SIGN-IN)
                    </label>
                    <input
                      id="card-personal-mail"
                      type="email"
                      value={personalMail}
                      onChange={(e) => setPersonalMail(e.target.value.toLowerCase())}
                      placeholder="name@gmail.com"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                    />
                  </div>
                </div>

                {/* Club Role & Craft Emblem Assignment (Exact 7 UPPERCASE Roles) */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-mono text-[#F0C8CE] uppercase">
                      ROLE &amp; PASS EMBLEM
                    </label>
                    <span className="text-[11px] font-mono text-[#DFB4BA]">
                      Auto-updates ID symbol
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CLUB_CRAFT_ROLES.map((item) => {
                      const selected = craftRole === item.id;
                      const isAdminOption = item.id === 'ADMIN';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectCraftRole(item.id)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? isAdminOption
                                ? 'bg-[#360910] border-[#E2B761]/75 text-[#F6DFA2]'
                                : 'bg-[#E51923]/25 border-[#FF5E67]/75 text-white'
                              : 'bg-[#220307]/85 border-[#FFF6F7]/14 text-[#DFB4BA] hover:text-white hover:border-[#FFF6F7]/30'
                          }`}
                        >
                          <span
                            className={`flex items-center justify-center w-8 h-8 rounded-lg border shrink-0 ${
                              selected && isAdminOption
                                ? 'bg-[#26050A] border-[#E2B761]/60 text-[#F6DFA2]'
                                : 'bg-[#2A0409] border-[#FFF6F7]/20 text-[#FFF6F7]'
                            }`}
                          >
                            <ClubRoleEmblem craftRole={item.id} className="w-4 h-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[11px] font-mono font-semibold truncate">
                              {item.label}
                            </span>
                            <span className="block text-[10px] text-[#DFB4BA] truncate">
                              {item.emblemTitle}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Access Level Selector (Independent of Club Craft Role) */}
                  <div className="space-y-1">
                    <label htmlFor="card-role-select" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                      PLATFORM ACCESS LEVEL
                    </label>
                    {target.isPrimaryManager ? (
                      <div className="px-3.5 py-2 rounded-xl bg-[#3A0C12] border border-[#E2B761]/60 text-xs font-mono uppercase text-[#F6DFA2]">
                        MAIN ADMIN (PROTECTED)
                      </div>
                    ) : (
                      <select
                        id="card-role-select"
                        value={role}
                        disabled={!canChangeAccessRole}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3.5 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] disabled:opacity-65"
                      >
                        {USER_ROLES.filter(
                          (r) => r.id !== 'admin' || isMainAdmin || role === 'admin',
                        ).map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <p className="text-[11px] text-[#DFB4BA]/85">
                      {target.isPrimaryManager
                        ? 'Main Admin access is permanently protected. You can still choose any Club Craft Role emblem above.'
                        : isMainAdmin
                          ? 'Independent of Club Role — e.g., a PHOTOGRAPHER can also hold COORDINATOR or ADMIN access.'
                          : 'Only Main Admin can assign or modify Admin access.'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl bg-[#220307]/85 border border-[#FFF6F7]/14 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono tracking-wider uppercase text-[#FF6B73]">
                        {collegeId || 'CREW PASS'} · {branchYear || 'MEDIA CLUB'}
                      </p>
                      <p className="font-display text-lg font-bold text-white uppercase truncate">
                        {name}
                      </p>
                      <p className="text-xs font-mono text-[#DFB4BA] truncate">{clgMail}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#2A0409] border border-[#FFF6F7]/20">
                        <ClubRoleEmblem craftRole={craftRole} className="w-4 h-4 text-[#FFF6F7]" />
                        <span className="text-[10px] font-mono text-white uppercase">
                          {craftRole}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono uppercase tracking-wider text-[#F6DFA2]">
                        {target.isPrimaryManager
                          ? 'MAIN ADMIN'
                          : target.role === 'admin'
                            ? 'ADMIN'
                            : target.role === 'coordinator'
                              ? 'COORDINATOR'
                              : 'MEMBER'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="card-personal-mail-self" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                    PERSONAL EMAIL (OPTIONAL — ALSO WORKS FOR GOOGLE SIGN-IN)
                  </label>
                  <input
                    id="card-personal-mail-self"
                    type="email"
                    value={personalMail}
                    onChange={(e) => setPersonalMail(e.target.value.toLowerCase())}
                    placeholder="yourname@gmail.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label htmlFor="card-bio" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                SHORT BIO (BACK PANEL)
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
                SOCIAL LINKS (DISPLAYED AS ICON BUTTONS ON YOUR CREW PASS)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="card-li" className="text-xs font-mono text-[#DFB4BA] block uppercase">
                    LINKEDIN URL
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
                  <label htmlFor="card-ig" className="text-xs font-mono text-[#DFB4BA] block uppercase">
                    INSTAGRAM URL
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
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="card-other" className="text-xs font-mono text-[#DFB4BA] block uppercase">
                    OTHER LINK / PORTFOLIO / BEHANCE / YOUTUBE
                  </label>
                  <input
                    id="card-other"
                    type="text"
                    value={otherLinkUrl}
                    onChange={(e) => setOtherLinkUrl(e.target.value)}
                    placeholder="https://behance.net/username or https://youtube.com/@channel"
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
                {saving ? 'Saving...' : 'Save Crew Pass'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
