import React from 'react';
import {
  Clapperboard,
  LayoutDashboard,
  Film,
  FileText,
  PenTool,
  Camera,
  Users,
  Calendar,
  DollarSign,
  ClipboardList,
  FolderOpen,
  X,
  HardDrive,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Production Dashboard', icon: LayoutDashboard },
      { id: 'projects', label: 'Projects Studio', icon: Film, countKey: 'projects' },
    ],
  },
  {
    label: 'Creative & Pre-Prod',
    items: [
      { id: 'script', label: 'Script Breakdown', icon: FileText, countKey: 'scenes' },
      { id: 'storyboard', label: 'Storyboard Studio', icon: PenTool, countKey: 'frames' },
      { id: 'shots', label: 'Shot Planner', icon: Camera, countKey: 'shots' },
    ],
  },
  {
    label: 'Production Logistics',
    items: [
      { id: 'crew', label: 'Cast & Crew', icon: Users, countKey: 'crew' },
      { id: 'calendar', label: 'Production Calendar', icon: Calendar, countKey: 'events' },
      { id: 'callsheets', label: 'Call Sheet Generator', icon: ClipboardList, countKey: 'callSheets' },
    ],
  },
  {
    label: 'Finance & Assets',
    items: [
      { id: 'budget', label: 'Budget & Expenses', icon: DollarSign, countKey: 'expenses' },
      { id: 'assets', label: 'Asset Library', icon: FolderOpen, countKey: 'assets' },
    ],
  },
];

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const {
    state,
    activePage,
    setActivePage,
    activeProjectId,
    setActiveProjectId,
    projectScenes,
    projectFrames,
    projectShots,
    projectCrew,
    projectEvents,
    projectExpenses,
    projectCallSheets,
    projectAssets,
    storageStats,
  } = useStudio();

  const counts = {
    projects: state.projects.length,
    scenes: projectScenes.length,
    frames: projectFrames.length,
    shots: projectShots.length,
    crew: projectCrew.length,
    events: projectEvents.length,
    expenses: projectExpenses.length,
    callSheets: projectCallSheets.length,
    assets: projectAssets.length,
  };

  const handleNav = (id) => {
    setActivePage(id);
    onCloseMobile();
  };

  return (
    <>
      <div className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`} onClick={onCloseMobile} />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Studio Navigation">
        <div className="sidebar-brand">
          <div className="brand-lockup">
            <div className="brand-mark">
              <Clapperboard size={17} strokeWidth={2.2} />
            </div>
            <div>
              <span className="brand-title">FRAMEFORGE</span>
              <span className="brand-sub">Studio Suite v1.0</span>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            style={{ border: 'none' }}
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-project-picker">
          <label htmlFor="active-project-select" className="sidebar-section-label">
            Active Production
          </label>
          <select
            id="active-project-select"
            className="project-select"
            value={activeProjectId || ''}
            onChange={(e) => setActiveProjectId(e.target.value)}
            disabled={state.projects.length === 0}
          >
            {state.projects.length === 0 ? (
              <option value="">No productions yet</option>
            ) : (
              state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-nav={item.id}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNav(item.id)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                    {item.countKey && <span className="nav-count">{counts[item.countKey]}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)' }}>
              <HardDrive size={12} /> Local Storage
            </span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {storageStats.usedKB} KB / {storageStats.limitMB} MB
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${storageStats.pct > 80 ? 'danger' : ''}`}
              style={{ width: `${Math.max(3, storageStats.pct)}%` }}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
