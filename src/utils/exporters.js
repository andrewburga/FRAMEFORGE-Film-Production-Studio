export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectAsJSON(project, state) {
  const pid = project.id;
  const payload = {
    exportedAt: new Date().toISOString(),
    platform: 'FRAMEFORGE',
    project,
    scenes: state.scenes.filter((s) => s.projectId === pid),
    storyboardBoards: state.storyboardBoards.filter((b) => b.projectId === pid),
    storyboardFrames: state.storyboardFrames.filter((f) => f.projectId === pid),
    shots: state.shots.filter((s) => s.projectId === pid),
    crew: state.crew.filter((c) => c.projectId === pid),
    calendarEvents: state.calendarEvents.filter((e) => e.projectId === pid),
    budgetAllocation: state.budgetAllocations[pid] || {},
    expenses: state.expenses.filter((e) => e.projectId === pid),
    callSheets: state.callSheets.filter((c) => c.projectId === pid),
    assets: state.assets.filter((a) => a.projectId === pid),
  };
  const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(JSON.stringify(payload, null, 2), `frameforge-${slug}.json`, 'application/json');
}

export function exportFullBackupJSON(state) {
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(
    JSON.stringify({ ...state, exportedAt: new Date().toISOString(), platform: 'FRAMEFORGE' }, null, 2),
    `frameforge-full-backup-${stamp}.json`,
    'application/json'
  );
}

export function exportBudgetCSV(projectTitle, categories, allocations, expenses) {
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Section', 'Category', 'Date', 'Vendor', 'Description', 'Estimated ($)', 'Actual ($)', 'Variance ($)', 'Notes']
      .map(escapeCsv)
      .join(','),
  ];

  categories.forEach((cat) => {
    const est = Number(allocations[cat] || 0);
    const act = expenses.filter((e) => e.category === cat).reduce((s, e) => s + Number(e.amount || 0), 0);
    lines.push(
      ['CATEGORY SUMMARY', cat, '', '', '', est, act, est - act, act > est ? 'OVERRUN' : 'OK']
        .map(escapeCsv)
        .join(',')
    );
  });

  expenses.forEach((e) => {
    lines.push(
      ['EXPENSE ITEM', e.category, e.date, e.vendor || '', e.description, '', Number(e.amount || 0), '', e.notes || '']
        .map(escapeCsv)
        .join(',')
    );
  });

  const slug = (projectTitle || 'production').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(lines.join('\n'), `frameforge-budget-${slug}.csv`, 'text/csv;charset=utf-8;');
}

export function exportCallSheetPrintableHTML(callSheet, project, scenes, cast, crew) {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>${esc(callSheet.title)} — ${esc(project?.title || 'FRAMEFORGE')}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #16161a; margin: 28px auto; max-width: 860px; font-size: 13px; line-height: 1.45; }
  .header { border-bottom: 3px solid #16161a; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
  .brand { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #b86c19; font-weight: 700; }
  h1 { margin: 2px 0 0; font-size: 22px; }
  .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; background: #f4f2ec; padding: 12px 14px; border: 1px solid #d4d1ca; margin-bottom: 18px; }
  .meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #5c5952; font-weight: 600; }
  .meta-val { font-weight: 600; margin-top: 2px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #d4d1ca; padding-bottom: 4px; margin: 18px 0 8px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px; }
  th, td { border: 1px solid #d4d1ca; padding: 6px 9px; text-align: left; }
  th { background: #ece9e1; font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; }
  .box { border: 1px solid #d4d1ca; padding: 10px 12px; background: #faf9f6; margin-bottom: 10px; }
  .emergency { border-left: 4px solid #c93b35; background: #fff6f5; }
  @media print { body { margin: 0; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="no-print" style="margin-bottom:14px;text-align:right;">
    <button onclick="window.print()" style="padding:8px 14px;background:#16161a;color:#fff;border:none;border-radius:4px;cursor:pointer;font-weight:600;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">FRAMEFORGE // OFFICIAL DAILY CALL SHEET</div>
      <h1>${esc(project?.title || 'Untitled Production')}</h1>
      <div>${esc(callSheet.title)}</div>
    </div>
    <div style="text-align:right;">
      <div class="meta-label">GENERAL CREW CALL</div>
      <div style="font-size:24px;font-weight:700;">${esc(callSheet.callTime)}</div>
      <div>${esc(callSheet.shootingDate)}</div>
    </div>
  </div>
  <div class="meta-grid">
    <div><div class="meta-label">Director / Producer</div><div class="meta-val">${esc(project?.director || '—')} / ${esc(project?.producer || '—')}</div></div>
    <div><div class="meta-label">Primary Location</div><div class="meta-val">${esc(callSheet.location)}</div></div>
    <div><div class="meta-label">Weather & Conditions</div><div class="meta-val">${esc(callSheet.weatherNotes || '—')}</div></div>
  </div>
  <h2>Scheduled Scenes (${scenes.length})</h2>
  <table>
    <thead><tr><th>Scene #</th><th>Title</th><th>INT/EXT</th><th>Location</th><th>Characters</th><th>Requirements</th></tr></thead>
    <tbody>
      ${scenes.length ? scenes.map((s) => `<tr><td><strong>${esc(s.sceneNumber)}</strong></td><td>${esc(s.title)}</td><td>${esc(s.intExt)}. ${esc(s.dayNight)}</td><td>${esc(s.location)}</td><td>${esc((s.characters || []).join(', '))}</td><td>${esc(s.specialRequirements || '—')}</td></tr>`).join('') : '<tr><td colspan="6">No scenes assigned.</td></tr>'}
    </tbody>
  </table>
  <h2>Cast Required (${cast.length})</h2>
  <table>
    <thead><tr><th>Talent / Character</th><th>Role</th><th>Contact</th><th>Notes</th></tr></thead>
    <tbody>
      ${cast.length ? cast.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.role)}</td><td>${esc(c.contact)}</td><td>${esc(c.notes || '—')}</td></tr>`).join('') : '<tr><td colspan="4">No cast assigned.</td></tr>'}
    </tbody>
  </table>
  <h2>Crew Required (${crew.length})</h2>
  <table>
    <thead><tr><th>Name</th><th>Department</th><th>Role</th><th>Contact</th></tr></thead>
    <tbody>
      ${crew.length ? crew.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.category)}</td><td>${esc(c.role)}</td><td>${esc(c.contact)}</td></tr>`).join('') : '<tr><td colspan="4">No crew assigned.</td></tr>'}
    </tbody>
  </table>
  <h2>Equipment & Production Notes</h2>
  <div class="box"><strong>Equipment:</strong> ${esc(callSheet.equipmentNotes || 'Standard package.')}</div>
  <div class="box"><strong>Special Instructions:</strong> ${esc(callSheet.specialInstructions || 'None.')}</div>
  <div class="box emergency"><strong>Emergency & Safety Contacts:</strong> ${esc(callSheet.emergencyContact || 'Call 911 / Local Emergency Services')}</div>
</body>
</html>`;

  const slug = (callSheet.title || 'callsheet').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(html, `frameforge-${slug}.html`, 'text/html;charset=utf-8;');
}
