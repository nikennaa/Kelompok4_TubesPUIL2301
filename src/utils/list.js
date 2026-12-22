// Ubah teks "a, b, a" menjadi array unik ['a', 'b'].
// Spasi dirapikan dan duplikat dibuang tanpa membedakan huruf besar/kecil
// ("Vue.js, vue.js" -> ['Vue.js']); penulisan pertama yang dipertahankan.
export function splitUnique(text, separator = ',') {
  const seen = new Set()
  return String(text ?? '')
    .split(separator)
    .map((item) => item.trim().replace(/\s+/g, ' '))
    .filter((item) => {
      const key = item.toLowerCase()
      if (!item || seen.has(key)) return false
      seen.add(key)
      return true
    })
}
