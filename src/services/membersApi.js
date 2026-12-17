// ============================================================
// Layanan data anggota  ->  MockAPI (https://mockapi.io)
//
// - Base URL : VITE_API_URL di .env (sama dengan projectsApi.js)
// - Endpoint : GET    {VITE_API_URL}/members       (daftar anggota)
//              POST   {VITE_API_URL}/members       (tambah anggota)
//              PUT    {VITE_API_URL}/members/:id   (edit anggota)
//              DELETE {VITE_API_URL}/members/:id   (hapus anggota)
// - Field    : id, name, githubUsername, role, skills[], bio, github, email, linkedin
//              (sama persis dengan kolom resource "members" di MockAPI)
// - Catatan  : "id" MockAPI ("1".."6") dipakai langsung sebagai id anggota, karena
//              proyek merujuk anggota lewat memberIds.
// - Avatar, nama lengkap, dan bio terbaru tetap datang dari GitHub (services/githubApi.js).
// ============================================================

// kind: 'config' | 'network' | 'http' | 'invalid'
export class MembersApiError extends Error {
  constructor(message, kind, status = null) {
    super(message)
    this.name = 'MembersApiError'
    this.kind = kind
    this.status = status
  }
}

const REQUEST_TIMEOUT_MS = 10000

function getBaseUrl() {
  const url = import.meta.env.VITE_API_URL
  return url ? url.trim().replace(/\/+$/, '') : ''
}

const text = (value) => (typeof value === 'string' ? value.trim() : '')

export function mapMember(raw) {
  return {
    id: Number(raw.id),
    name: text(raw.name),
    githubUsername: text(raw.githubUsername),
    role: text(raw.role) || 'Team Member',
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    bio: text(raw.bio),
    github: text(raw.github),
    email: text(raw.email),
    linkedin: text(raw.linkedin),
  }
}

// Kirim request dengan batas waktu + terjemahan error (dipakai GET, POST, PUT, DELETE)
async function request(path, { signal, ...options } = {}) {
  const baseUrl = getBaseUrl()
  if (!baseUrl) {
    throw new MembersApiError(
      'Alamat MockAPI belum diatur. Isi VITE_API_URL di file .env lalu jalankan ulang npm run dev.',
      'config',
    )
  }

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  signal?.addEventListener('abort', () => controller.abort(), { once: true })

  let response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, signal: controller.signal })
  } catch (error) {
    if (error?.name === 'AbortError' && !timedOut) throw error
    throw new MembersApiError(
      timedOut
        ? 'Server terlalu lama merespons. Coba lagi beberapa saat lagi.'
        : 'Tidak bisa terhubung ke server. Periksa koneksi internet.',
      'network',
    )
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const message =
      response.status === 404
        ? 'Data anggota tidak ditemukan di server (endpoint atau id anggota tidak ada).'
        : response.status === 429
          ? 'Terlalu banyak permintaan ke server. Coba lagi beberapa saat lagi.'
          : `Server mengembalikan error (status ${response.status}).`
    throw new MembersApiError(message, 'http', response.status)
  }

  try {
    return await response.json()
  } catch {
    throw new MembersApiError('Data anggota tidak valid.', 'invalid')
  }
}

function toMember(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new MembersApiError('Data anggota tidak valid.', 'invalid')
  }
  return mapMember(data)
}

const jsonBody = (method, fields) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(fields),
})

// GET /members
export async function fetchMembersData({ signal } = {}) {
  const data = await request('/members', { signal })
  if (!Array.isArray(data)) {
    throw new MembersApiError('Data anggota tidak valid.', 'invalid')
  }
  return data.map(mapMember).sort((a, b) => a.id - b.id)
}

// POST /members  (id dibuat otomatis oleh MockAPI)
export async function createMember(fields) {
  return toMember(await request('/members', jsonBody('POST', fields)))
}

// PUT /members/:id
export async function updateMember(id, fields) {
  return toMember(await request(`/members/${encodeURIComponent(id)}`, jsonBody('PUT', fields)))
}

// DELETE /members/:id
export async function deleteMember(id) {
  await request(`/members/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
