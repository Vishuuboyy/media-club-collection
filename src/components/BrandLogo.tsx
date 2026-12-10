import { useEffect, useState } from 'react';

export const BRAND_LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-10_at_15.37.16_9c703fd9.jpeg';

export type BrandLogoVariant = 'white-on-black' | 'black-on-white';

interface TransparentLogos {
  white: string;
  black: string;
}

let logoExtractionPromise: Promise<TransparentLogos> | null = null;
let cachedLogos: TransparentLogos | null = null;

function extractTransparentLogos(): Promise<TransparentLogos> {
  if (cachedLogos) return Promise.resolve(cachedLogos);
  if (logoExtractionPromise) return logoExtractionPromise;

  logoExtractionPromise = new Promise<TransparentLogos>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const srcW = img.naturalWidth;
        const srcH = img.naturalHeight;
        const scanCanvas = document.createElement('canvas');
        scanCanvas.width = srcW;
        scanCanvas.height = srcH;
        const scanCtx = scanCanvas.getContext('2d');
        if (!scanCtx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        scanCtx.drawImage(img, 0, 0);
        const full = scanCtx.getImageData(0, 0, srcW, srcH);
        const px = full.data;

        // Find tight bounding box of the dark logo artwork
        let minX = srcW;
        let minY = srcH;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < srcH; y++) {
          for (let x = 0; x < srcW; x++) {
            const idx = (y * srcW + x) * 4;
            const lum = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
            if (lum < 210) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          reject(new Error('No logo foreground detected'));
          return;
        }

        const pad = 4;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(srcW - cropX, maxX - minX + 1 + pad * 2);
        const cropH = Math.min(srcH - cropY, maxY - minY + 1 + pad * 2);

        const buildDataUrl = (r: number, g: number, b: number): string => {
          const out = document.createElement('canvas');
          out.width = cropW;
          out.height = cropH;
          const outCtx = out.getContext('2d');
          if (!outCtx) return BRAND_LOGO_SRC;
          const cropped = scanCtx.getImageData(cropX, cropY, cropW, cropH);
          const d = cropped.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            let alpha = 0;
            if (lum <= 145) {
              alpha = 255;
            } else if (lum < 228) {
              alpha = Math.round(((228 - lum) / (228 - 145)) * 255);
            }
            d[i] = r;
            d[i + 1] = g;
            d[i + 2] = b;
            d[i + 3] = alpha;
          }
          outCtx.putImageData(cropped, 0, 0);
          return out.toDataURL('image/png');
        };

        const result: TransparentLogos = {
          white: buildDataUrl(243, 239, 230), // Archival Bone White (#F3EFE6) on transparent
          black: buildDataUrl(7, 7, 9), // Obsidian Black (#070709) on transparent
        };
        cachedLogos = result;
        resolve(result);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load brand logo image'));
    img.src = BRAND_LOGO_SRC;
  });

  return logoExtractionPromise;
}

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: BrandLogoVariant;
  className?: string;
}

const HEIGHT_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7',
  md: 'h-10',
  lg: 'h-14 sm:h-[72px]',
};

const FALLBACK_BOX_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7 w-[76px]',
  md: 'h-10 w-[106px]',
  lg: 'h-14 w-[150px] sm:h-[72px] sm:w-[192px]',
};

export function BrandLogo({
  size = 'md',
  variant = 'white-on-black',
  className = '',
}: BrandLogoProps) {
  const [logos, setLogos] = useState<TransparentLogos | null>(cachedLogos);

  useEffect(() => {
    let active = true;
    if (!cachedLogos) {
      extractTransparentLogos()
        .then((res) => {
          if (active) setLogos(res);
        })
        .catch(() => {
          // Keep CSS fallback if canvas read fails
        });
    }
    return () => {
      active = false;
    };
  }, []);

  const isLightOnDark = variant === 'white-on-black';

  if (logos) {
    return (
      <img
        src={isLightOnDark ? logos.white : logos.black}
        alt="MEDIA CLUB logo"
        draggable={false}
        className={`w-auto object-contain shrink-0 select-none ${HEIGHT_CLASSES[size]} ${className}`}
      />
    );
  }

  const blendClass = isLightOnDark
    ? 'invert mix-blend-screen contrast-200 brightness-110'
    : 'mix-blend-multiply contrast-200';

  return (
    <span
      className={`relative inline-block overflow-hidden shrink-0 select-none ${FALLBACK_BOX_CLASSES[size]} ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="MEDIA CLUB logo"
        draggable={false}
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[53%] w-[245%] max-w-none pointer-events-none ${blendClass}`}
      />
    </span>
  );
}
