import { authFetch, optionalAuthFetch } from './firebase.ts';
import type {
  ArchiveStats,
  EventSummary,
  ProjectItem,
  UserProfile,
  UserRole,
  VaultAssetItem,
} from '../types.ts';

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchMyProfile(): Promise<UserProfile> {
  const res = await authFetch('/api/me');
  const data = await parseJson<{ user: UserProfile }>(res);
  return data.user;
}

export interface ProfileCardPatch {
  name?: string;
  branch?: string;
  branchYear?: string;
  graduationYear?: string;
  bio?: string;
  collegeId?: string | null;
  clgId?: string | null;
  clgMail?: string;
  personalMail?: string | null;
  mobileNo?: string | null;
  avatarUrl?: string | null;
  portfolioUrl?: string | null;
  otherLinkUrl?: string | null;
  instagramUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
}

export async function updateMyProfile(patch: ProfileCardPatch): Promise<UserProfile> {
  const res = await authFetch('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ user: UserProfile }>(res);
  return data.user;
}

export async function fetchArchiveStats(): Promise<ArchiveStats> {
  const res = await fetch('/api/stats');
  return parseJson<ArchiveStats>(res);
}

export async function fetchProjects(params?: {
  category?: string;
  academicYear?: string;
  eventId?: number;
  featured?: boolean;
  search?: string;
}): Promise<ProjectItem[]> {
  const qs = new URLSearchParams();
  if (params?.category && params.category !== 'All') qs.set('category', params.category);
  if (params?.academicYear && params.academicYear !== 'All') qs.set('academicYear', params.academicYear);
  if (params?.eventId) qs.set('eventId', String(params.eventId));
  if (params?.featured) qs.set('featured', 'true');
  if (params?.search?.trim()) qs.set('search', params.search.trim());

  const queryStr = qs.toString();
  const res = await optionalAuthFetch(`/api/projects${queryStr ? `?${queryStr}` : ''}`);
  const data = await parseJson<{ projects: ProjectItem[] }>(res);
  return data.projects;
}

export async function fetchProjectById(id: number): Promise<ProjectItem> {
  const res = await optionalAuthFetch(`/api/projects/${id}`);
  const data = await parseJson<{ project: ProjectItem }>(res);
  return data.project;
}

export async function fetchEvents(): Promise<EventSummary[]> {
  const res = await fetch('/api/events');
  const data = await parseJson<{ events: EventSummary[] }>(res);
  return data.events;
}

export async function fetchEventCollection(
  slug: string,
): Promise<{ event: EventSummary; projects: ProjectItem[] }> {
  const res = await optionalAuthFetch(`/api/events/${encodeURIComponent(slug)}`);
  return parseJson<{ event: EventSummary; projects: ProjectItem[] }>(res);
}

export async function fetchCreators(): Promise<UserProfile[]> {
  const res = await fetch('/api/creators');
  const data = await parseJson<{ creators: UserProfile[] }>(res);
  return data.creators;
}

export async function fetchCreatorPortfolio(
  id: number,
): Promise<{ creator: UserProfile; projects: ProjectItem[] }> {
  const res = await optionalAuthFetch(`/api/creators/${id}`);
  return parseJson<{ creator: UserProfile; projects: ProjectItem[] }>(res);
}

export async function uploadPreviewImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await authFetch('/api/uploads', {
    method: 'POST',
    body: formData,
  });
  const data = await parseJson<{ url: string }>(res);
  return data.url;
}

export async function submitProject(payload: {
  title: string;
  category: string;
  eventId: number | null;
  academicYear: string;
  mediaType: 'image' | 'youtube';
  mediaUrl: string;
  rawDriveUrl?: string;
  toolsUsed: string[];
  description: string;
  credits: Array<{ userId: number; contributionRole: string }>;
}): Promise<ProjectItem> {
  const res = await authFetch('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ project: ProjectItem }>(res);
  return data.project;
}

export async function fetchVaultAssets(): Promise<VaultAssetItem[]> {
  const res = await authFetch('/api/vault');
  const data = await parseJson<{ assets: VaultAssetItem[] }>(res);
  return data.assets;
}

export async function fetchAdminProjects(
  status: 'all' | 'pending' | 'approved' | 'rejected' = 'all',
): Promise<ProjectItem[]> {
  const res = await authFetch(`/api/admin/projects?status=${status}`);
  const data = await parseJson<{ projects: ProjectItem[] }>(res);
  return data.projects;
}

export async function patchAdminProject(
  id: number,
  patch: {
    status?: 'pending' | 'approved' | 'rejected';
    isFeatured?: boolean;
    title?: string;
    category?: string;
    eventId?: number | null;
    academicYear?: string;
    toolsUsed?: string[];
    description?: string;
    credits?: Array<{ userId: number; contributionRole: string }>;
  },
): Promise<ProjectItem> {
  const res = await authFetch(`/api/admin/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ project: ProjectItem }>(res);
  return data.project;
}

export async function deleteAdminProject(id: number): Promise<void> {
  const res = await authFetch(`/api/admin/projects/${id}`, {
    method: 'DELETE',
  });
  await parseJson<{ deleted: boolean }>(res);
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const res = await authFetch('/api/admin/users');
  const data = await parseJson<{ users: UserProfile[] }>(res);
  return data.users;
}

export async function createAdminUser(
  payload: ProfileCardPatch & {
    name: string;
    email: string;
    role: UserRole;
    clubTitle?: string;
  },
): Promise<UserProfile> {
  const res = await authFetch('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ user: UserProfile }>(res);
  return data.user;
}

export async function patchAdminUser(
  id: number,
  patch: ProfileCardPatch & {
    role?: UserRole;
    clubTitle?: string;
  },
): Promise<UserProfile> {
  const res = await authFetch(`/api/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ user: UserProfile }>(res);
  return data.user;
}

export async function deleteAdminUser(id: number): Promise<void> {
  const res = await authFetch(`/api/admin/users/${id}`, {
    method: 'DELETE',
  });
  await parseJson<{ deleted: boolean }>(res);
}

export async function createAdminEvent(payload: {
  name: string;
  academicYear: string;
  eventDate: string;
  description: string;
  coverImageUrl: string;
}): Promise<EventSummary> {
  const res = await authFetch('/api/admin/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ event: EventSummary }>(res);
  return data.event;
}
