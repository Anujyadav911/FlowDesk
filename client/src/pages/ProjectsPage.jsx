import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { Plus, MoreHorizontal, Trash2, Settings, Users, X } from 'lucide-react'

const PROJECT_COLORS = ['#6366f1','#8b5cf6','#3b82f6','#10b981','#f59e0b','#f43f5e','#06b6d4','#84cc16']
const PROJECT_ICONS  = ['📁','🚀','🎯','💡','🔥','⚡','🌟','🛠️','🎨','📊']

function ProjectModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name:'', description:'', color:'#6366f1', icon:'📁' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/projects', form)
      toast.success('Project created!')
      onCreated(data.project)
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Create New Project</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18}/></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input className="form-input" placeholder="e.g. Website Redesign" value={form.name}
                onChange={e => setForm(p=>({...p, name:e.target.value}))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" placeholder="Brief project description..."
                value={form.description} onChange={e => setForm(p=>({...p, description:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Icon</label>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                {PROJECT_ICONS.map(icon => (
                  <button key={icon} type="button"
                    style={{ width:40, height:40, borderRadius:10, border:`2px solid ${form.icon===icon?'var(--indigo-500)':'var(--gray-200)'}`, background: form.icon===icon?'var(--indigo-50)':'white', fontSize:18, cursor:'pointer', transition:'all 0.15s' }}
                    onClick={() => setForm(p=>({...p, icon}))}>
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                {PROJECT_COLORS.map(color => (
                  <button key={color} type="button"
                    style={{ width:28, height:28, borderRadius:'50%', background:color, border:`3px solid ${form.color===color?'var(--gray-800)':'transparent'}`, cursor:'pointer', transition:'transform 0.15s' }}
                    onClick={() => setForm(p=>({...p, color}))} />
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⟳ Creating...' : '✦ Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProjectCard({ project, onDelete }) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const total = project.taskStats?.total || 0
  const done  = project.taskStats?.done  || 0
  const pct   = total > 0 ? Math.round((done / total) * 100) : 0

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${project.name}"? This will also delete all tasks.`)) return
    try {
      await api.delete(`/projects/${project._id}`)
      toast.success('Project deleted')
      onDelete(project._id)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete') }
    setMenuOpen(false)
  }

  const myRole = project.members?.find(m => m.user?._id === project._currentUserId)?.role || 'member'

  return (
    <div className="card project-card" onClick={() => navigate(`/projects/${project._id}`)}>
      <div className="project-card-header">
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div className="project-icon" style={{ background:`${project.color}18` }}>{project.icon}</div>
          <div>
            <div className="project-name">{project.name}</div>
            <span className={`badge badge-${project.status}`} style={{ fontSize:11 }}>{project.status}</span>
          </div>
        </div>
        <div className="dropdown" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setMenuOpen(p=>!p)}>
            <MoreHorizontal size={16}/>
          </button>
          {menuOpen && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={e=>{e.stopPropagation();navigate(`/projects/${project._id}`);setMenuOpen(false)}}>
                <Settings size={13}/> View Project
              </button>
              <div className="dropdown-divider"/>
              <button className="dropdown-item danger" onClick={handleDelete}>
                <Trash2 size={13}/> Delete Project
              </button>
            </div>
          )}
        </div>
      </div>

      {project.description && (
        <p className="project-desc" style={{ margin:'0 0 14px', WebkitLineClamp:2, display:'-webkit-box', WebkitBoxOrient:'vertical', overflow:'hidden' }}>
          {project.description}
        </p>
      )}

      <div className="progress-bar mb-2">
        <div className="progress-fill" style={{ width:`${pct}%` }}/>
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--gray-400)', marginBottom:14 }}>
        <span>{done} of {total} tasks done</span>
        <span style={{ fontWeight:600, color: pct===100?'var(--emerald-600)':'var(--gray-600)' }}>{pct}%</span>
      </div>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <Users size={13} style={{ color:'var(--gray-400)' }}/>
          <span style={{ fontSize:12, color:'var(--gray-400)' }}>{project.members?.length || 0} member{project.members?.length!==1?'s':''}</span>
        </div>
        <div style={{ display:'flex' }}>
          {project.members?.slice(0,4).map((m,i) => (
            <div key={m.user?._id || i} className="avatar avatar-sm"
              title={m.user?.name}
              style={{ marginLeft: i===0?0:-8, border:'2px solid white', fontSize:10 }}>
              {m.user?.name?.[0]?.toUpperCase()}
            </div>
          ))}
          {project.members?.length > 4 && (
            <div className="avatar avatar-sm" style={{ marginLeft:-8, border:'2px solid white', fontSize:10, background:'var(--gray-300)' }}>
              +{project.members.length-4}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(() => {
    api.get('/projects')
      .then(r => setProjects(r.data.projects))
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleDelete = (id) => setProjects(p => p.filter(x => x._id !== id))
  const handleCreated = (project) => setProjects(p => [project, ...p])

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Projects</div>
          <div className="topbar-subtitle">{projects.length} project{projects.length!==1?'s':''} in your workspace</div>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={15}/> New Project
          </button>
        </div>
      </div>

      <div className="page-body">
        {loading ? (
          <div className="grid grid-3 gap-6">
            {[...Array(6)].map((_,i) => <div key={i} className="skeleton" style={{ height:200, borderRadius:14 }}/>)}
          </div>
        ) : projects.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">🚀</div>
              <div className="empty-state-title">No projects yet</div>
              <div className="empty-state-text">Create your first project to start managing tasks with your team.</div>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={15}/> Create First Project
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-3 gap-6">
            {projects.map(p => (
              <ProjectCard key={p._id} project={p} onDelete={handleDelete}/>
            ))}
          </div>
        )}
      </div>

      {showModal && <ProjectModal onClose={() => setShowModal(false)} onCreated={handleCreated}/>}
    </>
  )
}
