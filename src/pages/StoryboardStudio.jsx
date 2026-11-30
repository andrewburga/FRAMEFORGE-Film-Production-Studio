import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Eraser,
  Square,
  Circle,
  Minus,
  MoveUpRight,
  Trash2,
  Download,
  Undo2,
  ArrowUp,
  ArrowDown,
  Grid,
  Save,
  PenTool,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { CAMERA_ANGLES, CAMERA_MOVEMENTS } from '../data/constants';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const CANVAS_W = 800;
const CANVAS_H = 450;

const PALETTE = [
  '#f2efe9',
  '#e59a3c',
  '#c96d24',
  '#5b9bd5',
  '#4caf7c',
  '#df5a55',
  '#9e9a92',
];

export default function StoryboardStudio() {
  const {
    activeProject,
    projectBoards,
    projectFrames,
    projectScenes,
    addBoard,
    deleteBoard,
    addFrame,
    updateFrame,
    deleteFrame,
    reorderFrame,
    notify,
  } = useStudio();

  const [activeBoardId, setActiveBoardId] = useState(projectBoards[0]?.id || null);
  const [activeFrameId, setActiveFrameId] = useState(null);
  const [boardModalOpen, setBoardModalOpen] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');
  const [deleteBoardTarget, setDeleteBoardTarget] = useState(null);
  const [deleteFrameTarget, setDeleteFrameTarget] = useState(null);

  // Drawing state
  const canvasRef = useRef(null);
  const [tool, setTool] = useState('pencil'); // pencil | eraser | line | rect | circle | arrow
  const [strokeColor, setStrokeColor] = useState('#e59a3c');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [showGrid, setShowGrid] = useState(true);
  const [undoStack, setUndoStack] = useState([]);
  const drawingRef = useRef({ active: false, startX: 0, startY: 0, snapshot: null });

  useEffect(() => {
    if (!projectBoards.some((b) => b.id === activeBoardId)) {
      setActiveBoardId(projectBoards[0]?.id || null);
    }
  }, [projectBoards, activeBoardId]);

  const boardFrames = useMemo(
    () =>
      projectFrames
        .filter((f) => f.boardId === activeBoardId)
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [projectFrames, activeBoardId]
  );

  useEffect(() => {
    if (!boardFrames.some((f) => f.id === activeFrameId)) {
      setActiveFrameId(boardFrames[0]?.id || null);
    }
  }, [boardFrames, activeFrameId]);

  const activeFrame = useMemo(
    () => boardFrames.find((f) => f.id === activeFrameId) || null,
    [boardFrames, activeFrameId]
  );

  // Render active frame onto canvas whenever activeFrameId changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#131318';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    setUndoStack([]);

    if (activeFrame?.imageData) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#131318';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      };
      img.src = activeFrame.imageData;
    }
  }, [activeFrameId]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const commitCanvasToFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    const dataUrl = canvas.toDataURL('image/png');
    updateFrame(activeFrame.id, { imageData: dataUrl });
  };

  const handlePointerDown = (e) => {
    if (!activeFrame) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);

    // Save snapshot for undo
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    setUndoStack((prev) => [...prev.slice(-14), snap]);

    drawingRef.current = { active: true, startX: x, startY: y, snapshot: snap };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = tool === 'eraser' ? strokeWidth * 4 : strokeWidth;
    ctx.strokeStyle = tool === 'eraser' ? '#131318' : strokeColor;

    if (tool === 'pencil' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const drawShape = (ctx, x1, y1, x2, y2, activeTool) => {
    ctx.beginPath();
    if (activeTool === 'line') {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    } else if (activeTool === 'rect') {
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    } else if (activeTool === 'circle') {
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (activeTool === 'arrow') {
      const headLen = 14;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    }
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current.active) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);

    if (tool === 'pencil' || tool === 'eraser') {
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.putImageData(drawingRef.current.snapshot, 0, 0);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      drawShape(ctx, drawingRef.current.startX, drawingRef.current.startY, x, y, tool);
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current.active) return;
    drawingRef.current.active = false;
    commitCanvasToFrame();
  };

  const handleUndo = () => {
    if (!undoStack.length || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const last = undoStack[undoStack.length - 1];
    ctx.putImageData(last, 0, 0);
    setUndoStack((prev) => prev.slice(0, -1));
    commitCanvasToFrame();
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    const ctx = canvas.getContext('2d');
    setUndoStack((prev) => [...prev.slice(-14), ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)]);
    ctx.fillStyle = '#131318';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    commitCanvasToFrame();
    notify('Canvas cleared.', 'info');
  };

  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    const link = document.createElement('a');
    const slug = (activeFrame.title || 'storyboard-frame').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `frameforge-${slug}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify(`Exported "${activeFrame.title}" as PNG.`, 'success');
  };

  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoardTitle.trim()) return;
    const created = addBoard({ title: newBoardTitle.trim(), description: newBoardDesc.trim() });
    setActiveBoardId(created.id);
    setNewBoardTitle('');
    setNewBoardDesc('');
    setBoardModalOpen(false);
  };

  const handleAddFrame = () => {
    if (!activeBoardId) {
      setBoardModalOpen(true);
      return;
    }
    const nextNum = boardFrames.length + 1;
    const newId = addFrame({
      boardId: activeBoardId,
      sceneId: projectScenes[0]?.id || '',
      title: `Frame ${nextNum} — New Shot`,
      shotDescription: '',
      cameraMovement: 'Static',
      cameraAngle: 'Eye Level',
      notes: '',
      imageData: '',
    });
    setActiveFrameId(newId);
  };

  if (!activeProject) {
    return <EmptyState icon={PenTool} title="No Active Production" description="Select or create a production first." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Storyboard Studio</h2>
          <p className="page-subtitle">Visual frame composition, camera blocking, and PNG frame export</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setBoardModalOpen(true)}>
            <Plus size={15} /> New Storyboard
          </button>
          <button type="button" className="btn btn-primary" onClick={handleAddFrame} disabled={!activeBoardId}>
            <Plus size={15} /> Add Frame
          </button>
        </div>
      </div>

      {/* Board Selector Bar */}
      <div className="filter-bar">
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>BOARD:</span>
        <select
          className="select"
          style={{ maxWidth: 340 }}
          value={activeBoardId || ''}
          onChange={(e) => setActiveBoardId(e.target.value)}
        >
          {projectBoards.length === 0 ? (
            <option value="">No storyboards yet</option>
          ) : (
            projectBoards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))
          )}
        </select>
        {activeBoardId && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => setDeleteBoardTarget(projectBoards.find((b) => b.id === activeBoardId))}
          >
            <Trash2 size={13} /> Delete Board
          </button>
        )}
      </div>

      {!activeBoardId ? (
        <EmptyState
          icon={PenTool}
          title="No Storyboards Created Yet"
          description="Create a storyboard sequence to sketch frames, annotate camera angles, and link shots to scenes."
          actionLabel="Create Storyboard"
          onAction={() => setBoardModalOpen(true)}
        />
      ) : (
        <div className="storyboard-layout">
          {/* Left Frame Strip */}
          <div className="card" style={{ padding: 12, maxHeight: '78vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                FRAMES ({boardFrames.length})
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleAddFrame}>
                <Plus size={13} /> Add
              </button>
            </div>
            {boardFrames.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 12.5, textAlign: 'center', padding: '24px 8px' }}>
                Click "Add Frame" to start sketching this sequence.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {boardFrames.map((f, idx) => {
                  const isSelected = f.id === activeFrameId;
                  const linkedScene = projectScenes.find((s) => s.id === f.sceneId);
                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveFrameId(f.id)}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        cursor: 'pointer',
                        background: isSelected ? 'var(--accent-soft)' : 'var(--bg-charcoal)',
                        border: `1px solid ${isSelected ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                      }}
                    >
                      <div
                        style={{
                          height: 92,
                          borderRadius: 5,
                          overflow: 'hidden',
                          background: '#131318',
                          border: '1px solid var(--border-subtle)',
                          marginBottom: 7,
                        }}
                      >
                        {f.imageData ? (
                          <img src={f.imageData} alt={f.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 11 }}>
                            Blank Canvas
                          </div>
                        )}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-primary)' }}>
                        #{idx + 1} {f.title}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {linkedScene ? `Scene ${linkedScene.sceneNumber}` : 'Unlinked'} • {f.cameraMovement}
                      </div>
                      <div style={{ display: 'flex', gap: 4, marginTop: 6 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn-icon"
                          disabled={idx === 0}
                          title="Move up"
                          onClick={() => reorderFrame(activeBoardId, f.id, 'up')}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          disabled={idx === boardFrames.length - 1}
                          title="Move down"
                          onClick={() => reorderFrame(activeBoardId, f.id, 'down')}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ marginLeft: 'auto' }}
                          title="Delete frame"
                          onClick={() => setDeleteFrameTarget(f)}
                        >
                          <Trash2 size={13} color="#df5a55" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Canvas & Frame Inspector */}
          <div className="card">
            {!activeFrame ? (
              <EmptyState
                icon={PenTool}
                title="Select or Add a Frame"
                description="Choose a storyboard frame on the left or add a new frame to open the drawing canvas."
                actionLabel="Add Frame"
                onAction={handleAddFrame}
              />
            ) : (
              <>
                <div className="canvas-toolbar">
                  <button type="button" className={`tool-btn ${tool === 'pencil' ? 'active' : ''}`} onClick={() => setTool('pencil')} title="Pencil">
                    <Pencil size={14} /> Pencil
                  </button>
                  <button type="button" className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`} onClick={() => setTool('eraser')} title="Eraser">
                    <Eraser size={14} /> Eraser
                  </button>
                  <button type="button" className={`tool-btn ${tool === 'line' ? 'active' : ''}`} onClick={() => setTool('line')} title="Line">
                    <Minus size={14} /> Line
                  </button>
                  <button type="button" className={`tool-btn ${tool === 'rect' ? 'active' : ''}`} onClick={() => setTool('rect')} title="Rectangle">
                    <Square size={14} /> Box
                  </button>
                  <button type="button" className={`tool-btn ${tool === 'circle' ? 'active' : ''}`} onClick={() => setTool('circle')} title="Ellipse">
                    <Circle size={14} /> Circle
                  </button>
                  <button type="button" className={`tool-btn ${tool === 'arrow' ? 'active' : ''}`} onClick={() => setTool('arrow')} title="Motion Arrow">
                    <MoveUpRight size={14} /> Arrow
                  </button>

                  <div style={{ width: 1, height: 22, background: 'var(--border-default)', margin: '0 4px' }} />

                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {PALETTE.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setStrokeColor(c)}
                        title={`Color ${c}`}
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          background: c,
                          border: strokeColor === c ? '2px solid #fff' : '1px solid #3a3a48',
                        }}
                      />
                    ))}
                  </div>

                  <select
                    className="select"
                    style={{ width: 72, padding: '4px 6px', fontSize: 12 }}
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    aria-label="Brush size"
                  >
                    <option value={2}>2px</option>
                    <option value={3}>3px</option>
                    <option value={6}>6px</option>
                    <option value={10}>10px</option>
                  </select>

                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`tool-btn ${showGrid ? 'active' : ''}`}
                      onClick={() => setShowGrid((g) => !g)}
                      title="Toggle Rule-of-Thirds Grid"
                    >
                      <Grid size={14} />
                    </button>
                    <button type="button" className="tool-btn" onClick={handleUndo} disabled={!undoStack.length} title="Undo">
                      <Undo2 size={14} />
                    </button>
                    <button type="button" className="tool-btn" onClick={handleClearCanvas} title="Clear Canvas">
                      <Trash2 size={14} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        commitCanvasToFrame();
                        notify('Frame saved.', 'success');
                      }}
                    >
                      <Save size={13} /> Save
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPNG}>
                      <Download size={13} /> Export PNG
                    </button>
                  </div>
                </div>

                {/* Canvas Stage */}
                <div className="canvas-stage" style={{ marginBottom: 16 }}>
                  <canvas
                    ref={canvasRef}
                    width={CANVAS_W}
                    height={CANVAS_H}
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onMouseLeave={handlePointerUp}
                    onTouchStart={handlePointerDown}
                    onTouchMove={handlePointerMove}
                    onTouchEnd={handlePointerUp}
                  />
                  {showGrid && (
                    <svg
                      viewBox="0 0 800 450"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                    >
                      <g stroke="#e59a3c" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="5 5">
                        <line x1="266.6" y1="0" x2="266.6" y2="450" />
                        <line x1="533.3" y1="0" x2="533.3" y2="450" />
                        <line x1="0" y1="150" x2="800" y2="150" />
                        <line x1="0" y1="300" x2="800" y2="300" />
                      </g>
                    </svg>
                  )}
                </div>

                {/* Frame Metadata Form */}
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Frame Title</label>
                    <input
                      className="input"
                      value={activeFrame.title}
                      onChange={(e) => updateFrame(activeFrame.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Associated Scene</label>
                    <select
                      className="select"
                      value={activeFrame.sceneId || ''}
                      onChange={(e) => updateFrame(activeFrame.id, { sceneId: e.target.value })}
                    >
                      <option value="">Unlinked</option>
                      {projectScenes.map((s) => (
                        <option key={s.id} value={s.id}>
                          Scene {s.sceneNumber}: {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Camera Movement</label>
                    <select
                      className="select"
                      value={activeFrame.cameraMovement}
                      onChange={(e) => updateFrame(activeFrame.id, { cameraMovement: e.target.value })}
                    >
                      {CAMERA_MOVEMENTS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Camera Angle</label>
                    <select
                      className="select"
                      value={activeFrame.cameraAngle}
                      onChange={(e) => updateFrame(activeFrame.id, { cameraAngle: e.target.value })}
                    >
                      {CAMERA_ANGLES.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Shot Description</label>
                    <input
                      className="input"
                      value={activeFrame.shotDescription || ''}
                      onChange={(e) => updateFrame(activeFrame.id, { shotDescription: e.target.value })}
                      placeholder="Framing, focal subject, lighting beat..."
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Dialogue / Action / SFX Notes</label>
                    <textarea
                      className="textarea"
                      value={activeFrame.notes || ''}
                      onChange={(e) => updateFrame(activeFrame.id, { notes: e.target.value })}
                      placeholder="Dialogue cue, camera timing, sound cues..."
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Modal isOpen={boardModalOpen} onClose={() => setBoardModalOpen(false)} title="Create Storyboard Sequence">
        <form onSubmit={handleCreateBoard} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Sequence / Board Title *</label>
            <input
              className="input"
              required
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              placeholder="e.g. Act III — Engine Room Standoff"
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Description</label>
            <textarea
              className="textarea"
              value={newBoardDesc}
              onChange={(e) => setNewBoardDesc(e.target.value)}
              placeholder="Visual tone and pacing goals..."
            />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setBoardModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Board</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteBoardTarget)}
        onClose={() => setDeleteBoardTarget(null)}
        onConfirm={() => deleteBoard(deleteBoardTarget.id)}
        title={`Delete Storyboard "${deleteBoardTarget?.title}"?`}
        message="This removes the storyboard and all frames inside it."
        confirmLabel="Delete Storyboard"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteFrameTarget)}
        onClose={() => setDeleteFrameTarget(null)}
        onConfirm={() => deleteFrame(deleteFrameTarget.id)}
        title={`Delete Frame "${deleteFrameTarget?.title}"?`}
        message="This frame and its canvas artwork will be permanently removed."
        confirmLabel="Delete Frame"
      />
    </div>
  );
}
