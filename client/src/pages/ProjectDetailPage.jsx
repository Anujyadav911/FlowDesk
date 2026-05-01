import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { Plus, ArrowLeft, Users, X, Trash2, ChevronDown } from 'lucide-react'

const STATUSES = ['todo','in-progress','done']
const STATUS_LABEL = { todo:'To Do', 'in-progress':'In Progress', done:'Done' }
const STATUS_ACCENT = { todo:'var(--gray-400)', 'in-progress':'var(--blue-500)', done:'var(--emerald-500)' }
const PRIORITIES = ['low','medium','high','urgent']

function TaskModal({ projectId, projectMembers, onClose, onCreated, editTask }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    title: editTask?.title || '',
    description: editTask?.description || '',
    priority: editTask?.priority || 'medium',
    status: editTask?.status || 'todo',
    assignedTo: editTask?.assignedTo?._id || '',
    dueDate: editTask?.dueDate ? editTask.dueDate.slice(0,10) : '',
  })
  const [loading, setLoading] = useState(false)

  const isAdmin = projectMembers?.find(m => m.user?._id === user?._id)?.role === 'admin'

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      if (editTask) {
        const { data } = await api.put(`/tasks/${editTask._id}`, form)
        toast.success('Task updated!'); onCreated(data.task, true); onClose()
      } else {
        const { data } = await api.post('/tasks', { ...form, projectId })
        toast.success('Task created!'); onCreated(data.task, false); onClose()
      }
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save task') }
    finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{editTask ? 'Edit Task' : 'Create Task'}</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18}/></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" placeholder="Task title..." value={form.title}
                onChange={e=>setForm(p=>({...p,title:e.target.value}))} required autoFocus/>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" placeholder="Add details..."
                value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))}/>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input form-select" value={form.priority} onChange={e=>setForm(p=>({...p,priority:e.target.value}))}>
                  {PRIORITIES.map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input form-select" value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                  {STATUSES.map(s=><option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              {isAdmin && (
                <div className="form-group">
                  <label className="form-label">Assign To</label>
                  <select className="form-input form-select" value={form.assignedTo} onChange={e=>setForm(p=>({...p,assignedTo:e.target.value}))}>
                    <option value="">Unassigned</option>
                    {projectMembers?.map(m=>(
                      <option key={m.user?._id} value={m.user?._id}>{m.user?.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.dueDate}
                  onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))}/>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⟳ Saving...' : editTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddMemberModal({ projectId, existingMembers, onClose, onAdded }) {
  const [users, setUsers] = useState([])
  const [selected, setSelected] = useState('')
  const [role, setRole] = useState('member')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/auth/users').then(r => {
      const existing = existingMembers.map(m => m.user?._id)
      setUsers(r.data.users.filter(u => !existing.includes(u._id)))
    })
  }, [existingMembers])

  const handleAdd = async () => {
    if (!selected) return
    setLoading(true)
    try {
      const { data } = await api.post(`/projects/${projectId}/members`, { userId: selected, role })
      toast.success('Member added!'); onAdded(data.project); onClose()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add member') }
    finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Add Team Member</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Select User</label>
            <select className="form-input form-select" value={selected} onChange={e=>setSelected(e.target.value)}>
              <option value="">Choose a user...</option>
              {users.map(u=><option key={u._id} value={u._id}>{u.name} — {u.email}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input form-select" value={role} onChange={e=>setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleAdd} disabled={!selected||loading}>
            {loading ? '⟳ Adding...' : 'Add Member'}
          </button>
        </div>
      </div>
    </div>
  )
}

function KanbanCard({ task, onEdit, onDelete, myRole }) {
  const isOverdue = task.dueDate && task.status!=='done' && new Date()>new Date(task.dueDate)
  return (
    <div className="kanban-card" onClick={()=>onEdit(task)}>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:6 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <div className={`priority-dot ${task.priority}`}/>
          <span className={`badge badge-${task.priority}`}>{task.priority}</span>
        </div>
        {myRole==='admin' && (
          <button className="btn btn-ghost btn-icon btn-sm" style={{ padding:3 }}
            onClick={e=>{e.stopPropagation(); if(window.confirm('Delete this task?')) onDelete(task._id)}}>
            <Trash2 size={12}/>
          </button>
        )}
      </div>
      <div className="kanban-card-title">{task.title}</div>
      {task.description && <p style={{ fontSize:12, color:'var(--gray-400)', margin:'0 0 8px', lineHeight:1.5, WebkitLineClamp:2, display:'-webkit-box', WebkitBoxOrient:'vertical', overflow:'hidden' }}>{task.description}</p>}
      <div className="kanban-card-meta">
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          {task.assignedTo && (
            <div className="avatar avatar-sm" title={task.assignedTo.name}>{task.assignedTo.name?.[0]?.toUpperCase()}</div>
          )}
          {!task.assignedTo && <span style={{ fontSize:11, color:'var(--gray-400)' }}>Unassigned</span>}
        </div>
        {task.dueDate && (
          <span style={{ fontSize:11, color: isOverdue?'var(--rose-500)':'var(--gray-400)', fontWeight: isOverdue?600:400 }}>
            {isOverdue?'⚠ ':''}{new Date(task.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
          </span>
        )}
      </div>
    </div>
  )
}

export default function ProjectDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [showTaskModal, setShowTaskModal]     = useState(false)
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [editTask, setEditTask] = useState(null)
  const [activeTab, setActiveTab] = useState('board')

  const load = useCallback(async () => {
    try {
      const [pRes, tRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks?projectId=${id}`)
      ])
      setProject(pRes.data.project)
      setTasks(tRes.data.tasks)
    } catch { toast.error('Failed to load project') }
    finally { setLoading(false) }
  }, [id])

  useEffect(() => { load() }, [load])

  const myRole = project?.members?.find(m => m.user?._id === user?._id)?.role || 'member'

  const handleTaskSaved = (task, isEdit) => {
    if (isEdit) setTasks(p => p.map(t => t._id===task._id ? task : t))
    else setTasks(p => [task, ...p])
    setEditTask(null)
  }

  const handleDeleteTask = async (taskId) => {
    try { await api.delete(`/tasks/${taskId}`); setTasks(p => p.filter(t => t._id!==taskId)); toast.success('Task deleted') }
    catch (err) { toast.error(err.response?.data?.message || 'Failed') }
  }

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return
    try {
      const { data } = await api.delete(`/projects/${id}/members/${userId}`)
      setProject(data.project); toast.success('Member removed')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
  }

  const tasksByStatus = STATUSES.reduce((acc, s) => { acc[s] = tasks.filter(t => t.status===s); return acc }, {})

  if (loading) return (
    <>
      <div className="topbar"><div className="skeleton" style={{ width:200, height:24, borderRadius:8 }}/></div>
      <div className="page-body"><div className="skeleton" style={{ height:400, borderRadius:14 }}/></div>
    </>
  )

  if (!project) return (
    <div className="page-body">
      <div className="empty-state"><div className="empty-state-icon">🔍</div><div className="empty-state-title">Project not found</div>
        <button className="btn btn-primary" onClick={()=>navigate('/projects')}>← Back to Projects</button>
      </div>
    </div>
  )

  return (
    <>
      <div className="topbar">
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <button className="btn btn-ghost btn-icon" onClick={()=>navigate('/projects')}><ArrowLeft size={18}/></button>
          <div className="project-icon" style={{ background:`${project.color}18`, width:38, height:38, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>{project.icon}</div>
          <div>
            <div className="topbar-title">{project.name}</div>
            <div className="topbar-subtitle">{project.description || `${tasks.length} task${tasks.length!==1?'s':''}`}</div>
          </div>
        </div>
        <div className="topbar-actions">
          {myRole==='admin' && (
            <button className="btn btn-secondary btn-sm" onClick={()=>setShowMemberModal(true)}>
              <Users size={14}/> Add Member
            </button>
          )}
          <button className="btn btn-primary" onClick={()=>setShowTaskModal(true)}>
            <Plus size={15}/> New Task
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Tabs */}
        <div style={{ display:'flex', gap:4, marginBottom:24, background:'var(--gray-100)', borderRadius:10, padding:4, width:'fit-content' }}>
          {['board','list','members'].map(tab => (
            <button key={tab} className={`btn btn-sm ${activeTab===tab?'btn-primary':'btn-ghost'}`}
              style={{ borderRadius:8, textTransform:'capitalize' }}
              onClick={()=>setActiveTab(tab)}>
              {tab==='board'?'🗂 Board':tab==='list'?'📋 List':'👥 Members'}
            </button>
          ))}
        </div>

        {/* Board View */}
        {activeTab==='board' && (
          <div className="kanban-board">
            {STATUSES.map(status => (
              <div key={status} className="kanban-col">
                <div className="kanban-col-header">
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:STATUS_ACCENT[status] }}/>
                    <span className="kanban-col-title">{STATUS_LABEL[status]}</span>
                  </div>
                  <span className="kanban-col-count">{tasksByStatus[status].length}</span>
                </div>
                <div className="kanban-cards">
                  {tasksByStatus[status].map(t => (
                    <KanbanCard key={t._id} task={t} myRole={myRole}
                      onEdit={t=>{ setEditTask(t); setShowTaskModal(true) }}
                      onDelete={handleDeleteTask}/>
                  ))}
                  {tasksByStatus[status].length===0 && (
                    <div style={{ textAlign:'center', padding:'32px 0', color:'var(--gray-300)', fontSize:13 }}>
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List View */}
        {activeTab==='list' && (
          <div className="card">
            <div className="table-wrapper">
              {tasks.length===0 ? (
                <div className="empty-state"><div className="empty-state-icon">✅</div><div className="empty-state-title">No tasks yet</div>
                  <button className="btn btn-primary" onClick={()=>setShowTaskModal(true)}><Plus size={15}/> Create Task</button>
                </div>
              ) : (
                <table className="table">
                  <thead><tr><th>Task</th><th>Priority</th><th>Status</th><th>Assigned To</th><th>Due Date</th><th></th></tr></thead>
                  <tbody>
                    {tasks.map(t => {
                      const isOverdue = t.dueDate&&t.status!=='done'&&new Date()>new Date(t.dueDate)
                      return (
                        <tr key={t._id} style={{ cursor:'pointer' }} onClick={()=>{setEditTask(t);setShowTaskModal(true)}}>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                              <div className={`priority-dot ${t.priority}`}/>
                              <span style={{ fontWeight:500, fontSize:13.5 }}>{t.title}</span>
                            </div>
                            {t.description&&<p style={{ fontSize:12, color:'var(--gray-400)', margin:'2px 0 0 20px' }}>{t.description.slice(0,60)}{t.description.length>60?'...':''}</p>}
                          </td>
                          <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                          <td><span className={`badge badge-${t.status}`}>{STATUS_LABEL[t.status]}</span></td>
                          <td>
                            {t.assignedTo ? (
                              <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                                <div className="avatar avatar-sm">{t.assignedTo.name?.[0]?.toUpperCase()}</div>
                                <span style={{ fontSize:13 }}>{t.assignedTo.name}</span>
                              </div>
                            ) : <span style={{ fontSize:12, color:'var(--gray-300)' }}>Unassigned</span>}
                          </td>
                          <td>
                            {t.dueDate ? (
                              <span style={{ fontSize:12.5, color:isOverdue?'var(--rose-500)':'var(--gray-400)', fontWeight:isOverdue?600:400 }}>
                                {isOverdue?'⚠ ':''}{new Date(t.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                              </span>
                            ) : <span style={{ color:'var(--gray-300)', fontSize:12 }}>—</span>}
                          </td>
                          <td onClick={e=>e.stopPropagation()}>
                            {myRole==='admin'&&<button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{if(window.confirm('Delete?'))handleDeleteTask(t._id)}}><Trash2 size={14}/></button>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Members View */}
        {activeTab==='members' && (
          <div className="card card-pad" style={{ maxWidth:640 }}>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {project.members?.map(m => (
                <div key={m.user?._id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderBottom:'1px solid var(--gray-100)' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div className="avatar">{m.user?.name?.[0]?.toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight:600, fontSize:14, color:'var(--gray-800)' }}>{m.user?.name}</div>
                      <div style={{ fontSize:12, color:'var(--gray-400)' }}>{m.user?.email}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span className={`badge badge-${m.role}`}>{m.role}</span>
                    {myRole==='admin' && m.user?._id!==user?._id && (
                      <button className="btn btn-ghost btn-icon btn-sm" style={{ color:'var(--rose-500)' }}
                        onClick={()=>handleRemoveMember(m.user?._id)}>
                        <X size={14}/>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showTaskModal && (
        <TaskModal projectId={id} projectMembers={project?.members} editTask={editTask}
          onClose={()=>{ setShowTaskModal(false); setEditTask(null) }}
          onCreated={handleTaskSaved}/>
      )}
      {showMemberModal && (
        <AddMemberModal projectId={id} existingMembers={project?.members||[]}
          onClose={()=>setShowMemberModal(false)}
          onAdded={p=>setProject(p)}/>
      )}
    </>
  )
}
