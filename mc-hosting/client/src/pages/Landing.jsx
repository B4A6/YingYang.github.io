import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from '../lib/api'

const features = [
  { icon: '⚡', title: 'Instant Setup', desc: 'Your server is ready in under 60 seconds' },
  { icon: '🛡️', title: 'DDoS Protection', desc: 'Enterprise-grade protection included' },
  { icon: '💾', title: 'Auto Backups', desc: 'Daily backups with 7-day retention' },
  { icon: '🌐', title: 'Global Nodes', desc: 'Low latency from anywhere' },
  { icon: '🎮', title: 'One-Click Modpacks', desc: 'Install modpacks instantly' },
  { icon: '🔌', title: 'Full FTP Access', desc: 'Complete file control' },
]

export default function Landing() {
  const [plans, setPlans] = useState([])

  useEffect(() => {
    api.getPlans().then(d => setPlans(d.plans)).catch(() => {})
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-mc-dark via-transparent to-gray-950 opacity-80" />
        <div className="max-w-7xl mx-auto px-4 py-32 relative">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              Premium Minecraft
              <span className="text-mc-green block">Server Hosting</span>
            </h1>
            <p className="text-xl text-gray-400 mb-8">
              Powered by Docker on bare-metal VPS. Instant setup, DDoS protection, and 24/7 uptime.
            </p>
            <Link to="/register" className="inline-block px-8 py-4 bg-mc-green hover:bg-green-600 rounded-xl text-lg font-semibold transition transform hover:scale-105">
              Start Your Server →
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Why Choose MC Host?</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <div key={i} className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-mc-green/50 transition">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
              <p className="text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-4">Choose Your Plan</h2>
        <p className="text-gray-400 text-center mb-12">Scale from 1GB to 16GB RAM</p>
        <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
          {plans.map(p => (
            <div key={p.id} className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-mc-green/50 transition flex flex-col">
              <div className="text-2xl font-bold text-mc-green mb-1">{p.name}</div>
              <div className="text-3xl font-bold mb-4">${p.price}<span className="text-sm text-gray-400 font-normal">/mo</span></div>
              <div className="space-y-2 text-sm text-gray-300 mb-6 flex-1">
                <div>⚡ {p.ram} GB RAM</div>
                <div>⚙️ {p.cpu} vCPU</div>
                <div>💾 {p.disk} GB SSD</div>
                <div className="text-gray-500 italic">{p.description}</div>
              </div>
              <Link to="/register" className="block text-center py-2 bg-mc-green hover:bg-green-600 rounded-lg text-sm font-semibold transition">
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8 text-center text-gray-500 text-sm">
        <p>Built with ❤️ for Minecraft players. Powered by Docker.</p>
      </footer>
    </div>
  )
}
