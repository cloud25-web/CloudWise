const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

const TOKEN_STORAGE_KEY = 'cloudwise_auth_token_v1'
let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredToken() {
  setStoredToken(null)
}

/**
 * Extract a user-friendly error message from FastAPI / Pydantic error responses.
 */
function parseErrorMessage(payload, fallback) {
  if (!payload) return fallback
  if (typeof payload.detail === 'string') return payload.detail
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((item) => {
        const field = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== 'body').join('.')
          : ''
        const msg = item.msg || 'Invalid value'
        return field ? `${field}: ${msg}` : msg
      })
      .join(' • ')
  }
  if (typeof payload.message === 'string') return payload.message
  return fallback
}

async function request(path, options = {}) {
  const { auth = false, skipUnauthorizedHandler = false, ...fetchOptions } = options
  const url = `${API_BASE_URL}${path}`
  const token = auth ? getStoredToken() : null
  const headers = {
    ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...fetchOptions.headers,
  }

  let response
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    })
  } catch (networkError) {
    const err = new Error(
      `Unable to reach the CloudWise backend at ${API_BASE_URL}. Please ensure the FastAPI server is running.`
    )
    err.isNetworkError = true
    err.cause = networkError
    throw err
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { detail: text }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth && !skipUnauthorizedHandler && unauthorizedHandler) {
      unauthorizedHandler()
    }
    const message = parseErrorMessage(
      data,
      `Request failed (${response.status} ${response.statusText})`
    )
    const err = new Error(message)
    err.status = response.status
    err.payload = data
    throw err
  }

  return data
}

/**
 * Backend returns scenario rows directly from psycopg cursors as positional tuples:
 * [id, application_name, users, storage_gb, data_out_gb, os_control_required,
 *  data_on_campus, traffic_curve, traffic_template, created_at]
 * Normalize into a clean object while remaining safe if an object is returned.
 */
export function normalizeScenario(row) {
  if (!row) return null
  if (Array.isArray(row)) {
    return {
      id: row[0],
      application_name: row[1],
      users: Number(row[2]),
      storage_gb: Number(row[3]),
      data_out_gb: Number(row[4]),
      os_control_required: Boolean(row[5]),
      data_on_campus: Boolean(row[6]),
      traffic_curve: Array.isArray(row[7]) ? row[7].map(Number) : null,
      traffic_template: row[8] ?? null,
      created_at: row[9] ?? null,
    }
  }
  return {
    id: row.id,
    application_name: row.application_name,
    users: Number(row.users),
    storage_gb: Number(row.storage_gb),
    data_out_gb: Number(row.data_out_gb),
    os_control_required: Boolean(row.os_control_required),
    data_on_campus: Boolean(row.data_on_campus),
    traffic_curve: Array.isArray(row.traffic_curve) ? row.traffic_curve.map(Number) : null,
    traffic_template: row.traffic_template ?? null,
    created_at: row.created_at ?? null,
  }
}

/**
 * Build a strict FastAPI Workload payload where traffic_curve and traffic_template
 * are mutually exclusive.
 */
export function buildWorkloadPayload(input) {
  const usesTemplate = Boolean(input.traffic_template) && !input.traffic_curve
  return {
    application_name: String(input.application_name ?? '').trim(),
    users: Number(input.users),
    storage_gb: Number(input.storage_gb),
    data_out_gb: Number(input.data_out_gb),
    os_control_required: Boolean(input.os_control_required),
    data_on_campus: Boolean(input.data_on_campus),
    traffic_curve: usesTemplate ? null : input.traffic_curve.map(Number),
    traffic_template: usesTemplate ? input.traffic_template : null,
  }
}

export async function checkBackend() {
  return request('/health')
}

export async function submitWorkload(workload) {
  return request('/api/workload', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchTrafficCurve(workload) {
  return request('/api/traffic', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchServiceRecommendation(workload) {
  return request('/api/recommend/service', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchDeploymentRecommendation(workload) {
  return request('/api/recommend/deployment', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchRecommendation(workload) {
  return request('/api/recommend', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchCostComparison(workload) {
  return request('/api/cost/compare', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function fetchElasticity(workload) {
  return request('/api/elasticity', {
    method: 'POST',
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

/**
 * Run full workload analysis against existing backend endpoints.
 */
export async function runFullAnalysis(workload) {
  const payload = buildWorkloadPayload(workload)
  const [workloadRes, trafficRes, recommendation, costs, elasticity] = await Promise.all([
    submitWorkload(payload),
    fetchTrafficCurve(payload),
    fetchRecommendation(payload),
    fetchCostComparison(payload),
    fetchElasticity(payload),
  ])

  return {
    workload: workloadRes?.workload ?? payload,
    trafficCurve: trafficRes?.traffic_curve ?? [],
    recommendation,
    costs,
    elasticity,
  }
}

export async function signupUser({ name, email, password }) {
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: String(name ?? '').trim(),
      email: String(email ?? '').trim().toLowerCase(),
      password,
    }),
  })
}

export async function loginUser({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: String(email ?? '').trim().toLowerCase(),
      password,
    }),
  })
}

export async function fetchCurrentUser() {
  return request('/api/auth/me', {
    auth: true,
    skipUnauthorizedHandler: true,
  })
}

export async function saveScenario(workload) {
  return request('/api/scenarios', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
}

export async function getScenarios() {
  const data = await request('/api/scenarios', { auth: true })
  const rows = Array.isArray(data?.scenarios) ? data.scenarios : []
  return rows.map(normalizeScenario).filter(Boolean)
}

export async function getScenarioById(id) {
  const data = await request(`/api/scenarios/${encodeURIComponent(id)}`, { auth: true })
  return normalizeScenario(data?.scenario)
}

export async function updateScenario(id, workload) {
  const data = await request(`/api/scenarios/${encodeURIComponent(id)}`, {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(buildWorkloadPayload(workload)),
  })
  return {
    ...data,
    scenario: normalizeScenario(data?.scenario),
  }
}

export async function deleteScenario(id) {
  return request(`/api/scenarios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true,
  })
}

export async function compareScenarios(id1, id2) {
  return request(
    `/api/scenarios/compare/${encodeURIComponent(id1)}/${encodeURIComponent(id2)}`,
    { auth: true }
  )
}
