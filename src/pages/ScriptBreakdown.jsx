import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  MapPin,
  Users,
  Package,
  Shirt,
  AlertCircle,
  FileText,
  Sun,
  Moon,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { SCENE_STATUSES } from '../data/constants';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_SCENE = {
  sceneNumber: '',
  title: '',
  description: '',
  intExt: 'INT',
  dayNight: 'DAY',
  location: '',
  charactersText: '',
  propsText: '',
  costumesText: '',
  specialRequirements: '',
  status: 'Pending',
};

const splitList = (txt) =>
  String(txt || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export default function ScriptBreakdown() {
  const {
    activeProject,
    projectScenes,
    projectCrew,
    addScene,
    updateScene,
    deleteScene,
  } = useStudio();

  const [search, setSearch] = useState('');
  const [locFilter, setLocFilter] = useState('All');
  const [charFilter, setCharFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SCENE);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const uniqueLocations = useMemo(
    () => Array.from(new Set(projectScenes.map((s) => s.location).filter(Boolean))).sort(),
    [projectScenes]
  );

  const uniqueCharacters = useMemo(() => {
    const set = new Set();
    projectScenes.forEach((s) => (s.characters || []).forEach((c) => set.add(c)));
    projectCrew
      .filter((c) => c.category === 'Actors')
      .forEach((a) => set.add(a.characterName || a.name));
    return Array.from(set).sort();
  }, [projectScenes, projectCrew]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projectScenes.filter((s) => {
      if (locFilter !== 'All' && s.location !== locFilter) return false;
      if (charFilter !== 'All' && !(s.characters || []).includes(charFilter)) return false;
      if (typeFilter !== 'All' && s.intExt !== typeFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (
        q &&
        !`${s.sceneNumber} ${s.title} ${s.location} ${s.description} ${(s.characters || []).join(' ')} ${(s.props || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projectScenes, search, locFilter, charFilter, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_SCENE, sceneNumber: String(projectScenes.length + 1) });
    setModalOpen(true);
  };

  const openEdit = (scene) => {
    setEditingId(scene.id);
    setForm({
      sceneNumber: scene.sceneNumber,
      title: scene.title,
      description: scene.description || '',
      intExt: scene.intExt || 'INT',
      dayNight: scene.dayNight || 'DAY',
      location: scene.location || '',
      charactersText: (scene.characters || []).join(', '),
      propsText: (scene.props || []).join(', '),
      costumesText: (scene.costumes || []).join(', '),
      specialRequirements: scene.specialRequirements || '',
      status: scene.status || 'Pending',
    });
    setModalOpen(true);
  };

  const toggleCharacterChip = (charName) => {
    const list = splitList(form.charactersText);
    const next = list.includes(charName)
      ? list.filter((c) => c !== charName)
      : [...list, charName];
    setForm((prev) => ({ ...prev, charactersText: next.join(', ') }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.sceneNumber.trim() || !form.title.trim()) return;
    const payload = {
      sceneNumber: form.sceneNumber.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      intExt: form.intExt,
      dayNight: form.dayNight,
      location: form.location.trim(),
      characters: splitList(form.charactersText),
      props: splitList(form.propsText),
      costumes: splitList(form.costumesText),
      specialRequirements: form.specialRequirements.trim(),
      status: form.status,
    };
    if (editingId) {
      updateScene(editingId, payload);
    } else {
      addScene(payload);
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return (
      <EmptyState
        icon={FileText}
        title="No Active Production"
        description="Create or select a production in Projects Studio before breaking down scenes."
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Script Breakdown Studio</h2>
          <p className="page-subtitle">
            Scene-by-scene production stripboard for {activeProject.title} ({projectScenes.length} scenes)
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Scene
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Search scenes, locations, characters, or props..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" style={{ width: 130 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">INT &amp; EXT</option>
          <option value="INT">INT Only</option>
          <option value="EXT">EXT Only</option>
        </select>
        <select className="select" style={{ width: 170 }} value={locFilter} onChange={(e) => setLocFilter(e.target.value)}>
          <option value="All">All Locations</option>
          {uniqueLocations.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className="select" style={{ width: 165 }} value={charFilter} onChange={(e) => setCharFilter(e.target.value)}>
          <option value="All">All Characters</option>
          {uniqueCharacters.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="select" style={{ width: 155 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {SCENE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Scenes Match Current Filters"
          description="Add a new breakdown scene or clear your active filters."
          actionLabel="Add Scene"
          onAction={openCreate}
        />
      ) : (
        <div className="grid-auto">
          {filtered.map((sc) => (
            <div key={sc.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <span className="badge badge-amber">SC {sc.sceneNumber}</span>
                  <span className="badge badge-neutral">
                    {sc.intExt}. {sc.dayNight === 'DAY' ? <Sun size={11} /> : <Moon size={11} />} {sc.dayNight}
                  </span>
                </div>
                <Badge status={sc.status} />
              </div>

              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15.5, fontWeight: 600 }}>{sc.title}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--accent-amber)', marginTop: 3 }}>
                  <MapPin size={12} /> {sc.location || 'Location TBD'}
                </div>
              </div>

              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{sc.description}</p>

              {(sc.characters || []).length > 0 && (
                <div>
                  <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Users size={11} /> CHARACTERS
                  </div>
                  <div className="tag-list">
                    {sc.characters.map((c) => <span key={c} className="tag">{c}</span>)}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5 }}>
                {(sc.props || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Package size={11} /> PROPS
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{sc.props.join(', ')}</div>
                  </div>
                )}
                {(sc.costumes || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Shirt size={11} /> COSTUMES
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{sc.costumes.join(', ')}</div>
                  </div>
                )}
              </div>

              {sc.specialRequirements && (
                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-charcoal)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 6,
                    padding: '7px 9px',
                    display: 'flex',
                    gap: 6,
                    alignItems: 'flex-start',
                  }}
                >
                  <AlertCircle size={13} color="var(--accent-amber)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{sc.specialRequirements}</span>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                <select
                  className="select"
                  style={{ padding: '4px 8px', fontSize: 12, width: 140 }}
                  value={sc.status}
                  onChange={(e) => updateScene(sc.id, { status: e.target.value })}
                >
                  {SCENE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button type="button" className="btn-icon" title="Edit scene" onClick={() => openEdit(sc)}>
                    <Edit3 size={15} />
                  </button>
                  <button type="button" className="btn-icon" title="Delete scene" onClick={() => setDeleteTarget(sc)}>
                    <Trash2 size={15} color="#df5a55" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit Scene ${form.sceneNumber}` : 'Add Breakdown Scene'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">Scene Number *</label>
            <input className="input" required value={form.sceneNumber} onChange={(e) => setForm({ ...form, sceneNumber: e.target.value })} placeholder="e.g. 13A" />
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {SCENE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Scene Title *</label>
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Pier 14 Foghorn Escape" />
          </div>
          <div className="form-field">
            <label className="form-label">INT / EXT</label>
            <select className="select" value={form.intExt} onChange={(e) => setForm({ ...form, intExt: e.target.value })}>
              <option value="INT">INT (Interior)</option>
              <option value="EXT">EXT (Exterior)</option>
              <option value="INT/EXT">INT/EXT</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">DAY / NIGHT</label>
            <select className="select" value={form.dayNight} onChange={(e) => setForm({ ...form, dayNight: e.target.value })}>
              <option value="DAY">DAY</option>
              <option value="NIGHT">NIGHT</option>
              <option value="DUSK">DUSK</option>
              <option value="DAWN">DAWN</option>
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Shipyard Drydock 3" />
          </div>
          <div className="form-field full">
            <label className="form-label">Scene Action / Description</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe dramatic action and beats..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Characters (comma-separated or click cast chips below)</label>
            <input className="input" value={form.charactersText} onChange={(e) => setForm({ ...form, charactersText: e.target.value })} placeholder="Clara Solis, Julian Cross" />
            {uniqueCharacters.length > 0 && (
              <div className="tag-list" style={{ marginTop: 6 }}>
                {uniqueCharacters.map((c) => {
                  const selected = splitList(form.charactersText).includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      className={`badge ${selected ? 'badge-amber' : 'badge-neutral'}`}
                      onClick={() => toggleCharacterChip(c)}
                    >
                      {selected ? '✓ ' : '+ '}
                      {c}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="form-field">
            <label className="form-label">Props (comma-separated)</label>
            <input className="input" value={form.propsText} onChange={(e) => setForm({ ...form, propsText: e.target.value })} placeholder="Brass Key, Lantern" />
          </div>
          <div className="form-field">
            <label className="form-label">Costumes (comma-separated)</label>
            <input className="input" value={form.costumesText} onChange={(e) => setForm({ ...form, costumesText: e.target.value })} placeholder="Clara Trench Coat" />
          </div>
          <div className="form-field full">
            <label className="form-label">Special Requirements (SFX, Stunts, Permits, Lighting)</label>
            <input className="input" value={form.specialRequirements} onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })} placeholder="Rain towers, stunt rig, transit permit..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Scene' : 'Add Scene'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteScene(deleteTarget.id)}
        title={`Delete Scene ${deleteTarget?.sceneNumber}?`}
        message="This scene will be removed from the breakdown and unlinked from any associated shots, storyboards, or call sheets."
        confirmLabel="Delete Scene"
      />
    </div>
  );
}
