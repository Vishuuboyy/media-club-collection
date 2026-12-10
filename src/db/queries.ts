import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  events,
  projectCredits,
  projects,
  users,
  vaultAssets,
  type EventRecord,
  type ProjectRecord,
  type UserRecord,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';
import type { MemberTier, ProjectItem } from '../types.ts';

export const VALID_MEMBER_TIERS: MemberTier[] = [
  'admin_panel',
  'club_member',
  'general_viewer',
  'website_manager',
];

export function normalizeMemberTier(value: unknown): MemberTier {
  if (
    value === 'admin_panel' ||
    value === 'club_member' ||
    value === 'general_viewer' ||
    value === 'website_manager'
  ) {
    return value;
  }
  return 'general_viewer';
}

const TIER_SORT_ORDER: Record<MemberTier, number> = {
  admin_panel: 0,
  website_manager: 1,
  club_member: 2,
  general_viewer: 3,
};

export const PRIMARY_SOCIAL_MEDIA_MANAGER_EMAIL = (
  process.env.SOCIAL_MEDIA_MANAGER_EMAIL ?? 'vthota2007@gmail.com'
)
  .trim()
  .toLowerCase();

export function isPrimarySocialMediaManagerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIMARY_SOCIAL_MEDIA_MANAGER_EMAIL;
}

export class ProtectedAccountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProtectedAccountError';
  }
}

interface SyncFirebaseUserInput {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl: string | null;
}

export async function syncFirebaseUser(input: SyncFirebaseUserInput): Promise<UserRecord> {
  try {
    await ensureSeeded();

    const normalizedEmail = input.email.trim().toLowerCase();
    const isPrimaryManager =
      input.emailVerified && isPrimarySocialMediaManagerEmail(normalizedEmail);

    const existingByUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);

    if (existingByUid.length > 0) {
      const current = existingByUid[0];
      const hasCustomAvatar = Boolean(
        current.avatarUrl && !current.avatarUrl.startsWith('https://lh3.googleusercontent.com'),
      );
      const shouldUpdateAvatar = Boolean(
        !hasCustomAvatar && input.avatarUrl && input.avatarUrl !== current.avatarUrl,
      );
      const shouldUpdateEmail = Boolean(normalizedEmail && normalizedEmail !== current.email.toLowerCase());
      const needsManagerElevation =
        isPrimaryManager &&
        (current.role !== 'admin' ||
          !current.isClubMember ||
          current.memberTier !== 'admin_panel' ||
          current.clubTitle === 'Student Contributor' ||
          current.clubTitle === 'Club Lead & Admin');

      if (shouldUpdateAvatar || shouldUpdateEmail || needsManagerElevation) {
        const [updated] = await db
          .update(users)
          .set({
            email: normalizedEmail || current.email,
            avatarUrl: shouldUpdateAvatar ? input.avatarUrl : current.avatarUrl,
            ...(isPrimaryManager
              ? {
                  memberTier: 'admin_panel',
                  role: 'admin',
                  isClubMember: true,
                  clubTitle:
                    current.clubTitle === 'Student Contributor' ||
                    current.clubTitle === 'Club Lead & Admin'
                      ? 'Admin & Social Media Manager'
                      : current.clubTitle,
                }
              : {}),
          })
          .where(eq(users.id, current.id))
          .returning();
        return updated;
      }
      return current;
    }

    const existingByEmail = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${normalizedEmail}`)
      .limit(1);

    if (existingByEmail.length > 0) {
      const existing = existingByEmail[0];
      const [linked] = await db
        .update(users)
        .set({
          uid: input.uid,
          email: normalizedEmail,
          avatarUrl: existing.avatarUrl ?? input.avatarUrl,
          memberTier: isPrimaryManager ? 'admin_panel' : existing.memberTier,
          role: isPrimaryManager ? 'admin' : existing.role,
          isClubMember: isPrimaryManager ? true : existing.isClubMember,
          clubTitle: isPrimaryManager ? 'Admin & Social Media Manager' : existing.clubTitle,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return linked;
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: normalizedEmail,
        name: input.name,
        avatarUrl: input.avatarUrl,
        branch: 'Media & Design',
        graduationYear: '2027',
        clubTitle: isPrimaryManager ? 'Admin & Social Media Manager' : 'General Viewer',
        bio: isPrimaryManager
          ? 'Admin & Social Media Manager overseeing creative moderation, events, member access, and the Club Vault for MEDIA CLUB Collection.'
          : 'Campus viewer and contributor at MEDIA CLUB Collection.',
        memberTier: isPrimaryManager ? 'admin_panel' : 'general_viewer',
        role: isPrimaryManager ? 'admin' : 'student',
        isClubMember: isPrimaryManager,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          ...(isPrimaryManager
            ? {
                memberTier: 'admin_panel',
                role: 'admin',
                isClubMember: true,
                clubTitle: 'Admin & Social Media Manager',
              }
            : {}),
        },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Failed to sync authenticated user:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

async function hydrateProjects(
  projectRows: ProjectRecord[],
  canViewRawDrive: boolean,
): Promise<ProjectItem[]> {
  if (projectRows.length === 0) return [];

  const projectIds = projectRows.map((p) => p.id);
  const eventIds = Array.from(
    new Set(projectRows.map((p) => p.eventId).filter((id): id is number => id !== null)),
  );

  const [eventRows, creditRows] = await Promise.all([
    eventIds.length > 0 ? db.select().from(events).where(inArray(events.id, eventIds)) : Promise.resolve([]),
    db
      .select({
        id: projectCredits.id,
        projectId: projectCredits.projectId,
        userId: projectCredits.userId,
        contributionRole: projectCredits.contributionRole,
        userName: users.name,
        userAvatar: users.avatarUrl,
        userBranch: users.branch,
        userGraduationYear: users.graduationYear,
        userClubTitle: users.clubTitle,
        userIsClubMember: users.isClubMember,
      })
      .from(projectCredits)
      .innerJoin(users, eq(projectCredits.userId, users.id))
      .where(inArray(projectCredits.projectId, projectIds)),
  ]);

  const eventMap = new Map<number, EventRecord>(eventRows.map((ev) => [ev.id, ev]));
  const creditsByProject = new Map<number, ProjectItem['credits']>();

  for (const row of creditRows) {
    const list = creditsByProject.get(row.projectId) ?? [];
    list.push({
      id: row.id,
      projectId: row.projectId,
      userId: row.userId,
      contributionRole: row.contributionRole,
      user: {
        id: row.userId,
        name: row.userName,
        avatarUrl: row.userAvatar,
        branch: row.userBranch,
        graduationYear: row.userGraduationYear,
        clubTitle: row.userClubTitle,
        isClubMember: row.userIsClubMember,
      },
    });
    creditsByProject.set(row.projectId, list);
  }

  return projectRows.map((project) => {
    const ev = project.eventId ? eventMap.get(project.eventId) : undefined;
    const hasRaw = Boolean(project.rawDriveUrl && project.rawDriveUrl.trim().length > 0);
    return {
      id: project.id,
      title: project.title,
      category: project.category,
      eventId: project.eventId,
      eventName: ev?.name ?? null,
      eventSlug: ev?.slug ?? null,
      academicYear: project.academicYear,
      projectDate: project.projectDate,
      mediaType: project.mediaType === 'youtube' ? 'youtube' : 'image',
      mediaUrl: project.mediaUrl,
      thumbnailUrl: project.thumbnailUrl,
      rawDriveUrl: canViewRawDrive ? project.rawDriveUrl : null,
      hasRawDriveLink: hasRaw,
      toolsUsed: Array.isArray(project.toolsUsed) ? project.toolsUsed : [],
      description: project.description,
      status: (project.status as 'pending' | 'approved' | 'rejected') || 'pending',
      isFeatured: project.isFeatured,
      submittedById: project.submittedById,
      createdAt: project.createdAt.toISOString(),
      credits: creditsByProject.get(project.id) ?? [],
    };
  });
}

export async function getArchiveStats() {
  try {
    await ensureSeeded();
    const [[approvedCount], [eventCount], [creatorCount]] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(projects)
        .where(eq(projects.status, 'approved')),
      db.select({ count: sql<number>`count(*)::int` }).from(events),
      db
        .select({ count: sql<number>`count(distinct ${projectCredits.userId})::int` })
        .from(projectCredits)
        .innerJoin(projects, eq(projectCredits.projectId, projects.id))
        .where(eq(projects.status, 'approved')),
    ]);

    return {
      totalApprovedWorks: approvedCount?.count ?? 0,
      eventsCovered: eventCount?.count ?? 0,
      activeCreators: creatorCount?.count ?? 0,
    };
  } catch (error) {
    console.error('Failed to query archive stats:', error);
    throw new Error('Could not load archive statistics.', { cause: error });
  }
}

export async function listProjects(options: {
  status?: 'approved' | 'pending' | 'rejected' | 'all';
  category?: string;
  academicYear?: string;
  eventId?: number;
  featured?: boolean;
  search?: string;
  canViewRawDrive: boolean;
}): Promise<ProjectItem[]> {
  try {
    await ensureSeeded();
    const conditions = [];

    if (options.status && options.status !== 'all') {
      conditions.push(eq(projects.status, options.status));
    }
    if (options.category && options.category !== 'All') {
      conditions.push(eq(projects.category, options.category));
    }
    if (options.academicYear && options.academicYear !== 'All') {
      conditions.push(eq(projects.academicYear, options.academicYear));
    }
    if (options.eventId) {
      conditions.push(eq(projects.eventId, options.eventId));
    }
    if (options.featured) {
      conditions.push(eq(projects.isFeatured, true));
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(projects)
            .where(and(...conditions))
            .orderBy(desc(projects.isFeatured), desc(projects.projectDate), desc(projects.id))
        : await db
            .select()
            .from(projects)
            .orderBy(desc(projects.isFeatured), desc(projects.projectDate), desc(projects.id));

    const hydrated = await hydrateProjects(rows, options.canViewRawDrive);

    if (options.search && options.search.trim().length > 0) {
      const needle = options.search.trim().toLowerCase();
      return hydrated.filter((item) => {
        const inTitle = item.title.toLowerCase().includes(needle);
        const inDesc = item.description.toLowerCase().includes(needle);
        const inEvent = (item.eventName ?? '').toLowerCase().includes(needle);
        const inTools = item.toolsUsed.some((t) => t.toLowerCase().includes(needle));
        const inCredits = item.credits.some(
          (c) =>
            c.user.name.toLowerCase().includes(needle) ||
            c.contributionRole.toLowerCase().includes(needle),
        );
        return inTitle || inDesc || inEvent || inTools || inCredits;
      });
    }

    return hydrated;
  } catch (error) {
    console.error('Failed to list projects:', error);
    throw new Error('Could not load projects.', { cause: error });
  }
}

export async function getProjectById(
  id: number,
  options: { canViewRawDrive: boolean; isAdmin: boolean; requesterUserId?: number },
): Promise<ProjectItem | null> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (rows.length === 0) return null;

    const project = rows[0];
    const isOwner = options.requesterUserId && project.submittedById === options.requesterUserId;
    if (project.status !== 'approved' && !options.isAdmin && !isOwner) {
      return null;
    }

    const [hydrated] = await hydrateProjects([project], options.canViewRawDrive);
    return hydrated ?? null;
  } catch (error) {
    console.error('Failed to get project by id:', error);
    throw new Error('Could not load project details.', { cause: error });
  }
}

export async function listEventsWithCounts() {
  try {
    await ensureSeeded();
    const [allEvents, approvedCounts] = await Promise.all([
      db.select().from(events).orderBy(desc(events.eventDate), desc(events.id)),
      db
        .select({
          eventId: projects.eventId,
          count: sql<number>`count(*)::int`,
        })
        .from(projects)
        .where(eq(projects.status, 'approved'))
        .groupBy(projects.eventId),
    ]);

    const countMap = new Map<number, number>();
    for (const row of approvedCounts) {
      if (row.eventId !== null) {
        countMap.set(row.eventId, row.count);
      }
    }

    return allEvents.map((ev) => ({
      id: ev.id,
      name: ev.name,
      slug: ev.slug,
      academicYear: ev.academicYear,
      eventDate: ev.eventDate,
      description: ev.description,
      coverImageUrl: ev.coverImageUrl,
      createdAt: ev.createdAt.toISOString(),
      projectCount: countMap.get(ev.id) ?? 0,
    }));
  } catch (error) {
    console.error('Failed to list events:', error);
    throw new Error('Could not load events.', { cause: error });
  }
}

export async function getEventCollectionBySlug(slug: string, canViewRawDrive: boolean) {
  try {
    await ensureSeeded();
    const [eventRow] = await db.select().from(events).where(eq(events.slug, slug)).limit(1);
    if (!eventRow) return null;

    const projectItems = await listProjects({
      status: 'approved',
      eventId: eventRow.id,
      canViewRawDrive,
    });

    return {
      event: {
        id: eventRow.id,
        name: eventRow.name,
        slug: eventRow.slug,
        academicYear: eventRow.academicYear,
        eventDate: eventRow.eventDate,
        description: eventRow.description,
        coverImageUrl: eventRow.coverImageUrl,
        createdAt: eventRow.createdAt.toISOString(),
        projectCount: projectItems.length,
      },
      projects: projectItems,
    };
  } catch (error) {
    console.error('Failed to fetch event collection:', error);
    throw new Error('Could not load event collection.', { cause: error });
  }
}

export async function listCreators() {
  try {
    await ensureSeeded();
    const [allUsers, creditCounts] = await Promise.all([
      db.select().from(users).orderBy(desc(users.isClubMember), users.name),
      db
        .select({
          userId: projectCredits.userId,
          count: sql<number>`count(distinct ${projectCredits.projectId})::int`,
        })
        .from(projectCredits)
        .innerJoin(projects, eq(projectCredits.projectId, projects.id))
        .where(eq(projects.status, 'approved'))
        .groupBy(projectCredits.userId),
    ]);

    const countMap = new Map(creditCounts.map((r) => [r.userId, r.count]));

    return allUsers
      .map((u) => ({
        id: u.id,
        uid: null,
        name: u.name,
        email: u.email,
        avatarUrl: u.avatarUrl,
        branch: u.branch,
        graduationYear: u.graduationYear,
        clubTitle: u.clubTitle,
        bio: u.bio,
        collegeId: u.collegeId,
        portfolioUrl: u.portfolioUrl,
        instagramUrl: u.instagramUrl,
        linkedinUrl: u.linkedinUrl,
        githubUrl: u.githubUrl,
        memberTier: normalizeMemberTier(u.memberTier),
        role: (u.role === 'admin' ? 'admin' : 'student') as 'student' | 'admin',
        isClubMember: u.isClubMember,
        isPrimaryManager: isPrimarySocialMediaManagerEmail(u.email),
        createdAt: u.createdAt.toISOString(),
        projectCount: countMap.get(u.id) ?? 0,
      }))
      .sort((a, b) => {
        if (a.isPrimaryManager !== b.isPrimaryManager) return a.isPrimaryManager ? -1 : 1;
        const tierDiff = TIER_SORT_ORDER[a.memberTier] - TIER_SORT_ORDER[b.memberTier];
        if (tierDiff !== 0) return tierDiff;
        if ((a.role === 'admin') !== (b.role === 'admin')) return a.role === 'admin' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  } catch (error) {
    console.error('Failed to list creators:', error);
    throw new Error('Could not load creator directory.', { cause: error });
  }
}

export async function getCreatorPortfolio(userId: number, canViewRawDrive: boolean) {
  try {
    await ensureSeeded();
    const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!userRow) return null;

    const creditedRows = await db
      .select({ projectId: projectCredits.projectId })
      .from(projectCredits)
      .where(eq(projectCredits.userId, userId));

    const projectIds = Array.from(new Set(creditedRows.map((r) => r.projectId)));

    let creditedProjects: ProjectItem[] = [];
    if (projectIds.length > 0) {
      const projRows = await db
        .select()
        .from(projects)
        .where(and(inArray(projects.id, projectIds), eq(projects.status, 'approved')))
        .orderBy(desc(projects.projectDate), desc(projects.id));
      creditedProjects = await hydrateProjects(projRows, canViewRawDrive);
    }

    return {
      creator: {
        id: userRow.id,
        uid: null,
        name: userRow.name,
        email: userRow.email,
        avatarUrl: userRow.avatarUrl,
        branch: userRow.branch,
        graduationYear: userRow.graduationYear,
        clubTitle: userRow.clubTitle,
        bio: userRow.bio,
        collegeId: userRow.collegeId,
        portfolioUrl: userRow.portfolioUrl,
        instagramUrl: userRow.instagramUrl,
        linkedinUrl: userRow.linkedinUrl,
        githubUrl: userRow.githubUrl,
        memberTier: normalizeMemberTier(userRow.memberTier),
        role: (userRow.role === 'admin' ? 'admin' : 'student') as 'student' | 'admin',
        isClubMember: userRow.isClubMember,
        isPrimaryManager: isPrimarySocialMediaManagerEmail(userRow.email),
        createdAt: userRow.createdAt.toISOString(),
        projectCount: creditedProjects.length,
      },
      projects: creditedProjects,
    };
  } catch (error) {
    console.error('Failed to get creator portfolio:', error);
    throw new Error('Could not load creator portfolio.', { cause: error });
  }
}

export async function createProjectSubmission(input: {
  title: string;
  category: string;
  eventId: number | null;
  academicYear: string;
  projectDate: string;
  mediaType: 'image' | 'youtube';
  mediaUrl: string;
  thumbnailUrl: string | null;
  rawDriveUrl: string | null;
  toolsUsed: string[];
  description: string;
  submittedById: number;
  credits: Array<{ userId: number; contributionRole: string }>;
}) {
  try {
    await ensureSeeded();
    const [inserted] = await db
      .insert(projects)
      .values({
        title: input.title,
        category: input.category,
        eventId: input.eventId,
        academicYear: input.academicYear,
        projectDate: input.projectDate,
        mediaType: input.mediaType,
        mediaUrl: input.mediaUrl,
        thumbnailUrl: input.thumbnailUrl,
        rawDriveUrl: input.rawDriveUrl,
        toolsUsed: input.toolsUsed,
        description: input.description,
        status: 'pending',
        isFeatured: false,
        submittedById: input.submittedById,
      })
      .returning();

    const uniqueCredits = input.credits.length
      ? input.credits
      : [{ userId: input.submittedById, contributionRole: 'Creator' }];

    await db.insert(projectCredits).values(
      uniqueCredits.map((c) => ({
        projectId: inserted.id,
        userId: c.userId,
        contributionRole: c.contributionRole,
      })),
    );

    const [hydrated] = await hydrateProjects([inserted], true);
    return hydrated;
  } catch (error) {
    console.error('Failed to create project submission:', error);
    throw new Error('Could not save your submission.', { cause: error });
  }
}

export async function updateProjectByAdmin(
  projectId: number,
  patch: {
    status?: 'pending' | 'approved' | 'rejected';
    isFeatured?: boolean;
    title?: string;
    category?: string;
    eventId?: number | null;
    academicYear?: string;
    toolsUsed?: string[];
    description?: string;
    rawDriveUrl?: string | null;
    credits?: Array<{ userId: number; contributionRole: string }>;
  },
) {
  try {
    await ensureSeeded();
    const updateValues: Partial<typeof projects.$inferInsert> = {};
    if (patch.status !== undefined) updateValues.status = patch.status;
    if (patch.isFeatured !== undefined) updateValues.isFeatured = patch.isFeatured;
    if (patch.title !== undefined) updateValues.title = patch.title;
    if (patch.category !== undefined) updateValues.category = patch.category;
    if (patch.eventId !== undefined) updateValues.eventId = patch.eventId;
    if (patch.academicYear !== undefined) updateValues.academicYear = patch.academicYear;
    if (patch.toolsUsed !== undefined) updateValues.toolsUsed = patch.toolsUsed;
    if (patch.description !== undefined) updateValues.description = patch.description;
    if (patch.rawDriveUrl !== undefined) updateValues.rawDriveUrl = patch.rawDriveUrl;

    let updatedRow: ProjectRecord | undefined;
    if (Object.keys(updateValues).length > 0) {
      const [row] = await db
        .update(projects)
        .set(updateValues)
        .where(eq(projects.id, projectId))
        .returning();
      updatedRow = row;
    } else {
      const [row] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
      updatedRow = row;
    }

    if (!updatedRow) return null;

    if (patch.credits) {
      await db.delete(projectCredits).where(eq(projectCredits.projectId, projectId));
      if (patch.credits.length > 0) {
        await db.insert(projectCredits).values(
          patch.credits.map((c) => ({
            projectId,
            userId: c.userId,
            contributionRole: c.contributionRole,
          })),
        );
      }
    }

    const [hydrated] = await hydrateProjects([updatedRow], true);
    return hydrated;
  } catch (error) {
    console.error('Failed to update project:', error);
    throw new Error('Could not update project.', { cause: error });
  }
}

export async function deleteProjectByAdmin(projectId: number) {
  try {
    await ensureSeeded();
    const deleted = await db.delete(projects).where(eq(projects.id, projectId)).returning({ id: projects.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete project:', error);
    throw new Error('Could not delete project.', { cause: error });
  }
}

export interface UserCardProfilePatch {
  name?: string;
  branch?: string;
  graduationYear?: string;
  bio?: string;
  collegeId?: string | null;
  avatarUrl?: string | null;
  portfolioUrl?: string | null;
  instagramUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
}

export async function updateOwnUserProfile(userId: number, patch: UserCardProfilePatch) {
  try {
    await ensureSeeded();
    const updateValues: Partial<typeof users.$inferInsert> = {};
    if (patch.name !== undefined) updateValues.name = patch.name;
    if (patch.branch !== undefined) updateValues.branch = patch.branch;
    if (patch.graduationYear !== undefined) updateValues.graduationYear = patch.graduationYear;
    if (patch.bio !== undefined) updateValues.bio = patch.bio;
    if (patch.collegeId !== undefined) updateValues.collegeId = patch.collegeId;
    if (patch.avatarUrl !== undefined) updateValues.avatarUrl = patch.avatarUrl;
    if (patch.portfolioUrl !== undefined) updateValues.portfolioUrl = patch.portfolioUrl;
    if (patch.instagramUrl !== undefined) updateValues.instagramUrl = patch.instagramUrl;
    if (patch.linkedinUrl !== undefined) updateValues.linkedinUrl = patch.linkedinUrl;
    if (patch.githubUrl !== undefined) updateValues.githubUrl = patch.githubUrl;

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) return null;
    return {
      id: updated.id,
      uid: updated.uid,
      name: updated.name,
      email: updated.email,
      avatarUrl: updated.avatarUrl,
      branch: updated.branch,
      graduationYear: updated.graduationYear,
      clubTitle: updated.clubTitle,
      bio: updated.bio,
      collegeId: updated.collegeId,
      portfolioUrl: updated.portfolioUrl,
      instagramUrl: updated.instagramUrl,
      linkedinUrl: updated.linkedinUrl,
      githubUrl: updated.githubUrl,
      memberTier: normalizeMemberTier(updated.memberTier),
      role: (updated.role === 'admin' ? 'admin' : 'student') as 'student' | 'admin',
      isClubMember: updated.isClubMember,
      isPrimaryManager: isPrimarySocialMediaManagerEmail(updated.email),
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Could not update your ID card profile.', { cause: error });
  }
}

export async function updateUserPermissionsByAdmin(
  userId: number,
  patch: UserCardProfilePatch & {
    memberTier?: MemberTier;
    isClubMember?: boolean;
    role?: 'student' | 'admin';
    clubTitle?: string;
  },
) {
  try {
    await ensureSeeded();

    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) return null;

    const isPrimary = isPrimarySocialMediaManagerEmail(existing.email);
    if (
      isPrimary &&
      (patch.role === 'student' ||
        patch.isClubMember === false ||
        (patch.memberTier !== undefined && patch.memberTier !== 'admin_panel'))
    ) {
      throw new ProtectedAccountError(
        'Primary Social Media Manager credentials cannot be revoked or downgraded.',
      );
    }

    const updateValues: Partial<typeof users.$inferInsert> = {};
    if (patch.memberTier !== undefined) {
      updateValues.memberTier = patch.memberTier;
      if (patch.memberTier === 'admin_panel' || patch.memberTier === 'website_manager') {
        updateValues.isClubMember = true;
        if (patch.role === undefined) updateValues.role = 'admin';
      } else if (patch.memberTier === 'club_member') {
        updateValues.isClubMember = true;
        if (patch.role === undefined) updateValues.role = 'student';
      } else if (patch.memberTier === 'general_viewer') {
        updateValues.isClubMember = false;
        if (patch.role === undefined) updateValues.role = 'student';
      }
    }
    if (patch.isClubMember !== undefined) updateValues.isClubMember = patch.isClubMember;
    if (patch.role !== undefined) updateValues.role = patch.role;
    if (patch.clubTitle !== undefined) updateValues.clubTitle = patch.clubTitle;
    if (patch.name !== undefined) updateValues.name = patch.name;
    if (patch.branch !== undefined) updateValues.branch = patch.branch;
    if (patch.graduationYear !== undefined) updateValues.graduationYear = patch.graduationYear;
    if (patch.bio !== undefined) updateValues.bio = patch.bio;
    if (patch.collegeId !== undefined) updateValues.collegeId = patch.collegeId;
    if (patch.avatarUrl !== undefined) updateValues.avatarUrl = patch.avatarUrl;
    if (patch.portfolioUrl !== undefined) updateValues.portfolioUrl = patch.portfolioUrl;
    if (patch.instagramUrl !== undefined) updateValues.instagramUrl = patch.instagramUrl;
    if (patch.linkedinUrl !== undefined) updateValues.linkedinUrl = patch.linkedinUrl;
    if (patch.githubUrl !== undefined) updateValues.githubUrl = patch.githubUrl;

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) return null;
    return {
      id: updated.id,
      uid: null,
      name: updated.name,
      email: updated.email,
      avatarUrl: updated.avatarUrl,
      branch: updated.branch,
      graduationYear: updated.graduationYear,
      clubTitle: updated.clubTitle,
      bio: updated.bio,
      collegeId: updated.collegeId,
      portfolioUrl: updated.portfolioUrl,
      instagramUrl: updated.instagramUrl,
      linkedinUrl: updated.linkedinUrl,
      githubUrl: updated.githubUrl,
      memberTier: normalizeMemberTier(updated.memberTier),
      role: (updated.role === 'admin' ? 'admin' : 'student') as 'student' | 'admin',
      isClubMember: updated.isClubMember,
      isPrimaryManager: isPrimary,
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    if (error instanceof ProtectedAccountError) {
      throw error;
    }
    console.error('Failed to update user permissions:', error);
    throw new Error('Could not update member permissions.', { cause: error });
  }
}

export async function createMemberByAdmin(input: {
  name: string;
  email: string;
  memberTier: MemberTier;
  clubTitle: string;
  collegeId: string | null;
  branch: string;
  graduationYear: string;
  bio: string;
  avatarUrl: string | null;
  portfolioUrl: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
}) {
  try {
    await ensureSeeded();
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${normalizedEmail}`)
      .limit(1);

    if (existing.length > 0) {
      throw new Error('A member with this email already exists. Edit their card in the list below.');
    }

    const isAdminTier =
      input.memberTier === 'admin_panel' || input.memberTier === 'website_manager';
    const isClubMemberTier = isAdminTier || input.memberTier === 'club_member';

    const [created] = await db
      .insert(users)
      .values({
        name: input.name,
        email: normalizedEmail,
        memberTier: input.memberTier,
        clubTitle: input.clubTitle,
        collegeId: input.collegeId,
        branch: input.branch,
        graduationYear: input.graduationYear,
        bio: input.bio,
        avatarUrl: input.avatarUrl,
        portfolioUrl: input.portfolioUrl,
        instagramUrl: input.instagramUrl,
        linkedinUrl: input.linkedinUrl,
        githubUrl: input.githubUrl,
        role: isAdminTier ? 'admin' : 'student',
        isClubMember: isClubMemberTier,
      })
      .returning();

    return {
      id: created.id,
      uid: null,
      name: created.name,
      email: created.email,
      avatarUrl: created.avatarUrl,
      branch: created.branch,
      graduationYear: created.graduationYear,
      clubTitle: created.clubTitle,
      bio: created.bio,
      collegeId: created.collegeId,
      portfolioUrl: created.portfolioUrl,
      instagramUrl: created.instagramUrl,
      linkedinUrl: created.linkedinUrl,
      githubUrl: created.githubUrl,
      memberTier: normalizeMemberTier(created.memberTier),
      role: (created.role === 'admin' ? 'admin' : 'student') as 'student' | 'admin',
      isClubMember: created.isClubMember,
      isPrimaryManager: isPrimarySocialMediaManagerEmail(created.email),
      createdAt: created.createdAt.toISOString(),
      projectCount: 0,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      throw error;
    }
    console.error('Failed to create member:', error);
    throw new Error('Could not add member to roster.', { cause: error });
  }
}

export async function deleteMemberByAdmin(userId: number) {
  try {
    await ensureSeeded();
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) return false;
    if (isPrimarySocialMediaManagerEmail(existing.email)) {
      throw new ProtectedAccountError('Primary Social Media Manager account cannot be deleted.');
    }
    const deleted = await db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return deleted.length > 0;
  } catch (error) {
    if (error instanceof ProtectedAccountError) {
      throw error;
    }
    console.error('Failed to delete member:', error);
    throw new Error('Could not delete member.', { cause: error });
  }
}

export async function createEventByAdmin(input: {
  name: string;
  slug: string;
  academicYear: string;
  eventDate: string;
  description: string;
  coverImageUrl: string;
}) {
  try {
    await ensureSeeded();
    const [created] = await db
      .insert(events)
      .values(input)
      .returning();

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      academicYear: created.academicYear,
      eventDate: created.eventDate,
      description: created.description,
      coverImageUrl: created.coverImageUrl,
      createdAt: created.createdAt.toISOString(),
      projectCount: 0,
    };
  } catch (error) {
    console.error('Failed to create event:', error);
    throw new Error('Could not create event. Ensure the event name is unique.', { cause: error });
  }
}

export async function listVaultAssets() {
  try {
    await ensureSeeded();
    const rows = await db.select().from(vaultAssets).orderBy(vaultAssets.id);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      assetType: row.assetType as 'logo' | 'palette' | 'template' | 'drive_folder',
      description: row.description,
      assetUrl: row.assetUrl,
      metadataJson: row.metadataJson ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list vault assets:', error);
    throw new Error('Could not load Club Vault assets.', { cause: error });
  }
}
