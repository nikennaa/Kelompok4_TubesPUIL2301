// ============================================================
// Validasi tautan dari data MockAPI sebelum dipasang di href.
//
// Data link (GitHub, LinkedIn, repo, demo) bisa diubah siapa saja lewat halaman Kelola,
// jadi jangan langsung dipakai: skema berbahaya seperti "javascript:alert(1)" atau
// "data:..." harus ditolak. Hanya http:// dan https:// yang diizinkan.
// Link tanpa skema (mis. "linkedin.com/in/nama" atau "www.linkedin.com/in/nama")
// dilengkapi menjadi https:// supaya tidak dibaca browser sebagai alamat relatif.
// ============================================================

const SCHEME = /^[a-z][a-z0-9+.-]*:/i
const EMAIL = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]+$/

// Kembalikan URL http(s) yang aman, atau '' bila kosong / '#' / tidak valid / skema lain
export function toSafeUrl(value) {
  if (typeof value !== 'string') return ''
  const raw = value.trim()
  if (!raw || raw === '#') return ''

  let candidate = raw
  if (!SCHEME.test(raw)) {
    // tanpa skema: hanya diterima bila mirip nama domain (ada titik, tanpa spasi)
    if (/\s/.test(raw) || !/^[^/]+\.[^/]+/.test(raw.replace(/^\/\//, ''))) return ''
    candidate = `https://${raw.replace(/^\/\//, '')}`
  }

  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    if (!url.hostname.includes('.')) return ''
    return url.href
  } catch {
    return ''
  }
}

// Kembalikan "mailto:..." untuk email yang valid, atau ''
export function toMailto(value) {
  if (typeof value !== 'string') return ''
  const email = value.trim()
  return EMAIL.test(email) ? `mailto:${email}` : ''
}
