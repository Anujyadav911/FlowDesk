import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { Filter, Search } from 'lucide-react'

const STATUS_LABEL = { todo:'To Do', 'in-progress':'In Progress', done:'Done' }
const PRIORITY_COLORS = { low:'var(--gray-400)', medium:'var(--amber-500)', high:'var(--rose-500)', urgent:'#dc2626' }

export default function TasksPage() {
  const { user } = useAuth()
  const navigate  = useNavigate()
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ status:'', priority:'', search:'' })

  const load = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filters.status)   params.set('status',   filters.status)
    if (filters.priority) params.set('priority', filters.priority)
    if (filters.search)   params.set('search',   filters.search)
    api.get(`/tasks?${params}`)
      .then(r => setTasks(r.data.tasks))
      .catch(() => toast.error('Failed to load tasks'))
      .finally(() => setLoading(false))
  }, [filters.status, filters.priority])

  useEffect(() => { load() }, [load])

  // Search debounce
  useEffect(() => {
    const t = setTimeout(load, 400)
    return () => clearTimeout(t)
  }, [filters.search])

  const updateStatus = async (taskId, status) => {
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status })
      setTasks(p => p.map(t => t._id===taskId ? data.task : t))
      toast.success('Status updated')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
  }

  const isOverdue = (t) => t.dueDate && t.status!=='done' && new Date()>new Date(t.dueDate)

  const grouped = {
    todo: tasks.filter(t=>t.status==='todo'),
    'in-progress': tasks.filter(t=>t.status==='in-progress'),
    done: tasks.filter(t=>t.status==='done'),
  }

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">My Tasks</div>
          <div className="topbar-subtitle">{tasks.length} task{tasks.length!==1?'s':''} across all projects</div>
        </div>
      </div>

      <div className="page-body">
        {/* Filters */}
        <div className="card card-pad mb-6" style={{ padding:'16px 20px' }}>
          <div style={{ display:'flex', gap:12, alignItems:'center', flexWrap:'wrap' }}>
            <div style={{ position:'relative', flex:1, minWidth:200 }}>
              <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--gray-400)' }}/>
              <input className="form-input" style={{ paddingLeft:36 }} placeholder="Search tasks..."
                value={filters.search} onChange={e=>setFilters(p=>({...p,search:e.target.value}))}/>
            </div>
            <select className="form-input form-select" style={{ width:160 }} value={filters.status}
              onChange={e=>setFilters(p=>({...p,status:e.target.value}))}>
              <option value="">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <select className="form-input form-select" style={{ width:160 }} value={filters.priority}
              onChange={e=>setFilters(p=>({...p,priority:e.target.value}))}>
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            {(filters.status||filters.priority||filters.search) && (
              <button className="btn btn-ghost btn-sm" onClick={()=>setFilters({status:'',priority:'',search:''})}>
                Clear filters ×
              </button>
            )}
          </div>
        </div>

        {/* Summary chips */}
        <div style={{ display:'flex', gap:10, marginBottom:24, flexWrap:'wrap' }}>
          {[
            { label:'To Do', count:grouped.todo.length, color:'var(--gray-500)', bg:'var(--gray-100)' },
            { label:'In Progress', count:grouped['in-progress'].length, color:'var(--blue-500)', bg:'var(--blue-50)' },
            { label:'Done', count:grouped.done.length, color:'var(--emerald-600)', bg:'var(--emerald-50)' },
            { label:'Overdue', count:tasks.filter(isOverdue).length, color:'var(--rose-600)', bg:'var(--rose-50)' },
          ].map(c => (
            <div key={c.label} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 16px', borderRadius:'var(--radius-full)', background:c.bg, color:c.color, fontSize:13, fontWeight:600, border:`1px solid ${c.bg}` }}>
              <span style={{ fontSize:18, fontWeight:800 }}>{c.count}</span> {c.label}
            </div>
          ))}
        </div>

        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {[...Array(6)].map((_,i)=><div key={i} className="skeleton" style={{ height:72, borderRadius:10 }}/>)}
          </div>
        ) : tasks.length===0 ? (
          <div className="card"><div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-text">You have no tasks matching the current filters. Go to a project to create tasks.</div>
            <button className="btn btn-primary" onClick={()=>navigate('/projects')}>→ View Projects</button>
          </div></div>
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Task</th><th>Project</th><th>Priority</th><th>Status</th><th>Due Date</th><th>Assigned To</th></tr>
                </thead>
                <tbody>
                  {tasks.map(t => (
                    <tr key={t._id} style={{ cursor:'pointer' }} onClick={()=>navigate(`/projects/${t.project?._id}`)}>
                      <td style={{ maxWidth:280 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className={`priority-dot ${t.priority}`}/>
                          <div>
                            <div style={{ fontWeight:600, fontSize:13.5, color:'var(--gray-800)' }}>{t.title}</div>
                            {t.description&&<div style={{ fontSize:11.5, color:'var(--gray-400)', marginTop:1 }}>{t.description.slice(0,55)}{t.description.length>55?'...':''}</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        {t.project ? (
                          <span style={{ fontSize:12.5, background:`${t.project.color}18`, color:t.project.color, padding:'3px 10px', borderRadius:'var(--radius-full)', fontWeight:600 }}>
                            {t.project.name}
                          </span>
                        ) : '—'}
                      </td>
                      <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                      <td onClick={e=>e.stopPropagation()}>
                        <select className="form-input form-select" value={t.status} style={{ padding:'5px 28px 5px 10px', fontSize:12.5, width:'auto', minWidth:120 }}
                          onChange={e=>updateStatus(t._id, e.target.value)}>
                          <option value="todo">To Do</option>
                          <option value="in-progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </td>
                      <td>
                        {t.dueDate ? (
                          <span style={{ fontSize:12.5, color:isOverdue(t)?'var(--rose-500)':'var(--gray-400)', fontWeight:isOverdue(t)?600:400 }}>
                            {isOverdue(t)?'⚠ ':''}{new Date(t.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
                          </span>
                        ) : <span style={{ color:'var(--gray-300)', fontSize:12 }}>No due date</span>}
                      </td>
                      <td>
                        {t.assignedTo ? (
                          <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                            <div className="avatar avatar-sm">{t.assignedTo.name?.[0]?.toUpperCase()}</div>
                            <span style={{ fontSize:13 }}>{t.assignedTo.name}</span>
                          </div>
                        ) : <span style={{ fontSize:12, color:'var(--gray-300)' }}>Unassigned</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
