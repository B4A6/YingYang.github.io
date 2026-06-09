import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api'

export default function ServerSettings() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [server, setServer] = useState(null)
  const [name, setName] = useState('')
  const [motd, setMotd] = useState('')
  const [difficulty, setDifficulty] = useState('easy')
  const [whitelist, setWhitelist] = useState(false)
  const [version, setVersion] = useState('LATEST')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    api.getServer(id).then(d => {
      setServer(d.server)
      setName(d.server.name)
      setMotd(d.server.motd)
      setDifficulty(d.server.difficulty)
      setWhitelist(d.server.whitelist === 1)
      setVersion(d.server.version)
    }).catch(() => navigate('/dashboard'))
  }, [id])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.updateSettings(id, { name, motd, difficulty, whitelist, version })
      setSuccess('Settings saved! Restart server for changes to take effect.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!server) return null

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Link to={`/servers/${id}`} className="text-gray-400 hover:text-white transition">← Console</Link>
        <h1 className="text-2xl font-bold">Server Settings</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <h2 className="font-semibold mb-4">General</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 block mb-1">Server Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-mc-green transition" />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">MOTD (Message of the Day)</label>
              <input type="text" value={motd} onChange={e => setMotd(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-mc-green transition" />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Difficulty</label>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-mc-green transition">
                <option value="peaceful">Peaceful</option>
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Minecraft Version</label>
              <select value={version} onChange={e => setVersion(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-mc-green transition">
                <option value="LATEST">Latest Release</option>
                <option value="1.21.4">1.21.4</option>
                <option value="1.21">1.21</option>
                <option value="1.20.4">1.20.4</option>
              </select>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={whitelist} onChange={e => setWhitelist(e.target.checked)}
                className="w-5 h-5 rounded bg-gray-800 border-gray-700 text-mc-green focus:ring-mc-green" />
              <div>
                <span className="font-medium">Enable Whitelist</span>
                <p className="text-xs text-gray-400">Only whitelisted players can join</p>
              </div>
            </label>
          </div>
        </div>

        {error && <div className="bg-red-900/50 text-red-400 p-3 rounded-lg text-sm">{error}</div>}
        {success && <div className="bg-green-900/50 text-green-400 p-3 rounded-lg text-sm">{success}</div>}

        <button type="submit" disabled={saving}
          className="w-full py-3 bg-mc-green hover:bg-green-600 disabled:opacity-50 rounded-xl font-semibold transition">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  )
}
