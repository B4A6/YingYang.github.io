import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ServerConsole from './pages/ServerConsole'
import ServerSettings from './pages/ServerSettings'
import CreateServer from './pages/CreateServer'

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/create" element={<ProtectedRoute><CreateServer /></ProtectedRoute>} />
        <Route path="/servers/:id" element={<ProtectedRoute><ServerConsole /></ProtectedRoute>} />
        <Route path="/servers/:id/settings" element={<ProtectedRoute><ServerSettings /></ProtectedRoute>} />
      </Routes>
    </>
  )
}
