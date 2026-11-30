import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  FolderOpen,
  Download,
  Film,
  Upload,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { GENRES, PROJECT_STATUSES } from '../data/constants';
import { compressImageFile } from '../utils/storage';
import { exportProjectAsJSON } from '../utils/exporters';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_FORM = {
  title: '',
  genre: GENRES[0],
  synopsis: '',
  director: '',
  producer: '',
  status: 'Development',
  startDate: new Date().toISOString().slice(0, 10),
  targetCompletionDate: '',
  estimatedBudget: '100000',
  description: '',
  poster: '',
};

export default function Projects() {
  const {
    state,
    activeProjectId,
    setActiveProjectId,
    setActivePage,
    addProject,
    updateProject,
    deleteProject,
    notify,
  } = useStudio();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [genreFilter, setGenreFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (genreFilter !== 'All' && p.genre !== genreFilter) return false;
      if (q && !`${p.title} ${p.director} ${p.producer} ${p.synopsis} ${p.genre}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.projects, search, statusFilter, genreFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (proj) => {
    setEditingId(proj.id);
    setForm({
      title: proj.title,
      genre: proj.genre,
      synopsis: proj.synopsis || '',
      director: proj.director || '',
      producer: proj.producer || '',
      status: proj.status,
      startDate: proj.startDate || '',
      targetCompletionDate: proj.targetCompletionDate || '',
      estimatedBudget: String(proj.estimatedBudget || 0),
      description: proj.description || '',
      poster: proj.poster || '',
    });
    setModalOpen(true);
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 640, 0.72);
      setForm((prev) => ({ ...prev, poster: dataUrl }));
      notify('Cover image attached.', 'success');
    } catch (err) {
      notify(err.message, 'danger');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateProject(editingId, { ...form, estimatedBudget: Number(form.estimatedBudget || 0) });
    } else {
      addProject({ ...form, estimatedBudget: Number(form.estimatedBudget || 0) });
    }
    setModalOpen(false);
  };

  const openWorkspace = (id) => {
    setActiveProjectId(id);
    setActivePage('dashboard');
    notify('Switched active production workspace.', 'info');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Project Management Studio</h2>
          <p className="page-subtitle">Manage your film slate, production metadata, status, and active workspaces</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Create Project
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Search projects by title, director, producer, or synopsis..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" style={{ width: 170 }} value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)}>
          <option value="All">All Genres</option>
          {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No Film Projects Found"
          description="Create a new production or adjust your search and status filters."
          actionLabel="Create First Project"
          onAction={openCreate}
        />
      ) : (
        <div className="grid-auto">
          {filtered.map((proj) => {
            const isCurrent = proj.id === activeProjectId;
            const scCount = state.scenes.filter((s) => s.projectId === proj.id).length;
            const scDone = state.scenes.filter((s) => s.projectId === proj.id && s.status === 'Completed').length;
            const spent = state.expenses
              .filter((e) => e.projectId === proj.id)
              .reduce((sum, e) => sum + Number(e.amount || 0), 0);

            return (
              <div
                key={proj.id}
                className="card card-hover"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: isCurrent ? 'var(--border-accent)' : undefined,
                }}
              >
                <div style={{ position: 'relative', height: 150, background: '#121217', borderBottom: '1px solid var(--border-subtle)' }}>
                  {proj.poster ? (
                    <img
                      src={proj.poster}
                      alt={proj.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        padding: 20,
                        background: 'linear-gradient(135deg, #1b1712 0%, #0d0d11 100%)',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-amber)', letterSpacing: '0.15em' }}>
                        FRAMEFORGE SLATE
                      </span>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                        {proj.title}
                      </span>
                    </div>
                  )}
                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
                    {isCurrent && <Badge variant="badge-amber">Active Workspace</Badge>}
                    <Badge status={proj.status} />
                  </div>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600 }}>{proj.title}</h3>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {proj.genre} • Dir. {proj.director || 'TBD'} • Prod. {proj.producer || 'TBD'}
                      </span>
                    </div>
                  </div>

                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {proj.synopsis || proj.description || 'No synopsis added yet.'}
                  </p>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      padding: '10px 0',
                      borderTop: '1px solid var(--border-subtle)',
                      borderBottom: '1px solid var(--border-subtle)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                    }}
                  >
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>SCENES</div>
                      <div style={{ fontWeight: 600, marginTop: 2 }}>{scDone}/{scCount}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>BUDGET</div>
                      <div style={{ fontWeight: 600, marginTop: 2 }}>${Number(proj.estimatedBudget || 0).toLocaleString()}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>SPENT</div>
                      <div style={{ fontWeight: 600, marginTop: 2, color: spent > proj.estimatedBudget ? 'var(--status-danger)' : 'var(--accent-amber)' }}>
                        ${spent.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>STATUS:</label>
                    <select
                      className="select"
                      style={{ padding: '4px 8px', fontSize: 12, flex: 1 }}
                      value={proj.status}
                      onChange={(e) => updateProject(proj.id, { status: e.target.value })}
                    >
                      {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => openWorkspace(proj.id)}
                    >
                      <FolderOpen size={14} /> Open Workspace
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      title="Export project JSON"
                      onClick={() => {
                        exportProjectAsJSON(proj, state);
                        notify(`Exported "${proj.title}" JSON.`, 'success');
                      }}
                    >
                      <Download size={15} />
                    </button>
                    <button type="button" className="btn-icon" title="Edit project" onClick={() => openEdit(proj)}>
                      <Edit3 size={15} />
                    </button>
                    <button type="button" className="btn-icon" title="Delete project" onClick={() => setDeleteTarget(proj)}>
                      <Trash2 size={15} color="#df5a55" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Film Project' : 'Create New Film Project'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Project Title *</label>
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Enter production title" />
          </div>
          <div className="form-field">
            <label className="form-label">Genre</label>
            <select className="select" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
              {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Production Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Director</label>
            <input className="input" value={form.director} onChange={(e) => setForm({ ...form, director: e.target.value })} placeholder="Director name" />
          </div>
          <div className="form-field">
            <label className="form-label">Producer</label>
            <input className="input" value={form.producer} onChange={(e) => setForm({ ...form, producer: e.target.value })} placeholder="Producer name" />
          </div>
          <div className="form-field">
            <label className="form-label">Start Date</label>
            <input className="input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">Target Completion Date</label>
            <input className="input" type="date" value={form.targetCompletionDate} onChange={(e) => setForm({ ...form, targetCompletionDate: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">Estimated Budget ($)</label>
            <input className="input" type="number" min="0" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">Poster / Cover Image</label>
            <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
              <Upload size={14} /> Upload Image
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePosterUpload} />
            </label>
          </div>
          <div className="form-field full">
            <label className="form-label">Synopsis</label>
            <textarea className="textarea" value={form.synopsis} onChange={(e) => setForm({ ...form, synopsis: e.target.value })} placeholder="One-paragraph story synopsis..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Production Notes / Technical Description</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Camera format, aspect ratio, shooting schedule overview..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Create Project'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteProject(deleteTarget.id)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="Deleting this project will also remove all scenes, storyboards, shots, cast & crew entries, calendar events, expenses, call sheets, and assets linked to it."
        confirmLabel="Delete Project"
      />
    </div>
  );
}
