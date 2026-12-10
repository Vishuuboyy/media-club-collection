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

export type MemberTier =
  | 'admin_panel'
  | 'club_member'
  | 'general_viewer'
  | 'website_manager';

export const MEMBER_TIERS: Array<{
  id: MemberTier;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'admin_panel',
    label: 'Admin Panel & Coordinators',
    shortLabel: 'Admin & Coordinators',
    description: 'Admin & Social Media Manager alongside Male and Female Club Coordinators.',
  },
  {
    id: 'club_member',
    label: 'Club Members',
    shortLabel: 'Club Members',
    description: 'Verified creative crew across cinematography, photography, motion, and design roles.',
  },
  {
    id: 'general_viewer',
    label: 'General Viewers',
    shortLabel: 'General Viewers',
    description: 'Campus audience and guest contributors exploring and submitting to the archive.',
  },
  {
    id: 'website_manager',
    label: 'Website Manager',
    shortLabel: 'Website Manager',
    description: 'Bonus role managing the MEDIA CLUB Collection showcase, archive infrastructure, and deployments.',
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
  memberTier: MemberTier;
  role: 'student' | 'admin';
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
