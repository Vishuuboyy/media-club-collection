import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CalendarPlus,
  Check,
  Edit3,
  Eye,
  LogIn,
  Plus,
  Shield,
  Star,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  createAdminEvent,
  createAdminUser,
  deleteAdminProject,
  deleteAdminUser,
  fetchAdminProjects,
  fetchAdminUsers,
  fetchEvents,
  patchAdminProject,
  patchAdminUser,
  uploadPreviewImage,
} from '../lib/api.ts';
import {
  ACADEMIC_YEARS,
  CLUB_CRAFT_ROLES,
  COMMON_TOOLS,
  CONTRIBUTION_ROLES,
  PROJECT_CATEGORIES,
  resolveClubCraftRole,
  type ClubCraftRole,
  type EventSummary,
  type ProjectItem,
  type UserProfile,
  type UserRole,
} from '../types.ts';
import { MediaImage } from '../components/MediaImage.tsx';
import { CreatorAvatar } from '../components/CreatorAvatar.tsx';
import { ClubRoleEmblem } from '../components/ClubRoleEmblem.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';
import { EditIdCardModal } from '../components/EditIdCardModal.tsx';

type AdminTab = 'pending' | 'works' | 'members' | 'events';

function formatJoinDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getAccessLabel(role: UserRole, isPrimaryManager?: boolean): string {
  if (isPrimaryManager) return 'MAIN ADMIN';
  if (role === 'admin') return 'ADMIN';
  if (role === 'coordinator') return 'COORDINATOR';
  return 'MEMBER';
}

export function AdminDashboardPage() {
  const {
    firebaseUser,
    profile,
    accessDeniedError,
    loading: authLoading,
    signingIn,
    isAdmin,
    isMainAdmin,
    signIn,
    signOut,
    refreshProfile,
  } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('pending');
  const [allProjects, setAllProjects] = useState<ProjectItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const [previewProject, setPreviewProject] = useState<ProjectItem | null>(null);
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editEventId, setEditEventId] = useState<string>('');
  const [editTools, setEditTools] = useState<string[]>([]);
  const [editCredits, setEditCredits] = useState<
    Array<{ userId: number; contributionRole: string }>
  >([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [eventName, setEventName] = useState('');
  const [eventYear, setEventYear] = useState<string>(ACADEMIC_YEARS[0]);
  const [eventDate, setEventDate] = useState('2026-12-15');
  const [eventDesc, setEventDesc] = useState('');
  const [eventCover, setEventCover] = useState(
    '/src/assets/images/photo_robotics_keynote_1796884025113.jpg',
  );
  const [uploadingCover, setUploadingCover] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);

  const [memberCraftFilter, setMemberCraftFilter] = useState<'all' | ClubCraftRole>('all');
  const [showOptionalCardFields, setShowOptionalCardFields] = useState(false);
  const [newMemberCollegeId, setNewMemberCollegeId] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberBranch, setNewMemberBranch] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const [newMemberPersonalMail, setNewMemberPersonalMail] = useState('');
  const [newMemberMobileNo, setNewMemberMobileNo] = useState('');
  const [newMemberCraftRole, setNewMemberCraftRole] = useState<ClubCraftRole>('PHOTOGRAPHER');
  const [newMemberAccessRole, setNewMemberAccessRole] = useState<UserRole>('member');
  const [newMemberAvatar, setNewMemberAvatar] = useState('');
  const [newMemberIg, setNewMemberIg] = useState('');
  const [newMemberLi, setNewMemberLi] = useState('');
  const [newMemberPort, setNewMemberPort] = useState('');
  const [uploadingMemberPhoto, setUploadingMemberPhoto] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [memberPendingRemoval, setMemberPendingRemoval] = useState<UserProfile | null>(null);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [projData, userData, eventData] = await Promise.all([
        fetchAdminProjects('all'),
        fetchAdminUsers(),
        fetchEvents(),
      ]);
      setAllProjects(projData);
      setUsers(userData);
      setEvents(eventData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const startEditing = (project: ProjectItem) => {
    setEditingId(project.id);
    setEditTitle(project.title);
    setEditCategory(project.category);
    setEditEventId(project.eventId ? String(project.eventId) : '');
    setEditTools(project.toolsUsed);
    setEditCredits(
      project.credits.map((c) => ({
        userId: c.userId,
        contributionRole: c.contributionRole,
      })),
    );
  };

  const saveEditAndOptionalStatus = async (
    projectId: number,
    nextStatus?: 'approved' | 'rejected',
  ) => {
    try {
      const updated = await patchAdminProject(projectId, {
        title: editTitle.trim(),
        category: editCategory,
        eventId: editEventId ? Number(editEventId) : null,
        toolsUsed: editTools,
        credits: editCredits.filter((c) => c.userId > 0 && c.contributionRole.trim().length > 0),
        status: nextStatus,
      });
      setAllProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      setEditingId(null);
      showToast(
        nextStatus === 'approved'
          ? `Approved and published "${updated.title}".`
          : `Saved updates to "${updated.title}".`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleStatusChange = async (project: ProjectItem, status: 'approved' | 'rejected') => {
    try {
      const updated = await patchAdminProject(project.id, { status });
      setAllProjects((prev) => prev.map((p) => (p.id === project.id ? updated : p)));
      showToast(
        status === 'approved'
          ? `Published "${project.title}" to the public archive.`
          : `Rejected "${project.title}".`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Moderation action failed.', 'error');
    }
  };

  const handleToggleFeatured = async (project: ProjectItem) => {
    try {
      const updated = await patchAdminProject(project.id, { isFeatured: !project.isFeatured });
      setAllProjects((prev) => prev.map((p) => (p.id === project.id ? updated : p)));
      showToast(
        updated.isFeatured
          ? `Pinned "${project.title}" to Featured Works.`
          : `Removed "${project.title}" from Featured Works.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update Featured status.', 'error');
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    try {
      await deleteAdminProject(projectId);
      setAllProjects((prev) => prev.filter((p) => p.id !== projectId));
      setConfirmDeleteId(null);
      showToast('Project permanently removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleChangeMemberCraftRole = async (
    target: UserProfile,
    nextCraftRole: ClubCraftRole,
  ) => {
    try {
      const updated = await patchAdminUser(target.id, {
        clubTitle: nextCraftRole,
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...updated } : u)));
      if (profile && target.id === profile.id) {
        await refreshProfile();
      }
      showToast(`Updated ${target.name} club role to ${nextCraftRole}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change club role.', 'error');
    }
  };

  const handleChangeMemberAccessRole = async (
    target: UserProfile,
    nextAccessRole: UserRole,
  ) => {
    try {
      const updated = await patchAdminUser(target.id, {
        role: nextAccessRole,
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...updated } : u)));
      if (profile && target.id === profile.id) {
        await refreshProfile();
      }
      showToast(
        `Updated ${target.name} access to ${getAccessLabel(updated.role, updated.isPrimaryManager)}.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change access level.', 'error');
    }
  };

  const handleMemberPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMemberPhoto(true);
    try {
      const url = await uploadPreviewImage(file);
      setNewMemberAvatar(url);
      showToast('Member portrait uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingMemberPhoto(false);
    }
  };

  const handleNewClgIdChange = (rawVal: string) => {
    const upper = rawVal.toUpperCase();
    setNewMemberCollegeId(upper);
    if (!emailManuallyEdited) {
      const cleaned = upper.trim().toLowerCase();
      setNewMemberEmail(cleaned ? `${cleaned}@rguktsklm.ac.in` : '');
    }
  };

  const handleCreateMember = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingMember(true);
    try {
      const effectiveRole: UserRole =
        !isMainAdmin && newMemberAccessRole === 'admin' ? 'member' : newMemberAccessRole;
      const upperClgId = newMemberCollegeId.trim().toUpperCase();
      const computedEmail =
        newMemberEmail.trim().toLowerCase() ||
        (upperClgId ? `${upperClgId.toLowerCase()}@rguktsklm.ac.in` : '');

      const created = await createAdminUser({
        name: newMemberName.trim().toUpperCase(),
        email: computedEmail,
        clgMail: computedEmail,
        personalMail: newMemberPersonalMail.trim().toLowerCase() || null,
        mobileNo: newMemberMobileNo.trim() || null,
        role: effectiveRole,
        clubTitle: newMemberCraftRole,
        collegeId: upperClgId || null,
        clgId: upperClgId || null,
        branch: newMemberBranch.trim().toUpperCase() || 'MEDIA & DESIGN',
        branchYear: newMemberBranch.trim().toUpperCase() || 'MEDIA & DESIGN',
        avatarUrl: newMemberAvatar.trim() || null,
        instagramUrl: newMemberIg.trim() || null,
        linkedinUrl: newMemberLi.trim() || null,
        portfolioUrl: newMemberPort.trim() || null,
        otherLinkUrl: newMemberPort.trim() || null,
      });
      setUsers((prev) => [created, ...prev]);
      setNewMemberCollegeId('');
      setNewMemberName('');
      setNewMemberBranch('');
      setNewMemberEmail('');
      setEmailManuallyEdited(false);
      setNewMemberPersonalMail('');
      setNewMemberMobileNo('');
      setNewMemberCraftRole('PHOTOGRAPHER');
      setNewMemberAccessRole('member');
      setNewMemberAvatar('');
      setNewMemberIg('');
      setNewMemberLi('');
      setNewMemberPort('');
      setShowOptionalCardFields(false);
      showToast(
        `Added ${created.name} (${created.clgId || created.email}) — ${created.clubTitle} · ${getAccessLabel(created.role, created.isPrimaryManager)}.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add member.', 'error');
    } finally {
      setCreatingMember(false);
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberPendingRemoval) return;
    const target = memberPendingRemoval;
    setRemovingUserId(target.id);
    try {
      await deleteAdminUser(target.id);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setMemberPendingRemoval(null);
      showToast(`Removed ${target.name} from the club roster.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove member.', 'error');
    } finally {
      setRemovingUserId(null);
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadPreviewImage(file);
      setEventCover(url);
      showToast('Event cover banner uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingEvent(true);
    try {
      const created = await createAdminEvent({
        name: eventName.trim(),
        academicYear: eventYear,
        eventDate,
        description: eventDesc.trim(),
        coverImageUrl: eventCover.trim(),
      });
      setEvents((prev) => [created, ...prev]);
      setEventName('');
      setEventDesc('');
      showToast(`Created event "${created.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create event.', 'error');
    } finally {
      setCreatingEvent(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="h-72 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20">
        <div className="studio-surface glass-card-3d rounded-3xl p-8 sm:p-12 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#E51923]/20 border border-[#FF5E67]/40 flex items-center justify-center mx-auto text-[#FF6B73] shadow-lg">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Admin Access Required
          </h1>
          <p className="text-sm text-[#DFB4BA] max-w-md mx-auto leading-relaxed">
            {profile
              ? 'This workspace is restricted strictly to users with the Admin role.'
              : firebaseUser
                ? accessDeniedError ||
                  'Your signed-in account does not have Admin access to the dashboard.'
                : 'Sign in with Google using an authorized Admin account to access the Admin Dashboard.'}
          </p>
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
          ) : !profile ? (
            <button
              type="button"
              onClick={() => signOut()}
              className="glass-cta-frost inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-semibold cursor-pointer"
            >
              <span>Sign Out ({firebaseUser.email})</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const pendingProjects = allProjects.filter((p) => p.status === 'pending');

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#FFF6F7]/14">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
              Editorial Control Room
            </p>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider border ${
                isMainAdmin
                  ? 'bg-[#3A0C12] border-[#E2B761]/65 text-[#F6DFA2]'
                  : 'bg-[#2A0409] border-[#FFF6F7]/20 text-[#FFF6F7]'
              }`}
            >
              {isMainAdmin ? 'MAIN ADMIN' : 'ADMIN'}
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Admin <span className="italic font-semibold text-[#FFE0E4]">Dashboard</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface">
          {(
            [
              { id: 'pending', label: `Pending Queue (${pendingProjects.length})` },
              { id: 'works', label: `All Works (${allProjects.length})` },
              { id: 'members', label: `Manage Members (${users.length})` },
              { id: 'events', label: `Events (${events.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap font-mono tabular-nums cursor-pointer ${
                tab === item.id
                  ? 'glass-cta-crimson text-white'
                  : 'text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
          ))}
        </div>
      ) : tab === 'pending' ? (
        <section className="space-y-5">
          {pendingProjects.length === 0 ? (
            <div className="studio-surface glass-card-3d rounded-3xl p-12 text-center space-y-2">
              <p className="font-display text-2xl font-semibold text-white">
                Moderation queue is clear
              </p>
              <p className="text-sm text-[#DFB4BA]">
                New contributor submissions will appear here for review before going live.
              </p>
            </div>
          ) : (
            pendingProjects.map((project) => {
              const isEditing = editingId === project.id;
              return (
                <div key={project.id} className="studio-surface glass-card-3d rounded-3xl p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <button
                      type="button"
                      onClick={() => setPreviewProject(project)}
                      className="lg:col-span-4 aspect-[16/10] rounded-2xl overflow-hidden border border-[#FFF6F7]/16 bg-[#180205] relative group cursor-pointer shadow-lg"
                    >
                      <MediaImage
                        src={project.thumbnailUrl || project.mediaUrl}
                        alt={project.title}
                        isVideo={project.mediaType === 'youtube'}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#240308]/85 backdrop-blur-md text-xs text-[#FFF6F7] border border-[#FFF6F7]/20">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </span>
                    </button>

                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#DFB4BA]">
                            <span className="text-[#FF6B73] font-semibold">Pending Review</span>
                            {' · '}
                            <span className="text-white">{project.category}</span>
                            {project.eventName ? ` · ${project.eventName}` : ''}
                            {' · '}
                            <span className="font-mono tabular-nums">{project.academicYear}</span>
                          </p>
                          <h2 className="font-display text-2xl font-bold text-white mt-1">
                            {project.title}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingId(null) : startEditing(project)
                            }
                            className="glass-cta-frost inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#FFF6F7] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isEditing ? 'Close Editor' : 'Edit Credits & Tags'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(project, 'approved')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#FFF0F2] text-xs font-semibold text-[#280308] shadow-md cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(project, 'rejected')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#FFF6F7]/18 hover:border-[#FF5E67]/70 hover:text-[#FF6B73] text-xs font-medium text-[#DFB4BA] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-[#F0C8CE] leading-relaxed">
                        {project.description}
                      </p>

                      <div className="text-xs text-[#DFB4BA] space-y-1 pt-2 border-t border-[#FFF6F7]/12">
                        <p>
                          Tools:{' '}
                          <span className="text-white">
                            {project.toolsUsed.length > 0 ? project.toolsUsed.join(' · ') : 'None'}
                          </span>
                        </p>
                        <p>
                          Credits:{' '}
                          <span className="text-white">
                            {project.credits
                              .map((c) => `${c.user.name} (${c.contributionRole})`)
                              .join(', ') || 'None'}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-5 border-t border-[#FFF6F7]/14 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
                          placeholder="Title"
                        />
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="px-3.5 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
                        >
                          {PROJECT_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editEventId}
                          onChange={(e) => setEditEventId(e.target.value)}
                          className="px-3.5 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
                        >
                          <option value="">No Event</option>
                          {events.map((ev) => (
                            <option key={ev.id} value={String(ev.id)}>
                              {ev.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {COMMON_TOOLS.map((tool) => {
                          const active = editTools.includes(tool);
                          return (
                            <button
                              key={tool}
                              type="button"
                              onClick={() =>
                                setEditTools((prev) =>
                                  prev.includes(tool)
                                    ? prev.filter((t) => t !== tool)
                                    : [...prev, tool],
                                )
                              }
                              className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                                active
                                  ? 'glass-cta-crimson text-white'
                                  : 'bg-[#220307]/75 border border-[#FFF6F7]/15 text-[#DFB4BA]'
                              }`}
                            >
                              {tool}
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#F0C8CE]">
                            Assigned Credits
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (users[0]) {
                                setEditCredits((prev) => [
                                  ...prev,
                                  { userId: users[0].id, contributionRole: CONTRIBUTION_ROLES[0] },
                                ]);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs text-[#FF6B73] hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Credit</span>
                          </button>
                        </div>
                        {editCredits.map((cr, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                            <select
                              value={cr.userId}
                              onChange={(e) =>
                                setEditCredits((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, userId: Number(e.target.value) } : item,
                                  ),
                                )
                              }
                              className="col-span-5 px-3 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-xs text-[#FFF6F7]"
                            >
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={cr.contributionRole}
                              onChange={(e) =>
                                setEditCredits((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, contributionRole: e.target.value } : item,
                                  ),
                                )
                              }
                              className="col-span-6 px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditCredits((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="col-span-1 p-2 text-[#DFB4BA] hover:text-white cursor-pointer"
                              aria-label="Remove credit row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditAndOptionalStatus(project.id)}
                          className="glass-cta-frost px-4 py-2 rounded-full text-xs font-medium text-[#FFF6F7] cursor-pointer"
                        >
                          Save Edits
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditAndOptionalStatus(project.id, 'approved')}
                          className="glass-cta-crimson px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
                        >
                          Save & Approve
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      ) : tab === 'works' ? (
        <section className="studio-surface glass-card-3d rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#FFF6F7]/14 text-xs text-[#DFB4BA]">
                  <th className="py-3.5 px-5 font-medium">Project</th>
                  <th className="py-3.5 px-4 font-medium">Category & Event</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium">Featured</th>
                  <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FFF6F7]/10 text-sm">
                {allProjects.map((project) => (
                  <tr key={project.id} className="hover:bg-[#FFF6F7]/[0.04] transition-colors">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => setPreviewProject(project)}
                        className="font-medium text-white hover:text-[#FF6B73] text-left cursor-pointer transition-colors"
                      >
                        {project.title}
                      </button>
                      <p className="text-xs text-[#DFB4BA] font-mono tabular-nums mt-0.5">
                        {project.academicYear} · {project.projectDate}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#DFB4BA]">
                      <span className="text-white">{project.category}</span>
                      {project.eventName ? ` · ${project.eventName}` : ''}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span
                        className={
                          project.status === 'approved'
                            ? 'text-emerald-300'
                            : project.status === 'pending'
                              ? 'text-[#FFE0E4]'
                              : 'text-[#FF6B73]'
                        }
                      >
                        {project.status === 'approved'
                          ? 'Approved'
                          : project.status === 'pending'
                            ? 'Pending'
                            : 'Rejected'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(project)}
                        disabled={project.status !== 'approved'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer disabled:opacity-35 ${
                          project.isFeatured
                            ? 'bg-[#E51923]/30 border border-[#FF5E67]/60 text-white shadow-sm'
                            : 'bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/14 text-[#DFB4BA] hover:text-white'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            project.isFeatured ? 'fill-[#FF545E] text-[#FF545E]' : ''
                          }`}
                        />
                        <span>{project.isFeatured ? 'Featured' : 'Feature'}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {project.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(project, 'approved')}
                            className="px-3 py-1.5 rounded-full bg-white text-[#280308] hover:bg-[#FFF0F2] text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {confirmDeleteId === project.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(project.id)}
                              className="glass-cta-crimson px-3 py-1.5 rounded-full text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-full border border-[#FFF6F7]/18 text-xs text-[#DFB4BA] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(project.id)}
                            className="p-2 rounded-xl border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-[#FF6B73] hover:border-[#FF5E67]/50 cursor-pointer"
                            aria-label={`Delete ${project.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'members' ? (
        <section className="space-y-6">
          {/* Add Member / Pre-approve Access Form */}
          <form
            onSubmit={handleCreateMember}
            className="studio-surface glass-card-3d rounded-3xl p-6 space-y-5 border border-[#FF5E67]/35"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#FF6B73]">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Member / Pre-approve Access</span>
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Issue a Backstage Crew Pass
                </h2>
              </div>
              <p className="text-xs text-[#DFB4BA] max-w-sm sm:text-right">
                CLG ID, Name, Branch &amp; Year, and Role auto-format to ALL UPPERCASE. Typing CLG
                ID auto-fills the default <span className="font-mono">@rguktsklm.ac.in</span> mail.
              </p>
            </div>

            {/* Row 1: CLG ID, NAME, BRANCH & YEAR, MOBILE NO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
              <div className="lg:col-span-2 space-y-1">
                <label htmlFor="add-member-clg-id" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  CLG ID *
                </label>
                <input
                  id="add-member-clg-id"
                  type="text"
                  required
                  value={newMemberCollegeId}
                  onChange={(e) => handleNewClgIdChange(e.target.value)}
                  placeholder="S230744"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono uppercase text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-4 space-y-1">
                <label htmlFor="add-member-name" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  NAME *
                </label>
                <input
                  id="add-member-name"
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value.toUpperCase())}
                  placeholder="e.g., PRANAV"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm uppercase text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-3 space-y-1">
                <label htmlFor="add-member-branch" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  BRANCH &amp; YEAR *
                </label>
                <input
                  id="add-member-branch"
                  type="text"
                  required
                  value={newMemberBranch}
                  onChange={(e) => setNewMemberBranch(e.target.value.toUpperCase())}
                  placeholder="CSE - E2"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono uppercase text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-3 space-y-1">
                <label htmlFor="add-member-mobile" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  MOBILE NO (ADMIN ONLY)
                </label>
                <input
                  id="add-member-mobile"
                  type="text"
                  value={newMemberMobileNo}
                  onChange={(e) => setNewMemberMobileNo(e.target.value)}
                  placeholder="9014988896"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>
            </div>

            {/* Row 2: CLG MAIL, PERSONAL MAIL, CLUB ROLE & EMBLEM, ACCESS LEVEL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
              <div className="lg:col-span-3 space-y-1">
                <label htmlFor="add-member-email" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  CLG MAIL *
                </label>
                <input
                  id="add-member-email"
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => {
                    setEmailManuallyEdited(true);
                    setNewMemberEmail(e.target.value.toLowerCase());
                  }}
                  placeholder="s230744@rguktsklm.ac.in"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-3 space-y-1">
                <label htmlFor="add-member-personal-mail" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  PERSONAL MAIL (OPTIONAL)
                </label>
                <input
                  id="add-member-personal-mail"
                  type="email"
                  value={newMemberPersonalMail}
                  onChange={(e) => setNewMemberPersonalMail(e.target.value.toLowerCase())}
                  placeholder="name@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/55 focus:border-[#FF5E67] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-4 space-y-1">
                <label htmlFor="add-member-craft-role" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  CLUB ROLE &amp; EMBLEM *
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className={`flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${
                      newMemberAccessRole === 'admin'
                        ? 'bg-[#2A060B] border-[#E2B761]/65 text-[#F6DFA2]'
                        : 'bg-[#2A0409] border-[#FFF6F7]/24 text-[#FFF6F7]'
                    }`}
                    title={newMemberCraftRole}
                  >
                    <ClubRoleEmblem craftRole={newMemberCraftRole} className="w-[18px] h-[18px]" />
                  </span>
                  <select
                    id="add-member-craft-role"
                    value={newMemberCraftRole}
                    onChange={(e) => setNewMemberCraftRole(e.target.value as ClubCraftRole)}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-xs font-mono uppercase text-[#FFF6F7] focus:border-[#FF5E67] focus:outline-none cursor-pointer"
                  >
                    {CLUB_CRAFT_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-1">
                <label htmlFor="add-member-access-role" className="text-xs font-mono text-[#F0C8CE] block uppercase">
                  ACCESS LEVEL *
                </label>
                <select
                  id="add-member-access-role"
                  value={newMemberAccessRole}
                  onChange={(e) => setNewMemberAccessRole(e.target.value as UserRole)}
                  className={`w-full px-3 py-2.5 rounded-xl bg-[#220307] border text-xs font-mono uppercase focus:outline-none cursor-pointer ${
                    newMemberAccessRole === 'admin'
                      ? 'border-[#E2B761]/65 text-[#F6DFA2]'
                      : 'border-[#FFF6F7]/15 text-[#FFF6F7] focus:border-[#FF5E67]'
                  }`}
                >
                  <option value="member">MEMBER</option>
                  <option value="coordinator">COORDINATOR</option>
                  {isMainAdmin && <option value="admin">ADMIN</option>}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowOptionalCardFields((prev) => !prev)}
                  className="text-xs text-[#DFB4BA] hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  {showOptionalCardFields
                    ? 'Hide optional portrait & social links'
                    : '+ Add optional Portrait & Social Links'}
                </button>
                <span className="text-[11px] font-mono text-[#DFB4BA]/90 uppercase">
                  {newMemberCraftRole} · {getAccessLabel(newMemberAccessRole)}
                  {newMemberAccessRole === 'admin' ? ' · GOLD PASS RIM' : ''}
                </span>
              </div>

              <button
                type="submit"
                disabled={creatingMember || uploadingMemberPhoto}
                className="glass-cta-crimson py-2.5 px-6 rounded-xl disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {creatingMember ? 'Adding...' : 'Add Member'}
              </button>
            </div>

            {showOptionalCardFields && (
              <div className="space-y-3.5 pt-3 border-t border-[#FFF6F7]/12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl glass-cta-frost text-xs font-medium text-[#FFF6F7] cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingMemberPhoto
                        ? '...'
                        : newMemberAvatar
                          ? 'Photo Ready'
                          : 'Upload Portrait'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleMemberPhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={newMemberLi}
                    onChange={(e) => setNewMemberLi(e.target.value)}
                    placeholder="LinkedIn URL (optional)"
                    className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                  />
                  <input
                    type="text"
                    value={newMemberIg}
                    onChange={(e) => setNewMemberIg(e.target.value)}
                    placeholder="Instagram URL (optional)"
                    className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                  />
                  <input
                    type="text"
                    value={newMemberPort}
                    onChange={(e) => setNewMemberPort(e.target.value)}
                    placeholder="Other Link URL (optional)"
                    className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                  />
                </div>
              </div>
            )}
          </form>

          {/* Role Hierarchy Summary + 7-Role Craft Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-mono uppercase tracking-wider text-[#DFB4BA]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[#F6DFA2]">
                  {users.filter((u) => u.isPrimaryManager).length} MAIN ADMIN
                </span>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span className="text-[#F6DFA2]/85">
                  {users.filter((u) => !u.isPrimaryManager && u.role === 'admin').length} ADMINS
                </span>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span className="text-[#FFE0E4]">
                  {users.filter((u) => u.role === 'coordinator').length} COORDINATORS
                </span>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span>
                  {users.filter((u) => u.role === 'member').length} MEMBERS
                </span>
              </div>
              <span className="normal-case font-sans text-xs text-[#DFB4BA]/85">
                {isMainAdmin
                  ? 'Access Level & Club Role are independent — assign any combination freely.'
                  : 'Access Level & Club Role are independent. Only Main Admin can grant or edit Admin access.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface">
                <button
                  type="button"
                  onClick={() => setMemberCraftFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all whitespace-nowrap ${
                    memberCraftFilter === 'all'
                      ? 'glass-cta-crimson text-white font-semibold'
                      : 'text-[#DFB4BA] hover:text-white'
                  }`}
                >
                  ALL ({users.length})
                </button>
                {CLUB_CRAFT_ROLES.map((r) => {
                  const count = users.filter(
                    (u) => resolveClubCraftRole(u.clubTitle, u.role) === r.id,
                  ).length;
                  const active = memberCraftFilter === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setMemberCraftFilter(r.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap transition-all ${
                        active
                          ? r.id === 'ADMIN'
                            ? 'bg-[#3A0C12] text-[#F6DFA2] border border-[#E2B761]/60 font-semibold'
                            : 'glass-cta-crimson text-white font-semibold'
                          : 'text-[#DFB4BA] hover:text-white border border-transparent'
                      }`}
                    >
                      <ClubRoleEmblem craftRole={r.id} className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {r.shortLabel} ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Registered & Pre-approved Members Table (Dual Access Level + Club Role Controls) */}
          <div className="studio-surface glass-card-3d rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#FFF6F7]/14 text-[11px] font-mono uppercase tracking-wider text-[#DFB4BA]">
                    <th className="py-3.5 px-4 font-medium">CLG ID</th>
                    <th className="py-3.5 px-4 font-medium">NAME</th>
                    <th className="py-3.5 px-4 font-medium">BRANCH &amp; YEAR</th>
                    <th className="py-3.5 px-4 font-medium">CLG MAIL</th>
                    <th className="py-3.5 px-4 font-medium">PERSONAL MAIL</th>
                    <th className="py-3.5 px-4 font-medium">MOBILE NO</th>
                    <th className="py-3.5 px-4 font-medium">ACCESS</th>
                    <th className="py-3.5 px-4 font-medium">CLUB ROLE</th>
                    <th className="py-3.5 px-4 font-medium text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FFF6F7]/10 text-sm">
                  {users
                    .filter(
                      (u) =>
                        memberCraftFilter === 'all' ||
                        resolveClubCraftRole(u.clubTitle, u.role) === memberCraftFilter,
                    )
                    .map((u) => {
                      const craft = resolveClubCraftRole(u.clubTitle, u.role);
                      const isAdminTier = Boolean(u.isPrimaryManager || u.role === 'admin');
                      const isSelf = Boolean(profile && profile.id === u.id);
                      const canEditRow =
                        isMainAdmin || (!u.isPrimaryManager && (u.role !== 'admin' || isSelf));
                      const canChangeAccess =
                        !u.isPrimaryManager &&
                        !isSelf &&
                        (isMainAdmin || u.role !== 'admin');
                      const canRemoveRow =
                        !u.isPrimaryManager &&
                        !isSelf &&
                        (isMainAdmin || u.role !== 'admin');
                      const displayClgId = (u.clgId ?? u.collegeId ?? '—').toUpperCase();
                      const displayName = u.name.toUpperCase();
                      const displayBranch = (u.branchYear ?? u.branch ?? '—').toUpperCase();
                      const displayClgMail = (u.clgMail ?? u.email).toLowerCase();
                      const displayPersonalMail = u.personalMail
                        ? u.personalMail.toLowerCase()
                        : '—';
                      return (
                        <tr key={u.id} className="hover:bg-[#FFF6F7]/[0.04] transition-colors">
                          <td className="py-3.5 px-4 text-xs font-mono font-semibold text-white whitespace-nowrap uppercase">
                            {displayClgId}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <CreatorAvatar name={displayName} avatarUrl={u.avatarUrl} size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium text-white uppercase truncate flex items-center gap-2 max-w-[230px]">
                                  <span className="truncate">{displayName}</span>
                                  {u.isPrimaryManager && (
                                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#F6DFA2] shrink-0">
                                      MAIN ADMIN
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] text-[#DFB4BA] truncate">
                                  <span className={u.uid ? 'text-emerald-300/90' : 'text-[#FFE0E4]/80'}>
                                    {u.uid ? 'Linked' : 'Pre-approved'}
                                  </span>{' '}
                                  · {formatJoinDate(u.createdAt)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono uppercase text-[#FFF6F7]/90 whitespace-nowrap">
                            {displayBranch}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-[#F0C8CE] whitespace-nowrap">
                            {displayClgMail}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-[#DFB4BA] whitespace-nowrap">
                            {displayPersonalMail}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#FFF6F7] whitespace-nowrap">
                            {u.mobileNo || '—'}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {u.isPrimaryManager ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#3A0C12] border border-[#E2B761]/65 text-[11px] font-mono uppercase text-[#F6DFA2]">
                                <Shield className="w-3 h-3" />
                                <span>MAIN ADMIN</span>
                              </span>
                            ) : (
                              <select
                                value={u.role}
                                disabled={!canChangeAccess}
                                onChange={(e) =>
                                  handleChangeMemberAccessRole(u, e.target.value as UserRole)
                                }
                                aria-label={`Assign access level for ${displayName}`}
                                className={`px-2.5 py-1.5 rounded-xl bg-[#220307] border text-[11px] font-mono uppercase cursor-pointer focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed ${
                                  u.role === 'admin'
                                    ? 'border-[#E2B761]/60 text-[#F6DFA2]'
                                    : u.role === 'coordinator'
                                      ? 'border-[#FF5E67]/50 text-[#FFE0E4]'
                                      : 'border-[#FFF6F7]/18 text-white'
                                }`}
                              >
                                <option value="member">MEMBER</option>
                                <option value="coordinator">COORDINATOR</option>
                                {(isMainAdmin || u.role === 'admin') && (
                                  <option value="admin">ADMIN</option>
                                )}
                              </select>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <span
                                className={`flex items-center justify-center w-7 h-7 rounded-full border shrink-0 ${
                                  isAdminTier
                                    ? 'bg-[#2A060B] border-[#E2B761]/60 text-[#F6DFA2]'
                                    : 'bg-[#2A0409] border-[#FFF6F7]/22 text-[#FFF6F7]'
                                }`}
                                title={craft}
                              >
                                <ClubRoleEmblem craftRole={craft} className="w-3.5 h-3.5" />
                              </span>
                              <select
                                value={craft}
                                disabled={!canEditRow}
                                onChange={(e) =>
                                  handleChangeMemberCraftRole(
                                    u,
                                    e.target.value as ClubCraftRole,
                                  )
                                }
                                aria-label={`Assign club role for ${displayName}`}
                                className="px-2 py-1.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/18 text-[11px] font-mono uppercase text-white cursor-pointer focus:border-[#E2B761] focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed"
                              >
                                {CLUB_CRAFT_ROLES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {canEditRow && (
                                <button
                                  type="button"
                                  onClick={() => setEditingMember(u)}
                                  className="glass-cta-frost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium text-[#FFF6F7] whitespace-nowrap cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3 text-[#EAECEF]" />
                                  <span>Edit</span>
                                </button>
                              )}

                              {canRemoveRow && (
                                <button
                                  type="button"
                                  onClick={() => setMemberPendingRemoval(u)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#FF5E67]/35 bg-[#E51923]/15 hover:bg-[#E51923] text-xs font-medium text-[#FFE0E4] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                                  aria-label={`Remove ${displayName}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCreateEvent}
            className="lg:col-span-5 studio-surface glass-card-3d rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#FF6B73] text-xs font-mono uppercase">
              <CalendarPlus className="w-4 h-4" />
              <span>Create Event Edition</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white">New Campus Event</h2>

            <div className="space-y-1.5">
              <label htmlFor="ev-name" className="text-xs text-[#F0C8CE] block">
                Event Name
              </label>
              <input
                id="ev-name"
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g., FilmFest 2027"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="ev-year" className="text-xs text-[#F0C8CE] block">
                  Academic Year
                </label>
                <select
                  id="ev-year"
                  value={eventYear}
                  onChange={(e) => setEventYear(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ev-date" className="text-xs text-[#F0C8CE] block">
                  Event Date
                </label>
                <input
                  id="ev-date"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ev-desc" className="text-xs text-[#F0C8CE] block">
                Short Description
              </label>
              <textarea
                id="ev-desc"
                rows={3}
                required
                value={eventDesc}
                onChange={(e) => setEventDesc(e.target.value)}
                placeholder="Describe the festival or event coverage..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="ev-cover" className="text-xs text-[#F0C8CE] block">
                Cover Banner URL or Upload
              </label>
              <div className="flex gap-2">
                <input
                  id="ev-cover"
                  type="text"
                  value={eventCover}
                  onChange={(e) => setEventCover(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-cta-frost text-xs font-medium text-[#FFF6F7] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingCover ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingEvent}
              className="glass-cta-crimson w-full py-2.5 rounded-full disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {creatingEvent ? 'Creating Event...' : 'Create Event Collection'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="studio-surface glass-card-3d rounded-3xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <div className="w-full sm:w-36 aspect-[16/10] rounded-2xl overflow-hidden bg-[#180205] shrink-0">
                  <MediaImage
                    src={ev.coverImageUrl}
                    alt={ev.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs text-[#DFB4BA] font-mono tabular-nums">
                    {ev.academicYear} · {ev.eventDate} · {ev.projectCount ?? 0} approved works
                  </p>
                  <h3 className="font-display text-xl font-bold text-white">{ev.name}</h3>
                  <p className="text-xs text-[#DFB4BA] line-clamp-2">{ev.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProjectDetailModal
        project={previewProject}
        onClose={() => setPreviewProject(null)}
      />

      <EditIdCardModal
        target={editingMember}
        isAdminEdit
        isMainAdmin={isMainAdmin}
        onClose={() => setEditingMember(null)}
        onSaved={(updated) => {
          setUsers((prev) =>
            prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)),
          );
          if (profile && updated.id === profile.id) {
            refreshProfile().catch(() => undefined);
          }
        }}
      />

      {/* Remove Member Confirmation Dialog */}
      {memberPendingRemoval && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120103]/82 backdrop-blur-lg"
          role="dialog"
          aria-modal="true"
          aria-label={`Confirm removal of ${memberPendingRemoval.name}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && removingUserId === null) {
              setMemberPendingRemoval(null);
            }
          }}
        >
          <div className="w-full max-w-md studio-surface glass-card-3d rounded-3xl p-6 space-y-5 border border-[#FF5E67]/45">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono uppercase tracking-wider text-[#FF6B73]">
                  Revoke Club Access
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  Remove Member?
                </h2>
              </div>
              <button
                type="button"
                disabled={removingUserId !== null}
                onClick={() => setMemberPendingRemoval(null)}
                className="p-2 rounded-xl glass-cta-frost text-[#F0C8CE] hover:text-white cursor-pointer"
                aria-label="Close confirmation dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#220307]/85 border border-[#FFF6F7]/14 p-4 space-y-1">
              <p className="text-sm font-semibold text-white">{memberPendingRemoval.name}</p>
              <p className="text-xs font-mono text-[#DFB4BA]">{memberPendingRemoval.email}</p>
              <p className="text-xs text-[#FF6B73] capitalize pt-1">
                Current Role: {memberPendingRemoval.role}
              </p>
            </div>

            <p className="text-sm text-[#F0C8CE] leading-relaxed">
              Removing this member deletes them from the club roster and immediately revokes their
              access to work submissions and member-only features.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={removingUserId !== null}
                onClick={() => setMemberPendingRemoval(null)}
                className="px-4 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#F0C8CE] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingUserId !== null}
                onClick={handleConfirmRemoveMember}
                className="glass-cta-crimson inline-flex items-center gap-1.5 px-5 py-2 rounded-full disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{removingUserId !== null ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
