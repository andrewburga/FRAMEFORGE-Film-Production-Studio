# FRAMEFORGE — Film Production & Studio Management Platform

**FRAMEFORGE** is a browser-based film production and studio management web application built with React 18 and Vite. It helps independent filmmakers, student crews, and creative studios organize an entire production from initial concept and scene breakdowns through storyboarding, shot planning, scheduling, budgeting, call sheets, and asset tracking—with zero paid APIs, external accounts, or backend setup required.

---

## Feature List

1. **Production Dashboard**
   - Live KPIs for active productions, scene completion, budget vs. actual expenditure, upcoming shoot days, and crew availability.
   - Interactive Recharts visualizations for budget allocation, scene completion statistics, and shot pipeline progress.
   - Upcoming shooting schedule feed, live studio activity log, and quick-create production modal.
   - Pre-loaded with two realistic sample productions (**Nocturne in Amber** and **Salt & Static**) so the workspace is immediately usable.
2. **Project Management Studio**
   - Multi-project slate with create, edit, delete (with confirmation), status switching, search/filtering, and cover/poster image upload.
   - One-click workspace switching that scopes all modules to the selected production.
3. **Script Breakdown Studio**
   - Manual scene-by-scene stripboard with scene numbers, titles, INT/EXT, DAY/NIGHT, locations, character linking to Cast & Crew, props, costumes, special requirements, and completion status.
   - Multi-criteria filters by location, character, scene type, status, and keyword search.
   - Pre-loaded with 12 detailed breakdown scenes for *Nocturne in Amber*.
4. **Storyboard Studio**
   - Multi-board visual workspace with frame sequencing (add, edit, reorder, delete) linked directly to breakdown scenes.
   - Interactive HTML5 `<canvas>` (16:9 widescreen) with Pencil, Eraser, Line, Rectangle, Ellipse, Motion Arrow, 7-color palette, brush sizes, Rule-of-Thirds grid overlay, Undo stack, Clear, Save, and **PNG frame export**.
5. **Shot Planning Studio**
   - Camera setup sheet supporting EWS, WS, MS, MCU, CU, ECU, OTS, and POV shot types plus Static, Pan, Tilt, Dolly, Tracking, Crane, and Handheld camera movements.
   - Scene linkage, camera position, lens notes, estimated duration, shooting status, filtering, and row reordering.
6. **Cast & Crew Management**
   - 10 department categories (Actors, Director, Assistant Director, Cinematographer, Camera Operators, Editors, Sound Designers, Production Assistants, Costume Designers, Other Crew).
   - Availability status toggles, contact details, notes, and scene assignments synced across modules.
7. **Production Calendar**
   - Monthly and Weekly views with color-coded categories (Shooting Day, Rehearsal, Meeting, Equipment Prep, Deadline).
   - Event creation/editing/deletion with scene linkage, locations, times, and chronological activity feed.
8. **Budget & Expense Manager**
   - 10 film production budget categories with inline editable allocations, line-item expense CRUD, automatic remaining budget calculation, Recharts visual breakdowns, and automatic budget overrun alerts.
   - One-click **CSV budget report export**.
9. **Call Sheet Generator**
   - Daily production call sheet builder with **Auto-Pull from Schedule** (automatically retrieves scheduled scenes and required cast/crew for the chosen date).
   - Clean print-ready layout with browser **Print / Save as PDF** and standalone printable **HTML export**.
10. **Production Asset Library**
    - Visual catalog across 6 categories (Props, Costumes, Locations, Reference Images, Equipment, Production Documents) with client-side image compression and a live LocalStorage quota meter.
11. **Global Studio Controls**
    - Responsive sidebar + mobile drawer, Global Search (`Ctrl+K` / `Cmd+K`), toast notifications, confirmation dialogs, full JSON backup/restore, sample data reset, and clear-all-data with confirmation.

---

## Technology Stack

- **React 18** (`react`, `react-dom`) — Functional components, hooks, Context API state management
- **Vite 5** (`vite`, `@vitejs/plugin-react`) — Fast local dev server and production bundler
- **Lucide React** (`lucide-react`) — Consistent studio iconography
- **Recharts** (`recharts`) — Interactive responsive production charts
- **Modern CSS** — Custom CSS variables, responsive grid/flexbox layouts, and `@media print` styling
- **HTML5 Canvas** — Native storyboard drawing & PNG export
- **Browser LocalStorage** — Zero-backend client-side persistence

---

## Installation & Running Locally

### Prerequisites
- **Node.js** v18 or higher (includes `npm`) on Windows, macOS, or Linux.

### Steps
1. Extract `FRAMEFORGE-Film-Production-Studio.zip` to a folder on your computer.
2. Open a terminal (PowerShell, Command Prompt, or macOS/Linux Terminal) inside the extracted `FRAMEFORGE` folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the local development server:
   ```bash
   npm run dev
   ```
5. Open the local URL shown in the terminal (typically `http://localhost:5173`) in your browser.

### Production Build
```bash
npm run build
npm run preview
```

---

## Project Structure

```text
FRAMEFORGE/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/
    │   ├── variables.css          # Dark cinematic palette, typography & layout tokens
    │   ├── global.css             # Core layout, components, canvas, calendar & responsive rules
    │   └── print.css              # Print-optimized call sheet styling
    ├── data/
    │   ├── constants.js           # Enums for shot types, movements, roles, budget & asset categories
    │   └── sampleData.js          # Pre-loaded sample productions (12+ scenes, cast, shots, budget)
    ├── utils/
    │   ├── storage.js             # Safe LocalStorage wrapper, storage meter, image compression
    │   └── exporters.js           # JSON project/backup, CSV budget, printable Call Sheet HTML
    ├── context/
    │   └── StudioContext.jsx      # Unified state store, CRUD operations & cross-module integrity
    ├── components/
    │   ├── layout/
    │   │   ├── Sidebar.jsx        # Responsive navigation, active project switcher & storage bar
    │   │   └── Topbar.jsx         # Global search trigger & Data/Backup/Restore controls
    │   └── ui/
    │       ├── Badge.jsx
    │       ├── ConfirmDialog.jsx
    │       ├── EmptyState.jsx
    │       ├── GlobalSearchModal.jsx
    │       ├── Modal.jsx
    │       └── ToastContainer.jsx
    └── pages/
        ├── Dashboard.jsx          # Module A
        ├── Projects.jsx           # Module B
        ├── ScriptBreakdown.jsx    # Module C
        ├── StoryboardStudio.jsx   # Module D
        ├── ShotPlanner.jsx        # Module E
        ├── CastCrew.jsx           # Module F
        ├── ProductionCalendar.jsx # Module G
        ├── BudgetManager.jsx      # Module H
        ├── CallSheetGenerator.jsx # Module I
        └── AssetLibrary.jsx       # Module J
```

---

## Data Persistence

- All projects, scenes, storyboards, shots, cast & crew, calendar events, budget allocations, expenses, call sheets, assets, and activity logs are automatically persisted under `localStorage["frameforge_studio_v1"]`.
- Uploaded project posters and asset images are automatically resized and JPEG-compressed on the client (`max 640px`, quality `0.72`) to preserve browser storage headroom.
- Use **Data & Backup** in the top bar to export a full JSON backup, restore a previous backup, reset to the sample productions, or permanently clear all local data.

---

## Export Functionality

- **Project JSON Export**: Export a single production with all linked modules from Projects Studio or Data & Backup.
- **Full Studio Backup / Restore (JSON)**: Complete studio snapshot with schema validation on restore.
- **Budget CSV Export**: Department summary + line-item expense ledger ready for Excel or Google Sheets.
- **Storyboard PNG Export**: Download any drawn storyboard frame as an `800×450` PNG image.
- **Call Sheet Print / PDF**: Print directly to PDF via browser print dialog (`@media print` layout) or download a standalone printable HTML document.

---

## Known Limitations

- **Browser LocalStorage Quota**: Standard browsers allocate roughly 5 MB per origin for `localStorage`. Storing dozens of high-resolution images or complex rasterized storyboard frames can approach this limit; the sidebar and Asset Library display live storage usage and warn if space runs low.
- **Single-Browser Local State**: Because FRAMEFORGE runs 100% offline with no external backend, data is stored per browser profile. Use the JSON Backup & Restore feature to move productions between devices or teammates.
- **Manual Script Breakdown**: Designed for structured manual scene breakdowns rather than automated `.fdx` / Fountain screenplay file parsing.
