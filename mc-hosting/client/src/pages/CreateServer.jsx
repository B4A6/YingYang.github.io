import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function CreateServer() {
  const [plans, setPlans] = useState([])
  const [name, setName] = useState('')
  const [planId, setPlanId] = useState('')
  const [version, setVersion] = useState('LATEST')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.getPlans().then(d => {
      setPlans(d.plans)
      if (d.plans.length) setPlanId(d.plans[0].id)
    }).catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const data = await api.createServer({ name, plan_id: planId, version })
      navigate(`/servers/${data.server.id}`)
    } catch (err) {
      setError(err.message)
      setCreating(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-2">Create Server</h1>
      <p className="text-gray-400 mb-8">Choose a plan and deploy your Minecraft server</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="text-sm text-gray-400 block mb-2">Server Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="My Awesome Server"
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 focus:outline-none focus:border-mc-green transition" />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-2">Minecraft Version</label>
          <select value={version} onChange={e => setVersion(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 focus:outline-none focus:border-mc-green transition">
            <option value="LATEST">Latest Release</option>
            <option value="1.21.4">1.21.4</option>
            <option value="1.21">1.21</option>
            <option value="1.20.4">1.20.4</option>
            <option value="1.19.4">1.19.4</option>
            <option value="1.18.2">1.18.2</option>
            <option value="1.16.5">1.16.5</option>
          </select>
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-2">Plan</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {plans.map(p => (
              <button key={p.id} type="button" onClick={() => setPlanId(p.id)}
                className={`p-4 rounded-xl border text-left transition ${
                  planId === p.id
                    ? 'border-mc-green bg-mc-green/10'
                    : 'border-gray-700 bg-gray-900 hover:border-gray-600'
                }`}>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-lg font-bold text-mc-green">${p.price}</div>
                <div className="text-xs text-gray-400">{p.ram}GB RAM</div>
              </button>
            ))}
          </div>
        </div>

        {error && <div className="bg-red-900/50 text-red-400 p-3 rounded-lg text-sm">{error}</div>}

        <button type="submit" disabled={creating}
          className="w-full py-4 bg-mc-green hover:bg-green-600 disabled:opacity-50 rounded-xl font-semibold text-lg transition">
          {creating ? 'Creating...' : 'Create Server'}
        </button>
      </form>
    </div>
  )
}
