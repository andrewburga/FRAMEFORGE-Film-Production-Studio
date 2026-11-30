import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Film, FileText, Camera, Users, Calendar, DollarSign, FolderOpen, ClipboardList } from 'lucide-react';
import Modal from './Modal';
import { useStudio } from '../../context/StudioContext';

export default function GlobalSearchModal() {
  const {
    searchOpen,
    setSearchOpen,
    state,
    setActivePage,
    setActiveProjectId,
  } = useStudio();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchOpen]);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items = [];

    state.projects.forEach((p) => {
      if (`${p.title} ${p.genre} ${p.director} ${p.synopsis}`.toLowerCase().includes(q)) {
        items.push({ id: p.id, title: p.title, sub: `${p.genre} • Dir. ${p.director}`, type: 'Project', page: 'projects', projectId: p.id, icon: Film });
      }
    });
    state.scenes.forEach((s) => {
      if (`${s.sceneNumber} ${s.title} ${s.location} ${(s.characters || []).join(' ')} ${s.description}`.toLowerCase().includes(q)) {
        items.push({ id: s.id, title: `Scene ${s.sceneNumber}: ${s.title}`, sub: `${s.intExt}. ${s.location} — ${s.dayNight}`, type: 'Scene', page: 'script', projectId: s.projectId, icon: FileText });
      }
    });
    state.shots.forEach((sh) => {
      if (`${sh.shotNumber} ${sh.shotType} ${sh.lensNotes} ${sh.description}`.toLowerCase().includes(q)) {
        items.push({ id: sh.id, title: `Shot ${sh.shotNumber} — ${sh.shotType}`, sub: `${sh.cameraMovement} • ${sh.lensNotes}`, type: 'Shot', page: 'shots', projectId: sh.projectId, icon: Camera });
      }
    });
    state.crew.forEach((c) => {
      if (`${c.name} ${c.role} ${c.category} ${c.contact}`.toLowerCase().includes(q)) {
        items.push({ id: c.id, title: c.name, sub: `${c.role} (${c.category})`, type: 'Cast & Crew', page: 'crew', projectId: c.projectId, icon: Users });
      }
    });
    state.calendarEvents.forEach((e) => {
      if (`${e.title} ${e.location} ${e.date} ${e.notes}`.toLowerCase().includes(q)) {
        items.push({ id: e.id, title: e.title, sub: `${e.date} • ${e.location}`, type: 'Calendar', page: 'calendar', projectId: e.projectId, icon: Calendar });
      }
    });
    state.expenses.forEach((e) => {
      if (`${e.description} ${e.category} ${e.vendor}`.toLowerCase().includes(q)) {
        items.push({ id: e.id, title: `${e.description} ($${Number(e.amount).toLocaleString()})`, sub: `${e.category} • ${e.vendor || 'Expense'}`, type: 'Budget', page: 'budget', projectId: e.projectId, icon: DollarSign });
      }
    });
    state.callSheets.forEach((cs) => {
      if (`${cs.title} ${cs.location} ${cs.shootingDate}`.toLowerCase().includes(q)) {
        items.push({ id: cs.id, title: cs.title, sub: `${cs.shootingDate} • ${cs.location}`, type: 'Call Sheet', page: 'callsheets', projectId: cs.projectId, icon: ClipboardList });
      }
    });
    state.assets.forEach((a) => {
      if (`${a.name} ${a.category} ${a.description}`.toLowerCase().includes(q)) {
        items.push({ id: a.id, title: a.name, sub: `${a.category} • ${a.status}`, type: 'Asset', page: 'assets', projectId: a.projectId, icon: FolderOpen });
      }
    });

    return items.slice(0, 18);
  }, [query, state]);

  const handleSelect = (item) => {
    if (item.projectId) setActiveProjectId(item.projectId);
    setActivePage(item.page);
    setSearchOpen(false);
  };

  return (
    <Modal isOpen={searchOpen} onClose={() => setSearchOpen(false)} title="Global Studio Search">
      <div className="search-input-wrap" style={{ marginBottom: 14 }}>
        <Search size={16} />
        <input
          ref={inputRef}
          type="text"
          className="input"
          placeholder="Search projects, scenes, shots, cast, crew, locations, expenses, assets..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {!query.trim() ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 12.5, textAlign: 'center', padding: '18px 0' }}>
          Type a keyword (e.g., "Watchtower", "Clara", "Anamorphic", "Subway", "Technocrane") to jump directly to any module.
        </p>
      ) : results.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '18px 0' }}>
          No matching production records found for "{query}".
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {results.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                onClick={() => handleSelect(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <Icon size={16} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-primary)' }}>{item.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.sub}
                  </div>
                </div>
                <span className="badge badge-neutral">{item.type}</span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
