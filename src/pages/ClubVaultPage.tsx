import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Film,
  FolderOpen,
  Lock,
  LogIn,
  LogOut,
  Palette,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { BRAND_LOGO_SRC, BrandLogo } from '../components/BrandLogo.tsx';
import { fetchVaultAssets } from '../lib/api.ts';
import type { VaultAssetItem } from '../types.ts';

interface ColorSwatch {
  name: string;
  hex: string;
  usage: string;
}

interface FontSpec {
  role: string;
  family: string;
  weights: string;
}

interface TemplateItem {
  name: string;
  detail: string;
  size: string;
  url: string;
}

interface DriveFolderItem {
  name: string;
  year: string;
  contents: string;
  url: string;
}

const OFFICIAL_LOGO_EDITIONS = [
  {
    id: 'black-on-white',
    label: 'Black on White (Print & Light Edition)',
    bg: '#FFFFFF',
    variant: 'black-on-white' as const,
    sublabel: 'COLLECTION',
    subColor: '#070709',
  },
  {
    id: 'white-on-black',
    label: 'White on Black (Obsidian Darkroom Edition)',
    bg: '#070709',
    variant: 'white-on-black' as const,
    sublabel: 'COLLECTION',
    subColor: '#F3EFE6',
  },
  {
    id: 'white-on-vermilion',
    label: 'White on Vermilion (Festival Poster Edition)',
    bg: '#E63B2E',
    variant: 'white-on-black' as const,
    sublabel: 'COLLECTION',
    subColor: '#F3EFE6',
  },
];

async function downloadBrandedLogoPng(edition: (typeof OFFICIAL_LOGO_EDITIONS)[number]): Promise<void> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not load logo asset.'));
    img.src = BRAND_LOGO_SRC;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.fillStyle = edition.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crop central logo region from square source and render cleanly
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const cropX = srcW * 0.28;
  const cropY = srcH * 0.41;
  const cropW = srcW * 0.44;
  const cropH = srcH * 0.24;

  const offscreen = document.createElement('canvas');
  offscreen.width = Math.round(cropW);
  offscreen.height = Math.round(cropH);
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) throw new Error('Canvas unavailable.');
  offCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, offscreen.width, offscreen.height);

  const imgData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
  const data = imgData.data;
  const isWhiteLogo = edition.variant === 'white-on-black';
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const alpha = Math.max(0, Math.min(255, Math.round((245 - lum) * 1.35)));
    if (isWhiteLogo) {
      data[i] = 243;
      data[i + 1] = 239;
      data[i + 2] = 230;
    } else {
      data[i] = 7;
      data[i + 1] = 7;
      data[i + 2] = 9;
    }
    data[i + 3] = alpha;
  }
  offCtx.putImageData(imgData, 0, 0);

  const drawW = 860;
  const drawH = (offscreen.height / offscreen.width) * drawW;
  ctx.drawImage(offscreen, (canvas.width - drawW) / 2, (canvas.height - drawH) / 2 - 20, drawW, drawH);

  ctx.fillStyle = edition.subColor;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MEDIA CLUB COLLECTION', canvas.width / 2, canvas.height - 64);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((res) => (res ? resolve(res) : reject(new Error('Export failed'))), 'image/png');
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `media-club-logo-${edition.id}.png`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ClubVaultPage() {
  const {
    firebaseUser,
    accessDeniedError,
    loading: authLoading,
    signingIn,
    isClubMember,
    signIn,
    signOut,
  } = useAuth();
  const { showToast } = useToast();

  const [assets, setAssets] = useState<VaultAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    if (!isClubMember) return;
    let active = true;
    setLoading(true);
    fetchVaultAssets()
      .then((items) => {
        if (!active) return;
        setAssets(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load Club Vault.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isClubMember]);

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      showToast(`Copied ${hex} to clipboard.`);
      window.setTimeout(() => setCopiedHex((curr) => (curr === hex ? null : curr)), 1800);
    } catch {
      showToast('Clipboard copy blocked by browser.', 'error');
    }
  };

  const handleDownloadLogo = async (edition: (typeof OFFICIAL_LOGO_EDITIONS)[number]) => {
    try {
      await downloadBrandedLogoPng(edition);
      showToast(`Downloaded media-club-logo-${edition.id}.png`);
    } catch {
      showToast('Could not generate PNG download.', 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
        <div className="h-72 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
      </div>
    );
  }

  if (!isClubMember) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20">
        <div className="studio-surface glass-card-3d rounded-3xl p-8 sm:p-12 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#E51923]/20 border border-[#FF5E67]/40 flex items-center justify-center mx-auto text-[#FF6B73] shadow-lg">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
              Members-Only Resource Hub
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Access Restricted to Media Club Members
            </h1>
            <p className="text-sm text-[#DFB4BA] max-w-md mx-auto leading-relaxed">
              {firebaseUser
                ? accessDeniedError ||
                  `Your Google account (${firebaseUser.email || 'signed in'}) is not on the approved Media Club roster yet. Ask an Admin to add your email as a Member or Coordinator.`
                : 'Sign in with your approved Media Club Google account (Member, Coordinator, or Admin) to access internal brand kits, motion stingers, and raw event folders.'}
            </p>
          </div>
          {!firebaseUser ? (
            <button
              type="button"
              onClick={() => signIn().catch(() => showToast('Sign-in cancelled.', 'error'))}
              disabled={signingIn}
              className="glass-cta-crimson inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Signing in...' : 'Sign In to Verify Membership'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signOut()}
              className="glass-cta-frost inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out & Switch Account</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const logoAsset = assets.find((a) => a.assetType === 'logo');
  const paletteAsset = assets.find((a) => a.assetType === 'palette');
  const templateAsset = assets.find((a) => a.assetType === 'template');
  const driveAsset = assets.find((a) => a.assetType === 'drive_folder');

  const swatches = (paletteAsset?.metadataJson?.swatches as ColorSwatch[] | undefined) ?? [];
  const fonts = (paletteAsset?.metadataJson?.fonts as FontSpec[] | undefined) ?? [];
  const templates = (templateAsset?.metadataJson?.items as TemplateItem[] | undefined) ?? [];
  const folders = (driveAsset?.metadataJson?.folders as DriveFolderItem[] | undefined) ?? [];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 pb-24 space-y-10">
      <div className="space-y-1.5 pb-8 border-b border-[#FFF6F7]/14">
        <p className="text-xs font-mono tracking-wider text-[#FF6B73] uppercase">
          Verified Club Members Only
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          MEDIA CLUB <span className="italic font-semibold text-[#FFE0E4]">Asset Vault</span>
        </h1>
        <p className="text-sm text-[#DFB4BA] max-w-2xl">
          Official Obsidian, Bone White, and Imperial Crimson brand lockups, color specs, motion
          templates, and master Google Drive event directories for active club production.
        </p>
      </div>

      {error && (
        <div className="studio-surface glass-card-3d rounded-2xl px-5 py-4 text-sm text-[#FF7A82]">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-3xl bg-[#FFF6F7]/[0.06] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {/* Official Club Logos */}
          {logoAsset && (
            <section className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-bold text-white">
                    {logoAsset.title}
                  </h2>
                  <p className="text-sm text-[#DFB4BA]">{logoAsset.description}</p>
                </div>
                {logoAsset.assetUrl && (
                  <a
                    href={logoAsset.assetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-cta-frost inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#FFF6F7] whitespace-nowrap self-start"
                  >
                    <span>PNG & EPS Kit (Drive)</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {OFFICIAL_LOGO_EDITIONS.map((edition) => (
                  <div
                    key={edition.id}
                    className="rounded-2xl border border-[#FFF6F7]/18 overflow-hidden flex flex-col shadow-[0_20px_42px_-14px_rgba(8,0,2,0.85)]"
                  >
                    <div
                      className="h-36 flex flex-col items-center justify-center gap-2 px-6"
                      style={{ backgroundColor: edition.bg }}
                    >
                      <BrandLogo size="md" variant={edition.variant} />
                      <span
                        className="text-[9px] font-mono tracking-[0.24em] uppercase opacity-75"
                        style={{ color: edition.subColor }}
                      >
                        {edition.sublabel}
                      </span>
                    </div>
                    <div className="p-4 bg-[#220307]/90 backdrop-blur-md flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#FFF6F7]">{edition.label}</span>
                      <button
                        type="button"
                        onClick={() => handleDownloadLogo(edition)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B73] hover:text-white cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PNG</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Brand Typography & Color Palette */}
          {paletteAsset && (
            <section className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#FF6B73] text-xs font-mono uppercase">
                  <Palette className="w-4 h-4" />
                  <span>Design System</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {paletteAsset.title}
                </h2>
                <p className="text-sm text-[#DFB4BA]">{paletteAsset.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {swatches.map((swatch) => {
                  const isCopied = copiedHex === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => copyHex(swatch.hex)}
                      className="text-left rounded-2xl border border-[#FFF6F7]/14 bg-[#220307]/75 hover:border-[#FF5E67]/60 p-3.5 flex items-center gap-4 transition-all cursor-pointer group shadow-md hover:-translate-y-0.5"
                    >
                      <span
                        className="w-12 h-12 rounded-xl border border-[#FFF6F7]/20 shrink-0 shadow-inner"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          {swatch.name}
                        </p>
                        <p className="text-xs text-[#DFB4BA] truncate mt-0.5">{swatch.usage}</p>
                        <p className="font-mono tabular-nums text-xs text-[#FF6B73] mt-1 flex items-center gap-1.5">
                          <span>{swatch.hex}</span>
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-white" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                          )}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {fonts.length > 0 && (
                <div className="pt-6 border-t border-[#FFF6F7]/14 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {fonts.map((font) => (
                    <div key={font.family} className="space-y-1">
                      <p className="text-xs text-[#DFB4BA]">
                        {font.role} · <span className="font-mono">{font.weights}</span>
                      </p>
                      <p
                        className="text-2xl text-white font-semibold"
                        style={{
                          fontFamily:
                            font.family === 'Playfair Display'
                              ? 'var(--font-display)'
                              : font.family === 'JetBrains Mono'
                                ? 'var(--font-mono)'
                                : 'var(--font-sans)',
                        }}
                      >
                        {font.family}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Motion Templates & Master Drive Folders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {templateAsset && (
              <section className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#FF6B73] text-xs font-mono uppercase">
                    <Film className="w-4 h-4" />
                    <span>After Effects & Premiere</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {templateAsset.title}
                  </h2>
                  <p className="text-sm text-[#DFB4BA]">{templateAsset.description}</p>
                </div>

                <div className="divide-y divide-[#FFF6F7]/10 border-t border-[#FFF6F7]/14">
                  {templates.map((tpl) => (
                    <div key={tpl.name} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-sm text-white truncate">{tpl.name}</p>
                        <p className="text-xs text-[#DFB4BA] mt-1">
                          {tpl.detail} · <span className="font-mono">{tpl.size}</span>
                        </p>
                      </div>
                      <a
                        href={tpl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-cta-frost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-[#FFF6F7] whitespace-nowrap shrink-0"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {driveAsset && (
              <section className="studio-surface glass-card-3d rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#FF6B73] text-xs font-mono uppercase">
                    <FolderOpen className="w-4 h-4" />
                    <span>Google Drive Archive</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {driveAsset.title}
                  </h2>
                  <p className="text-sm text-[#DFB4BA]">{driveAsset.description}</p>
                </div>

                <div className="divide-y divide-[#FFF6F7]/10 border-t border-[#FFF6F7]/14">
                  {folders.map((folder) => (
                    <div key={folder.name} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {folder.name}
                        </p>
                        <p className="text-xs text-[#DFB4BA] mt-1">
                          <span className="font-mono text-[#FF6B73]">{folder.year}</span>
                          {' · '}
                          {folder.contents}
                        </p>
                      </div>
                      <a
                        href={folder.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-cta-crimson inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-white whitespace-nowrap shrink-0"
                      >
                        <span>Drive</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
