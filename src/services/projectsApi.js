// ============================================================
// Layanan data proyek  ->  MockAPI (https://mockapi.io)
//
// - Base URL : dibaca dari .env  ->  VITE_API_URL=https://<id>.mockapi.io/api/v1
//              (lihat .env.example; file .env tidak ikut di-commit)
// - Endpoint : GET    {VITE_API_URL}/projects       (daftar proyek)
//              POST   {VITE_API_URL}/projects       (tambah proyek)
//              PUT    {VITE_API_URL}/projects/:id   (edit proyek)
//              DELETE {VITE_API_URL}/projects/:id   (hapus proyek)
// - Catatan  : nama kolom di MockAPI sama persis dengan nama field JSON (Modul 6).
//              "id" berisi slug (mis. "er-wedding") yang dipakai di URL dan data unggulan Home.
//              Proyek baru (POST) mendapat id otomatis dari MockAPI (angka), karena MockAPI
//              mengabaikan id yang dikirim. Semua field harus dikirim saat POST, sebab field
//              yang kosong akan diisi nilai contoh oleh MockAPI.
// ============================================================

const REQUEST_TIMEOUT_MS = 10000

// kind: 'config' | 'network' | 'http' | 'invalid'
export class ProjectsApiError extends Error {
  constructor(message, kind, status = null) {
    super(message)
    this.name = 'ProjectsApiError'
    this.kind = kind
    this.status = status
  }
}

function getBaseUrl() {
  const url = import.meta.env.VITE_API_URL
  return url ? url.trim().replace(/\/+$/, '') : ''
}

const asArray = (value) => (Array.isArray(value) ? value : [])

// id anggota dari API bisa angka (2) atau string ("2") -> selalu jadikan angka
const toMemberId = (value) => Number(value)
const asMemberIds = (value) =>
  asArray(value)
    .map(toMemberId)
    .filter((id) => Number.isInteger(id) && id > 0)

// Ambil hanya field yang dibutuhkan UI (nama field MockAPI -> nama field aplikasi)
export function mapProject(raw) {
  return {
    id: String(raw.id),
    title: raw.title ?? '',
    summary: raw.summary ?? '',
    category: raw.category ?? '',
    technologies: asArray(raw.technologies),
    memberIds: asMemberIds(raw.memberIds),
    background: raw.background ?? '',
    goals: raw.goals ?? '',
    features: asArray(raw.features),
    contributions: asArray(raw.contributions)
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({ ...item, memberId: toMemberId(item.memberId) })),
    screenshots: asArray(raw.screenshots),
    repoUrl: raw.repoUrl ?? '',
    demoUrl: raw.demoUrl ?? '',
  }
}

// Kirim request dengan batas waktu + terjemahan error (dipakai GET dan PUT)
async function request(path, { signal, ...options } = {}) {
  const baseUrl = getBaseUrl()
  if (!baseUrl) {
    throw new ProjectsApiError(
      'Alamat MockAPI belum diatur. Isi VITE_API_URL di file .env lalu jalankan ulang npm run dev.',
      'config',
    )
  }

  // Batas waktu: server yang tidak menjawab dianggap gagal, supaya status "loading" tidak menggantung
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
    throw new ProjectsApiError(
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
        ? 'Data proyek tidak ditemukan di server (endpoint atau id proyek tidak ada).'
        : response.status === 429
          ? 'Terlalu banyak permintaan ke server. Coba lagi beberapa saat lagi.'
          : `Server mengembalikan error (status ${response.status}).`
    throw new ProjectsApiError(message, 'http', response.status)
  }

  try {
    return await response.json()
  } catch {
    throw new ProjectsApiError('Data proyek tidak valid.', 'invalid')
  }
}

// GET /projects
export async function fetchProjects({ signal } = {}) {
  const data = await request('/projects', { signal })
  if (!Array.isArray(data)) {
    throw new ProjectsApiError('Data proyek tidak valid.', 'invalid')
  }
  return data.map(mapProject)
}

// PUT /projects/:id  (id tidak bisa diubah; field lain yang dikirim akan diperbarui)
export async function updateProject(id, fields) {
  const data = await request(`/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ProjectsApiError('Data proyek tidak valid.', 'invalid')
  }
  return mapProject(data)
}

// POST /projects  (id dibuat otomatis oleh MockAPI)
export async function createProject(fields) {
  const data = await request('/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ProjectsApiError('Data proyek tidak valid.', 'invalid')
  }
  return mapProject(data)
}

// DELETE /projects/:id
export async function deleteProject(id) {
  await request(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
