import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { TrendingUp, AlertCircle, CheckCircle2, Clock, Users, FolderOpen } from 'lucide-react'

const STATUS_COLORS = { todo: '#e5e7eb', 'in-progress': '#3b82f6', done: '#10b981' }
const PRIORITY_COLORS = { low: '#9ca3af', medium: '#f59e0b', high: '#f43f5e', urgent: '#dc2626' }

function StatCard({ icon, label, value, meta, iconBg, iconColor }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <div className="stat-card-icon" style={{ background: iconBg }}>
          <span style={{ color: iconColor }}>{icon}</span>
        </div>
      </div>
      <div className="stat-card-value">{value}</div>
      {meta && <div className="stat-card-meta">{meta}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard')
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <>
        <div className="topbar">
          <div><div className="topbar-title">Dashboard</div><div className="topbar-subtitle">Overview of your workspace</div></div>
        </div>
        <div className="page-body">
          <div className="grid grid-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 110, borderRadius: 14 }} />)}
          </div>
          <div className="grid grid-2 gap-6">
            {[...Array(2)].map((_, i) => <div key={i} className="skeleton" style={{ height: 280, borderRadius: 14 }} />)}
          </div>
        </div>
      </>
    )
  }

  const { summary, tasksByStatus, tasksByPriority, tasksByProject, tasksPerUser, recentTasks } = data || {}

  const statusChartData = [
    { name: 'To Do', value: tasksByStatus?.todo || 0, color: STATUS_COLORS.todo },
    { name: 'In Progress', value: tasksByStatus?.['in-progress'] || 0, color: STATUS_COLORS['in-progress'] },
    { name: 'Done', value: tasksByStatus?.done || 0, color: STATUS_COLORS.done },
  ]

  const priorityChartData = [
    { name: 'Low', value: tasksByPriority?.low || 0, color: PRIORITY_COLORS.low },
    { name: 'Medium', value: tasksByPriority?.medium || 0, color: PRIORITY_COLORS.medium },
    { name: 'High', value: tasksByPriority?.high || 0, color: PRIORITY_COLORS.high },
    { name: 'Urgent', value: tasksByPriority?.urgent || 0, color: PRIORITY_COLORS.urgent },
  ].filter(d => d.value > 0)

  const projectBarData = (tasksByProject || []).map(p => ({
    name: p.name?.slice(0, 12) || 'Project',
    Todo: p.todo, 'In Progress': p.inProgress, Done: p.done,
  }))

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'
  const isOverdue = (task) => task.dueDate && task.status !== 'done' && new Date() > new Date(task.dueDate)

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋</div>
          <div className="topbar-subtitle">Here's what's happening in your workspace</div>
        </div>
      </div>

      <div className="page-body">
        {/* Stat cards */}
        <div className="grid grid-4 gap-4 mb-6">
          <StatCard icon={<FolderOpen size={18}/>} label="Total Projects" value={summary?.totalProjects ?? 0} meta="Active workspaces" iconBg="var(--indigo-50)" iconColor="var(--indigo-600)" />
          <StatCard icon={<CheckCircle2 size={18}/>} label="Total Tasks" value={summary?.totalTasks ?? 0} meta={<><strong>{summary?.completionRate ?? 0}%</strong> completion rate</>} iconBg="var(--emerald-50)" iconColor="var(--emerald-600)" />
          <StatCard icon={<Clock size={18}/>} label="My Active Tasks" value={summary?.myActiveTasks ?? 0} meta="Assigned to me" iconBg="var(--blue-50)" iconColor="var(--blue-500)" />
          <StatCard icon={<AlertCircle size={18}/>} label="Overdue" value={summary?.overdueTasks ?? 0} meta="Needs immediate attention" iconBg="var(--rose-50)" iconColor="var(--rose-500)" />
        </div>

        {/* Charts row */}
        <div className="grid grid-2 gap-6 mb-6">
          {/* Status pie */}
          <div className="card card-pad">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="section-title">Tasks by Status</div>
                <div className="section-subtitle text-sm mt-1">Current distribution</div>
              </div>
            </div>
            {summary?.totalTasks > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {statusChartData.map((entry, i) => <Cell key={i} fill={entry.color} stroke="none" />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>📊</div>
                <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No tasks yet</p>
              </div>
            )}
          </div>

          {/* Priority donut */}
          <div className="card card-pad">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="section-title">Tasks by Priority</div>
                <div className="section-subtitle text-sm mt-1">Urgency breakdown</div>
              </div>
            </div>
            {priorityChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={priorityChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {priorityChartData.map((entry, i) => <Cell key={i} fill={entry.color} stroke="none" />)}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>🏷️</div>
                <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No tasks yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Tasks per project bar chart */}
        {projectBarData.length > 0 && (
          <div className="card card-pad mb-6">
            <div className="section-title mb-4">Tasks per Project</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={projectBarData} barSize={18} barGap={3}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--gray-500)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--gray-400)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 13, borderRadius: 10, border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
                <Bar dataKey="Todo" fill={STATUS_COLORS.todo} radius={[4,4,0,0]} />
                <Bar dataKey="In Progress" fill={STATUS_COLORS['in-progress']} radius={[4,4,0,0]} />
                <Bar dataKey="Done" fill={STATUS_COLORS.done} radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="grid grid-2 gap-6">
          {/* Recent tasks */}
          <div className="card">
            <div className="card-header flex items-center justify-between" style={{ paddingBottom: 16 }}>
              <div className="section-title">Recent Tasks</div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>View all →</button>
            </div>
            <div className="table-wrapper">
              {recentTasks?.length > 0 ? (
                <table className="table">
                  <thead><tr><th>Task</th><th>Status</th><th>Due</th></tr></thead>
                  <tbody>
                    {recentTasks.map(t => (
                      <tr key={t._id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/projects/${t.project?._id}`)}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className={`priority-dot ${t.priority}`} />
                            <span className="truncate" style={{ maxWidth: 180, fontSize: 13, fontWeight: 500 }}>{t.title}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${t.status}`}>{t.status === 'in-progress' ? 'In Progress' : t.status === 'todo' ? 'To Do' : 'Done'}</span>
                        </td>
                        <td>
                          <span style={{ fontSize: 12.5, color: isOverdue(t) ? 'var(--rose-500)' : 'var(--gray-400)', fontWeight: isOverdue(t) ? 600 : 400 }}>
                            {isOverdue(t) ? '⚠ ' : ''}{formatDate(t.dueDate)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state"><p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No recent tasks</p></div>
              )}
            </div>
          </div>

          {/* Tasks per user */}
          <div className="card card-pad">
            <div className="flex items-center justify-between mb-4">
              <div className="section-title">Team Workload</div>
              <Users size={16} style={{ color: 'var(--gray-400)' }} />
            </div>
            {tasksPerUser?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {tasksPerUser.map(u => {
                  const pct = u.count > 0 ? Math.round((u.done / u.count) * 100) : 0
                  return (
                    <div key={u._id}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="avatar avatar-sm">{u.name?.[0]?.toUpperCase()}</div>
                          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--gray-700)' }}>{u.name}</span>
                        </div>
                        <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>{u.done}/{u.count} done</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '24px 0' }}>
                <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No assignments yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
