import React, { useRef, useState } from 'react';
import {
  Menu,
  Search,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Database,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { NAV_GROUPS } from './Sidebar';
import { exportFullBackupJSON, exportProjectAsJSON } from '../../utils/exporters';
import Modal from '../ui/Modal';
import ConfirmDialog from '../ui/ConfirmDialog';

export default function Topbar({ onOpenMobile }) {
  const {
    state,
    activePage,
    activeProject,
    setSearchOpen,
    restoreFromBackup,
    resetToSampleData,
    clearAllData,
    notify,
  } = useStudio();

  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef(null);

  const pageTitle =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activePage)?.label || 'FRAMEFORGE';

  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const ok = restoreFromBackup(parsed);
        if (ok) setDataModalOpen(false);
      } catch {
        notify('Could not parse JSON backup file.', 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <div className="topbar-title-group">
            <h1 className="topbar-module-name">{pageTitle}</h1>
            {activeProject && (
              <>
                <span className="topbar-divider">/</span>
                <span className="topbar-project-badge" title={activeProject.title}>
                  {activeProject.title}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="search-trigger"
            onClick={() => setSearchOpen(true)}
            title="Global Studio Search (Ctrl+K)"
          >
            <Search size={15} />
            <span>Search studio...</span>
            <kbd className="search-kbd">Ctrl K</kbd>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setDataModalOpen(true)}
            title="Export, Backup, Restore & Data Controls"
          >
            <Database size={14} />
            <span>Data &amp; Backup</span>
          </button>
        </div>
      </header>

      <Modal
        isOpen={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        title="Studio Data, Export & Backup"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Export Project &amp; Full Backup</div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Download a JSON snapshot of the active production or back up all studio data locally.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {activeProject && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    exportProjectAsJSON(activeProject, state);
                    notify(`Exported "${activeProject.title}" as JSON.`, 'success');
                  }}
                >
                  <Download size={14} /> Export Active Project (JSON)
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  exportFullBackupJSON(state);
                  notify('Full studio backup exported.', 'success');
                }}
              >
                <Download size={14} /> Full Studio Backup (JSON)
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Restore From Backup</div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Load a previously exported FRAMEFORGE full backup JSON file.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleRestoreFile}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Import Backup JSON
            </button>
          </div>

          <div className="card" style={{ padding: 14, borderColor: 'rgba(223, 90, 85, 0.3)' }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Reset or Clear Studio Storage</div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Restore the default sample productions or wipe all records from browser LocalStorage.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw size={14} /> Restore Sample Production
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2 size={14} /> Clear All Data
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetToSampleData();
          setDataModalOpen(false);
        }}
        title="Restore Sample Data?"
        message="This will replace your current studio records with the default FRAMEFORGE sample productions (Nocturne in Amber and Salt & Static). Export a backup first if you want to keep your changes."
        confirmLabel="Restore Sample Data"
        danger={false}
      />

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllData();
          setDataModalOpen(false);
        }}
        title="Clear All Studio Data?"
        message="This permanently removes all projects, scenes, storyboards, shots, cast & crew, calendar events, expenses, call sheets, and assets from LocalStorage. This cannot be undone."
        confirmLabel="Clear Everything"
        danger={true}
      />
    </>
  );
}
