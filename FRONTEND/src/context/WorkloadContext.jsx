import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { checkBackend, runFullAnalysis } from '../services/api'

const STORAGE_KEY = 'cloudwise_active_analysis_v1'

const WorkloadContext = createContext(null)

function loadInitialAnalysis() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.workload || !parsed?.costs) return null
    return parsed
  } catch {
    return null
  }
}

export function WorkloadProvider({ children }) {
  const [analysis, setAnalysisState] = useState(loadInitialAnalysis)
  const [selectedVmSize, setSelectedVmSize] = useState('small')
  const [backendStatus, setBackendStatus] = useState('checking') // checking | connected | disconnected
  const [backendInfo, setBackendInfo] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const refreshBackendStatus = useCallback(async () => {
    setBackendStatus('checking')
    try {
      const data = await checkBackend()
      setBackendInfo(data)
      setBackendStatus('connected')
      return true
    } catch {
      setBackendInfo(null)
      setBackendStatus('disconnected')
      return false
    }
  }, [])

  useEffect(() => {
    let active = true
    checkBackend()
      .then((data) => {
        if (!active) return
        setBackendInfo(data)
        setBackendStatus('connected')
      })
      .catch(() => {
        if (!active) return
        setBackendInfo(null)
        setBackendStatus('disconnected')
      })
    return () => {
      active = false
    }
  }, [])

  const setAnalysis = useCallback((nextAnalysis) => {
    setAnalysisState(nextAnalysis)
    try {
      if (nextAnalysis) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextAnalysis))
      } else {
        sessionStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Ignore sessionStorage quota/privacy issues
    }
  }, [])

  const analyzeWorkload = useCallback(
    async (workloadInput, meta = {}) => {
      setIsAnalyzing(true)
      try {
        const result = await runFullAnalysis(workloadInput)
        const enriched = {
          ...result,
          analyzedAt: new Date().toISOString(),
          savedScenarioId: meta.savedScenarioId ?? null,
        }
        setAnalysis(enriched)
        setBackendStatus('connected')
        return enriched
      } finally {
        setIsAnalyzing(false)
      }
    },
    [setAnalysis]
  )

  const markSavedScenario = useCallback(
    (scenarioId) => {
      setAnalysisState((prev) => {
        if (!prev) return prev
        const updated = { ...prev, savedScenarioId: scenarioId }
        try {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
        } catch {
          // Ignore storage issues
        }
        return updated
      })
    },
    []
  )

  const clearAnalysis = useCallback(() => {
    setAnalysis(null)
  }, [setAnalysis])

  return (
    <WorkloadContext.Provider
      value={{
        analysis,
        selectedVmSize,
        setSelectedVmSize,
        backendStatus,
        backendInfo,
        refreshBackendStatus,
        isAnalyzing,
        analyzeWorkload,
        markSavedScenario,
        clearAnalysis,
      }}
    >
      {children}
    </WorkloadContext.Provider>
  )
}

export function useWorkload() {
  const ctx = useContext(WorkloadContext)
  if (!ctx) {
    throw new Error('useWorkload must be used within a WorkloadProvider')
  }
  return ctx
}
