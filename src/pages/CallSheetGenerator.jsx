import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Printer,
  Download,
  Edit3,
  Trash2,
  ClipboardList,
  Sparkles,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { exportCallSheetPrintableHTML } from '../utils/exporters';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_CS = {
  title: '',
  shootingDate: new Date().toISOString().slice(0, 10),
  location: '',
  callTime: '07:00',
  weatherNotes: '',
  sceneIds: [],
  castIds: [],
  crewIds: [],
  equipmentNotes: '',
  specialInstructions: '',
  emergencyContact: '911 • Nearest Hospital / Set Medic • 1st AD',
};

export default function CallSheetGenerator() {
  const {
    activeProject,
    projectCallSheets,
    projectScenes,
    projectCrew,
    projectEvents,
    addCallSheet,
    updateCallSheet,
    deleteCallSheet,
    notify,
  } = useStudio();

  const [selectedId, setSelectedId] = useState(projectCallSheets[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CS);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!projectCallSheets.some((c) => c.id === selectedId)) {
      setSelectedId(projectCallSheets[0]?.id || null);
    }
  }, [projectCallSheets, selectedId]);

  const activeCallSheet = useMemo(
    () => projectCallSheets.find((c) => c.id === selectedId) || null,
    [projectCallSheets, selectedId]
  );

  const actors = useMemo(() => projectCrew.filter((c) => c.category === 'Actors'), [projectCrew]);
  const nonActors = useMemo(() => projectCrew.filter((c) => c.category !== 'Actors'), [projectCrew]);

  const resolvedScenes = useMemo(() => {
    if (!activeCallSheet) return [];
    return (activeCallSheet.sceneIds || [])
      .map((id) => projectScenes.find((s) => s.id === id))
      .filter(Boolean);
  }, [activeCallSheet, projectScenes]);

  const resolvedCast = useMemo(() => {
    if (!activeCallSheet) return [];
    return (activeCallSheet.castIds || [])
      .map((id) => projectCrew.find((c) => c.id === id))
      .filter(Boolean);
  }, [activeCallSheet, projectCrew]);

  const resolvedCrew = useMemo(() => {
    if (!activeCallSheet) return [];
    return (activeCallSheet.crewIds || [])
      .map((id) => projectCrew.find((c) => c.id === id))
      .filter(Boolean);
  }, [activeCallSheet, projectCrew]);

  const openCreate = () => {
    setEditingId(null);
    const nextShoot = projectEvents.find((e) => e.type === 'shooting');
    setForm({
      ...EMPTY_CS,
      title: `Call Sheet — Day ${projectCallSheets.length + 1}`,
      shootingDate: nextShoot?.date || new Date().toISOString().slice(0, 10),
      location: nextShoot?.location || '',
      callTime: nextShoot?.startTime || '07:00',
      sceneIds: nextShoot?.sceneIds || [],
    });
    setModalOpen(true);
  };

  const openEdit = (cs) => {
    setEditingId(cs.id);
    setForm({
      title: cs.title,
      shootingDate: cs.shootingDate,
      location: cs.location || '',
      callTime: cs.callTime || '07:00',
      weatherNotes: cs.weatherNotes || '',
      sceneIds: cs.sceneIds || [],
      castIds: cs.castIds || [],
      crewIds: cs.crewIds || [],
      equipmentNotes: cs.equipmentNotes || '',
      specialInstructions: cs.specialInstructions || '',
      emergencyContact: cs.emergencyContact || '',
    });
    setModalOpen(true);
  };

  // Auto-pull scheduled scenes from Calendar and required Cast from those scenes
  const autoPullFromSchedule = () => {
    const dayEvents = projectEvents.filter((e) => e.date === form.shootingDate);
    const pulledSceneIds = Array.from(new Set(dayEvents.flatMap((e) => e.sceneIds || [])));
    const targetSceneIds = pulledSceneIds.length ? pulledSceneIds : form.sceneIds;

    const matchedCastIds = actors
      .filter((actor) => {
        const hasAssigned = (actor.assignedScenes || []).some((sid) => targetSceneIds.includes(sid));
        const charName = (actor.characterName || actor.name).toLowerCase();
        const inSceneChars = targetSceneIds.some((sid) => {
          const sc = projectScenes.find((s) => s.id === sid);
          return (sc?.characters || []).some((ch) => charName.includes(ch.toLowerCase()));
        });
        return hasAssigned || inSceneChars;
      })
      .map((a) => a.id);

    const matchedCrewIds = nonActors
      .filter((c) => c.availability !== 'Unavailable')
      .map((c) => c.id);

    setForm((prev) => ({
      ...prev,
      location: dayEvents[0]?.location || prev.location,
      callTime: dayEvents[0]?.startTime || prev.callTime,
      sceneIds: targetSceneIds,
      castIds: matchedCastIds.length ? matchedCastIds : prev.castIds,
      crewIds: matchedCrewIds.length ? matchedCrewIds : prev.crewIds,
    }));
    notify(`Pulled ${targetSceneIds.length} scene(s) and ${matchedCastIds.length} cast member(s) from schedule.`, 'success');
  };

  const toggleId = (field, id) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id) ? prev[field].filter((x) => x !== id) : [...prev[field], id],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateCallSheet(editingId, form);
    } else {
      const created = addCallSheet(form);
      setSelectedId(created.id);
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return <EmptyState icon={ClipboardList} title="No Active Production" description="Select a production first." />;
  }

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h2 className="page-title">Call Sheet Generator</h2>
          <p className="page-subtitle">Daily shoot distribution documents synced with calendar, scenes, and cast &amp; crew</p>
        </div>
        <div className="header-actions">
          {activeCallSheet && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  exportCallSheetPrintableHTML(activeCallSheet, activeProject, resolvedScenes, resolvedCast, resolvedCrew);
                  notify('Printable Call Sheet HTML downloaded (open & Print → Save as PDF).', 'success');
                }}
              >
                <Download size={15} /> Export HTML / PDF
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
                <Printer size={15} /> Print / Save PDF
              </button>
            </>
          )}
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> New Call Sheet
          </button>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="filter-bar no-print">
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>CALL SHEET:</span>
        <select
          className="select"
          style={{ maxWidth: 360 }}
          value={selectedId || ''}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {projectCallSheets.length === 0 ? (
            <option value="">No call sheets created</option>
          ) : (
            projectCallSheets.map((cs) => (
              <option key={cs.id} value={cs.id}>
                {cs.title} ({cs.shootingDate})
              </option>
            ))
          )}
        </select>
        {activeCallSheet && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(activeCallSheet)}>
              <Edit3 size={13} /> Edit
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(activeCallSheet)}>
              <Trash2 size={13} /> Delete
            </button>
          </div>
        )}
      </div>

      {!activeCallSheet ? (
        <EmptyState
          icon={ClipboardList}
          title="No Call Sheets Created"
          description="Generate a daily production call sheet that automatically pulls scheduled scenes and required cast."
          actionLabel="Create Call Sheet"
          onAction={openCreate}
        />
      ) : (
        <div className="callsheet-paper">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '3px solid #16161a', paddingBottom: 14, marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.16em', color: '#b56718', fontWeight: 700 }}>
                FRAMEFORGE // OFFICIAL DAILY CALL SHEET
              </div>
              <h2 style={{ fontSize: 24, marginTop: 2 }}>{activeProject.title}</h2>
              <div style={{ fontSize: 13, color: '#4c4943' }}>{activeCallSheet.title}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.12em', color: '#5c5952' }}>
                GENERAL CREW CALL
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, lineHeight: 1.1 }}>
                {activeCallSheet.callTime}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#4c4943' }}>{activeCallSheet.shootingDate}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, background: '#f0ede6', border: '1px solid #d4d1ca', padding: '12px 14px', borderRadius: 6, marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: '#5c5952' }}>Director / Producer</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{activeProject.director || '—'} / {activeProject.producer || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: '#5c5952' }}>Primary Location</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{activeCallSheet.location || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: '#5c5952' }}>Weather &amp; Notes</div>
              <div style={{ fontWeight: 500, marginTop: 2 }}>{activeCallSheet.weatherNotes || '—'}</div>
            </div>
          </div>

          <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid #d4d1ca', paddingBottom: 4, marginTop: 18 }}>
            Scheduled Scenes ({resolvedScenes.length})
          </h3>
          <table className="callsheet-table">
            <thead>
              <tr>
                <th>Scene #</th>
                <th>Title</th>
                <th>INT/EXT</th>
                <th>Location</th>
                <th>Characters</th>
                <th>Special Requirements</th>
              </tr>
            </thead>
            <tbody>
              {resolvedScenes.length === 0 ? (
                <tr><td colSpan={6}>No scenes assigned to this call sheet.</td></tr>
              ) : (
                resolvedScenes.map((sc) => (
                  <tr key={sc.id}>
                    <td><strong>{sc.sceneNumber}</strong></td>
                    <td>{sc.title}</td>
                    <td>{sc.intExt}. {sc.dayNight}</td>
                    <td>{sc.location}</td>
                    <td>{(sc.characters || []).join(', ')}</td>
                    <td>{sc.specialRequirements || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid #d4d1ca', paddingBottom: 4, marginTop: 20 }}>
            Cast Required ({resolvedCast.length})
          </h3>
          <table className="callsheet-table">
            <thead>
              <tr>
                <th>Talent / Character</th>
                <th>Role</th>
                <th>Contact</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {resolvedCast.length === 0 ? (
                <tr><td colSpan={4}>No cast members selected.</td></tr>
              ) : (
                resolvedCast.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.role}</td>
                    <td>{c.contact}</td>
                    <td>{c.notes || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid #d4d1ca', paddingBottom: 4, marginTop: 20 }}>
            Crew Required ({resolvedCrew.length})
          </h3>
          <table className="callsheet-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Department</th>
                <th>Role</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              {resolvedCrew.length === 0 ? (
                <tr><td colSpan={4}>No crew members selected.</td></tr>
              ) : (
                resolvedCrew.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.category}</td>
                    <td>{c.role}</td>
                    <td>{c.contact}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
            <div style={{ border: '1px solid #d4d1ca', padding: '10px 12px', borderRadius: 4, background: '#f5f3ee' }}>
              <strong>Equipment Notes:</strong> {activeCallSheet.equipmentNotes || 'Standard camera & G&E package.'}
            </div>
            <div style={{ border: '1px solid #d4d1ca', padding: '10px 12px', borderRadius: 4, background: '#f5f3ee' }}>
              <strong>Special Instructions:</strong> {activeCallSheet.specialInstructions || 'None.'}
            </div>
            <div style={{ border: '1px solid #d4d1ca', borderLeft: '4px solid #c93b35', padding: '10px 12px', borderRadius: 4, background: '#fff4f3' }}>
              <strong>Emergency &amp; Safety Contacts:</strong> {activeCallSheet.emergencyContact || '911'}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Call Sheet' : 'Create Daily Call Sheet'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Call Sheet Title *</label>
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Call Sheet — Day 10 (Drydock)" />
          </div>
          <div className="form-field">
            <label className="form-label">Shooting Date *</label>
            <input className="input" type="date" required value={form.shootingDate} onChange={(e) => setForm({ ...form, shootingDate: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">General Call Time</label>
            <input className="input" type="time" value={form.callTime} onChange={(e) => setForm({ ...form, callTime: e.target.value })} />
          </div>
          <div className="form-field full">
            <button type="button" className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }} onClick={autoPullFromSchedule}>
              <Sparkles size={14} color="var(--accent-amber)" /> Auto-Pull Scheduled Scenes &amp; Cast for {form.shootingDate}
            </button>
          </div>
          <div className="form-field full">
            <label className="form-label">Production Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Full address & staging details" />
          </div>
          <div className="form-field full">
            <label className="form-label">Weather Notes (Manual Entry)</label>
            <input className="input" value={form.weatherNotes} onChange={(e) => setForm({ ...form, weatherNotes: e.target.value })} placeholder="e.g. Clear 12°C, Sunset 17:15, light wind" />
          </div>
          <div className="form-field full">
            <label className="form-label">Scenes Scheduled</label>
            <div className="tag-list" style={{ padding: 8, background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border-default)' }}>
              {projectScenes.map((sc) => {
                const on = form.sceneIds.includes(sc.id);
                return (
                  <button key={sc.id} type="button" className={`badge ${on ? 'badge-amber' : 'badge-neutral'}`} onClick={() => toggleId('sceneIds', sc.id)}>
                    {on ? '✓ ' : '+ '}SC {sc.sceneNumber}: {sc.title}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="form-field full">
            <label className="form-label">Cast Required</label>
            <div className="tag-list" style={{ padding: 8, background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border-default)' }}>
              {actors.map((a) => {
                const on = form.castIds.includes(a.id);
                return (
                  <button key={a.id} type="button" className={`badge ${on ? 'badge-amber' : 'badge-neutral'}`} onClick={() => toggleId('castIds', a.id)}>
                    {on ? '✓ ' : '+ '}{a.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="form-field full">
            <label className="form-label">Crew Required</label>
            <div className="tag-list" style={{ padding: 8, background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border-default)' }}>
              {nonActors.map((c) => {
                const on = form.crewIds.includes(c.id);
                return (
                  <button key={c.id} type="button" className={`badge ${on ? 'badge-amber' : 'badge-neutral'}`} onClick={() => toggleId('crewIds', c.id)}>
                    {on ? '✓ ' : '+ '}{c.name} ({c.category})
                  </button>
                );
              })}
            </div>
          </div>
          <div className="form-field full">
            <label className="form-label">Equipment Notes</label>
            <textarea className="textarea" value={form.equipmentNotes} onChange={(e) => setForm({ ...form, equipmentNotes: e.target.value })} placeholder="Camera package, lighting, grip, sound..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Special Instructions</label>
            <textarea className="textarea" value={form.specialInstructions} onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })} placeholder="Parking, safety, quiet zones..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Emergency Contact Information</label>
            <input className="input" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Call Sheet' : 'Generate Call Sheet'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteCallSheet(deleteTarget.id)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="This call sheet will be permanently removed."
        confirmLabel="Delete Call Sheet"
      />
    </div>
  );
}
