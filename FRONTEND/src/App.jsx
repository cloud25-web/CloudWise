import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import NewAnalysis from './pages/NewAnalysis'
import Recommendations from './pages/Recommendations'
import CostComparison from './pages/CostComparison'
import Elasticity from './pages/Elasticity'
import SavedScenarios from './pages/SavedScenarios'
import HowWeDecide from './pages/HowWeDecide'
import FinalReport from './pages/FinalReport'
import { useAuth } from './context/AuthContext'
import { WorkloadProvider, useWorkload } from './context/WorkloadContext'

function ProtectedLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { analysis } = useWorkload()

  return (
    <div className="flex min-h-screen bg-[#FAFAF7] text-[#292B28]">
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        hasAnalysis={Boolean(analysis)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/analysis" element={<NewAnalysis />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/costs" element={<CostComparison />} />
            <Route path="/elasticity" element={<Elasticity />} />
            <Route path="/scenarios" element={<SavedScenarios />} />
            <Route path="/how-we-decide" element={<HowWeDecide />} />
            <Route path="/final-report" element={<FinalReport />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>

        <footer className="app-footer border-t border-[#E8EFE5] px-4 py-4 text-center text-xs text-[#292B28]/50 sm:px-8">
          CloudWise — Smart Cloud Service &amp; Cost Advisor • Powered by FastAPI &amp; Neon PostgreSQL
        </footer>
      </div>
    </div>
  )
}

function App() {
  const { user } = useAuth()

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Landing />} />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <Signup />
          </PublicOnlyRoute>
        }
      />

      {/* Protected workspace routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <WorkloadProvider key={user?.id ?? 'anon'}>
              <ProtectedLayout />
            </WorkloadProvider>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
