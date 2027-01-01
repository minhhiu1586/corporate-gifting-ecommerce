"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { resolveMediaUrl } from "@/lib/api-client";
import {
  STUDIO_CANVAS_HEIGHT,
  STUDIO_CANVAS_WIDTH,
  ensureStudioFontsLoaded,
  getLayerBounds,
  renderStudioCanvas,
  type StudioCanvasState,
  type StudioLayerId,
} from "@/lib/studio-canvas";
import { cn } from "@/lib/utils";

export type StudioZoomLevel = number;

export interface CardCanvasStageHandle {
  exportPreviewBlob: () => Promise<Blob | null>;
}

export interface CardCanvasStageProps {
  state: StudioCanvasState;
  selectedLayer: StudioLayerId | null;
  onSelectLayer: (layer: StudioLayerId | null) => void;
  onEditLayer: (layer: StudioLayerId) => void;
  onMoveLayer: (layer: StudioLayerId, x: number, y: number) => void;
  onDragStart?: (layer: StudioLayerId) => void;
  onDragEnd?: () => void;
  zoom: StudioZoomLevel;
  showBleedGuide: boolean;
}

interface DragSession {
  pointerId: number;
  layer: StudioLayerId;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

const LAYER_HIT_ORDER: ReadonlyArray<StudioLayerId> = [
  "signature",
  "logo",
  "body",
  "title",
];

function clampCoordinate(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function getLayerAnchor(
  state: StudioCanvasState,
  layer: StudioLayerId
): { x: number; y: number } {
  switch (layer) {
    case "title":
      return { x: state.title.x, y: state.title.y };
    case "body":
      return { x: state.body.x, y: state.body.y };
    case "logo":
      return { x: state.logo.x, y: state.logo.y };
    case "signature":
      return { x: state.signature.x, y: state.signature.y };
  }
}

function loadImageWithCors(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(
        (blob) => {
          resolve(blob);
        },
        "image/png",
        0.95
      );
    } catch {
      resolve(null);
    }
  });
}

export const CardCanvasStage = forwardRef<
  CardCanvasStageHandle,
  CardCanvasStageProps
>(function CardCanvasStage(
  {
    state,
    selectedLayer,
    onSelectLayer,
    onEditLayer,
    onMoveLayer,
    onDragStart,
    onDragEnd,
    zoom,
    showBleedGuide,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeImagesRef = useRef(new Map<string, HTMLImageElement>());

  const failedUrlsRef = useRef<Set<string>>(new Set());

  const dragSessionRef = useRef<DragSession | null>(null);

  const [renderVersion, setRenderVersion] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Nạp Google Fonts tiếng Việt cho Canvas và vẽ lại khi font sẵn sàng
  useEffect(() => {
    ensureStudioFontsLoaded();

    let active = true;
    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(() => {
        if (active) {
          setRenderVersion((prev) => prev + 1);
        }
      });
    }

    return () => {
      active = false;
    };
  }, []);

  // Nạp toàn bộ ảnh (nền mẫu, logo, chữ ký) với crossOrigin = "anonymous" để tránh tainted canvas
  const bgUrl = resolveMediaUrl(state.backgroundImageUrl);
  const logoUrl = resolveMediaUrl(state.logo.url);
  const signatureUrl = resolveMediaUrl(state.signature.url);

  useEffect(() => {
    let active = true;
    const urlsToLoad = [bgUrl, logoUrl, signatureUrl].filter(
      (value): value is string => Boolean(value)
    );

    const missingUrls = urlsToLoad.filter(
      (url) => !safeImagesRef.current.has(url) && !failedUrlsRef.current.has(url)
    );

    if (missingUrls.length === 0) {
      return;
    }

    void Promise.all(
      missingUrls.map(async (url) => {
        const loaded = await loadImageWithCors(url);
        if (!active) {
          return;
        }
        if (loaded) {
          safeImagesRef.current.set(url, loaded);
        } else {
          // Nếu ảnh ngoài bị CORS chặn -> ghi nhận bỏ qua để fallback nền màu, không gây tainted canvas
          failedUrlsRef.current.add(url);
        }
      })
    ).then(() => {
      if (active) {
        setRenderVersion((prev) => prev + 1);
      }
    });

    return () => {
      active = false;
    };
  }, [bgUrl, logoUrl, signatureUrl]);

  // Vẽ Canvas ở chế độ chỉnh sửa
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    renderStudioCanvas(ctx, state, safeImagesRef.current, {
      mode: "edit",
      selectedLayer,
      showBleedGuide,
    });
  }, [state, selectedLayer, showBleedGuide, renderVersion]);

  // Expose hàm xuất ảnh PNG sạch (ẩn khung chọn & đường bleed guide)
  useImperativeHandle(
    ref,
    () => ({
      async exportPreviewBlob(): Promise<Blob | null> {
        if (typeof document === "undefined") {
          return null;
        }

        if ("fonts" in document) {
          try {
            await document.fonts.ready;
          } catch {
            // Bỏ qua nếu trình duyệt không hỗ trợ fonts.ready
          }
        }

        const offscreen = document.createElement("canvas");
        offscreen.width = STUDIO_CANVAS_WIDTH;
        offscreen.height = STUDIO_CANVAS_HEIGHT;
        const ctx = offscreen.getContext("2d");
        if (!ctx) {
          return null;
        }

        renderStudioCanvas(ctx, state, safeImagesRef.current, {
          mode: "export",
          selectedLayer: null,
          showBleedGuide: false,
        });

        const blob = await canvasToPngBlob(offscreen);
        if (blob) {
          return blob;
        }

        // Fallback an toàn tuyệt đối nếu trình duyệt báo lỗi bảo mật trên ảnh ngoài:
        // vẽ lại bản sạch chỉ dùng nền màu/gradient + khung viền + chữ
        const fallbackCanvas = document.createElement("canvas");
        fallbackCanvas.width = STUDIO_CANVAS_WIDTH;
        fallbackCanvas.height = STUDIO_CANVAS_HEIGHT;
        const fallbackCtx = fallbackCanvas.getContext("2d");
        if (!fallbackCtx) {
          return null;
        }

        renderStudioCanvas(fallbackCtx, state, new Map(), {
          mode: "export",
          selectedLayer: null,
          showBleedGuide: false,
        });

        return canvasToPngBlob(fallbackCanvas);
      },
    }),
    [state]
  );

  const clientToCanvasPoint = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return null;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return null;
      }

      return {
        x: ((clientX - rect.left) / rect.width) * STUDIO_CANVAS_WIDTH,
        y: ((clientY - rect.top) / rect.height) * STUDIO_CANVAS_HEIGHT,
      };
    },
    []
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!event.isPrimary || event.button !== 0) return;
      const point = clientToCanvasPoint(event.clientX, event.clientY);
      const canvas = canvasRef.current;
      if (!point || !canvas) {
        return;
      }

      const ctx = canvas.getContext("2d");
      let matchedLayer: StudioLayerId | null = null;

      for (const layerId of LAYER_HIT_ORDER) {
        const bounds = getLayerBounds(ctx, state, layerId);
        if (!bounds) {
          continue;
        }
        const insideX =
          point.x >= bounds.x && point.x <= bounds.x + bounds.width;
        const insideY =
          point.y >= bounds.y && point.y <= bounds.y + bounds.height;

        if (insideX && insideY) {
          matchedLayer = layerId;
          break;
        }
      }

      onSelectLayer(matchedLayer);

      if (!matchedLayer) {
        return;
      }

      event.preventDefault();
      const anchor = getLayerAnchor(state, matchedLayer);
      dragSessionRef.current = {
        pointerId: event.pointerId,
        layer: matchedLayer,
        offsetX: point.x - anchor.x,
        offsetY: point.y - anchor.y,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
      };

      canvas.setPointerCapture(event.pointerId);
      setIsDragging(true);

    },
    [clientToCanvasPoint, onSelectLayer, state]
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) {
        return;
      }

      const point = clientToCanvasPoint(event.clientX, event.clientY);
      if (!point) {
        return;
      }

      if (!session.moved) {
        if (Math.hypot(event.clientX - session.startX, event.clientY - session.startY) < 6) return;
        onDragStart?.(session.layer);
        session.moved = true;
      }

      let nextX = point.x - session.offsetX;
      let nextY = point.y - session.offsetY;

      if (session.layer === "logo") {
        nextX = clampCoordinate(
          nextX,
          0,
          STUDIO_CANVAS_WIDTH - state.logo.width
        );
        nextY = clampCoordinate(
          nextY,
          0,
          STUDIO_CANVAS_HEIGHT - state.logo.height
        );
      } else if (session.layer === "signature") {
        nextX = clampCoordinate(
          nextX,
          0,
          STUDIO_CANVAS_WIDTH - state.signature.width
        );
        nextY = clampCoordinate(
          nextY,
          0,
          STUDIO_CANVAS_HEIGHT - state.signature.height
        );
      } else {
        nextX = clampCoordinate(nextX, 40, STUDIO_CANVAS_WIDTH - 40);
        nextY = clampCoordinate(nextY, 40, STUDIO_CANVAS_HEIGHT - 60);
      }

      onMoveLayer(session.layer, nextX, nextY);
    },
    [clientToCanvasPoint, onDragStart, onMoveLayer, state.logo.height, state.logo.width, state.signature.height, state.signature.width]
  );

  const finishDrag = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) {
        return;
      }

      const canvas = canvasRef.current;
      if (canvas && canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      dragSessionRef.current = null;
      setIsDragging(false);

      if (session.moved) {
        onDragEnd?.();
      } else if (event.type === "pointerup") {
        onEditLayer(session.layer);
      }
    },
    [onDragEnd, onEditLayer]
  );

  const safeZoom = Math.min(150, Math.max(50, Math.round(zoom)));

  return (
    <div className="w-full overflow-auto rounded-xl border border-border bg-muted/40 p-2 sm:p-5">
      <div className="mx-auto flex items-center">
        <div
          className="relative mx-auto shrink-0 transition-[width] duration-150"
          style={{ width: `${safeZoom}%` }}
        >
          <canvas
            ref={canvasRef}
            width={STUDIO_CANVAS_WIDTH}
            height={STUDIO_CANVAS_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onLostPointerCapture={finishDrag}
            className={cn(
              "block aspect-[16/10] w-full touch-none rounded-lg border border-border/80 bg-white shadow-lg select-none",
              isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
            aria-label="Khung thiết kế thiệp chúc mừng Quà Tặng Việt"
          />
        </div>
      </div>
    </div>
  );
});