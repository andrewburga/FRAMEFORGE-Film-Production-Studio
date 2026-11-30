import React, { useState, useMemo } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar as CalIcon,
  Clock,
  MapPin,
  Edit3,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { CALENDAR_EVENT_TYPES } from '../data/constants';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const EMPTY_EVENT = {
  title: '',
  type: 'shooting',
  date: '2026-12-01',
  startTime: '08:00',
  endTime: '18:00',
  location: '',
  sceneIds: [],
  notes: '',
};

function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ProductionCalendar() {
  const {
    activeProject,
    projectEvents,
    projectScenes,
    addEvent,
    updateEvent,
    deleteEvent,
  } = useStudio();

  const [viewMode, setViewMode] = useState('month'); // month | week
  const [cursorDate, setCursorDate] = useState(() => new Date(2026, 11, 1)); // Dec 2026 (matches sample schedule)
  const [typeFilter, setTypeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const typeMap = useMemo(() => {
    const map = {};
    CALENDAR_EVENT_TYPES.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, []);

  const filteredEvents = useMemo(() => {
    return projectEvents.filter((e) => (typeFilter === 'all' ? true : e.type === typeFilter));
  }, [projectEvents, typeFilter]);

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - startOffset + i);
      cells.push({
        date: d,
        dateStr: toDateStr(d),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [cursorDate]);

  const weekCells = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, dateStr: toDateStr(d), inMonth: true };
    });
  }, [cursorDate]);

  const upcomingList = useMemo(() => {
    return [...filteredEvents].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredEvents]);

  const navigate = (delta) => {
    const next = new Date(cursorDate);
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() + delta);
    } else {
      next.setDate(next.getDate() + delta * 7);
    }
    setCursorDate(next);
  };

  const openCreate = (presetDate) => {
    setEditingId(null);
    setForm({ ...EMPTY_EVENT, date: presetDate || toDateStr(cursorDate) });
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      type: ev.type,
      date: ev.date,
      startTime: ev.startTime || '08:00',
      endTime: ev.endTime || '18:00',
      location: ev.location || '',
      sceneIds: ev.sceneIds || [],
      notes: ev.notes || '',
    });
    setModalOpen(true);
  };

  const toggleScene = (sid) => {
    setForm((prev) => ({
      ...prev,
      sceneIds: prev.sceneIds.includes(sid)
        ? prev.sceneIds.filter((id) => id !== sid)
        : [...prev.sceneIds, sid],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;
    if (editingId) {
      updateEvent(editingId, form);
    } else {
      addEvent(form);
    }
    setModalOpen(false);
  };

  const todayStr = toDateStr(new Date());

  if (!activeProject) {
    return <EmptyState icon={CalIcon} title="No Active Production" description="Select a production to schedule shooting days." />;
  }

  const cellsToRender = viewMode === 'month' ? monthCells : weekCells;
  const headerLabel =
    viewMode === 'month'
      ? cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${weekCells[0].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Production Calendar</h2>
          <p className="page-subtitle">Shooting days, rehearsals, meetings, equipment prep, and milestones</p>
        </div>
        <div className="header-actions">
          <div className="tabs">
            <button type="button" className={`tab-btn ${viewMode === 'month' ? 'active' : ''}`} onClick={() => setViewMode('month')}>
              Monthly
            </button>
            <button type="button" className={`tab-btn ${viewMode === 'week' ? 'active' : ''}`} onClick={() => setViewMode('week')}>
              Weekly
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => openCreate()}>
            <Plus size={15} /> Schedule Event
          </button>
        </div>
      </div>

      {/* Controls & Category Legend */}
      <div className="filter-bar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} aria-label="Previous">
            <ChevronLeft size={15} />
          </button>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, minWidth: 165, textAlign: 'center' }}>
            {headerLabel}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(1)} aria-label="Next">
            <ChevronRight size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`badge ${typeFilter === 'all' ? 'badge-amber' : 'badge-neutral'}`}
            onClick={() => setTypeFilter('all')}
          >
            All ({projectEvents.length})
          </button>
          {CALENDAR_EVENT_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="badge"
              style={{
                background: typeFilter === t.id ? `${t.color}28` : 'var(--bg-elevated)',
                color: t.color,
                borderColor: typeFilter === t.id ? t.color : 'var(--border-default)',
              }}
              onClick={() => setTypeFilter(t.id)}
            >
              ● {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="calendar-grid" style={{ marginBottom: 20 }}>
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="calendar-weekday">{wd}</div>
        ))}
        {cellsToRender.map((cell) => {
          const dayEvents = filteredEvents.filter((e) => e.date === cell.dateStr);
          return (
            <div
              key={cell.dateStr}
              className={`calendar-cell ${!cell.inMonth ? 'other-month' : ''} ${cell.dateStr === todayStr ? 'today' : ''}`}
              style={{ minHeight: viewMode === 'week' ? 190 : 112 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: cell.dateStr === todayStr ? 'var(--accent-amber)' : 'var(--text-secondary)' }}>
                  {cell.date.getDate()}
                </span>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ padding: 2 }}
                  title={`Add event on ${cell.dateStr}`}
                  onClick={() => openCreate(cell.dateStr)}
                >
                  <Plus size={12} />
                </button>
              </div>
              {dayEvents.map((ev) => {
                const meta = typeMap[ev.type] || CALENDAR_EVENT_TYPES[0];
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="calendar-event-pill"
                    style={{ color: meta.color }}
                    onClick={() => openEdit(ev)}
                    title={`${ev.title} (${ev.startTime}–${ev.endTime})`}
                  >
                    <span style={{ color: 'var(--text-primary)' }}>{ev.startTime} {ev.title}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Upcoming Schedule Feed */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Scheduled Production Activities ({upcomingList.length})</h3>
            <span className="card-subtitle">Chronological list of linked shoots, rehearsals, and milestones</span>
          </div>
        </div>
        {upcomingList.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No events scheduled in this category.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcomingList.map((ev) => {
              const meta = typeMap[ev.type] || CALENDAR_EVENT_TYPES[0];
              const linkedScenes = (ev.sceneIds || [])
                .map((sid) => projectScenes.find((s) => s.id === sid))
                .filter(Boolean);
              return (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: 'var(--bg-charcoal)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${meta.color}`,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 240, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{ev.title}</span>
                      <span className="badge" style={{ color: meta.color, background: `${meta.color}18`, borderColor: `${meta.color}44` }}>
                        {meta.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-amber)' }}>{ev.date}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {ev.startTime} – {ev.endTime}</span>
                      {ev.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {ev.location}</span>}
                    </div>
                    {linkedScenes.length > 0 && (
                      <div className="tag-list" style={{ marginTop: 6 }}>
                        {linkedScenes.map((sc) => (
                          <span key={sc.id} className="tag">SC {sc.sceneNumber}: {sc.title}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="btn-icon" onClick={() => openEdit(ev)} title="Edit event">
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn-icon" onClick={() => setDeleteTarget(ev)} title="Delete event">
                      <Trash2 size={14} color="#df5a55" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Calendar Event' : 'Schedule Production Event'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Event Title *</label>
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Shoot Day 12 — Drydock Night Exterior" />
          </div>
          <div className="form-field">
            <label className="form-label">Category</label>
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {CALENDAR_EVENT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Date *</label>
            <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">Start Time</label>
            <input className="input" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">End Time</label>
            <input className="input" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <div className="form-field full">
            <label className="form-label">Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Stage or practical location" />
          </div>
          <div className="form-field full">
            <label className="form-label">Link Breakdown Scenes</label>
            <div className="tag-list" style={{ maxHeight: 100, overflowY: 'auto', padding: 8, background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border-default)' }}>
              {projectScenes.map((sc) => {
                const selected = form.sceneIds.includes(sc.id);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    className={`badge ${selected ? 'badge-amber' : 'badge-neutral'}`}
                    onClick={() => toggleScene(sc.id)}
                  >
                    {selected ? '✓ ' : '+ '}SC {sc.sceneNumber}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="form-field full">
            <label className="form-label">Notes</label>
            <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Call instructions, safety notes, meal timing..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {editingId ? (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  const target = projectEvents.find((e) => e.id === editingId);
                  setModalOpen(false);
                  if (target) setDeleteTarget(target);
                }}
              >
                <Trash2 size={14} /> Delete Event
              </button>
            ) : <span />}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingId ? 'Save Event' : 'Add to Calendar'}</button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteEvent(deleteTarget.id)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="This removes the event from the production calendar."
        confirmLabel="Delete Event"
      />
    </div>
  );
}
