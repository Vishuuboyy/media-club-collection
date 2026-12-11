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

export type ClubCraftRole =
  | 'ADMIN'
  | 'GRAPHIC DESIGNER'
  | 'VIDEOGRAPHER & VIDEO EDITOR'
  | 'PHOTOGRAPHER'
  | 'CAMPUS SPEAKER'
  | 'CONTENT CREATOR'
  | 'WEBSITE MANAGER';

export const CLUB_CRAFT_ROLES: Array<{
  id: ClubCraftRole;
  label: string;
  pluralLabel: string;
  shortLabel: string;
  emblemTitle: string;
}> = [
  {
    id: 'ADMIN',
    label: 'ADMIN',
    pluralLabel: 'ADMINS',
    shortLabel: 'ADMIN',
    emblemTitle: 'Crowned Aperture Seal',
  },
  {
    id: 'GRAPHIC DESIGNER',
    label: 'GRAPHIC DESIGNER',
    pluralLabel: 'GRAPHIC DESIGNERS',
    shortLabel: 'GRAPHIC DESIGNER',
    emblemTitle: 'Vector Pen & Bezier Path',
  },
  {
    id: 'VIDEOGRAPHER & VIDEO EDITOR',
    label: 'VIDEOGRAPHER & VIDEO EDITOR',
    pluralLabel: 'VIDEOGRAPHERS & VIDEO EDITORS',
    shortLabel: 'VIDEO & EDITING',
    emblemTitle: 'Clapperboard & Timeline Playhead',
  },
  {
    id: 'PHOTOGRAPHER',
    label: 'PHOTOGRAPHER',
    pluralLabel: 'PHOTOGRAPHERS',
    shortLabel: 'PHOTOGRAPHER',
    emblemTitle: 'Aperture Iris & Viewfinder',
  },
  {
    id: 'CAMPUS SPEAKER',
    label: 'CAMPUS SPEAKER',
    pluralLabel: 'CAMPUS SPEAKERS',
    shortLabel: 'CAMPUS SPEAKER',
    emblemTitle: 'Stage Microphone & Soundwaves',
  },
  {
    id: 'CONTENT CREATOR',
    label: 'CONTENT CREATOR',
    pluralLabel: 'CONTENT CREATORS',
    shortLabel: 'CONTENT CREATOR',
    emblemTitle: 'Vertical Viewfinder & Spark',
  },
  {
    id: 'WEBSITE MANAGER',
    label: 'WEBSITE MANAGER',
    pluralLabel: 'WEBSITE MANAGERS',
    shortLabel: 'WEBSITE MANAGER',
    emblemTitle: 'Code Brackets & Network Node',
  },
];

export const VALID_CLUB_CRAFT_ROLES: ClubCraftRole[] = CLUB_CRAFT_ROLES.map((r) => r.id);

export function isValidClubCraftRole(value: unknown): value is ClubCraftRole {
  return (
    typeof value === 'string' &&
    VALID_CLUB_CRAFT_ROLES.includes(value.trim().toUpperCase() as ClubCraftRole)
  );
}

export function resolveClubCraftRole(
  clubTitle?: string | null,
  accessRole?: UserRole | null,
): ClubCraftRole {
  const upper = (clubTitle ?? '').trim().toUpperCase();
  if (VALID_CLUB_CRAFT_ROLES.includes(upper as ClubCraftRole)) {
    return upper as ClubCraftRole;
  }

  const lower = upper.toLowerCase();
  if (lower.includes('website') || lower.includes('web ') || lower.includes('developer')) {
    return 'WEBSITE MANAGER';
  }
  if (lower.includes('graphic') || lower.includes('designer') || lower.includes('poster')) {
    return 'GRAPHIC DESIGNER';
  }
  if (
    lower.includes('videographer') ||
    lower.includes('video') ||
    lower.includes('editor') ||
    lower.includes('cinematog') ||
    lower.includes('film')
  ) {
    return 'VIDEOGRAPHER & VIDEO EDITOR';
  }
  if (lower.includes('photo') || lower.includes('camera') || lower.includes('lens')) {
    return 'PHOTOGRAPHER';
  }
  if (
    lower.includes('speaker') ||
    lower.includes('host') ||
    lower.includes('anchor') ||
    lower.includes('mic')
  ) {
    return 'CAMPUS SPEAKER';
  }
  if (lower.includes('content') || lower.includes('creator') || lower.includes('social')) {
    if (accessRole === 'admin' && lower.includes('admin')) {
      return 'ADMIN';
    }
    return 'CONTENT CREATOR';
  }
  if (accessRole === 'admin' || lower.includes('admin')) {
    return 'ADMIN';
  }
  return 'CONTENT CREATOR';
}

export interface UserProfile {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  clgMail?: string;
  personalMail?: string | null;
  mobileNo?: string | null;
  avatarUrl: string | null;
  branch: string;
  branchYear?: string;
  graduationYear: string;
  clubTitle: string;
  bio: string;
  collegeId: string | null;
  clgId?: string | null;
  portfolioUrl: string | null;
  otherLinkUrl?: string | null;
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
