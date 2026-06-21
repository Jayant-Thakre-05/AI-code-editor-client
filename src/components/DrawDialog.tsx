import { useRef, useState, useEffect, useCallback } from "react";

const COLORS = [
  "#000000",
  "#e53935",
  "#fb8c00",
  "#fdd835",
  "#43a047",
  "#1e88e5",
  "#8e24aa",
  "#ffffff",
];

const INITIAL_WIDTH = 1600;
const INITIAL_HEIGHT = 1000;
const EXPAND_MARGIN = 150;
const EXPAND_STEP = 600;

interface DrawDialogProps {
  open: boolean;
  onClose: () => void;
  onDrawingChange?: (dataUrl: string | null) => void;
}

export default function DrawDialog({
  open,
  onClose,
  onDrawingChange,
}: DrawDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDrawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const hasDrawing = useRef(false);
  const hasInitialized = useRef(false);

  const [color, setColor] = useState("#000000");
  const [isEraser, setIsEraser] = useState(false);
  const [brushSize, setBrushSize] = useState(4);
  const [canvasSize, setCanvasSize] = useState({
    width: INITIAL_WIDTH,
    height: INITIAL_HEIGHT,
  });

  const getPos = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const container = scrollContainerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();

    if ("touches" in e) {
      const touch = e.touches[0];
      if (!touch) return null;
      return {
        x: touch.clientX - rect.left + container.scrollLeft,
        y: touch.clientY - rect.top + container.scrollTop,
      };
    }

    return {
      x: e.clientX - rect.left + container.scrollLeft,
      y: e.clientY - rect.top + container.scrollTop,
    };
  }, []);

  const expandCanvasIfNeeded = useCallback((x: number, y: number) => {
    const canvas = canvasRef.current;
    const container = scrollContainerRef.current;
    if (!canvas) return;

    const { width, height } = canvas;
    let newW = width;
    let newH = height;

    if (x > width - EXPAND_MARGIN) newW = width + EXPAND_STEP;
    if (y > height - EXPAND_MARGIN) newH = height + EXPAND_STEP;
    if (newW === width && newH === height) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const snapshot = ctx.getImageData(0, 0, width, height);
    canvas.width = newW;
    canvas.height = newH;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, newW, newH);
    ctx.putImageData(snapshot, 0, 0);
    setCanvasSize({ width: newW, height: newH });

    if (container) {
      if (x > width - EXPAND_MARGIN) {
        container.scrollLeft += EXPAND_STEP * 0.5;
      }
      if (y > height - EXPAND_MARGIN) {
        container.scrollTop += EXPAND_STEP * 0.5;
      }
    }
  }, []);

  const drawLine = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = isEraser ? "#ffffff" : color;
      ctx.lineWidth = isEraser ? brushSize * 3 : brushSize;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    },
    [color, isEraser, brushSize]
  );

  const startDraw = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      const pos = getPos(e);
      if (!pos) return;
      expandCanvasIfNeeded(pos.x, pos.y);
      isDrawing.current = true;
      lastPos.current = pos;
    },
    [getPos, expandCanvasIfNeeded]
  );

  const draw = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (!isDrawing.current) return;
      e.preventDefault();
      const pos = getPos(e);
      if (!pos || !lastPos.current) return;
      expandCanvasIfNeeded(pos.x, pos.y);
      hasDrawing.current = true;
      drawLine(lastPos.current, pos);
      lastPos.current = pos;
    },
    [getPos, drawLine, expandCanvasIfNeeded]
  );

  const syncPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawing.current) return;
    onDrawingChange?.(canvas.toDataURL("image/png"));
  }, [onDrawingChange]);

  const stopDraw = useCallback(() => {
    if (isDrawing.current) syncPreview();
    isDrawing.current = false;
    lastPos.current = null;
  }, [syncPreview]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = INITIAL_WIDTH;
    canvas.height = INITIAL_HEIGHT;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, INITIAL_WIDTH, INITIAL_HEIGHT);
    setCanvasSize({ width: INITIAL_WIDTH, height: INITIAL_HEIGHT });
    scrollContainerRef.current?.scrollTo(0, 0);
    hasDrawing.current = false;
    onDrawingChange?.(null);
  }, [onDrawingChange]);

  useEffect(() => {
    if (hasInitialized.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    hasInitialized.current = true;
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.55)",
        display: open ? "flex" : "none",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
        padding: "12px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "white",
          borderRadius: "20px",
          padding: "24px",
          width: "min(1200px, 96vw)",
          height: "min(92vh, 900px)",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexShrink: 0,
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: "1.4rem",
                fontWeight: "bold",
                background:
                  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              ✏️ Rough Sketch Pad
            </h3>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: "0.85rem",
                color: "#888",
              }}
            >
              Scroll to explore — canvas expands as you draw near the edges
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.5rem",
              cursor: "pointer",
              color: "#666",
              lineHeight: 1,
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Toolbar */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            alignItems: "center",
            marginBottom: "16px",
            flexShrink: 0,
          }}
        >
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setColor(c);
                setIsEraser(false);
              }}
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border:
                  !isEraser && color === c
                    ? "3px solid #667eea"
                    : "2px solid #ddd",
                background: c,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
              aria-label={`Color ${c}`}
            />
          ))}

          <button
            onClick={() => setIsEraser((v) => !v)}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              border: "none",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "0.9rem",
              background: isEraser
                ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                : "#f0f0f0",
              color: isEraser ? "white" : "#333",
            }}
          >
            🧹 Eraser
          </button>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.9rem",
              color: "#555",
            }}
          >
            Size
            <input
              type="range"
              min={2}
              max={20}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              style={{ width: "80px" }}
            />
          </label>

          <button
            onClick={clearCanvas}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              border: "none",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "0.9rem",
              background: "#ffebee",
              color: "#c62828",
            }}
          >
            🗑️ Clear
          </button>

          <span style={{ fontSize: "0.8rem", color: "#aaa", marginLeft: "auto" }}>
            {canvasSize.width} × {canvasSize.height}px
          </span>
        </div>

        {/* Scrollable infinite canvas area */}
        <div
          ref={scrollContainerRef}
          style={{
            flex: 1,
            overflow: "auto",
            border: "2px solid #667eea",
            borderRadius: "12px",
            background: "#e8eaf6",
            minHeight: 0,
          }}
        >
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={stopDraw}
            style={{
              display: "block",
              cursor: isEraser ? "cell" : "crosshair",
              touchAction: "none",
            }}
          />
        </div>
      </div>
    </div>
  );
}
