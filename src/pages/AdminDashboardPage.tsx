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
  COMMON_TOOLS,
  CONTRIBUTION_ROLES,
  MEMBER_TIERS,
  PROJECT_CATEGORIES,
  type EventSummary,
  type MemberTier,
  type ProjectItem,
  type UserProfile,
} from '../types.ts';
import { MediaImage } from '../components/MediaImage.tsx';
import { CreatorAvatar } from '../components/CreatorAvatar.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';
import { EditIdCardModal } from '../components/EditIdCardModal.tsx';

type AdminTab = 'pending' | 'works' | 'members' | 'events';

export function AdminDashboardPage() {
  const { profile, loading: authLoading, signingIn, isAdmin, signIn, refreshProfile } = useAuth();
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

  const [memberTierFilter, setMemberTierFilter] = useState<'all' | MemberTier>('all');
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberTier, setNewMemberTier] = useState<MemberTier>('club_member');
  const [newMemberRole, setNewMemberRole] = useState('Photographer');
  const [newMemberCollegeId, setNewMemberCollegeId] = useState('');
  const [newMemberBranch, setNewMemberBranch] = useState('Media & Design');
  const [newMemberYear, setNewMemberYear] = useState('2027');
  const [newMemberAvatar, setNewMemberAvatar] = useState('');
  const [newMemberIg, setNewMemberIg] = useState('');
  const [newMemberLi, setNewMemberLi] = useState('');
  const [newMemberPort, setNewMemberPort] = useState('');
  const [uploadingMemberPhoto, setUploadingMemberPhoto] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);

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

  const handleToggleUserFlag = async (target: UserProfile, field: 'isClubMember' | 'role') => {
    try {
      const patch =
        field === 'isClubMember'
          ? { isClubMember: !target.isClubMember }
          : { role: (target.role === 'admin' ? 'student' : 'admin') as 'student' | 'admin' };
      const updated = await patchAdminUser(target.id, patch);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...updated } : u)));
      if (profile && target.id === profile.id) {
        await refreshProfile();
      }
      showToast(`Updated permissions for ${target.name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update member.', 'error');
    }
  };

  const handleChangeMemberTier = async (target: UserProfile, nextTier: MemberTier) => {
    try {
      const updated = await patchAdminUser(target.id, { memberTier: nextTier });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...updated } : u)));
      const label = MEMBER_TIERS.find((t) => t.id === nextTier)?.shortLabel ?? nextTier;
      showToast(`Moved ${target.name} to ${label}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change category.', 'error');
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

  const handleCreateMember = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingMember(true);
    try {
      const created = await createAdminUser({
        name: newMemberName.trim(),
        email: newMemberEmail.trim(),
        memberTier: newMemberTier,
        clubTitle: newMemberRole.trim() || 'Club Member',
        collegeId: newMemberCollegeId.trim() || null,
        branch: newMemberBranch.trim() || 'Media & Design',
        graduationYear: newMemberYear.trim() || '2027',
        avatarUrl: newMemberAvatar.trim() || null,
        instagramUrl: newMemberIg.trim() || null,
        linkedinUrl: newMemberLi.trim() || null,
        portfolioUrl: newMemberPort.trim() || null,
      });
      setUsers((prev) => [created, ...prev]);
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberCollegeId('');
      setNewMemberAvatar('');
      setNewMemberIg('');
      setNewMemberLi('');
      setNewMemberPort('');
      setShowAddMember(false);
      showToast(`Added ${created.name} to the club roster.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add member.', 'error');
    } finally {
      setCreatingMember(false);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    try {
      await deleteAdminUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setConfirmDeleteUserId(null);
      showToast('Member removed from roster.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove member.', 'error');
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
              ? 'This moderation workspace is restricted to MEDIA CLUB Collection Admins and Social Media Managers.'
              : 'Sign in with Google using the authorized Social Media Manager account to access the Admin Moderation Dashboard.'}
          </p>
          {!profile && (
            <button
              type="button"
              onClick={() => signIn().catch(() => showToast('Sign-in cancelled.', 'error'))}
              disabled={signingIn}
              className="glass-cta-crimson inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Signing in...' : 'Sign In with Google'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const pendingProjects = allProjects.filter((p) => p.status === 'pending');

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#FFF6F7]/14">
        <div className="space-y-1.5">
          <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
            Editorial Control Room
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Admin <span className="italic font-semibold text-[#FFE0E4]">Dashboard</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface">
          {(
            [
              { id: 'pending', label: `Pending Queue (${pendingProjects.length})` },
              { id: 'works', label: `All Works (${allProjects.length})` },
              { id: 'members', label: `Members (${users.length})` },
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
          {/* Segregated Tier Summary + Add Member Trigger */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl studio-surface">
              <button
                type="button"
                onClick={() => setMemberTierFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  memberTierFilter === 'all'
                    ? 'glass-cta-crimson text-white'
                    : 'text-[#DFB4BA] hover:text-white'
                }`}
              >
                All ({users.length})
              </button>
              {MEMBER_TIERS.map((tier) => {
                const count = users.filter((u) => u.memberTier === tier.id).length;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setMemberTierFilter(tier.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap transition-all ${
                      memberTierFilter === tier.id
                        ? 'glass-cta-crimson text-white'
                        : 'text-[#DFB4BA] hover:text-white'
                    }`}
                  >
                    {tier.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAddMember((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF0F2] text-[#280308] text-xs font-semibold shadow-lg transition-colors whitespace-nowrap self-start lg:self-auto cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{showAddMember ? 'Close Form' : 'Add Club Member'}</span>
            </button>
          </div>

          {showAddMember && (
            <form
              onSubmit={handleCreateMember}
              className="studio-surface glass-card-3d rounded-3xl p-6 space-y-4 border border-[#FF5E67]/40"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#FF6B73]">
                    Pre-Add Team Member
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Add Member to Segregated Roster
                  </h2>
                </div>
                <p className="text-xs text-[#DFB4BA] max-w-xs text-right hidden sm:block">
                  When they sign in with this Gmail later, their role, College ID, and access link automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <input
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <select
                  value={newMemberTier}
                  onChange={(e) => {
                    const next = e.target.value as MemberTier;
                    setNewMemberTier(next);
                    if (next === 'admin_panel') setNewMemberRole('Male Coordinator');
                    else if (next === 'website_manager') setNewMemberRole('Website Manager');
                    else if (next === 'club_member') setNewMemberRole('Photographer');
                    else setNewMemberRole('General Viewer');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#220307] border border-[#FFF6F7]/15 text-sm text-[#FFF6F7]"
                >
                  {MEMBER_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  placeholder="Role (e.g., Female Coordinator)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
              </div>

              {/* Quick Role Presets */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#DFB4BA] mr-1">Quick Roles:</span>
                {[
                  { label: 'Male Coordinator', tier: 'admin_panel' as MemberTier },
                  { label: 'Female Coordinator', tier: 'admin_panel' as MemberTier },
                  { label: 'Website Manager', tier: 'website_manager' as MemberTier },
                  { label: 'Video Editor', tier: 'club_member' as MemberTier },
                  { label: 'Photographer', tier: 'club_member' as MemberTier },
                  { label: 'Graphic Designer', tier: 'club_member' as MemberTier },
                  { label: 'General Viewer', tier: 'general_viewer' as MemberTier },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setNewMemberTier(preset.tier);
                      setNewMemberRole(preset.label);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#FFF6F7]/[0.07] hover:bg-[#E51923] border border-[#FFF6F7]/15 text-[#FFF6F7]/90 hover:text-white transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <input
                  type="text"
                  value={newMemberCollegeId}
                  onChange={(e) => setNewMemberCollegeId(e.target.value)}
                  placeholder="College ID (e.g., S230743)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <input
                  type="text"
                  value={newMemberBranch}
                  onChange={(e) => setNewMemberBranch(e.target.value)}
                  placeholder="Branch / Department"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <input
                  type="text"
                  value={newMemberYear}
                  onChange={(e) => setNewMemberYear(e.target.value)}
                  placeholder="Grad Year (2027)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-sm font-mono text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMemberAvatar}
                    onChange={(e) => setNewMemberAvatar(e.target.value)}
                    placeholder="Photo URL or Upload"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl glass-cta-frost text-xs font-medium text-[#FFF6F7] cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMemberPhoto ? '...' : 'Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleMemberPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  value={newMemberIg}
                  onChange={(e) => setNewMemberIg(e.target.value)}
                  placeholder="Instagram URL (optional)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <input
                  type="text"
                  value={newMemberLi}
                  onChange={(e) => setNewMemberLi(e.target.value)}
                  placeholder="LinkedIn URL (optional)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
                <input
                  type="text"
                  value={newMemberPort}
                  onChange={(e) => setNewMemberPort(e.target.value)}
                  placeholder="Portfolio URL (optional)"
                  className="px-3.5 py-2 rounded-xl bg-[#220307]/85 border border-[#FFF6F7]/15 text-xs text-[#FFF6F7] placeholder:text-[#DFB4BA]/60"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-4 py-2 rounded-full glass-cta-frost text-xs text-[#F0C8CE] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingMember || uploadingMemberPhoto}
                  className="glass-cta-crimson px-6 py-2 rounded-full disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {creatingMember ? 'Adding...' : 'Add Member & Generate ID Card'}
                </button>
              </div>
            </form>
          )}

          <div className="studio-surface glass-card-3d rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#FFF6F7]/14 text-xs text-[#DFB4BA]">
                    <th className="py-3.5 px-5 font-medium">User &amp; Role</th>
                    <th className="py-3.5 px-4 font-medium">Category / Tier</th>
                    <th className="py-3.5 px-4 font-medium">College ID</th>
                    <th className="py-3.5 px-4 font-medium">ID Card</th>
                    <th className="py-3.5 px-4 font-medium">Vault Access</th>
                    <th className="py-3.5 px-5 font-medium text-right">Admin &amp; Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FFF6F7]/10 text-sm">
                  {users
                    .filter((u) => memberTierFilter === 'all' || u.memberTier === memberTierFilter)
                    .map((u) => (
                      <tr key={u.id} className="hover:bg-[#FFF6F7]/[0.04] transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <CreatorAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-white truncate">
                                {u.name}
                                {u.isPrimaryManager ? (
                                  <span className="ml-2 text-[10px] font-mono uppercase tracking-wider text-[#FF6B73]">
                                    Primary
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-xs text-[#DFB4BA] truncate">
                                {u.clubTitle} · {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.memberTier}
                            disabled={Boolean(u.isPrimaryManager)}
                            onChange={(e) =>
                              handleChangeMemberTier(u, e.target.value as MemberTier)
                            }
                            aria-label={`Category for ${u.name}`}
                            className="px-2.5 py-1.5 rounded-xl bg-[#220307] border border-[#FFF6F7]/18 text-xs text-[#FFF6F7] disabled:opacity-70 cursor-pointer"
                          >
                            {MEMBER_TIERS.map((tier) => (
                              <option key={tier.id} value={tier.id}>
                                {tier.shortLabel}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-[#FFF6F7]/90 whitespace-nowrap">
                          {u.collegeId || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => setEditingMember(u)}
                            className="glass-cta-frost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#FFF6F7] whitespace-nowrap cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#FF6B73]" />
                            <span>Edit Card</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            disabled={Boolean(u.isPrimaryManager)}
                            onClick={() => handleToggleUserFlag(u, 'isClubMember')}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-80 disabled:cursor-not-allowed cursor-pointer ${
                              u.isClubMember
                                ? 'bg-white text-[#280308] font-semibold shadow-sm'
                                : 'bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white'
                            }`}
                          >
                            {u.isClubMember ? 'Vault Unlocked' : 'Grant Vault'}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={Boolean(u.isPrimaryManager)}
                              onClick={() => handleToggleUserFlag(u, 'role')}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap disabled:opacity-80 disabled:cursor-not-allowed cursor-pointer ${
                                u.role === 'admin'
                                  ? 'glass-cta-crimson text-white font-semibold'
                                  : 'bg-[#FFF6F7]/[0.06] border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white'
                              }`}
                            >
                              {u.isPrimaryManager
                                ? 'Primary Admin'
                                : u.role === 'admin'
                                  ? 'Admin'
                                  : 'Grant Admin'}
                            </button>
                            {!u.isPrimaryManager &&
                              (confirmDeleteUserId === u.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="glass-cta-crimson px-2.5 py-1.5 rounded-full text-white text-xs font-semibold cursor-pointer"
                                >
                                  Remove?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(u.id)}
                                  className="p-1.5 rounded-xl border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-[#FF6B73] hover:border-[#FF5E67]/50 cursor-pointer"
                                  aria-label={`Remove ${u.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    ))}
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
    </div>
  );
}
