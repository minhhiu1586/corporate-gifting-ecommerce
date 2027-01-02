"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Eraser, Loader2, PenTool, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { uploadDesignMedia } from "@/services/design-service";

export interface SignaturePadModalProps {
  open: boolean;
  onClose: () => void;
  onApplySignature: (uploadedUrl: string) => void;
  isAuthenticated: boolean;
}

interface InkOption {
  id: string;
  label: string;
  hex: string;
}

const INK_OPTIONS: ReadonlyArray<InkOption> = [
  { id: "black", label: "Đen mực", hex: "#111827" },
  { id: "blue", label: "Xanh mực", hex: "#1D4ED8" },
  { id: "red", label: "Đỏ son", hex: "#B91C1C" },
];

const STROKE_WIDTH_OPTIONS: ReadonlyArray<{ label: string; value: number }> = [
  { label: "Mảnh", value: 2.5 },
  { label: "Vừa", value: 4 },
  { label: "Đậm", value: 6.5 },
];

const PAD_WIDTH = 720;
const PAD_HEIGHT = 280;

function trimTransparentSignature(
  sourceCanvas: HTMLCanvasElement
): HTMLCanvasElement {
  const ctx = sourceCanvas.getContext("2d");
  if (!ctx) {
    return sourceCanvas;
  }

  const { width, height } = sourceCanvas;
  const pixels = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let hasInk = false;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha > 10) {
        hasInk = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasInk) {
    return sourceCanvas;
  }

  const padding = 16;
  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + padding * 2 + 1);
  const cropH = Math.min(height - cropY, maxY - minY + padding * 2 + 1);

  const trimmed = document.createElement("canvas");
  trimmed.width = cropW;
  trimmed.height = cropH;
  const trimmedCtx = trimmed.getContext("2d");
  if (!trimmedCtx) {
    return sourceCanvas;
  }

  trimmedCtx.drawImage(
    sourceCanvas,
    cropX,
    cropY,
    cropW,
    cropH,
    0,
    0,
    cropW,
    cropH
  );

  return trimmed;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export function SignaturePadModal({
  open,
  onClose,
  onApplySignature,
  isAuthenticated,
}: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [inkColor, setInkColor] = useState<string>(INK_OPTIONS[0].hex);
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isUploading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isUploading, onClose]);

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setErrorMessage(null);
      setHasDrawn(false);
    }
  }

  useEffect(() => {
    if (open) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [open]);

  const getCanvasCoordinates = useCallback(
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
        x: ((clientX - rect.left) / rect.width) * PAD_WIDTH,
        y: ((clientY - rect.top) / rect.height) * PAD_HEIGHT,
      };
    },
    []
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (isUploading) {
        return;
      }
      const canvas = canvasRef.current;
      const point = getCanvasCoordinates(event.clientX, event.clientY);
      if (!canvas || !point) {
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return;
      }

      canvas.setPointerCapture(event.pointerId);
      activePointerIdRef.current = event.pointerId;
      isDrawingRef.current = true;
      lastPointRef.current = point;

      ctx.save();
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(point.x, point.y, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      setHasDrawn(true);
      setErrorMessage(null);
    },
    [getCanvasCoordinates, inkColor, isUploading, strokeWidth]
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (
        !isDrawingRef.current ||
        activePointerIdRef.current !== event.pointerId
      ) {
        return;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const nextPoint = getCanvasCoordinates(event.clientX, event.clientY);
      const prevPoint = lastPointRef.current;

      if (!ctx || !nextPoint || !prevPoint) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(prevPoint.x, prevPoint.y);
      ctx.lineTo(nextPoint.x, nextPoint.y);
      ctx.stroke();
      ctx.restore();

      lastPointRef.current = nextPoint;
    },
    [getCanvasCoordinates, inkColor, strokeWidth]
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (activePointerIdRef.current !== event.pointerId) {
        return;
      }
      const canvas = canvasRef.current;
      if (canvas && canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
      lastPointRef.current = null;
    },
    []
  );

  const handleApply = useCallback(async () => {
    setErrorMessage(null);

    if (!isAuthenticated) {
      setErrorMessage(
        "Vui lòng đăng nhập để tải chữ ký lên hệ thống và gắn vào thiệp."
      );
      return;
    }

    if (!hasDrawn) {
      setErrorMessage("Bạn chưa vẽ chữ ký. Vui lòng ký vào khung bên trên.");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    setIsUploading(true);
    try {
      const trimmedCanvas = trimTransparentSignature(canvas);
      const blob = await canvasToBlob(trimmedCanvas);

      if (!blob) {
        setErrorMessage("Không thể xuất ảnh chữ ký. Vui lòng thử lại.");
        return;
      }

      const file = new File([blob], "chu-ky-dien-tu.png", {
        type: "image/png",
      });

      const uploaded = await uploadDesignMedia(file, "signature");
      onApplySignature(uploaded.url);
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 401) {
          setErrorMessage(
            "Phiên đăng nhập đã hết hạn (401). Vui lòng đăng nhập lại để tải chữ ký."
          );
        } else if (error.status === 400) {
          setErrorMessage(
            error.message || "Tệp chữ ký không hợp lệ (400). Vui lòng ký lại."
          );
        } else if (error.status === 503) {
          setErrorMessage(
            "Dịch vụ lưu trữ media đang tạm gián đoạn (503). Vui lòng thử lại sau ít phút."
          );
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsUploading(false);
    }
  }, [hasDrawn, isAuthenticated, onApplySignature, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-pad-modal-title"
      onClick={() => {
        if (!isUploading) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-border bg-background p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PenTool className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="signature-pad-modal-title"
                className="text-lg font-semibold text-foreground"
              >
                Ký tên điện tử
              </h2>
              <p className="text-sm text-muted-foreground">
                Ký trực tiếp bằng chuột hoặc cảm ứng. Nền trong suốt sẽ tự động
                tách gọn khi gắn lên thiệp.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isUploading}
            aria-label="Đóng bảng ký tên"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Màu mực:
            </span>
            <div className="flex items-center gap-1.5">
              {INK_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setInkColor(option.hex)}
                  disabled={isUploading}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    inkColor === option.hex
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: option.hex }}
                  />
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Độ dày:
            </span>
            <div className="flex items-center gap-1">
              {STROKE_WIDTH_OPTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setStrokeWidth(item.value)}
                  disabled={isUploading}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                    strokeWidth === item.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mt-4 overflow-hidden rounded-lg border-2 border-dashed border-border bg-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 bottom-12 border-b border-slate-200"
          />
          {!hasDrawn && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400"
            >
              Ký tên của bạn tại đây...
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={PAD_WIDTH}
            height={PAD_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative z-10 block aspect-[18/7] w-full cursor-crosshair touch-none"
          />
        </div>

        {!isAuthenticated && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
            Bạn cần{" "}
            <Link
              href="/login?next=/studio"
              className="font-semibold text-primary underline underline-offset-2"
            >
              đăng nhập
            </Link>{" "}
            để tải chữ ký lên máy chủ.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={clearCanvas}
            disabled={isUploading || !hasDrawn}
          >
            <Eraser className="mr-2 h-4 w-4" />
            Xóa vẽ lại
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isUploading}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => void handleApply()}
              disabled={isUploading || !hasDrawn}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tải chữ ký...
                </>
              ) : (
                "Áp dụng chữ ký"
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}