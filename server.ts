import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { ensureSeeded } from './src/db/seed.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  requireClubMember,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  createEventByAdmin,
  createMemberByAdmin,
  createProjectSubmission,
  deleteMemberByAdmin,
  deleteProjectByAdmin,
  getArchiveStats,
  getCreatorPortfolio,
  getEventCollectionBySlug,
  getProjectById,
  isPrimarySocialMediaManagerEmail,
  isValidRole,
  listCreators,
  listEventsWithCounts,
  listProjects,
  listVaultAssets,
  normalizeUserRole,
  ProtectedAccountError,
  serializeUserRecord,
  updateOwnUserProfile,
  updateProjectByAdmin,
  updateUserPermissionsByAdmin,
  type UserCardProfilePatch,
} from './src/db/queries.ts';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  sanitizeSafeUrl,
  slugify,
} from './src/lib/validation.ts';
import { PROJECT_CATEGORIES, resolveClubCraftRole, type UserRole } from './src/types.ts';

const PORT = Number(process.env.PORT ?? 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = MIME_TO_EXT[file.mimetype] ?? '.bin';
      const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: {
    fileSize: 8 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(MIME_TO_EXT, file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, and GIF images are supported.'));
    }
  },
});

function canAccessRawDrive(req: AuthRequest): boolean {
  return Boolean(req.dbUser && isValidRole(req.dbUser.role));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    },
    express.static(UPLOADS_DIR),
  );

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function parseProfileCardPatch(
    body: Record<string, unknown>,
  ): { patch: UserCardProfilePatch; error?: string } {
    const patch: UserCardProfilePatch = {};
    if (typeof body.name === 'string') {
      const v = body.name.trim().toUpperCase();
      if (v.length < 2 || v.length > 80) return { patch, error: 'Name must be 2–80 characters.' };
      patch.name = v;
    }
    const rawBranch = typeof body.branchYear === 'string' ? body.branchYear : body.branch;
    if (typeof rawBranch === 'string') {
      const v = rawBranch.trim().toUpperCase();
      if (v.length > 60) return { patch, error: 'Branch & Year must be under 60 characters.' };
      if (v.length > 0) patch.branch = v;
    }
    if (typeof body.graduationYear === 'string') {
      const v = body.graduationYear.trim();
      if (v.length > 16) return { patch, error: 'Graduation year is too long.' };
      if (v.length > 0) patch.graduationYear = v;
    }
    if (typeof body.bio === 'string') {
      patch.bio = body.bio.trim().slice(0, 320);
    }
    const rawClgId = body.clgId !== undefined ? body.clgId : body.collegeId;
    if (rawClgId === null || typeof rawClgId === 'string') {
      const v = typeof rawClgId === 'string' ? rawClgId.trim().toUpperCase().slice(0, 32) : '';
      patch.collegeId = v.length > 0 ? v : null;
    }
    if (body.personalMail === null || typeof body.personalMail === 'string') {
      const raw = typeof body.personalMail === 'string' ? body.personalMail.trim().toLowerCase() : '';
      if (!raw) {
        patch.personalMail = null;
      } else if (!EMAIL_REGEX.test(raw)) {
        return { patch, error: 'Please enter a valid Personal Email address.' };
      } else {
        patch.personalMail = raw;
      }
    }
    if (body.avatarUrl === null || typeof body.avatarUrl === 'string') {
      const raw = typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() : '';
      if (!raw) {
        patch.avatarUrl = null;
      } else {
        const safe = sanitizeSafeUrl(raw, true);
        if (!safe) return { patch, error: 'Profile photo must be a valid image URL or upload.' };
        patch.avatarUrl = safe;
      }
    }
    const rawOtherLink = body.otherLinkUrl !== undefined ? body.otherLinkUrl : body.portfolioUrl;
    if (rawOtherLink === null || typeof rawOtherLink === 'string') {
      const raw = typeof rawOtherLink === 'string' ? rawOtherLink.trim() : '';
      if (!raw) {
        patch.portfolioUrl = null;
      } else {
        const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        const safe = sanitizeSafeUrl(normalized, false);
        if (!safe) {
          return { patch, error: 'Please enter a valid https:// URL for Other / Portfolio Link.' };
        }
        patch.portfolioUrl = safe;
      }
    }
    const urlFields = ['instagramUrl', 'linkedinUrl', 'githubUrl'] as const;
    for (const field of urlFields) {
      if (body[field] === null || typeof body[field] === 'string') {
        const raw = typeof body[field] === 'string' ? (body[field] as string).trim() : '';
        if (!raw) {
          patch[field] = null;
        } else {
          const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
          const safe = sanitizeSafeUrl(normalized, false);
          if (!safe) {
            return {
              patch,
              error: `Please enter a valid https:// URL for ${field.replace('Url', '')}.`,
            };
          }
          patch[field] = safe;
        }
      }
    }
    return { patch };
  }

  // Authenticated profile sync
  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    const u = req.dbUser!;
    const isAdminSelf =
      isPrimarySocialMediaManagerEmail(u.email) ||
      normalizeUserRole(u.role, u.memberTier) === 'admin';
    res.json({
      user: serializeUserRecord(u, {
        includePrivate: isAdminSelf,
        includePersonalMail: true,
        exposeUid: 'raw',
      }),
    });
  });

  // Update own Crew Pass details (Personal Mail, social accounts, bio, photo)
  app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const { patch, error } = parseProfileCardPatch(body);
      if (error) {
        res.status(400).json({ error });
        return;
      }
      if (Object.keys(patch).length === 0) {
        res.status(400).json({ error: 'No valid profile fields provided.' });
        return;
      }
      const updated = await updateOwnUserProfile(req.dbUser!.id, patch);
      if (!updated) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      res.json({ user: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update profile.';
      res.status(msg.includes('already assigned') ? 409 : 500).json({ error: msg });
    }
  });

  // Public overview stats
  app.get('/api/stats', async (_req, res) => {
    try {
      const stats = await getArchiveStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load stats.' });
    }
  });

  // Direct image upload for authenticated contributors
  app.post('/api/uploads', requireAuth, (req, res) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'File upload failed.';
        res.status(400).json({ error: message });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please choose an image file to upload.' });
        return;
      }
      const resolvedFile = path.resolve(UPLOADS_DIR, path.basename(req.file.filename));
      if (!resolvedFile.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }
      res.status(201).json({
        url: `/uploads/${path.basename(req.file.filename)}`,
      });
    });
  });

  // Public / role-aware projects feed
  app.get('/api/projects', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const academicYear = typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined;
      const eventIdRaw = typeof req.query.eventId === 'string' ? Number(req.query.eventId) : undefined;
      const eventId = eventIdRaw && Number.isInteger(eventIdRaw) && eventIdRaw > 0 ? eventIdRaw : undefined;
      const featured = req.query.featured === 'true';
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;

      const items = await listProjects({
        status: 'approved',
        category,
        academicYear,
        eventId,
        featured,
        search,
        canViewRawDrive: canAccessRawDrive(req),
      });
      res.json({ projects: items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load projects.' });
    }
  });

  // Project detail (strips rawDriveUrl for non-members)
  app.get('/api/projects/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      const project = await getProjectById(id, {
        canViewRawDrive: canAccessRawDrive(req),
        isAdmin: req.dbUser?.role === 'admin',
        requesterUserId: req.dbUser?.id,
      });
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ project });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load project.' });
    }
  });

  // Contributor submission endpoint (always defaults to pending)
  app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const academicYear = typeof body.academicYear === 'string' ? body.academicYear.trim() : '2026-27';
      const mediaType = body.mediaType === 'youtube' ? 'youtube' : 'image';
      const rawMediaUrl = typeof body.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
      const rawDriveInput = typeof body.rawDriveUrl === 'string' ? body.rawDriveUrl.trim() : '';
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const eventIdVal =
        typeof body.eventId === 'number' && Number.isInteger(body.eventId) && body.eventId > 0
          ? body.eventId
          : null;

      if (title.length < 3 || title.length > 140) {
        res.status(400).json({ error: 'Title must be between 3 and 140 characters.' });
        return;
      }
      if (!PROJECT_CATEGORIES.includes(category as (typeof PROJECT_CATEGORIES)[number])) {
        res.status(400).json({ error: 'Please select a valid category.' });
        return;
      }
      if (description.length < 10 || description.length > 1200) {
        res.status(400).json({ error: 'Description must be between 10 and 1200 characters.' });
        return;
      }

      let safeMediaUrl: string | null = null;
      let safeThumbnailUrl: string | null = null;

      if (mediaType === 'youtube') {
        const videoId = extractYouTubeVideoId(rawMediaUrl);
        if (!videoId) {
          res.status(400).json({ error: 'Please provide a valid YouTube video URL.' });
          return;
        }
        safeMediaUrl = `https://www.youtube.com/watch?v=${videoId}`;
        safeThumbnailUrl = getYouTubeThumbnailUrl(safeMediaUrl);
      } else {
        safeMediaUrl = sanitizeSafeUrl(rawMediaUrl, true);
        if (!safeMediaUrl) {
          res.status(400).json({ error: 'Please provide a valid image URL or upload an image file.' });
          return;
        }
        safeThumbnailUrl = safeMediaUrl;
      }

      const safeDriveUrl = rawDriveInput ? sanitizeSafeUrl(rawDriveInput, false) : null;
      if (rawDriveInput && !safeDriveUrl) {
        res.status(400).json({ error: 'Google Drive link must be a valid https:// URL.' });
        return;
      }

      const toolsUsed = Array.isArray(body.toolsUsed)
        ? body.toolsUsed
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .map((t) => t.trim().slice(0, 40))
            .slice(0, 12)
        : [];

      const credits = Array.isArray(body.credits)
        ? body.credits
            .filter(
              (c): c is { userId: number; contributionRole: string } =>
                typeof c === 'object' &&
                c !== null &&
                typeof (c as { userId?: unknown }).userId === 'number' &&
                Number.isInteger((c as { userId: number }).userId) &&
                typeof (c as { contributionRole?: unknown }).contributionRole === 'string' &&
                (c as { contributionRole: string }).contributionRole.trim().length > 0,
            )
            .map((c) => ({
              userId: c.userId,
              contributionRole: c.contributionRole.trim().slice(0, 60),
            }))
        : [];

      const today = new Date().toISOString().slice(0, 10);

      const created = await createProjectSubmission({
        title,
        category,
        eventId: eventIdVal,
        academicYear,
        projectDate: today,
        mediaType,
        mediaUrl: safeMediaUrl,
        thumbnailUrl: safeThumbnailUrl,
        rawDriveUrl: safeDriveUrl,
        toolsUsed,
        description,
        submittedById: req.dbUser!.id,
        credits,
      });

      res.status(201).json({ project: created });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to submit work.' });
    }
  });

  // Events Archive
  app.get('/api/events', async (_req, res) => {
    try {
      const items = await listEventsWithCounts();
      res.json({ events: items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load events.' });
    }
  });

  app.get('/api/events/:slug', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const slug = req.params.slug;
      const collection = await getEventCollectionBySlug(slug, canAccessRawDrive(req));
      if (!collection) {
        res.status(404).json({ error: 'Event collection not found.' });
        return;
      }
      res.json(collection);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load event.' });
    }
  });

  // Creators & Team Directory
  app.get('/api/creators', async (_req, res) => {
    try {
      const creators = await listCreators();
      res.json({ creators });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load creators.' });
    }
  });

  app.get('/api/creators/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid creator ID.' });
        return;
      }
      const portfolio = await getCreatorPortfolio(id, canAccessRawDrive(req));
      if (!portfolio) {
        res.status(404).json({ error: 'Creator not found.' });
        return;
      }
      res.json(portfolio);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load creator portfolio.' });
    }
  });

  // Members-Only Club Vault
  app.get('/api/vault', requireAuth, requireClubMember, async (_req, res) => {
    try {
      const assets = await listVaultAssets();
      res.json({ assets });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load Club Vault.' });
    }
  });

  // Admin Moderation Routes
  app.get('/api/admin/projects', requireAuth, requireAdmin, async (req, res) => {
    try {
      const statusParam = typeof req.query.status === 'string' ? req.query.status : 'all';
      const validStatus =
        statusParam === 'pending' || statusParam === 'approved' || statusParam === 'rejected'
          ? statusParam
          : 'all';
      const items = await listProjects({
        status: validStatus,
        canViewRawDrive: true,
      });
      res.json({ projects: items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load admin projects.' });
    }
  });

  app.patch('/api/admin/projects/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const patch: Parameters<typeof updateProjectByAdmin>[1] = {};

      if (body.status === 'pending' || body.status === 'approved' || body.status === 'rejected') {
        patch.status = body.status;
      }
      if (typeof body.isFeatured === 'boolean') {
        patch.isFeatured = body.isFeatured;
      }
      if (typeof body.title === 'string' && body.title.trim().length >= 3) {
        patch.title = body.title.trim().slice(0, 140);
      }
      if (
        typeof body.category === 'string' &&
        PROJECT_CATEGORIES.includes(body.category as (typeof PROJECT_CATEGORIES)[number])
      ) {
        patch.category = body.category;
      }
      if (typeof body.academicYear === 'string' && body.academicYear.trim()) {
        patch.academicYear = body.academicYear.trim();
      }
      if (typeof body.description === 'string' && body.description.trim()) {
        patch.description = body.description.trim().slice(0, 1200);
      }
      if (body.eventId === null || (typeof body.eventId === 'number' && Number.isInteger(body.eventId))) {
        patch.eventId = body.eventId;
      }
      if (Array.isArray(body.toolsUsed)) {
        patch.toolsUsed = body.toolsUsed
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 40));
      }
      if (Array.isArray(body.credits)) {
        patch.credits = body.credits
          .filter(
            (c): c is { userId: number; contributionRole: string } =>
              typeof c === 'object' &&
              c !== null &&
              typeof (c as { userId?: unknown }).userId === 'number' &&
              typeof (c as { contributionRole?: unknown }).contributionRole === 'string' &&
              (c as { contributionRole: string }).contributionRole.trim().length > 0,
          )
          .map((c) => ({
            userId: c.userId,
            contributionRole: c.contributionRole.trim().slice(0, 60),
          }));
      }

      const updated = await updateProjectByAdmin(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ project: updated });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update project.' });
    }
  });

  app.delete('/api/admin/projects/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      const deleted = await deleteProjectByAdmin(id);
      if (!deleted) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete project.' });
    }
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const members = await listCreators(true);
      res.json({ users: members });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load members.' });
    }
  });

  app.post('/api/admin/users', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = typeof body.name === 'string' ? body.name.trim().toUpperCase() : '';
      const rawClgIdInput =
        typeof body.clgId === 'string'
          ? body.clgId
          : typeof body.collegeId === 'string'
            ? body.collegeId
            : '';
      const clgId = rawClgIdInput.trim().toUpperCase().slice(0, 32) || null;
      const rawEmailInput =
        typeof body.clgMail === 'string'
          ? body.clgMail
          : typeof body.email === 'string'
            ? body.email
            : '';
      const email =
        rawEmailInput.trim().toLowerCase() ||
        (clgId ? `${clgId.toLowerCase()}@rguktsklm.ac.in` : '');
      const rawRole = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'member';
      const rawMobile =
        typeof body.mobileNo === 'string'
          ? body.mobileNo.trim().replace(/[^\d+\-\s]/g, '').slice(0, 20)
          : '';

      if (name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid College Email address or College ID.' });
        return;
      }
      if (!isValidRole(rawRole)) {
        res.status(400).json({ error: 'Access level must be Admin, Coordinator, or Member.' });
        return;
      }

      const rawClubTitle = typeof body.clubTitle === 'string' ? body.clubTitle.trim() : '';
      const clubTitle = resolveClubCraftRole(
        rawClubTitle.length > 0
          ? rawClubTitle.slice(0, 60)
          : rawRole === 'admin'
            ? 'ADMIN'
            : 'CONTENT CREATOR',
        rawRole,
      );

      const { patch, error: parseErr } = parseProfileCardPatch(body);
      if (parseErr) {
        res.status(400).json({ error: parseErr });
        return;
      }

      const created = await createMemberByAdmin(
        {
          name,
          email,
          personalMail: patch.personalMail ?? null,
          mobileNo: rawMobile || null,
          role: rawRole,
          clubTitle,
          collegeId: clgId,
          branch: patch.branch ?? 'MEDIA & DESIGN',
          graduationYear: patch.graduationYear ?? '2027',
          bio: patch.bio ?? '',
          avatarUrl: patch.avatarUrl ?? null,
          portfolioUrl: patch.portfolioUrl ?? null,
          instagramUrl: patch.instagramUrl ?? null,
          linkedinUrl: patch.linkedinUrl ?? null,
          githubUrl: patch.githubUrl ?? null,
        },
        req.dbUser?.id,
      );

      res.status(201).json({ user: created });
    } catch (error) {
      if (error instanceof ProtectedAccountError) {
        res.status(403).json({ error: error.message });
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to add member.';
      res
        .status(msg.includes('already exists') || msg.includes('already assigned') ? 409 : 500)
        .json({ error: msg });
    }
  });

  app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const { patch: cardPatch, error: parseErr } = parseProfileCardPatch(body);
      if (parseErr) {
        res.status(400).json({ error: parseErr });
        return;
      }
      const patch: UserCardProfilePatch & {
        email?: string;
        mobileNo?: string | null;
        role?: UserRole;
        clubTitle?: string;
      } = { ...cardPatch };

      const rawClgMail = body.clgMail !== undefined ? body.clgMail : body.email;
      if (typeof rawClgMail === 'string') {
        const cleaned = rawClgMail.trim().toLowerCase();
        if (!EMAIL_REGEX.test(cleaned)) {
          res.status(400).json({ error: 'Please enter a valid College Email address.' });
          return;
        }
        patch.email = cleaned;
      }

      if (body.mobileNo === null || typeof body.mobileNo === 'string') {
        const cleaned =
          typeof body.mobileNo === 'string'
            ? body.mobileNo.trim().replace(/[^\d+\-\s]/g, '').slice(0, 20)
            : '';
        patch.mobileNo = cleaned || null;
      }

      if (body.role !== undefined) {
        if (!isValidRole(body.role)) {
          res.status(400).json({ error: 'Invalid access level. Allowed values are admin, coordinator, or member.' });
          return;
        }
        patch.role = body.role;
      }
      if (typeof body.clubTitle === 'string' && body.clubTitle.trim()) {
        patch.clubTitle = resolveClubCraftRole(body.clubTitle.trim().slice(0, 60), patch.role);
      }

      const updated = await updateUserPermissionsByAdmin(id, patch, req.dbUser?.id);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json({ user: updated });
    } catch (error) {
      if (error instanceof ProtectedAccountError) {
        res.status(403).json({ error: error.message });
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to update user.';
      res.status(msg.includes('already assigned') ? 409 : 500).json({ error: msg });
    }
  });

  app.delete('/api/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      const deleted = await deleteMemberByAdmin(id, req.dbUser?.id);
      if (!deleted) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      if (error instanceof ProtectedAccountError) {
        res.status(403).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to remove member.' });
    }
  });

  app.post('/api/admin/events', requireAuth, requireAdmin, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const academicYear = typeof body.academicYear === 'string' ? body.academicYear.trim() : '2026-27';
      const eventDate =
        typeof body.eventDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)
          ? body.eventDate
          : new Date().toISOString().slice(0, 10);
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const rawCover = typeof body.coverImageUrl === 'string' ? body.coverImageUrl.trim() : '';
      const coverImageUrl =
        sanitizeSafeUrl(rawCover, true) ?? '/src/assets/images/photo_robotics_keynote_1796884025113.jpg';

      if (name.length < 2 || name.length > 90) {
        res.status(400).json({ error: 'Event name must be between 2 and 90 characters.' });
        return;
      }
      if (description.length < 8) {
        res.status(400).json({ error: 'Please enter a short event description.' });
        return;
      }

      const slug = slugify(name) || `event-${Date.now()}`;
      const created = await createEventByAdmin({
        name,
        slug,
        academicYear,
        eventDate,
        description,
        coverImageUrl,
      });

      res.status(201).json({ event: created });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create event.' });
    }
  });

  // Frontend serving (Vite dev middleware in development, static dist in production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MEDIA CLUB Collection server running on http://0.0.0.0:${PORT}`);
    console.log(
      '[DB Bootstrap] Starting PostgreSQL schema auto-migration (ALTER TABLE IF NOT EXISTS) and idempotent seed...',
    );
    ensureSeeded()
      .then(() => {
        console.log('[DB Bootstrap] Schema auto-migration and 14-member club seed ready.');
      })
      .catch((err) => {
        console.error(
          '[DB Bootstrap] Initial database migration/seed failed:',
          err instanceof Error ? err.message : err,
        );
      });
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
