const PROJECTS_URL = `${import.meta.env.BASE_URL}data/projects.json`

export async function fetchProjects({ signal } = {}) {
  let response
  try {
    response = await fetch(PROJECTS_URL, { signal })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new Error('Tidak bisa memuat data proyek. Periksa koneksi internet.')
  }

  if (!response.ok) {
    throw new Error(`Gagal memuat data proyek (status ${response.status}).`)
  }

  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    console.error('[projectsApi] Bukan JSON valid.', {
      url: response.url,
      contentType: response.headers.get('content-type'),
      awalIsi: text.slice(0, 150),
      error: error.message,
    })
    throw new Error('Data proyek tidak valid.')
  }

  if (!Array.isArray(data)) {
    console.error('[projectsApi] JSON bukan array.', { url: response.url })
    throw new Error('Data proyek tidak valid.')
  }

  return data
}