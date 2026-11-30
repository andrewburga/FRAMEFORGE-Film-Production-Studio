import React, { useMemo, useState } from 'react';
import {
  Film,
  CheckCircle2,
  Clock,
  Calendar,
  DollarSign,
  Users,
  Plus,
  ArrowRight,
  AlertTriangle,
  Activity,
  Clapperboard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from 'recharts';
import { useStudio } from '../context/StudioContext';
import { BUDGET_CATEGORIES, CHART_COLORS, GENRES, PROJECT_STATUSES } from '../data/constants';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';

const TOOLTIP_STYLE = {
  backgroundColor: '#16161c',
  border: '1px solid #2e2e3b',
  borderRadius: '8px',
  color: '#f2efe9',
  fontSize: '12px',
};

export default function Dashboard() {
  const {
    state,
    activeProject,
    projectScenes,
    projectShots,
    projectCrew,
    projectEvents,
    projectExpenses,
    projectAllocations,
    projectActivities,
    setActivePage,
    addProject,
  } = useStudio();

  const [quickOpen, setQuickOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    genre: GENRES[0],
    director: '',
    producer: '',
    status: 'Development',
    estimatedBudget: '150000',
    startDate: new Date().toISOString().slice(0, 10),
    targetCompletionDate: '',
    synopsis: '',
    description: '',
  });

  const activeProductionsCount = useMemo(
    () => state.projects.filter((p) => p.status !== 'Completed' && p.status !== 'On Hold').length,
    [state.projects]
  );

  const completedScenes = useMemo(
    () => projectScenes.filter((s) => s.status === 'Completed').length,
    [projectScenes]
  );
  const pendingScenes = projectScenes.length - completedScenes;
  const scenePct = projectScenes.length ? Math.round((completedScenes / projectScenes.length) * 100) : 0;

  const totalBudget = Number(activeProject?.estimatedBudget || 0);
  const actualSpend = useMemo(
    () => projectExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [projectExpenses]
  );
  const budgetPct = totalBudget > 0 ? Math.round((actualSpend / totalBudget) * 100) : 0;

  const availableCrew = useMemo(
    () => projectCrew.filter((c) => c.availability === 'Available' || c.availability === 'On Set').length,
    [projectCrew]
  );

  const upcomingShoots = useMemo(() => {
    return [...projectEvents]
      .filter((e) => e.type === 'shooting')
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [projectEvents]);

  // Chart 1: Budget Allocation vs Actual (top active categories)
  const budgetChartData = useMemo(() => {
    return BUDGET_CATEGORIES.map((cat) => {
      const estimated = Number(projectAllocations[cat] || 0);
      const actual = projectExpenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      return {
        category: cat.length > 14 ? `${cat.slice(0, 13)}…` : cat,
        fullCategory: cat,
        Estimated: estimated,
        Actual: actual,
      };
    }).filter((d) => d.Estimated > 0 || d.Actual > 0);
  }, [projectAllocations, projectExpenses]);

  // Chart 2: Scene Completion Breakdown
  const sceneStatusData = useMemo(() => {
    const map = {};
    projectScenes.forEach((s) => {
      map[s.status] = (map[s.status] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [projectScenes]);

  // Chart 3: Shot Progress Breakdown
  const shotProgressData = useMemo(() => {
    const statuses = ['Planned', 'Ready', 'Shot', 'Approved', 'Needs Pickup'];
    return statuses.map((st) => ({
      status: st,
      Shots: projectShots.filter((s) => s.status === st).length,
    }));
  }, [projectShots]);

  const handleQuickCreate = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addProject({
      ...form,
      estimatedBudget: Number(form.estimatedBudget || 0),
      poster: '',
    });
    setQuickOpen(false);
    setForm({
      title: '',
      genre: GENRES[0],
      director: '',
      producer: '',
      status: 'Development',
      estimatedBudget: '150000',
      startDate: new Date().toISOString().slice(0, 10),
      targetCompletionDate: '',
      synopsis: '',
      description: '',
    });
  };

  if (!activeProject) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h2 className="page-title">Production Dashboard</h2>
            <p className="page-subtitle">Studio-wide telemetry and active production overview</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setQuickOpen(true)}>
            <Plus size={16} /> New Production
          </button>
        </div>
        <EmptyState
          icon={Clapperboard}
          title="No Active Production Selected"
          description="Create your first film production to unlock script breakdowns, storyboards, shot lists, scheduling, call sheets, and budget tracking."
          actionLabel="Create Production"
          onAction={() => setQuickOpen(true)}
        />
        <Modal
          isOpen={quickOpen}
          onClose={() => setQuickOpen(false)}
          title="Create New Film Production"
        >
          <form onSubmit={handleQuickCreate} className="form-grid">
            <div className="form-field full">
              <label className="form-label">Project Title *</label>
              <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Midnight Telemetry" />
            </div>
            <div className="form-field">
              <label className="form-label">Genre</label>
              <select className="select" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
                {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Estimated Budget ($)</label>
              <input className="input" type="number" min="0" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Director</label>
              <input className="input" value={form.director} onChange={(e) => setForm({ ...form, director: e.target.value })} placeholder="Director name" />
            </div>
            <div className="form-field">
              <label className="form-label">Producer</label>
              <input className="input" value={form.producer} onChange={(e) => setForm({ ...form, producer: e.target.value })} placeholder="Producer name" />
            </div>
            <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setQuickOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Create Production</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="page-title">{activeProject.title}</h2>
            <Badge status={activeProject.status} />
            <span className="badge badge-neutral">{activeProject.genre}</span>
          </div>
          <p className="page-subtitle">
            Dir. {activeProject.director || 'TBD'} • Prod. {activeProject.producer || 'TBD'} • Target Wrap: {activeProject.targetCompletionDate || 'TBD'}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setActivePage('callsheets')}>
            Generate Call Sheet
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setQuickOpen(true)}>
            <Plus size={15} /> New Production
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Productions</span>
            <div className="kpi-icon"><Film size={15} /></div>
          </div>
          <div className="kpi-value">{activeProductionsCount}</div>
          <div className="kpi-meta">{state.projects.length} total in studio slate</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Scene Progress</span>
            <div className="kpi-icon"><CheckCircle2 size={15} /></div>
          </div>
          <div className="kpi-value">{completedScenes} / {projectScenes.length}</div>
          <div className="progress-track">
            <div className="progress-fill success" style={{ width: `${scenePct}%` }} />
          </div>
          <div className="kpi-meta">{pendingScenes} pending • {scenePct}% complete</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Production Budget</span>
            <div className="kpi-icon"><DollarSign size={15} /></div>
          </div>
          <div className="kpi-value">${actualSpend.toLocaleString()}</div>
          <div className="progress-track">
            <div className={`progress-fill ${actualSpend > totalBudget ? 'danger' : ''}`} style={{ width: `${Math.min(100, budgetPct)}%` }} />
          </div>
          <div className="kpi-meta">
            of ${totalBudget.toLocaleString()} ({budgetPct}%)
            {actualSpend > totalBudget && <AlertTriangle size={13} color="#df5a55" />}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Upcoming Shoot Days</span>
            <div className="kpi-icon"><Calendar size={15} /></div>
          </div>
          <div className="kpi-value">{upcomingShoots.length}</div>
          <div className="kpi-meta">
            {upcomingShoots[0] ? `Next: ${upcomingShoots[0].date}` : 'No shooting days scheduled'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Cast &amp; Crew Active</span>
            <div className="kpi-icon"><Users size={15} /></div>
          </div>
          <div className="kpi-value">{availableCrew} / {projectCrew.length}</div>
          <div className="kpi-meta">Available or currently on set</div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Budget Allocation vs. Expenditure</h3>
              <span className="card-subtitle">Estimated budget compared with logged spend</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('budget')}>
              Manage <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={budgetChartData} margin={{ top: 6, right: 12, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24242e" />
                <XAxis dataKey="category" stroke="#6e6a63" fontSize={11} angle={-20} textAnchor="end" interval={0} height={54} />
                <YAxis stroke="#6e6a63" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => `$${Number(v).toLocaleString()}`} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Estimated" fill="#3b3b4c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#e59a3c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Scene Completion Statistics</h3>
              <span className="card-subtitle">Status distribution across {projectScenes.length} breakdown scenes</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('script')}>
              Breakdown <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            {sceneStatusData.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={sceneStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {sceneStatusData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 90 }}>No scenes logged yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 + Schedule + Activity */}
      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Shot Pipeline Progress</h3>
              <span className="card-subtitle">{projectShots.length} planned camera setups</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('shots')}>
              Shots <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={shotProgressData} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24242e" />
                <XAxis dataKey="status" stroke="#6e6a63" fontSize={11} />
                <YAxis stroke="#6e6a63" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="Shots" fill="#5b9bd5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Upcoming Shooting Schedule</h3>
              <span className="card-subtitle">Next principal photography call days</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('calendar')}>
              Calendar <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcomingShoots.slice(0, 4).map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-charcoal)',
                  border: '1px solid var(--border-subtle)',
                  borderLeft: '3px solid var(--accent-amber)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{ev.title}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-amber)' }}>
                    {ev.date}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={12} /> {ev.startTime}–{ev.endTime} • {ev.location}
                </div>
              </div>
            ))}
            {upcomingShoots.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No shooting days scheduled yet.</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Activity size={15} color="var(--accent-amber)" /> Recent Production Activity
              </h3>
              <span className="card-subtitle">Live studio audit trail</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projectActivities.slice(0, 5).map((act) => (
              <div
                key={act.id}
                style={{
                  paddingBottom: 9,
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ color: 'var(--text-primary)' }}>{act.message}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  <span>{act.module}</span>
                  <span>{new Date(act.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {projectActivities.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No recent activity logged.</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Create Production Modal */}
      <Modal
        isOpen={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Quick-Create Film Production"
      >
        <form onSubmit={handleQuickCreate} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Project Title *</label>
            <input
              className="input"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Glass Harbor"
            />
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
            <label className="form-label">Estimated Budget ($)</label>
            <input className="input" type="number" min="0" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label">Target Completion Date</label>
            <input className="input" type="date" value={form.targetCompletionDate} onChange={(e) => setForm({ ...form, targetCompletionDate: e.target.value })} />
          </div>
          <div className="form-field full">
            <label className="form-label">Logline / Synopsis</label>
            <textarea className="textarea" value={form.synopsis} onChange={(e) => setForm({ ...form, synopsis: e.target.value })} placeholder="Brief dramatic premise..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setQuickOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create &amp; Open Workspace</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
