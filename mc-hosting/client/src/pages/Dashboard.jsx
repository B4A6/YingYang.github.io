import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'

export default function Dashboard() {
  const [servers, setServers] = useState([])
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [s, u] = await Promise.all([api.getServers(), api.me()])
      setServers(s.servers)
      setUser(u.user)
    } catch {
      localStorage.removeItem('token')
      window.location.href = '/login'
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleAction = async (id, action) => {
    try {
      if (action === 'start') await api.startServer(id)
      else if (action === 'stop') await api.stopServer(id)
      else if (action === 'restart') await api.restartServer(id)
      else if (action === 'delete') {
        if (!confirm('Delete this server? This cannot be undone.')) return
        await api.deleteServer(id)
      }
      fetchData()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin text-4xl">⏳</div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          {user && <p className="text-gray-400">Welcome back, {user.username}</p>}
        </div>
        <Link to="/create" className="px-6 py-3 bg-mc-green hover:bg-green-600 rounded-xl font-semibold transition">
          + New Server
        </Link>
      </div>

      {servers.length === 0 ? (
        <div className="text-center py-20 bg-gray-900 rounded-2xl border border-gray-800">
          <div className="text-5xl mb-4">🏗️</div>
          <h2 className="text-xl font-semibold mb-2">No servers yet</h2>
          <p className="text-gray-400 mb-6">Create your first Minecraft server</p>
          <Link to="/create" className="px-6 py-3 bg-mc-green hover:bg-green-600 rounded-xl font-semibold transition inline-block">
            Create Server
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servers.map(s => {
            const statusColors = { running: 'text-green-400', stopped: 'text-red-400', starting: 'text-yellow-400' }
            return (
              <div key={s.id} className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-gray-700 transition">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">{s.name}</h3>
                    <p className="text-sm text-gray-400">{s.plan_name} Plan</p>
                  </div>
                  <span className={`flex items-center gap-1.5 text-sm ${statusColors[s.status] || 'text-gray-400'}`}>
                    <span className={`w-2 h-2 rounded-full ${s.status === 'running' ? 'bg-green-400' : s.status === 'stopped' ? 'bg-red-400' : 'bg-yellow-400'}`} />
                    {s.status}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-gray-400 mb-4">
                  <span>⚡ {s.ram} GB</span>
                  <span>⚙️ {s.cpu} vCPU</span>
                  <span>💾 {s.disk} GB</span>
                </div>
                <div className="flex gap-2">
                  <Link to={`/servers/${s.id}`} className="flex-1 text-center py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition">
                    Console
                  </Link>
                  <Link to={`/servers/${s.id}/settings`} className="flex-1 text-center py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition">
                    Settings
                  </Link>
                  {s.status === 'stopped' && (
                    <button onClick={() => handleAction(s.id, 'start')} className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm transition">
                      ▶
                    </button>
                  )}
                  {s.status === 'running' && (
                    <button onClick={() => handleAction(s.id, 'stop')} className="px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm transition">
                      ■
                    </button>
                  )}
                  <button onClick={() => handleAction(s.id, 'delete')} className="px-3 py-2 bg-gray-800 hover:bg-red-900 rounded-lg text-sm transition">
                    🗑️
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
