import React, { useState } from 'react';
import { StudioProvider, useStudio } from './context/StudioContext';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import ToastContainer from './components/ui/ToastContainer';
import GlobalSearchModal from './components/ui/GlobalSearchModal';

import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ScriptBreakdown from './pages/ScriptBreakdown';
import StoryboardStudio from './pages/StoryboardStudio';
import ShotPlanner from './pages/ShotPlanner';
import CastCrew from './pages/CastCrew';
import ProductionCalendar from './pages/ProductionCalendar';
import BudgetManager from './pages/BudgetManager';
import CallSheetGenerator from './pages/CallSheetGenerator';
import AssetLibrary from './pages/AssetLibrary';

function StudioRouter() {
  const { activePage } = useStudio();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'projects':
        return <Projects />;
      case 'script':
        return <ScriptBreakdown />;
      case 'storyboard':
        return <StoryboardStudio />;
      case 'shots':
        return <ShotPlanner />;
      case 'crew':
        return <CastCrew />;
      case 'calendar':
        return <ProductionCalendar />;
      case 'budget':
        return <BudgetManager />;
      case 'callsheets':
        return <CallSheetGenerator />;
      case 'assets':
        return <AssetLibrary />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="main-wrapper">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        <main className="page-content">{renderPage()}</main>
      </div>
      <GlobalSearchModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <StudioRouter />
    </StudioProvider>
  );
}
