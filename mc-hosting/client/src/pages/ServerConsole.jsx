import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'

export default function ServerConsole() {
  const { id } = useParams()
  const [server, setServer] = useState(null)
  const [logs, setLogs] = useState('')
  const [command, setCommand] = useState('')
  const [stats, setStats] = useState(null)
  const logEnd = useRef(null)

  const fetchServer = async () => {
    try {
      const data = await api.getServer(id)
      setServer(data.server)
    } catch { window.location.href = '/dashboard' }
  }

  const fetchLogs = async () => {
    try {
      const data = await api.getLogs(id, 50)
      setLogs(data.logs)
    } catch {}
  }

  const fetchStats = async () => {
    try {
      const data = await api.getStats(id)
      setStats(data.stats)
    } catch {}
  }

  useEffect(() => { fetchServer() }, [id])

  useEffect(() => {
    if (!server) return
    fetchLogs()
    if (server.status === 'running') {
      fetchStats()
      const interval = setInterval(fetchLogs, 5000)
      return () => clearInterval(interval)
    }
  }, [server?.status])

  useEffect(() => { logEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [logs])

  const handleCommand = async (e) => {
    e.preventDefault()
    if (!command.trim()) return
    try {
      await api.sendCommand(id, command)
      setCommand('')
      setTimeout(fetchLogs, 500)
    } catch (err) { alert(err.message) }
  }

  const handleAction = async (action) => {
    try {
      if (action === 'start') await api.startServer(id)
      else if (action === 'stop') await api.stopServer(id)
      else if (action === 'restart') await api.restartServer(id)
      fetchServer()
    } catch (err) { alert(err.message) }
  }

  const handleDeploy = async () => {
    try {
      await api.deployServer(id)
      fetchServer()
    } catch (err) { alert(err.message) }
  }

  if (!server) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin text-4xl">⏳</div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-gray-400 hover:text-white transition">← Dashboard</Link>
          <h1 className="text-2xl font-bold">{server.name}</h1>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            server.status === 'running' ? 'bg-green-900 text-green-400' :
            server.status === 'stopped' ? 'bg-red-900 text-red-400' : 'bg-yellow-900 text-yellow-400'
          }`}>{server.status}</span>
        </div>
        <div className="flex gap-2">
          {!server.docker_id && server.status === 'stopped' && (
            <button onClick={handleDeploy} className="px-4 py-2 bg-mc-green hover:bg-green-600 rounded-lg text-sm transition">
              Deploy to Docker
            </button>
          )}
          <button onClick={() => handleAction('start')} disabled={server.status === 'running'} className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded-lg text-sm transition">Start</button>
          <button onClick={() => handleAction('stop')} disabled={server.status !== 'running'} className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg text-sm transition">Stop</button>
          <button onClick={() => handleAction('restart')} disabled={server.status !== 'running'} className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:opacity-50 rounded-lg text-sm transition">Restart</button>
          <Link to={`/servers/${id}/settings`} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition">Settings</Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-400 mb-2">Console</h3>
            <div className="bg-black rounded-lg p-4 h-96 overflow-y-auto font-mono text-sm text-green-400">
              <pre className="whitespace-pre-wrap">{logs || 'Waiting for logs...'}</pre>
              <div ref={logEnd} />
            </div>
          </div>
          <form onSubmit={handleCommand} className="flex gap-2">
            <input type="text" value={command} onChange={e => setCommand(e.target.value)}
              placeholder={server.status === 'running' ? 'Enter command...' : 'Start server to send commands'}
              disabled={server.status !== 'running'}
              className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 focus:outline-none focus:border-mc-green transition disabled:opacity-50" />
            <button type="submit" disabled={server.status !== 'running'}
              className="px-6 py-3 bg-mc-green hover:bg-green-600 disabled:opacity-50 rounded-xl font-semibold transition">
              Send
            </button>
          </form>
        </div>

        <div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-400 mb-3">Server Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-400">IP</span><span>{window.location.hostname}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Port</span><span>{server.port || '---'}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Version</span><span>{server.version}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Plan</span><span>{server.plan_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">RAM</span><span>{server.ram} GB</span></div>
            </div>
          </div>

          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <h3 className="text-sm font-semibold text-gray-400 mb-3">Resource Usage</h3>
            {stats ? (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1"><span>CPU</span><span>{stats.cpu}%</span></div>
                  <div className="w-full bg-gray-800 rounded-full h-2"><div className="bg-mc-green rounded-full h-2" style={{ width: `${Math.min(stats.cpu, 100)}%` }} /></div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1"><span>Memory</span><span>{stats.memory.percent.toFixed(1)}%</span></div>
                  <div className="w-full bg-gray-800 rounded-full h-2"><div className="bg-blue-500 rounded-full h-2" style={{ width: `${Math.min(stats.memory.percent, 100)}%` }} /></div>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Start server to see stats</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
