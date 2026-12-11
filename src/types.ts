export type ProjectCategory =
  | 'Posters'
  | 'Aftermovies & Reels'
  | 'Event Photography'
  | 'Motion Graphics'
  | 'Logos & UI';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Posters',
  'Aftermovies & Reels',
  'Event Photography',
  'Motion Graphics',
  'Logos & UI',
];

export const ACADEMIC_YEARS = ['2026-27', '2025-26', '2024-25'] as const;

export const COMMON_TOOLS = [
  'Photoshop',
  'Illustrator',
  'After Effects',
  'Premiere Pro',
  'DaVinci Resolve',
  'Figma',
  'Lightroom',
  'Blender',
  'Capture One',
  'Cinema 4D',
] as const;

export const CONTRIBUTION_ROLES = [
  'Lead Editor',
  'Color Grading',
  'Art Direction & Typography',
  'Photography',
  'Motion Graphics',
  '3D & VFX',
  'Sound Design',
  'Identity & UI',
  'Camera Operator',
] as const;

export type UserRole = 'admin' | 'coordinator' | 'member';

export const VALID_ROLES: UserRole[] = ['admin', 'coordinator', 'member'];

export const ASSIGNABLE_MEMBER_ROLES: Array<{
  id: 'member' | 'coordinator';
  label: string;
}> = [
  { id: 'member', label: 'Member' },
  { id: 'coordinator', label: 'Coordinator' },
];

export const USER_ROLES: Array<{
  id: UserRole;
  label: string;
  pluralLabel: string;
  description: string;
}> = [
  {
    id: 'admin',
    label: 'Admin',
    pluralLabel: 'Admins',
    description: 'Full control over archive moderation, events, member roster, and Club Vault.',
  },
  {
    id: 'coordinator',
    label: 'Coordinator',
    pluralLabel: 'Coordinators',
    description: 'Club coordinators guiding production crews, event coverage, and creative submissions.',
  },
  {
    id: 'member',
    label: 'Member',
    pluralLabel: 'Members',
    description: 'Verified Media Club creative crew across cinematography, photography, motion, and design.',
  },
];

export interface UserProfile {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  avatarUrl: string | null;
  branch: string;
  graduationYear: string;
  clubTitle: string;
  bio: string;
  collegeId: string | null;
  portfolioUrl: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  role: UserRole;
  isClubMember: boolean;
  isPrimaryManager?: boolean;
  createdAt: string;
  projectCount?: number;
}

export interface EventSummary {
  id: number;
  name: string;
  slug: string;
  academicYear: string;
  eventDate: string;
  description: string;
  coverImageUrl: string;
  createdAt: string;
  projectCount?: number;
}

export interface ProjectCreditItem {
  id: number;
  projectId: number;
  userId: number;
  contributionRole: string;
  user: {
    id: number;
    name: string;
    avatarUrl: string | null;
    branch: string;
    graduationYear: string;
    clubTitle: string;
    isClubMember: boolean;
  };
}

export interface ProjectItem {
  id: number;
  title: string;
  category: string;
  eventId: number | null;
  eventName: string | null;
  eventSlug: string | null;
  academicYear: string;
  projectDate: string;
  mediaType: 'image' | 'youtube';
  mediaUrl: string;
  thumbnailUrl: string | null;
  rawDriveUrl: string | null;
  hasRawDriveLink: boolean;
  toolsUsed: string[];
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  isFeatured: boolean;
  submittedById: number | null;
  createdAt: string;
  credits: ProjectCreditItem[];
}

export interface VaultAssetItem {
  id: number;
  title: string;
  assetType: 'logo' | 'palette' | 'template' | 'drive_folder';
  description: string;
  assetUrl: string | null;
  metadataJson: Record<string, unknown> | null;
  createdAt: string;
}

export interface ArchiveStats {
  totalApprovedWorks: number;
  eventsCovered: number;
  activeCreators: number;
}
