import { count, eq, or, sql } from 'drizzle-orm';
import { db, pool } from './index.ts';
import { events, projects, users, vaultAssets } from './schema.ts';
import { resolveClubCraftRole, type ClubCraftRole, type UserRole } from '../types.ts';

let seedPromise: Promise<void> | null = null;
let seeded = false;

interface InitialClubMemberSeed {
  clgId: string;
  name: string;
  branchYear: string;
  clgMail: string;
  mobileNo: string;
  craftRole: ClubCraftRole;
}

const INITIAL_CLUB_MEMBERS: InitialClubMemberSeed[] = [
  {
    clgId: 'S230744',
    name: 'PRANAV',
    branchYear: 'CSE - E2',
    clgMail: 's230744@rguktsklm.ac.in',
    mobileNo: '9014988896',
    craftRole: 'PHOTOGRAPHER',
  },
  {
    clgId: 'S240899',
    name: 'CHERUKURI DEEPIKA CHOWDARY',
    branchYear: 'CSE - E1',
    clgMail: 's240899@rguktsklm.ac.in',
    mobileNo: '9398743377',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
  {
    clgId: 'S231166',
    name: 'ARIGA ALEX JONES',
    branchYear: 'CSE - E2',
    clgMail: 's231166@rguktsklm.ac.in',
    mobileNo: '9441541816',
    craftRole: 'PHOTOGRAPHER',
  },
  {
    clgId: 'S240343',
    name: 'YASVANTH MUTCHETI',
    branchYear: 'ECE - E1',
    clgMail: 's240343@rguktsklm.ac.in',
    mobileNo: '8019951254',
    craftRole: 'GRAPHIC DESIGNER',
  },
  {
    clgId: 'S241285',
    name: 'EERNALA YAGHNA VENKATA SWARUP',
    branchYear: 'CSE - E1',
    clgMail: 's241285@rguktsklm.ac.in',
    mobileNo: '7780236304',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
  {
    clgId: 'S240191',
    name: 'BIJAY BEHARDOLAY',
    branchYear: 'EEE - E1',
    clgMail: 's240191@rguktsklm.ac.in',
    mobileNo: '7396594114',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
  {
    clgId: 'S210916',
    name: 'VIKAS CHINTAGUNTA',
    branchYear: 'ECE - E3',
    clgMail: 's210916@rguktsklm.ac.in',
    mobileNo: '8247328266',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
  {
    clgId: 'S240148',
    name: 'K.S.K.MAHA LAKSHMI',
    branchYear: 'CSE - E1',
    clgMail: 's240148@rguktsklm.ac.in',
    mobileNo: '8897757407',
    craftRole: 'GRAPHIC DESIGNER',
  },
  {
    clgId: 'O230453',
    name: 'CHINTALAPUDI AMRUTHA VARSHINI',
    branchYear: 'CSE - E2',
    clgMail: 'o230453@rguktsklm.ac.in',
    mobileNo: '9392307464',
    craftRole: 'GRAPHIC DESIGNER',
  },
  {
    clgId: 'S240232',
    name: 'JOSHNA',
    branchYear: 'CSE - E1',
    clgMail: 's240232@rguktsklm.ac.in',
    mobileNo: '9949429354',
    craftRole: 'PHOTOGRAPHER',
  },
  {
    clgId: 'S220854',
    name: 'M.MALLESWARI',
    branchYear: 'ECE - E3',
    clgMail: 's220854@rguktsklm.ac.in',
    mobileNo: '9390221603',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
  {
    clgId: 'S241038',
    name: 'UPPU MEGHANA RAMYA SRI',
    branchYear: 'CSE - E1',
    clgMail: 's241038@rguktsklm.ac.in',
    mobileNo: '7989452504',
    craftRole: 'GRAPHIC DESIGNER',
  },
  {
    clgId: 'S230582',
    name: 'SATYA',
    branchYear: 'CSE - E2',
    clgMail: 's230582@rguktsklm.ac.in',
    mobileNo: '8885313576',
    craftRole: 'PHOTOGRAPHER',
  },
  {
    clgId: 'S240427',
    name: 'BHANU PRAKASH',
    branchYear: 'CSE - E1',
    clgMail: 's240427@rguktsklm.ac.in',
    mobileNo: '9949636833',
    craftRole: 'VIDEOGRAPHER & VIDEO EDITOR',
  },
];

async function ensureDatabaseSchema(): Promise<void> {
  const { rows } = await pool.query<{
    users_tbl: string | null;
    events_tbl: string | null;
    projects_tbl: string | null;
    credits_tbl: string | null;
    vault_tbl: string | null;
  }>(`
    SELECT
      to_regclass('public.users') AS users_tbl,
      to_regclass('public.events') AS events_tbl,
      to_regclass('public.projects') AS projects_tbl,
      to_regclass('public.project_credits') AS credits_tbl,
      to_regclass('public.vault_assets') AS vault_tbl
  `);

  const status = rows[0];
  if (
    status?.users_tbl &&
    status?.events_tbl &&
    status?.projects_tbl &&
    status?.credits_tbl &&
    status?.vault_tbl
  ) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      uid TEXT UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      personal_mail TEXT,
      mobile_no TEXT,
      avatar_url TEXT,
      branch TEXT NOT NULL DEFAULT 'MEDIA & DESIGN',
      graduation_year TEXT NOT NULL DEFAULT '2027',
      club_title TEXT NOT NULL DEFAULT 'CONTENT CREATOR',
      bio TEXT NOT NULL DEFAULT '',
      college_id TEXT,
      portfolio_url TEXT,
      instagram_url TEXT,
      linkedin_url TEXT,
      github_url TEXT,
      member_tier TEXT NOT NULL DEFAULT 'member',
      role TEXT NOT NULL DEFAULT 'member',
      is_club_member BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      academic_year TEXT NOT NULL,
      event_date TEXT NOT NULL,
      description TEXT NOT NULL,
      cover_image_url TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
      academic_year TEXT NOT NULL,
      project_date TEXT NOT NULL,
      media_type TEXT NOT NULL,
      media_url TEXT NOT NULL,
      thumbnail_url TEXT,
      raw_drive_url TEXT,
      tools_used TEXT[] NOT NULL DEFAULT '{}'::text[],
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      submitted_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS project_credits (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      contribution_role TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS vault_assets (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      asset_type TEXT NOT NULL,
      description TEXT NOT NULL,
      asset_url TEXT,
      metadata_json JSONB,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

async function seedInitialClubMembers(): Promise<void> {
  // 1. Idempotently upsert the 14 pre-seeded club members (matching on clgId or clgMail)
  for (const member of INITIAL_CLUB_MEMBERS) {
    const clgId = member.clgId.trim().toUpperCase();
    const name = member.name.trim().toUpperCase();
    const branchYear = member.branchYear.trim().toUpperCase();
    const clgMail = member.clgMail.trim().toLowerCase();
    const mobileNo = member.mobileNo.trim();
    const craftRole = member.craftRole.trim().toUpperCase();

    const existingRows = await db
      .select()
      .from(users)
      .where(
        or(
          sql`upper(coalesce(${users.collegeId}, '')) = ${clgId}`,
          sql`lower(${users.email}) = ${clgMail}`,
        ),
      )
      .limit(1);

    if (existingRows.length === 0) {
      await db
        .insert(users)
        .values({
          name,
          email: clgMail,
          collegeId: clgId,
          branch: branchYear,
          mobileNo,
          clubTitle: craftRole,
          role: 'member',
          memberTier: 'member',
          isClubMember: true,
        })
        .onConflictDoNothing();
    } else {
      const existing = existingRows[0];
      const isStubRecord =
        !existing.collegeId ||
        existing.name.trim().toUpperCase() === `${clgId} MEMBER` ||
        !existing.mobileNo;

      if (isStubRecord) {
        const updateSet: Partial<typeof users.$inferInsert> = {
          collegeId: existing.collegeId ? existing.collegeId.trim().toUpperCase() : clgId,
          mobileNo: existing.mobileNo || mobileNo,
          isClubMember: true,
        };
        if (!existing.collegeId || existing.name.trim().toUpperCase() === `${clgId} MEMBER`) {
          updateSet.name = name;
          updateSet.branch = branchYear;
          updateSet.clubTitle = craftRole;
        }
        await db.update(users).set(updateSet).where(eq(users.id, existing.id));
      }
    }
  }

  // 2. Normalize existing user rows (name, collegeId, branch, clubTitle) to ALL UPPERCASE
  const allUsers = await db.select().from(users);
  for (const u of allUsers) {
    const upperName = u.name.trim().toUpperCase();
    const upperClgId = u.collegeId ? u.collegeId.trim().toUpperCase() : null;
    const upperBranch = (u.branch || 'MEDIA & DESIGN').trim().toUpperCase();
    const normalizedRole =
      u.role === 'admin' || u.role === 'coordinator' || u.role === 'member'
        ? (u.role as UserRole)
        : 'member';
    const upperCraftRole = resolveClubCraftRole(u.clubTitle, normalizedRole);

    if (
      u.name !== upperName ||
      u.collegeId !== upperClgId ||
      u.branch !== upperBranch ||
      u.clubTitle !== upperCraftRole
    ) {
      await db
        .update(users)
        .set({
          name: upperName,
          collegeId: upperClgId,
          branch: upperBranch,
          clubTitle: upperCraftRole,
        })
        .where(eq(users.id, u.id));
    }
  }
}

async function runSeedInternal(): Promise<void> {
  if (seeded) return;

  await ensureDatabaseSchema();
  await seedInitialClubMembers();

  const [{ value: existingEventCount }] = await db.select({ value: count() }).from(events);
  if (existingEventCount > 0) {
    seeded = true;
    return;
  }

  const insertedEvents = await db
    .insert(events)
    .values([
      {
        name: 'TechFest 2026',
        slug: 'techfest-2026',
        academicYear: '2026-27',
        eventDate: '2026-10-24',
        description:
          'Flagship three-day campus engineering festival featuring autonomous robotics arenas, AI keynotes, hardware expos, and 48-hour build sprints.',
        coverImageUrl: '/src/assets/images/photo_robotics_keynote_1796884025113.jpg',
      },
      {
        name: 'Qiskit Fall Fest',
        slug: 'qiskit-fall-fest',
        academicYear: '2026-27',
        eventDate: '2026-11-14',
        description:
          'Annual university quantum computing symposium combining research talks, qubit circuit workshops, and collaborative quantum algorithm challenges.',
        coverImageUrl: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
      },
      {
        name: 'Pulse Cultural Night',
        slug: 'pulse-cultural-night',
        academicYear: '2025-26',
        eventDate: '2026-03-19',
        description:
          'Open-air amphitheater live music and performing arts night with touring indie bands, student ensembles, and custom kinetic stage lighting.',
        coverImageUrl: '/src/assets/images/photo_pulse_concert_1796884022881.jpg',
      },
    ])
    .onConflictDoNothing()
    .returning();

  const allEvents = insertedEvents.length > 0 ? insertedEvents : await db.select().from(events);
  const bySlug = new Map(allEvents.map((e) => [e.slug, e]));
  const techFest = bySlug.get('techfest-2026') ?? allEvents[0];
  const qiskit = bySlug.get('qiskit-fall-fest') ?? allEvents[1];
  const pulse = bySlug.get('pulse-cultural-night') ?? allEvents[2];

  await db
    .insert(projects)
    .values([
      {
        title: 'TechFest 2026 Official Key Visual',
        category: 'Posters',
        eventId: techFest.id,
        academicYear: '2026-27',
        projectDate: '2026-10-12',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/poster_techfest_2026_1796884013930.jpg',
        thumbnailUrl: '/src/assets/images/poster_techfest_2026_1796884013930.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-techfest-2026-key-visual',
        toolsUsed: ['Photoshop', 'Illustrator', 'Blender'],
        description:
          'Flagship print and campus-wide digital exhibition poster built around a dark refractive glass prism and Swiss architectural grid lines.',
        status: 'approved',
        isFeatured: true,
        submittedById: null,
      },
      {
        title: 'TechFest 2026 Official Aftermovie',
        category: 'Aftermovies & Reels',
        eventId: techFest.id,
        academicYear: '2026-27',
        projectDate: '2026-11-02',
        mediaType: 'youtube',
        mediaUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        thumbnailUrl: '/src/assets/images/motion_kinetic_reel_1796884018763.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-techfest-2026-aftermovie-raw',
        toolsUsed: ['Premiere Pro', 'After Effects', 'DaVinci Resolve'],
        description:
          'Three-day multicam edit capturing robotics finals, auditorium keynotes, and late-night hackathon builds with bespoke anamorphic title cards.',
        status: 'approved',
        isFeatured: true,
        submittedById: null,
      },
      {
        title: 'Qiskit Fall Fest Symposium Poster',
        category: 'Posters',
        eventId: qiskit.id,
        academicYear: '2026-27',
        projectDate: '2026-11-01',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
        thumbnailUrl: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-qiskit-2026-posters',
        toolsUsed: ['Figma', 'Illustrator', 'Photoshop'],
        description:
          'Exhibition-grade matte print poster visualizing quantum phase interference patterns in warm amber and indigo linework.',
        status: 'approved',
        isFeatured: true,
        submittedById: null,
      },
      {
        title: 'Pulse Cultural Night Mainstage Essay',
        category: 'Event Photography',
        eventId: pulse.id,
        academicYear: '2025-26',
        projectDate: '2026-03-20',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/photo_pulse_concert_1796884022881.jpg',
        thumbnailUrl: '/src/assets/images/photo_pulse_concert_1796884022881.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-pulse-2026-raw-stills',
        toolsUsed: ['Lightroom', 'Photoshop'],
        description:
          'Documentary 35mm concert set photographed from the front pit during the midnight indie headliner set with high-contrast tungsten stage beams.',
        status: 'approved',
        isFeatured: true,
        submittedById: null,
      },
      {
        title: 'TechFest Opening Keynote Documentary',
        category: 'Event Photography',
        eventId: techFest.id,
        academicYear: '2026-27',
        projectDate: '2026-10-25',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/photo_robotics_keynote_1796884025113.jpg',
        thumbnailUrl: '/src/assets/images/photo_robotics_keynote_1796884025113.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-techfest-keynote-stills',
        toolsUsed: ['Lightroom', 'Capture One'],
        description:
          'Wide auditorium editorial coverage documenting the AI & Humanity keynote address and widescreen LED stage visual package.',
        status: 'approved',
        isFeatured: false,
        submittedById: null,
      },
      {
        title: 'FRAME 2026 Kinetic Title Sequence',
        category: 'Motion Graphics',
        eventId: techFest.id,
        academicYear: '2026-27',
        projectDate: '2026-10-18',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/motion_kinetic_reel_1796884018763.jpg',
        thumbnailUrl: '/src/assets/images/motion_kinetic_reel_1796884018763.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-kinetic-titles-aep',
        toolsUsed: ['After Effects', 'Blender', 'Premiere Pro'],
        description:
          'Obsidian monolith 3D opener crafted for auditorium LED projection walls and livestream countdown stingers.',
        status: 'approved',
        isFeatured: false,
        submittedById: null,
      },
      {
        title: 'Festival Press Pass & Brand Collateral',
        category: 'Logos & UI',
        eventId: pulse.id,
        academicYear: '2025-26',
        projectDate: '2026-03-08',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/brand_identity_mockup_1796884017231.jpg',
        thumbnailUrl: '/src/assets/images/brand_identity_mockup_1796884017231.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-pulse-identity-kit',
        toolsUsed: ['Figma', 'Illustrator', 'Photoshop'],
        description:
          'Complete festival press credentials, woven indigo lanyards, foil-stamped director notebooks, and modular emblem marks.',
        status: 'approved',
        isFeatured: false,
        submittedById: null,
      },
      {
        title: 'Qiskit Fall Fest 60s Recap Reel',
        category: 'Aftermovies & Reels',
        eventId: qiskit.id,
        academicYear: '2026-27',
        projectDate: '2026-11-20',
        mediaType: 'youtube',
        mediaUrl: 'https://www.youtube.com/watch?v=YE7VzlLtp-4',
        thumbnailUrl: '/src/assets/images/photo_robotics_keynote_1796884025113.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-qiskit-recap-reel',
        toolsUsed: ['Premiere Pro', 'DaVinci Resolve', 'After Effects'],
        description:
          'Fast-cut highlight reel featuring workshop mentors, winning student quantum simulations, and closing ceremony interviews.',
        status: 'approved',
        isFeatured: false,
        submittedById: null,
      },
      {
        title: 'Qiskit Workshop Social Poster Series',
        category: 'Posters',
        eventId: qiskit.id,
        academicYear: '2026-27',
        projectDate: '2026-12-04',
        mediaType: 'image',
        mediaUrl: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
        thumbnailUrl: '/src/assets/images/poster_qiskit_fall_fest_1796884016376.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-pending-qiskit-social',
        toolsUsed: ['Figma', 'Photoshop'],
        description:
          'Four-slide vertical announcement set for the introductory Qiskit circuit lab, awaiting final social schedule sign-off.',
        status: 'pending',
        isFeatured: false,
        submittedById: null,
      },
      {
        title: 'Pulse Backstage Documentary Teaser',
        category: 'Aftermovies & Reels',
        eventId: pulse.id,
        academicYear: '2025-26',
        projectDate: '2026-12-06',
        mediaType: 'youtube',
        mediaUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        thumbnailUrl: '/src/assets/images/photo_pulse_concert_1796884022881.jpg',
        rawDriveUrl: 'https://drive.google.com/drive/folders/frame-pending-pulse-backstage',
        toolsUsed: ['Premiere Pro', 'Lightroom'],
        description:
          'Intimate 90-second handheld soundcheck cut following the campus rock band ten minutes before curtain rise.',
        status: 'pending',
        isFeatured: false,
        submittedById: null,
      },
    ]);

  await db.insert(vaultAssets).values([
    {
      title: 'Official FRAME Media Collective Logos',
      assetType: 'logo',
      description:
        'Vector SVG and transparent 4K PNG lockups in Obsidian Black, Archival Bone White, and Vermilion Red for posters, reels, and press credentials.',
      assetUrl: 'https://drive.google.com/drive/folders/frame-official-logo-kit',
      metadataJson: {
        formats: ['SVG', 'PNG 4K', 'EPS'],
        variants: [
          { id: 'obsidian', label: 'Primary Obsidian Mark', bg: '#070709', fg: '#F3EFE6', accent: '#E63B2E' },
          { id: 'vermilion', label: 'Festival Vermilion Edition', bg: '#E63B2E', fg: '#F3EFE6', accent: '#070709' },
          { id: 'bone', label: 'Editorial Bone Print Mark', bg: '#F3EFE6', fg: '#070709', accent: '#E63B2E' },
        ],
      },
    },
    {
      title: 'Brand Typography & Color Palette',
      assetType: 'palette',
      description:
        'Standardized cinema-magazine color system and Playfair Display + Plus Jakarta Sans pairings used across all posters, reels, and exhibition plates.',
      assetUrl: null,
      metadataJson: {
        fonts: [
          { role: 'Masthead & Editorial Titles', family: 'Playfair Display', weights: '600 / 700 / Italic' },
          { role: 'Navigation & Body Copy', family: 'Plus Jakarta Sans', weights: '400 / 500 / 600' },
          { role: 'Plates, Timecodes & Specs', family: 'JetBrains Mono', weights: '400 / 500' },
        ],
        swatches: [
          { name: 'Obsidian Black', hex: '#070709', usage: 'Primary Darkroom Canvas' },
          { name: 'Matte Charcoal', hex: '#0E0F13', usage: 'Elevated Plates & Frames' },
          { name: 'Archival Bone White', hex: '#F3EFE6', usage: 'Display Headlines & Print Contrast' },
          { name: 'Vermilion Red', hex: '#E63B2E', usage: 'Signature Club Accent & Focus' },
          { name: 'Warm Studio Ash', hex: '#9E998F', usage: 'Credits & Secondary Captions' },
          { name: 'Deep Crimson Rim', hex: '#8F2820', usage: 'Atmospheric Backlight & Borders' },
        ],
      },
    },
    {
      title: 'Motion Intro & Outro Templates (4K)',
      assetType: 'template',
      description:
        'Pre-timed After Effects (.aep) and Premiere Pro (.mogrt) stingers, creator credit lower-thirds, and 16:9 / 9:16 club end-slates.',
      assetUrl: 'https://drive.google.com/drive/folders/frame-motion-templates-2026',
      metadataJson: {
        items: [
          {
            name: 'FRAME_Stinger_4K60.aep',
            detail: 'After Effects 2025+ · 4.2s opener with indigo/amber light sweep',
            size: '148 MB',
            url: 'https://drive.google.com/drive/folders/frame-stinger-aep',
          },
          {
            name: 'Creator_LowerThirds_Pack.mogrt',
            detail: 'Premiere Pro Essential Graphics · Editable name & role bar',
            size: '34 MB',
            url: 'https://drive.google.com/drive/folders/frame-lowerthirds-mogrt',
          },
          {
            name: 'Reels_EndSlate_Vertical.aep',
            detail: '1080×1920 9:16 outro card with animated FRAME mark',
            size: '62 MB',
            url: 'https://drive.google.com/drive/folders/frame-reels-endslate',
          },
        ],
      },
    },
    {
      title: 'Master Google Drive Event Folders',
      assetType: 'drive_folder',
      description:
        'Direct member links to master RAW camera cards, layered PSD/AI design trees, DaVinci LUTs, and licensed audio beds organized by campus event.',
      assetUrl: 'https://drive.google.com/drive/folders/frame-master-archive-root',
      metadataJson: {
        folders: [
          {
            name: 'TechFest 2026 — Master RAW & Project Files',
            year: '2026-27',
            contents: 'Sony FX3 RAW · Blender .blend · PSD Posters',
            url: 'https://drive.google.com/drive/folders/frame-master-techfest-2026',
          },
          {
            name: 'Qiskit Fall Fest — Design & Recap Archive',
            year: '2026-27',
            contents: 'Illustrator Print Vectors · Keynote Audio · Stills',
            url: 'https://drive.google.com/drive/folders/frame-master-qiskit-2026',
          },
          {
            name: 'Pulse Cultural Night — Stage Multicam & Stills',
            year: '2025-26',
            contents: 'Lightroom Catalog · 35mm RAW Selects · Press Kit',
            url: 'https://drive.google.com/drive/folders/frame-master-pulse-2026',
          },
          {
            name: 'FRAME Studio LUTs & Audio Stems',
            year: 'Shared',
            contents: 'Tungsten-Indigo .cube LUTs · Sound Effects Library',
            url: 'https://drive.google.com/drive/folders/frame-studio-luts-audio',
          },
        ],
      },
    },
  ]);

  seeded = true;
}

export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  if (!seedPromise) {
    seedPromise = runSeedInternal().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}
