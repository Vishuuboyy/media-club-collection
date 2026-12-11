import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  personalMail: text('personal_mail'),
  mobileNo: text('mobile_no'),
  avatarUrl: text('avatar_url'),
  branch: text('branch').notNull().default('MEDIA & DESIGN'),
  graduationYear: text('graduation_year').notNull().default('2027'),
  clubTitle: text('club_title').notNull().default('CONTENT CREATOR'),
  bio: text('bio').notNull().default(''),
  collegeId: text('college_id'),
  portfolioUrl: text('portfolio_url'),
  instagramUrl: text('instagram_url'),
  linkedinUrl: text('linkedin_url'),
  githubUrl: text('github_url'),
  memberTier: text('member_tier').notNull().default('member'),
  role: text('role').notNull().default('member'),
  isClubMember: boolean('is_club_member').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  academicYear: text('academic_year').notNull(),
  eventDate: text('event_date').notNull(),
  description: text('description').notNull(),
  coverImageUrl: text('cover_image_url').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  eventId: integer('event_id').references(() => events.id, { onDelete: 'set null' }),
  academicYear: text('academic_year').notNull(),
  projectDate: text('project_date').notNull(),
  mediaType: text('media_type').notNull(),
  mediaUrl: text('media_url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  rawDriveUrl: text('raw_drive_url'),
  toolsUsed: text('tools_used').array().notNull().default([]),
  description: text('description').notNull(),
  status: text('status').notNull().default('pending'),
  isFeatured: boolean('is_featured').notNull().default(false),
  submittedById: integer('submitted_by_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projectCredits = pgTable('project_credits', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  contributionRole: text('contribution_role').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vaultAssets = pgTable('vault_assets', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  assetType: text('asset_type').notNull(),
  description: text('description').notNull(),
  assetUrl: text('asset_url'),
  metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  submittedProjects: many(projects),
  credits: many(projectCredits),
}));

export const eventsRelations = relations(events, ({ many }) => ({
  projects: many(projects),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  event: one(events, {
    fields: [projects.eventId],
    references: [events.id],
  }),
  submittedBy: one(users, {
    fields: [projects.submittedById],
    references: [users.id],
  }),
  credits: many(projectCredits),
}));

export const projectCreditsRelations = relations(projectCredits, ({ one }) => ({
  project: one(projects, {
    fields: [projectCredits.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectCredits.userId],
    references: [users.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type EventRecord = typeof events.$inferSelect;
export type ProjectRecord = typeof projects.$inferSelect;
export type ProjectCreditRecord = typeof projectCredits.$inferSelect;
export type VaultAssetRecord = typeof vaultAssets.$inferSelect;
