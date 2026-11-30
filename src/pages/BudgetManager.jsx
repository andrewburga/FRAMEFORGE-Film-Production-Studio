import React, { useState, useMemo } from 'react';
import {
  Plus,
  Download,
  Edit3,
  Trash2,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useStudio } from '../context/StudioContext';
import { BUDGET_CATEGORIES, CHART_COLORS } from '../data/constants';
import { exportBudgetCSV } from '../utils/exporters';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_EXPENSE = {
  category: BUDGET_CATEGORIES[0],
  description: '',
  amount: '',
  date: new Date().toISOString().slice(0, 10),
  vendor: '',
  notes: '',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#16161c',
  border: '1px solid #2e2e3b',
  borderRadius: '8px',
  color: '#f2efe9',
  fontSize: '12px',
};

export default function BudgetManager() {
  const {
    activeProject,
    activeProjectId,
    projectAllocations,
    projectExpenses,
    updateBudgetAllocation,
    addExpense,
    updateExpense,
    deleteExpense,
    notify,
  } = useStudio();

  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EXPENSE);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const categorySummary = useMemo(() => {
    return BUDGET_CATEGORIES.map((cat) => {
      const estimated = Number(projectAllocations[cat] || 0);
      const actual = projectExpenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const remaining = estimated - actual;
      const overrun = actual > estimated && estimated > 0;
      return { category: cat, estimated, actual, remaining, overrun };
    });
  }, [projectAllocations, projectExpenses]);

  const totalEstimated = useMemo(
    () => categorySummary.reduce((s, c) => s + c.estimated, 0),
    [categorySummary]
  );
  const totalActual = useMemo(
    () => categorySummary.reduce((s, c) => s + c.actual, 0),
    [categorySummary]
  );
  const totalRemaining = totalEstimated - totalActual;
  const overrunCategories = categorySummary.filter((c) => c.overrun);

  const pieData = useMemo(
    () => categorySummary.filter((c) => c.actual > 0).map((c) => ({ name: c.category, value: c.actual })),
    [categorySummary]
  );

  const filteredExpenses = useMemo(() => {
    return projectExpenses.filter((e) => (catFilter === 'All' ? true : e.category === catFilter));
  }, [projectExpenses, catFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_EXPENSE);
    setModalOpen(true);
  };

  const openEdit = (exp) => {
    setEditingId(exp.id);
    setForm({
      category: exp.category,
      description: exp.description,
      amount: String(exp.amount),
      date: exp.date || new Date().toISOString().slice(0, 10),
      vendor: exp.vendor || '',
      notes: exp.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    if (editingId) {
      updateExpense(editingId, { ...form, amount: Number(form.amount) });
    } else {
      addExpense({ ...form, amount: Number(form.amount) });
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return <EmptyState icon={DollarSign} title="No Active Production" description="Select a production to manage budgets." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Budget &amp; Expense Manager</h2>
          <p className="page-subtitle">Department allocations, live expenditure tracking, and overrun alerts for {activeProject.title}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              exportBudgetCSV(activeProject.title, BUDGET_CATEGORIES, projectAllocations, projectExpenses);
              notify('Budget report exported as CSV.', 'success');
            }}
          >
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Add Expense
          </button>
        </div>
      </div>

      {/* Overrun Banner */}
      {(overrunCategories.length > 0 || totalRemaining < 0) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderRadius: 10,
            background: 'var(--status-danger-bg)',
            border: '1px solid rgba(223, 90, 85, 0.45)',
            color: '#f7a5a1',
            marginBottom: 18,
            fontSize: 13,
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Budget Overrun Alert:</strong>{' '}
            {overrunCategories.map((c) => `${c.category} (+$${Math.abs(c.remaining).toLocaleString()})`).join(', ')}.
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Estimated Budget</span>
            <div className="kpi-icon"><Wallet size={15} /></div>
          </div>
          <div className="kpi-value">${totalEstimated.toLocaleString()}</div>
          <div className="kpi-meta">Across {BUDGET_CATEGORIES.length} departments</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Actual Expenditure</span>
            <div className="kpi-icon"><TrendingUp size={15} /></div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--accent-amber)' }}>${totalActual.toLocaleString()}</div>
          <div className="kpi-meta">{totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0}% of total budget spent</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Remaining Budget</span>
            <div className="kpi-icon"><DollarSign size={15} /></div>
          </div>
          <div className="kpi-value" style={{ color: totalRemaining < 0 ? 'var(--status-danger)' : 'var(--status-success)' }}>
            {totalRemaining < 0 ? `-$${Math.abs(totalRemaining).toLocaleString()}` : `$${totalRemaining.toLocaleString()}`}
          </div>
          <div className="kpi-meta">{totalRemaining < 0 ? 'Production over budget' : 'Available runway'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Overrun Alerts</span>
            <div className="kpi-icon"><AlertTriangle size={15} /></div>
          </div>
          <div className="kpi-value" style={{ color: overrunCategories.length > 0 ? 'var(--status-danger)' : 'var(--status-success)' }}>
            {overrunCategories.length}
          </div>
          <div className="kpi-meta">Categories exceeding allocation</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Estimated vs. Actual by Category</h3>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart
                data={categorySummary.map((c) => ({
                  name: c.category.length > 12 ? `${c.category.slice(0, 11)}…` : c.category,
                  Estimated: c.estimated,
                  Actual: c.actual,
                }))}
                margin={{ top: 6, right: 10, left: 0, bottom: 22 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#24242e" />
                <XAxis dataKey="name" stroke="#6e6a63" fontSize={11} angle={-22} textAnchor="end" interval={0} height={54} />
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
            <h3 className="card-title">Actual Spend Distribution</h3>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={88} paddingAngle={2}>
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => `$${Number(v).toLocaleString()}`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 95 }}>Log expenses to see spend distribution.</p>
            )}
          </div>
        </div>
      </div>

      {/* Category Allocations Table */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Department Budget Allocations</h3>
            <span className="card-subtitle">Edit estimated figures inline — total production budget updates automatically</span>
          </div>
        </div>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Estimated Budget ($)</th>
                <th>Actual Spend</th>
                <th>Remaining</th>
                <th style={{ width: 170 }}>Utilization</th>
              </tr>
            </thead>
            <tbody>
              {categorySummary.map((row) => {
                const pct = row.estimated > 0 ? Math.round((row.actual / row.estimated) * 100) : 0;
                return (
                  <tr key={row.category}>
                    <td style={{ fontWeight: 500 }}>
                      {row.category}
                      {row.overrun && <span className="badge badge-danger" style={{ marginLeft: 8 }}>Overrun</span>}
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        className="input"
                        style={{ width: 135, padding: '5px 8px', fontFamily: 'var(--font-mono)' }}
                        value={row.estimated}
                        onChange={(e) => updateBudgetAllocation(activeProjectId, row.category, e.target.value)}
                      />
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>${row.actual.toLocaleString()}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: row.remaining < 0 ? 'var(--status-danger)' : 'var(--status-success)' }}>
                      {row.remaining < 0 ? `-$${Math.abs(row.remaining).toLocaleString()}` : `$${row.remaining.toLocaleString()}`}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-track" style={{ flex: 1 }}>
                          <div className={`progress-fill ${row.overrun ? 'danger' : ''}`} style={{ width: `${Math.min(100, pct)}%` }} />
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, minWidth: 36 }}>{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expense Ledger */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Expense Ledger ({filteredExpenses.length})</h3>
            <span className="card-subtitle">Line-item production expenditures</span>
          </div>
          <select className="select" style={{ width: 210 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="All">All Categories</option>
            {BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {filteredExpenses.length === 0 ? (
          <EmptyState icon={DollarSign} title="No Expenses Recorded" description="Add an expense to track production spending." actionLabel="Add Expense" onAction={openCreate} />
        ) : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Vendor</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{exp.date}</td>
                    <td><span className="badge badge-neutral">{exp.category}</span></td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{exp.description}</div>
                      {exp.notes && <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{exp.notes}</div>}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{exp.vendor || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-amber)' }}>
                      ${Number(exp.amount).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="btn-icon" onClick={() => openEdit(exp)} title="Edit expense">
                          <Edit3 size={14} />
                        </button>
                        <button type="button" className="btn-icon" onClick={() => setDeleteTarget(exp)} title="Delete expense">
                          <Trash2 size={14} color="#df5a55" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Expense' : 'Log Production Expense'}>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Category</label>
            <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Description *</label>
            <input className="input" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Lighting package rental Week 3" />
          </div>
          <div className="form-field">
            <label className="form-label">Amount ($) *</label>
            <input className="input" type="number" min="0" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="2500" />
          </div>
          <div className="form-field">
            <label className="form-label">Date</label>
            <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-field full">
            <label className="form-label">Vendor / Payee</label>
            <input className="input" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} placeholder="Vendor name" />
          </div>
          <div className="form-field full">
            <label className="form-label">Notes</label>
            <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Invoice #, PO reference..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Expense' : 'Record Expense'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteExpense(deleteTarget.id)}
        title="Delete Expense?"
        message={`Remove "${deleteTarget?.description}" ($${Number(deleteTarget?.amount || 0).toLocaleString()}) from the budget ledger?`}
        confirmLabel="Delete Expense"
      />
    </div>
  );
}
