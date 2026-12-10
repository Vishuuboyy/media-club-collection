import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Check,
  Crop,
  Move,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

const OUTPUT_WIDTH = 720;
const OUTPUT_HEIGHT = 960; // Exact 3:4 portrait aspect ratio

interface PortraitCropperProps {
  imageSrc: string;
  onCancel: () => void;
  onCropped: (file: File) => Promise<void> | void;
  busy?: boolean;
}

export function PortraitCropper({
  imageSrc,
  onCancel,
  onCropped,
  busy = false,
}: PortraitCropperProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originOffsetX: number;
    originOffsetY: number;
  } | null>(null);

  const [viewportWidth, setViewportWidth] = useState(252);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [quarterTurns, setQuarterTurns] = useState(0); // multiples of 90 deg
  const [fineAngle, setFineAngle] = useState(0); // -45 to +45 deg
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const isLocalBlob = imageSrc.startsWith('blob:') || imageSrc.startsWith('data:');

  useEffect(() => {
    setNaturalSize(null);
    setLoadError(null);
    setZoom(1);
    setQuarterTurns(0);
    setFineAngle(0);
    setOffset({ x: 0, y: 0 });
  }, [imageSrc]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setViewportWidth(rect.width);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const viewportHeight = (viewportWidth * 4) / 3;
  const totalRotation = quarterTurns * 90 + fineAngle;

  const baseScale = useMemo(() => {
    if (!naturalSize) return 1;
    const isSideways = Math.abs(quarterTurns) % 2 === 1;
    const effW = isSideways ? naturalSize.height : naturalSize.width;
    const effH = isSideways ? naturalSize.width : naturalSize.height;
    return Math.max(viewportWidth / effW, viewportHeight / effH);
  }, [naturalSize, quarterTurns, viewportWidth, viewportHeight]);

  const handleReset = () => {
    setZoom(1);
    setQuarterTurns(0);
    setFineAngle(0);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!naturalSize || exporting || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originOffsetX: offset.x,
      originOffsetY: offset.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setOffset({
      x: drag.originOffsetX + (e.clientX - drag.startX),
      y: drag.originOffsetY + (e.clientY - drag.startY),
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragOriginRef.current = null;
    setDragging(false);
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    const vp = viewportRef.current;
    if (!img || !vp || !naturalSize) return;

    setExporting(true);
    setLoadError(null);
    try {
      const rect = vp.getBoundingClientRect();
      const vpW = rect.width || viewportWidth;
      const outputScale = OUTPUT_WIDTH / vpW;

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser canvas is unavailable.');
      }

      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

      ctx.save();
      ctx.translate(
        OUTPUT_WIDTH / 2 + offset.x * outputScale,
        OUTPUT_HEIGHT / 2 + offset.y * outputScale,
      );
      ctx.rotate((totalRotation * Math.PI) / 180);
      const drawScale = baseScale * zoom * outputScale;
      ctx.scale(drawScale, drawScale);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -naturalSize.width / 2, -naturalSize.height / 2);
      ctx.restore();

      const blob = await new Promise<Blob>((resolve, reject) => {
        try {
          canvas.toBlob(
            (result) => {
              if (result) resolve(result);
              else reject(new Error('Could not export cropped portrait.'));
            },
            'image/jpeg',
            0.92,
          );
        } catch (err) {
          reject(err);
        }
      });

      const file = new File([blob], `id-portrait-3x4-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      await onCropped(file);
    } catch {
      setLoadError(
        'This external photo blocks browser cropping. Upload a local photo from your device to crop & rotate.',
      );
    } finally {
      setExporting(false);
    }
  };

  const normalizedAngle = (((totalRotation % 360) + 540) % 360) - 180;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Crop className="w-4 h-4 text-[#FF6B73]" />
          <p className="text-xs font-mono tracking-[0.16em] uppercase text-[#FFF6F7]">
            Crop &amp; Rotate · Fixed 3:4 ID Card
          </p>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[#DFB4BA]">
          720 × 960 px
        </span>
      </div>

      {/* Darkroom 3:4 Interactive Crop Viewport */}
      <div className="rounded-2xl bg-[#1E0206]/85 border border-[#FFF6F7]/15 p-4 sm:p-5 flex flex-col items-center gap-3 shadow-inner">
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-[228px] sm:w-[252px] aspect-[3/4] rounded-[18px] overflow-hidden bg-[#2B0409] border-2 border-[#FF5E67]/85 shadow-[0_24px_48px_-14px_rgba(8,0,2,0.92)] select-none touch-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          role="region"
          aria-label="3:4 portrait crop canvas. Drag to reposition photo."
        >
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Crop preview"
            crossOrigin={isLocalBlob ? undefined : 'anonymous'}
            draggable={false}
            onLoad={(e) => {
              const target = e.currentTarget;
              setNaturalSize({
                width: target.naturalWidth,
                height: target.naturalHeight,
              });
              setLoadError(null);
            }}
            onError={() => {
              setLoadError(
                'Unable to load this remote image for cropping. Please upload a photo from your device.',
              );
            }}
            style={
              naturalSize
                ? {
                    width: `${naturalSize.width}px`,
                    height: `${naturalSize.height}px`,
                    maxWidth: 'none',
                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) rotate(${totalRotation}deg) scale(${
                      baseScale * zoom
                    })`,
                  }
                : undefined
            }
            className={`absolute left-1/2 top-1/2 origin-center pointer-events-none select-none ${
              naturalSize ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {!naturalSize && !loadError && (
            <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-[#DFB4BA]">
              Loading portrait...
            </div>
          )}

          {/* Rule-of-Thirds Grid Overlay */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute inset-y-0 left-1/3 w-px bg-[#FFF6F7]/18" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-[#FFF6F7]/18" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-[#FFF6F7]/18" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-[#FFF6F7]/18" />

            {/* Viewfinder Corner Brackets */}
            <span className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#FF5E67] rounded-tl" />
            <span className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#FF5E67] rounded-tr" />
            <span className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#FF5E67] rounded-bl" />
            <span className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#FF5E67] rounded-br" />

            {/* Subtle Bottom Safe Zone Indicator for Card Name/Role */}
            <div className="absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-t from-[#1D0206]/85 via-[#260308]/40 to-transparent border-t border-dashed border-[#FFF6F7]/28 flex items-end justify-center pb-2">
              <span className="text-[9px] font-mono tracking-[0.16em] uppercase text-[#FFF6F7]/75">
                Name &amp; Role Overlay Zone
              </span>
            </div>
          </div>
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-[#DFB4BA]">
          <Move className="w-3.5 h-3.5 text-[#FF6B73]" />
          <span>Drag photo to reposition inside the 3:4 frame</span>
        </p>
      </div>

      {loadError && (
        <div className="rounded-xl border border-[#FF5E67]/45 bg-[#E51923]/15 px-3.5 py-2.5 text-xs text-[#FFF6F7]">
          {loadError}
        </div>
      )}

      {/* Transform Controls */}
      <div className="rounded-2xl bg-[#1F0206]/75 backdrop-blur-md border border-[#FFF6F7]/14 p-4 space-y-4">
        {/* Quick Rotate + Reset Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuarterTurns((q) => q - 1)}
              disabled={!naturalSize || exporting || busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-cta-frost text-xs text-[#FFF6F7] disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FF6B73]" />
              <span>Rotate -90°</span>
            </button>
            <button
              type="button"
              onClick={() => setQuarterTurns((q) => q + 1)}
              disabled={!naturalSize || exporting || busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-cta-frost text-xs text-[#FFF6F7] disabled:opacity-45 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#FF6B73]" />
              <span>Rotate +90°</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            disabled={!naturalSize || exporting || busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#FFF6F7]/15 text-xs text-[#DFB4BA] hover:text-white disabled:opacity-45 cursor-pointer transition-colors"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Zoom Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="crop-zoom" className="text-[#FFF6F7]/90 font-medium">
              Zoom
            </label>
            <span className="font-mono tabular-nums text-[#FF6B73]">{zoom.toFixed(2)}×</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              disabled={!naturalSize || zoom <= 1}
              className="p-1.5 rounded-lg border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white disabled:opacity-40 cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              id="crop-zoom"
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              disabled={!naturalSize || exporting || busy}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-[#FF3844] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              disabled={!naturalSize || zoom >= 3}
              className="p-1.5 rounded-lg border border-[#FFF6F7]/15 text-[#DFB4BA] hover:text-white disabled:opacity-40 cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Fine Straighten / Rotate Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="crop-rotate" className="text-[#FFF6F7]/90 font-medium">
              Straighten / Fine Rotate
            </label>
            <span className="font-mono tabular-nums text-[#FFF6F7]/85">
              {normalizedAngle > 0 ? `+${normalizedAngle}°` : `${normalizedAngle}°`}
            </span>
          </div>
          <input
            id="crop-rotate"
            type="range"
            min={-45}
            max={45}
            step={1}
            value={fineAngle}
            disabled={!naturalSize || exporting || busy}
            onChange={(e) => setFineAngle(parseInt(e.target.value, 10))}
            className="w-full accent-[#FF3844] cursor-pointer"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={exporting || busy}
          className="px-4 py-2 rounded-full glass-cta-frost text-xs font-medium text-[#F0C8CE] hover:text-white disabled:opacity-50 cursor-pointer"
        >
          Back to Details
        </button>
        <button
          type="button"
          onClick={handleApplyCrop}
          disabled={!naturalSize || Boolean(loadError) || exporting || busy}
          className="glass-cta-crimson inline-flex items-center gap-1.5 px-5 py-2 rounded-full disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{exporting || busy ? 'Applying 3:4 Crop...' : 'Apply 3:4 Crop'}</span>
        </button>
      </div>
    </div>
  );
}
