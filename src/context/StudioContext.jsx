import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { createSampleData } from '../data/sampleData';
import { BUDGET_CATEGORIES } from '../data/constants';
import {
  loadStudioState,
  saveStudioState,
  clearStudioState,
  getStorageStats,
  validateBackupPayload,
} from '../utils/storage';

const StudioContext = createContext(null);

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function StudioProvider({ children }) {
  const [state, setState] = useState(() => loadStudioState(createSampleData));
  const [activePage, setActivePage] = useState('dashboard');
  const [toasts, setToasts] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const notify = useCallback((message, type = 'info') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const res = saveStudioState(state);
    if (!res.ok) {
      notify('LocalStorage quota nearly full. Consider removing large images or exporting a backup.', 'danger');
    }
  }, [state, notify]);

  const logActivity = (prev, projectId, message, module) => {
    const entry = {
      id: uid('act'),
      projectId,
      message,
      module,
      timestamp: new Date().toISOString(),
    };
    return [entry, ...(prev.activities || [])].slice(0, 60);
  };

  // Active project resolution
  const activeProject = useMemo(() => {
    return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0] || null;
  }, [state.projects, state.activeProjectId]);

  const activeProjectId = activeProject?.id || null;

  // Scoped collections for the active project
  const projectScenes = useMemo(
    () => state.scenes.filter((s) => s.projectId === activeProjectId),
    [state.scenes, activeProjectId]
  );
  const projectBoards = useMemo(
    () => state.storyboardBoards.filter((b) => b.projectId === activeProjectId),
    [state.storyboardBoards, activeProjectId]
  );
  const projectFrames = useMemo(
    () => state.storyboardFrames.filter((f) => f.projectId === activeProjectId),
    [state.storyboardFrames, activeProjectId]
  );
  const projectShots = useMemo(
    () => state.shots.filter((s) => s.projectId === activeProjectId),
    [state.shots, activeProjectId]
  );
  const projectCrew = useMemo(
    () => state.crew.filter((c) => c.projectId === activeProjectId),
    [state.crew, activeProjectId]
  );
  const projectEvents = useMemo(
    () => state.calendarEvents.filter((e) => e.projectId === activeProjectId),
    [state.calendarEvents, activeProjectId]
  );
  const projectExpenses = useMemo(
    () => state.expenses.filter((e) => e.projectId === activeProjectId),
    [state.expenses, activeProjectId]
  );
  const projectCallSheets = useMemo(
    () => state.callSheets.filter((c) => c.projectId === activeProjectId),
    [state.callSheets, activeProjectId]
  );
  const projectAssets = useMemo(
    () => state.assets.filter((a) => a.projectId === activeProjectId),
    [state.assets, activeProjectId]
  );
  const projectActivities = useMemo(
    () => (state.activities || []).filter((a) => !activeProjectId || a.projectId === activeProjectId),
    [state.activities, activeProjectId]
  );
  const projectAllocations = useMemo(() => {
    const existing = (state.budgetAllocations && state.budgetAllocations[activeProjectId]) || {};
    const result = {};
    BUDGET_CATEGORIES.forEach((cat) => {
      result[cat] = Number(existing[cat] || 0);
    });
    return result;
  }, [state.budgetAllocations, activeProjectId]);

  const storageStats = useMemo(() => getStorageStats(state), [state]);

  // --- PROJECT CRUD ---
  const setActiveProjectId = useCallback((id) => {
    setState((prev) => ({ ...prev, activeProjectId: id }));
  }, []);

  const addProject = useCallback(
    (data) => {
      const id = uid('proj');
      const est = Number(data.estimatedBudget || 0);
      const defaultAlloc = {};
      BUDGET_CATEGORIES.forEach((cat, idx) => {
        const weights = [0.2, 0.26, 0.14, 0.1, 0.05, 0.06, 0.04, 0.06, 0.06, 0.03];
        defaultAlloc[cat] = Math.round(est * (weights[idx] || 0.05));
      });
      const newProj = {
        ...data,
        id,
        estimatedBudget: est,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        activeProjectId: id,
        projects: [newProj, ...prev.projects],
        budgetAllocations: { ...prev.budgetAllocations, [id]: defaultAlloc },
        activities: logActivity(prev, id, `Created production "${newProj.title}"`, 'Projects'),
      }));
      notify(`Production "${newProj.title}" created.`, 'success');
      return newProj;
    },
    [notify]
  );

  const updateProject = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === id ? { ...p, ...patch, estimatedBudget: Number(patch.estimatedBudget ?? p.estimatedBudget) } : p
        ),
        activities: logActivity(prev, id, `Updated production "${patch.title || 'project'}"`, 'Projects'),
      }));
      notify('Project updated.', 'success');
    },
    [notify]
  );

  const deleteProject = useCallback(
    (id) => {
      setState((prev) => {
        const remaining = prev.projects.filter((p) => p.id !== id);
        const nextActive = prev.activeProjectId === id ? remaining[0]?.id || null : prev.activeProjectId;
        const nextAlloc = { ...prev.budgetAllocations };
        delete nextAlloc[id];
        return {
          ...prev,
          activeProjectId: nextActive,
          projects: remaining,
          scenes: prev.scenes.filter((s) => s.projectId !== id),
          storyboardBoards: prev.storyboardBoards.filter((b) => b.projectId !== id),
          storyboardFrames: prev.storyboardFrames.filter((f) => f.projectId !== id),
          shots: prev.shots.filter((s) => s.projectId !== id),
          crew: prev.crew.filter((c) => c.projectId !== id),
          calendarEvents: prev.calendarEvents.filter((e) => e.projectId !== id),
          expenses: prev.expenses.filter((e) => e.projectId !== id),
          callSheets: prev.callSheets.filter((c) => c.projectId !== id),
          assets: prev.assets.filter((a) => a.projectId !== id),
          activities: (prev.activities || []).filter((a) => a.projectId !== id),
          budgetAllocations: nextAlloc,
        };
      });
      notify('Project and linked records deleted.', 'info');
    },
    [notify]
  );

  // --- SCENE CRUD ---
  const addScene = useCallback(
    (data) => {
      const id = uid('sc');
      const pid = data.projectId || activeProjectId;
      const newScene = { ...data, id, projectId: pid };
      setState((prev) => ({
        ...prev,
        scenes: [...prev.scenes, newScene],
        activities: logActivity(prev, pid, `Added Scene ${newScene.sceneNumber}: "${newScene.title}"`, 'Script Breakdown'),
      }));
      notify(`Scene ${newScene.sceneNumber} added.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateScene = useCallback(
    (id, patch) => {
      setState((prev) => {
        const target = prev.scenes.find((s) => s.id === id);
        return {
          ...prev,
          scenes: prev.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
          activities: target
            ? logActivity(prev, target.projectId, `Updated Scene ${patch.sceneNumber || target.sceneNumber}`, 'Script Breakdown')
            : prev.activities,
        };
      });
      notify('Scene updated.', 'success');
    },
    [notify]
  );

  const deleteScene = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        scenes: prev.scenes.filter((s) => s.id !== id),
        shots: prev.shots.map((sh) => (sh.sceneId === id ? { ...sh, sceneId: '' } : sh)),
        storyboardFrames: prev.storyboardFrames.map((f) => (f.sceneId === id ? { ...f, sceneId: '' } : f)),
        crew: prev.crew.map((c) => ({ ...c, assignedScenes: (c.assignedScenes || []).filter((sid) => sid !== id) })),
        calendarEvents: prev.calendarEvents.map((e) => ({ ...e, sceneIds: (e.sceneIds || []).filter((sid) => sid !== id) })),
        callSheets: prev.callSheets.map((cs) => ({ ...cs, sceneIds: (cs.sceneIds || []).filter((sid) => sid !== id) })),
      }));
      notify('Scene deleted.', 'info');
    },
    [notify]
  );

  // --- STORYBOARD BOARDS & FRAMES ---
  const addBoard = useCallback(
    (data) => {
      const id = uid('sb');
      const pid = data.projectId || activeProjectId;
      const board = { ...data, id, projectId: pid, createdAt: new Date().toISOString().slice(0, 10) };
      setState((prev) => ({
        ...prev,
        storyboardBoards: [...prev.storyboardBoards, board],
        activities: logActivity(prev, pid, `Created storyboard "${board.title}"`, 'Storyboard'),
      }));
      notify(`Storyboard "${board.title}" created.`, 'success');
      return board;
    },
    [activeProjectId, notify]
  );

  const deleteBoard = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        storyboardBoards: prev.storyboardBoards.filter((b) => b.id !== id),
        storyboardFrames: prev.storyboardFrames.filter((f) => f.boardId !== id),
      }));
      notify('Storyboard deleted.', 'info');
    },
    [notify]
  );

  const addFrame = useCallback(
    (data) => {
      const id = uid('sbf');
      const pid = data.projectId || activeProjectId;
      setState((prev) => {
        const siblings = prev.storyboardFrames.filter((f) => f.boardId === data.boardId);
        const frame = { ...data, id, projectId: pid, order: siblings.length + 1 };
        return {
          ...prev,
          storyboardFrames: [...prev.storyboardFrames, frame],
          activities: logActivity(prev, pid, `Added storyboard frame "${frame.title}"`, 'Storyboard'),
        };
      });
      notify('Storyboard frame added.', 'success');
      return id;
    },
    [activeProjectId, notify]
  );

  const updateFrame = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      storyboardFrames: prev.storyboardFrames.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  }, []);

  const deleteFrame = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        storyboardFrames: prev.storyboardFrames.filter((f) => f.id !== id),
      }));
      notify('Frame removed.', 'info');
    },
    [notify]
  );

  const reorderFrame = useCallback((boardId, frameId, direction) => {
    setState((prev) => {
      const boardFrames = prev.storyboardFrames
        .filter((f) => f.boardId === boardId)
        .sort((a, b) => a.order - b.order);
      const idx = boardFrames.findIndex((f) => f.id === frameId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= boardFrames.length) return prev;
      const reordered = [...boardFrames];
      [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
      const orderMap = {};
      reordered.forEach((f, i) => {
        orderMap[f.id] = i + 1;
      });
      return {
        ...prev,
        storyboardFrames: prev.storyboardFrames.map((f) =>
          orderMap[f.id] !== undefined ? { ...f, order: orderMap[f.id] } : f
        ),
      };
    });
  }, []);

  // --- SHOTS CRUD ---
  const addShot = useCallback(
    (data) => {
      const id = uid('sh');
      const pid = data.projectId || activeProjectId;
      const shot = { ...data, id, projectId: pid };
      setState((prev) => ({
        ...prev,
        shots: [...prev.shots, shot],
        activities: logActivity(prev, pid, `Added Shot ${shot.shotNumber} (${shot.shotType})`, 'Shot Planner'),
      }));
      notify(`Shot ${shot.shotNumber} added.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateShot = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        shots: prev.shots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      notify('Shot updated.', 'success');
    },
    [notify]
  );

  const deleteShot = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        shots: prev.shots.filter((s) => s.id !== id),
      }));
      notify('Shot deleted.', 'info');
    },
    [notify]
  );

  const reorderShot = useCallback((shotId, direction) => {
    setState((prev) => {
      const target = prev.shots.find((s) => s.id === shotId);
      if (!target) return prev;
      const scoped = prev.shots.filter((s) => s.projectId === target.projectId);
      const others = prev.shots.filter((s) => s.projectId !== target.projectId);
      const idx = scoped.findIndex((s) => s.id === shotId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= scoped.length) return prev;
      const next = [...scoped];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return { ...prev, shots: [...others, ...next] };
    });
  }, []);

  // --- CAST & CREW CRUD ---
  const addCrewMember = useCallback(
    (data) => {
      const id = uid('cr');
      const pid = data.projectId || activeProjectId;
      const member = { ...data, id, projectId: pid };
      setState((prev) => ({
        ...prev,
        crew: [...prev.crew, member],
        activities: logActivity(prev, pid, `Added ${member.name} (${member.role}) to Cast & Crew`, 'Cast & Crew'),
      }));
      notify(`${member.name} added to directory.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateCrewMember = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        crew: prev.crew.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      notify('Member updated.', 'success');
    },
    [notify]
  );

  const deleteCrewMember = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        crew: prev.crew.filter((c) => c.id !== id),
        callSheets: prev.callSheets.map((cs) => ({
          ...cs,
          castIds: (cs.castIds || []).filter((cid) => cid !== id),
          crewIds: (cs.crewIds || []).filter((cid) => cid !== id),
        })),
      }));
      notify('Member removed.', 'info');
    },
    [notify]
  );

  // --- CALENDAR CRUD ---
  const addEvent = useCallback(
    (data) => {
      const id = uid('ev');
      const pid = data.projectId || activeProjectId;
      const ev = { ...data, id, projectId: pid };
      setState((prev) => ({
        ...prev,
        calendarEvents: [...prev.calendarEvents, ev],
        activities: logActivity(prev, pid, `Scheduled "${ev.title}" on ${ev.date}`, 'Calendar'),
      }));
      notify(`Event "${ev.title}" scheduled.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateEvent = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      notify('Calendar event updated.', 'success');
    },
    [notify]
  );

  const deleteEvent = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
      }));
      notify('Event deleted.', 'info');
    },
    [notify]
  );

  // --- BUDGET & EXPENSES CRUD ---
  const updateBudgetAllocation = useCallback(
    (projectId, category, amount) => {
      setState((prev) => {
        const nextProjAlloc = {
          ...(prev.budgetAllocations[projectId] || {}),
          [category]: Math.max(0, Number(amount || 0)),
        };
        const sumEst = Object.values(nextProjAlloc).reduce((a, b) => a + Number(b || 0), 0);
        return {
          ...prev,
          budgetAllocations: { ...prev.budgetAllocations, [projectId]: nextProjAlloc },
          projects: prev.projects.map((p) => (p.id === projectId ? { ...p, estimatedBudget: sumEst } : p)),
        };
      });
    },
    []
  );

  const addExpense = useCallback(
    (data) => {
      const id = uid('exp');
      const pid = data.projectId || activeProjectId;
      const exp = { ...data, id, projectId: pid, amount: Number(data.amount || 0) };
      setState((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses],
        activities: logActivity(
          prev,
          pid,
          `Logged $${exp.amount.toLocaleString()} expense in ${exp.category}`,
          'Budget'
        ),
      }));
      notify(`Expense ($${exp.amount.toLocaleString()}) recorded.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateExpense = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === id ? { ...e, ...patch, amount: Number(patch.amount ?? e.amount) } : e
        ),
      }));
      notify('Expense updated.', 'success');
    },
    [notify]
  );

  const deleteExpense = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      notify('Expense deleted.', 'info');
    },
    [notify]
  );

  // --- CALL SHEETS CRUD ---
  const addCallSheet = useCallback(
    (data) => {
      const id = uid('cs');
      const pid = data.projectId || activeProjectId;
      const cs = { ...data, id, projectId: pid };
      setState((prev) => ({
        ...prev,
        callSheets: [cs, ...prev.callSheets],
        activities: logActivity(prev, pid, `Created Call Sheet "${cs.title}" (${cs.shootingDate})`, 'Call Sheets'),
      }));
      notify(`Call Sheet "${cs.title}" created.`, 'success');
      return cs;
    },
    [activeProjectId, notify]
  );

  const updateCallSheet = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        callSheets: prev.callSheets.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      notify('Call sheet updated.', 'success');
    },
    [notify]
  );

  const deleteCallSheet = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        callSheets: prev.callSheets.filter((c) => c.id !== id),
      }));
      notify('Call sheet deleted.', 'info');
    },
    [notify]
  );

  // --- ASSETS CRUD ---
  const addAsset = useCallback(
    (data) => {
      const id = uid('ast');
      const pid = data.projectId || activeProjectId;
      const asset = { ...data, id, projectId: pid, createdAt: new Date().toISOString().slice(0, 10) };
      setState((prev) => ({
        ...prev,
        assets: [asset, ...prev.assets],
        activities: logActivity(prev, pid, `Added "${asset.name}" (${asset.category}) to Asset Library`, 'Assets'),
      }));
      notify(`Asset "${asset.name}" added.`, 'success');
    },
    [activeProjectId, notify]
  );

  const updateAsset = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
      notify('Asset updated.', 'success');
    },
    [notify]
  );

  const deleteAsset = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        assets: prev.assets.filter((a) => a.id !== id),
      }));
      notify('Asset removed.', 'info');
    },
    [notify]
  );

  // --- BACKUP / RESTORE / CLEAR ---
  const restoreFromBackup = useCallback(
    (payload) => {
      if (!validateBackupPayload(payload)) {
        notify('Invalid FRAMEFORGE backup file.', 'danger');
        return false;
      }
      setState(payload);
      notify('Studio backup restored successfully.', 'success');
      return true;
    },
    [notify]
  );

  const resetToSampleData = useCallback(() => {
    clearStudioState();
    setState(createSampleData());
    notify('Sample production data restored.', 'success');
  }, [notify]);

  const clearAllData = useCallback(() => {
    clearStudioState();
    setState({
      activeProjectId: null,
      projects: [],
      scenes: [],
      storyboardBoards: [],
      storyboardFrames: [],
      shots: [],
      crew: [],
      calendarEvents: [],
      budgetAllocations: {},
      expenses: [],
      callSheets: [],
      assets: [],
      activities: [],
    });
    notify('All studio data cleared.', 'info');
  }, [notify]);

  const value = {
    state,
    activePage,
    setActivePage,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    projectScenes,
    projectBoards,
    projectFrames,
    projectShots,
    projectCrew,
    projectEvents,
    projectExpenses,
    projectCallSheets,
    projectAssets,
    projectActivities,
    projectAllocations,
    storageStats,
    toasts,
    notify,
    dismissToast,
    searchOpen,
    setSearchOpen,
    addProject,
    updateProject,
    deleteProject,
    addScene,
    updateScene,
    deleteScene,
    addBoard,
    deleteBoard,
    addFrame,
    updateFrame,
    deleteFrame,
    reorderFrame,
    addShot,
    updateShot,
    deleteShot,
    reorderShot,
    addCrewMember,
    updateCrewMember,
    deleteCrewMember,
    addEvent,
    updateEvent,
    deleteEvent,
    updateBudgetAllocation,
    addExpense,
    updateExpense,
    deleteExpense,
    addCallSheet,
    updateCallSheet,
    deleteCallSheet,
    addAsset,
    updateAsset,
    deleteAsset,
    restoreFromBackup,
    resetToSampleData,
    clearAllData,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
