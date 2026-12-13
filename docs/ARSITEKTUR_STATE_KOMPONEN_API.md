# Dokumentasi Teknis — Website Portfolio Kelompok 4

Dokumen ini membahas tiga poin pitch deck:

- **Poin 4 — Component Architecture**
- **Poin 5 — User Flow & State Management** (diagram ada di [`diagram/user-flow.png`](diagram/user-flow.png))
- **Poin 6 — API Integration & Data**

Stack: **Vue 3 (Composition API, `<script setup>`) + Vue Router 5 + Pinia 4 + Vite 8**.
Data diambil dari **MockAPI** (resource `/projects` dan `/members`) dan **GitHub REST API** (`/users/{username}`).

![User Flow Diagram](diagram/user-flow.png)

---

## 1. State Management

State aplikasi dibagi menjadi tiga lapis:

| Lapis | Lokasi | Isi | Cakupan |
| --- | --- | --- | --- |
| **Global store (Pinia)** | `src/stores/projects.js`, `src/stores/members.js` | data dari API, status request, pesan error | dipakai bersama oleh semua halaman |
| **Shared composable** | `src/composables/useProjectFilter.js` | kata kunci pencarian, filter kategori, filter anggota | modul-level, jadi filter tetap tersimpan saat pindah halaman |
| **Local component state** | di dalam tiap view / komponen (`ref`, `reactive`, `computed`) | state UI: menu mobile, lightbox, form edit, status simpan, carousel | hanya untuk komponen itu |

Pinia didaftarkan di `src/main.js`:

```js
const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
```

### 1.1 Store `projects` — `src/stores/projects.js`

Store bergaya *setup store* (`defineStore('projects', () => { ... })`).

| State / getter / action | Jenis | Keterangan |
| --- | --- | --- |
| `status` | `ref` | `'idle' \| 'loading' \| 'success' \| 'error'` |
| `errorMessage` | `ref` | pesan error untuk ditampilkan ke pengguna |
| `projects` | `ref([])` | daftar proyek hasil `GET /projects` |
| `categories` | `computed` | daftar kategori unik dari `projects` |
| `getById(id)` | fungsi | cari satu proyek berdasarkan slug id (dipakai Detail, Edit, Highlight Home) |
| `fetchProjects({ force })` | action async | ambil data; **tidak request ulang** jika sudah `success` (cache di memori), kecuali `force: true` (tombol *Try again*) |
| `updateProject(id, fields)` | action async | `PUT /projects/:id`, lalu mengganti item di `projects` sehingga UI langsung berubah |

```js
async function fetchProjects({ force = false } = {}) {
  if (status.value === 'loading') return              // cegah request ganda
  if (status.value === 'success' && !force) return    // pakai data yang sudah ada

  status.value = 'loading'
  errorMessage.value = ''
  try {
    projects.value = await fetchProjectsApi()
    status.value = 'success'
  } catch (error) {
    errorMessage.value = error.message || 'Terjadi kesalahan saat memuat proyek.'
    status.value = 'error'
  }
}
```

Diagram state `status` proyek:

```
idle ──fetchProjects()──▶ loading ──berhasil──▶ success
                             │                     │
                             └──gagal──▶ error ────┘ (Try again → fetchProjects({ force: true }))
```

### 1.2 Store `members` — `src/stores/members.js`

Menggabungkan **dua sumber API**: MockAPI (data utama) dan GitHub (avatar, nama, bio).

| State / getter / action | Jenis | Keterangan |
| --- | --- | --- |
| `status` | `ref` | `'idle' \| 'loading' \| 'success' \| 'error' \| 'empty'` (status data MockAPI) |
| `errorMessage` | `ref` | pesan error MockAPI |
| `baseMembers` | `ref([])` | data mentah dari `GET /members` (privat, tidak di-*return*) |
| `githubStatus` | `ref` | `'idle' \| 'loading' \| 'success' \| 'error'` (status request GitHub) |
| `profiles` | `ref({})` | `{ [username]: profil GitHub }` |
| `failures` | `ref({})` | `{ [username]: GithubApiError }` |
| `members` | `computed` | **hasil gabungan** MockAPI + GitHub (nama, `shortName`, `avatarUrl`, `bio`, `githubUrl`, `fromGithub`) |
| `failedCount`, `githubErrorMessage` | `computed` | jumlah profil GitHub yang gagal + pesan error pertama |
| `fetchMembers({ force })` | action | ambil `/members`, lalu memanggil `fetchGithubProfiles()` di latar belakang |
| `fetchGithubProfiles({ force })` | action | ambil semua profil GitHub dengan `Promise.allSettled` |

Poin penting:

- **Progressive loading** — kartu anggota langsung tampil setelah MockAPI berhasil (`status = 'success'`), avatar GitHub menyusul.
- **Gagal sebagian tidak merusak UI** — `Promise.allSettled` membuat satu username yang gagal tidak menggagalkan anggota lain. `githubStatus = 'error'` hanya jika *semua* gagal; kartu tetap tampil memakai data MockAPI.
- **Fallback data** di getter `members`: `name: profile?.name || member.name`, `bio: profile?.bio || member.bio`.

```js
const results = await Promise.allSettled(
  withUsername.map((member) => fetchGithubUser(member.githubUsername, { force })),
)
results.forEach((result, index) => {
  const username = withUsername[index].githubUsername
  if (result.status === 'fulfilled') nextProfiles[username] = mapGithubUser(result.value)
  else nextFailures[username] = result.reason
})
githubStatus.value = Object.keys(nextProfiles).length === 0 ? 'error' : 'success'
```

### 1.3 Composable `useProjectFilter` — `src/composables/useProjectFilter.js`

State filter Projects Showcase. Variabel `search`, `memberFilter`, `categoryFilter` dideklarasikan **di luar fungsi** (level modul), jadi nilainya bertahan saat pengguna membuka Detail lalu kembali ke Showcase.

| State / computed | Keterangan |
| --- | --- |
| `search` | kata kunci (dicocokkan ke `title` + `summary`, *case-insensitive*) |
| `categoryFilter` | default `'All categories'` |
| `memberFilter` | default `'all'`, atau `memberId` |
| `memberOptions` | opsi dropdown anggota, dari `membersStore.members` |
| `categoryOptions` | opsi dropdown kategori, dari daftar proyek |
| `filteredProjects` | hasil gabungan ketiga filter |
| `hasActiveFilters` | `true` bila ada filter aktif |
| `resetFilters()` | mengembalikan semua filter ke default (tombol *Clear filters*) |

### 1.4 State lokal di komponen

| File | State | Fungsi |
| --- | --- | --- |
| `components/app/Navbar.vue` | `menuOpen` | buka/tutup menu hamburger (mobile) |
| `views/ProjectShowcase.vue` | `isLoading`, `isError`, `isSuccess`, `isSourceEmpty`, `isFilteredEmpty` (computed) | memilih tampilan: skeleton / error / kosong / grid |
| `views/ProjectDetail.vue` | `isLoading`, `isError`, `isNotFound`, `activeShotIndex`, `lightboxDialog`, `failedAvatars`, `failedScreenshots` | state halaman, lightbox screenshot, fallback gambar gagal |
| `views/ProjectEdit.vue` | `form` (reactive), `saveStatus` (`idle \| saving \| success \| error`), `saveError`, `filledFor` | form edit dan status penyimpanan |
| `views/Contact.vue` | `requestedId`, `activeId` (dari query `?member=`), `failedAvatars` | sorot + scroll ke kartu anggota yang dipilih |
| `components/team/MemberCard.vue` | `photoFailed` | ganti foto dengan inisial bila gagal dimuat |
| `components/project/ProjectCover.vue` | `active`, `failed` | slideshow foto cover per kartu |
| `components/project/ProjectSpotlight.vue` | `active`, `drag`, `dragging`, `failed` | carousel: autoplay, drag/swipe, keyboard |

### 1.5 Contoh state yang mengendalikan UI

**Projects Showcase** (`src/views/ProjectShowcase.vue`):

```vue
<div v-if="isLoading" role="status"> <!-- 3 skeleton card --> </div>
<div v-else-if="isError" class="showcase-state" role="alert">
  <AppButton @click="store.fetchProjects({ force: true })">Try again</AppButton>
</div>
<div v-else-if="isSourceEmpty" class="showcase-state"> ... </div>
<template v-else>
  <div v-if="isFilteredEmpty" class="showcase-state">
    <AppButton variant="ghost" @click="resetFilters">Clear filters</AppButton>
  </div>
  <div v-else class="showcase-grid">
    <ProjectCard v-for="project in filteredProjects" :key="project.id" :project="project" />
  </div>
</template>
```

**Project Edit** (`src/views/ProjectEdit.vue`) — `saveStatus`:

```
idle ──Simpan──▶ (judul kosong?) ──ya──▶ error ("Judul proyek tidak boleh kosong.")
                      │tidak
                      ▼
                   saving ──PUT berhasil──▶ success ──900 ms──▶ redirect ke Project Detail
                      └──PUT gagal──▶ error (pesan tampil, form tetap terbuka)
```

Tombol submit dinonaktifkan selama `saving` / `success`, sehingga tidak ada request ganda.

---

## 2. Component Architecture

### 2.1 Struktur folder

```
src/
├── main.js                 # bootstrap: createApp + Pinia + Router
├── App.vue                 # <RouterView /> root
├── router/index.js         # definisi route + scrollBehavior
├── layouts/
│   └── MainLayout.vue      # kerangka: Navbar + <main><RouterView/></main> + Footer
├── views/                  # 1 file = 1 halaman (route)
│   ├── Home.vue
│   ├── AboutTeam.vue
│   ├── ProjectShowcase.vue
│   ├── ProjectDetail.vue
│   ├── ProjectEdit.vue
│   └── Contact.vue
├── components/
│   ├── app/                # bagian layout global
│   │   ├── Navbar.vue
│   │   └── Footer.vue
│   ├── home/               # section khusus Home
│   │   ├── TeamIdentity.vue
│   │   ├── TeamOrbit.vue
│   │   ├── TeamSummary.vue
│   │   ├── TeamValues.vue
│   │   └── ProjectHighlight.vue
│   ├── project/            # komponen domain proyek
│   │   ├── ProjectCard.vue
│   │   ├── ProjectCover.vue
│   │   └── ProjectSpotlight.vue
│   ├── team/
│   │   └── MemberCard.vue
│   └── ui/                 # komponen UI generik (reusable murni)
│       ├── AppButton.vue
│       ├── SectionHeading.vue
│       └── SocialIcon.vue
├── composables/useProjectFilter.js
├── stores/                 # Pinia: projects.js, members.js
├── services/               # pemanggil API: projectsApi.js, membersApi.js, githubApi.js
├── data/                   # data statis: navigation.js, home.js, value.js
└── assets/                 # CSS per halaman / komponen
```

### 2.2 Pola arsitektur

Alur dependensi satu arah:

```
views / components  ──▶  stores (Pinia)  ──▶  services (fetch API)  ──▶  MockAPI / GitHub
        ▲                    │
        └──── reaktif ───────┘
```

- **Views** hanya mengatur tampilan per halaman dan memanggil action store.
- **Stores** menyimpan state bersama dan memutuskan kapan request dikirim (cache, `force`).
- **Services** khusus komunikasi HTTP: membangun URL, timeout, mapping field, menerjemahkan error. Tidak tahu apa-apa soal UI.
- **Data statis** (`src/data`) dipisah supaya menu atau proyek unggulan cukup diubah di satu tempat.

### 2.3 Hierarki komponen per halaman

```
App
└── MainLayout
    ├── Navbar                      (data: navLinks)
    ├── <RouterView>
    │   ├── Home
    │   │   ├── TeamIdentity ── AppButton, TeamOrbit
    │   │   ├── TeamSummary  ── AppButton
    │   │   ├── TeamValues               (data: teamValues)
    │   │   └── ProjectHighlight ── ProjectCard ── ProjectCover, AppButton
    │   ├── AboutTeam ── MemberCard ── AppButton ; AppButton (Try again)
    │   ├── ProjectShowcase ── ProjectSpotlight, ProjectCard ── ProjectCover, AppButton
    │   ├── ProjectDetail ── AppButton (+ lightbox <dialog>)
    │   ├── ProjectEdit   ── AppButton (+ <form>)
    │   └── Contact       ── SocialIcon
    └── Footer                      (data: navLinks)
```

### 2.4 Reusable component

| Komponen | Props | Dipakai di | Fungsi |
| --- | --- | --- | --- |
| **`ui/AppButton.vue`** | `to` (String/Object), `variant` (`primary`/`ghost`), `size` (`md`/`sm`), `type` | TeamIdentity, TeamSummary, ProjectHighlight, ProjectCard, MemberCard, AboutTeam, ProjectShowcase, ProjectDetail, ProjectEdit | Satu komponen untuk dua peran: jika `to` diisi → render `<RouterLink>`, jika tidak → `<button>`. Isi tombol lewat `<slot />` |
| **`ui/SocialIcon.vue`** | `name` (`github`/`linkedin`/`mail`), `size` | Contact | Ikon SVG inline tanpa library ikon |
| **`ui/SectionHeading.vue`** | `title`, `subtitle`, `description` | **belum dipakai** di halaman mana pun (heading saat ini ditulis langsung di tiap view) | Judul section yang konsisten; subtitle/description opsional (`v-if`) |
| **`project/ProjectCard.vue`** | `project` (Object, required) | ProjectShowcase **dan** ProjectHighlight (Home) | Kartu proyek: cover, kategori, judul, ringkasan, tag teknologi, tombol *View Detail Project* |
| **`project/ProjectCover.vue`** | `project`, `interval` (default 3500) | ProjectCard | Slideshow foto `screenshots` (crossfade); jalan hanya saat terlihat (IntersectionObserver), menghormati `prefers-reduced-motion`, fallback gradient bila tidak ada foto |
| **`project/ProjectSpotlight.vue`** | `projects` (Array), `interval` (default 2800) | ProjectShowcase | Carousel dokumentasi; autoplay + drag/swipe + panah keyboard; tiap foto link ke detail |
| **`team/MemberCard.vue`** | `member` (Object, required) | AboutTeam | Kartu anggota: foto/inisial, peran, skill, bio, tombol *Contact {nama}* → `/contact?member=id` |
| **`app/Navbar.vue`, `app/Footer.vue`** | — | MainLayout (semua halaman) | Navigasi global; keduanya membaca `navLinks` yang sama dari `data/navigation.js` |

Contoh implementasi `AppButton.vue`:

```vue
<script setup>
const props = defineProps({
  to: { type: [String, Object], default: null },
  variant: { type: String, default: 'primary', validator: (v) => ['primary', 'ghost'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['md', 'sm'].includes(v) },
  type: { type: String, default: 'button' },
})
</script>

<template>
  <RouterLink v-if="to" :to="to" :class="classes"><slot /></RouterLink>
  <button v-else :type="props.type" :class="classes"><slot /></button>
</template>
```

Contoh penggunaan:

```vue
<AppButton :to="{ name: 'about' }">Meet Our Team</AppButton>             <!-- link -->
<AppButton variant="ghost" size="sm" @click="retry">Try again</AppButton> <!-- tombol -->
<AppButton type="submit" size="sm" :disabled="saveStatus === 'saving'">Simpan</AppButton>
```

Contoh reuse `ProjectCard` di dua halaman berbeda:

```vue
<!-- ProjectShowcase.vue -->
<ProjectCard v-for="project in filteredProjects" :key="project.id" :project="project" />

<!-- home/ProjectHighlight.vue -->
<ProjectCard v-for="project in featured" :key="project.id" :project="project" />
```

### 2.5 Routing — `src/router/index.js`

| Path | Name | View | Catatan |
| --- | --- | --- | --- |
| `/` | — | — | redirect ke `/home` |
| `/home` | `home` | `Home.vue` | |
| `/about` | `about` | `AboutTeam.vue` | |
| `/project` | `projects` | `ProjectShowcase.vue` | |
| `/project-showcase/:id` | `project-detail` | `ProjectDetail.vue` | `:id` = slug proyek |
| `/project-showcase/:id/edit-1` | `project-edit` | `ProjectEdit.vue` | tidak ada tautan; hanya lewat URL langsung |
| `/contact` | `contact` | `Contact.vue` | query `?member=id` untuk scroll ke kartu |
| `/:pathMatch(.*)*` | — | — | URL tidak dikenal → `/home` |

Semua view di-*lazy load* (`component: () => import(...)`) dan dibungkus `MainLayout`. `scrollBehavior` membuat halaman selalu mulai dari atas, kecuali `/contact?member=id` yang scroll halus ke `#member-{id}`.

---

## 3. API Integration & Data

### 3.1 Ringkasan endpoint

| # | Method | Endpoint | Service (file) | Dipanggil oleh | Kegunaan |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `{VITE_API_URL}/projects` | `src/services/projectsApi.js` → `fetchProjects()` | `stores/projects.js` → `fetchProjects()` | daftar semua proyek |
| 2 | `PUT` | `{VITE_API_URL}/projects/:id` | `src/services/projectsApi.js` → `updateProject()` | `stores/projects.js` → `updateProject()` (dari `ProjectEdit.vue`) | mengubah data proyek |
| 3 | `GET` | `{VITE_API_URL}/members` | `src/services/membersApi.js` → `fetchMembersData()` | `stores/members.js` → `fetchMembers()` | daftar anggota tim |
| 4 | `GET` | `https://api.github.com/users/{username}` | `src/services/githubApi.js` → `fetchGithubUser()` | `stores/members.js` → `fetchGithubProfiles()` | avatar, nama lengkap, bio GitHub |

Base URL MockAPI dibaca dari environment variable (file `.env`, tidak di-commit; contoh di `.env.example`):

```env
VITE_API_URL=https://<project-id>.mockapi.io/api/v1
```

### 3.2 Data yang dikelola

**Resource `projects` (MockAPI)** — setelah dipetakan oleh `mapProject()`:

| Field | Tipe | Contoh / keterangan |
| --- | --- | --- |
| `id` | string | slug, mis. `"er-wedding"`, dipakai di URL detail |
| `title`, `summary`, `category` | string | `"Fullstack Website"`, `"Android Development"`, ... |
| `technologies` | string[] | `["Laravel", "MySQL"]` |
| `memberIds` | number[] | relasi ke `members.id` |
| `background`, `goals` | string | teks latar belakang & tujuan |
| `features` | string[] | daftar fitur |
| `contributions` | `{ memberId, role }[]` | peran tiap anggota di proyek |
| `screenshots` | `{ src, caption }[]` | foto dokumentasi (cover, carousel, lightbox) |
| `repoUrl`, `demoUrl` | string | tautan eksternal (opsional) |

Contoh request–response:

```http
GET {VITE_API_URL}/projects
```

```json
[
  {
    "id": "dompit",
    "title": "DOMPIT",
    "summary": "Aplikasi pencatatan keuangan berbasis web ...",
    "category": "Fullstack Website",
    "technologies": ["Laravel", "MySQL"],
    "memberIds": [3],
    "features": ["Pencatatan pemasukan dan pengeluaran", "Riwayat transaksi"],
    "contributions": [{ "memberId": 3, "role": "Contributor" }],
    "screenshots": [],
    "repoUrl": "",
    "demoUrl": ""
  }
]
```

```http
PUT {VITE_API_URL}/projects/dompit
Content-Type: application/json

{ "title": "DOMPIT", "summary": "...", "technologies": ["Laravel", "MySQL"], "features": [...], "screenshots": [{ "src": "...", "caption": "..." }], ... }
```

Response `PUT` = objek proyek yang sudah diperbarui, lalu menggantikan item lama di store.

> File `public/data/projects.json` berisi salinan data proyek dengan struktur yang sama (data awal untuk mengisi resource MockAPI). Aplikasi tidak membaca file ini; semua data proyek diambil dari MockAPI.

**Resource `members` (MockAPI)** — `mapMember()`:

| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | number | `"1".."6"` dikonversi ke angka |
| `name` | string | nama (cadangan jika nama GitHub kosong) |
| `githubUsername` | string | kunci untuk request GitHub |
| `role` | string | default `"Team Member"` |
| `skills` | string[] | tag keahlian |
| `bio` | string | cadangan jika bio GitHub kosong |
| `github`, `email`, `linkedin` | string | tautan kontak |

**GitHub `/users/{username}`** — `mapGithubUser()` hanya mengambil field yang dipakai UI:

| Field GitHub | Field aplikasi |
| --- | --- |
| `login` | `username` |
| `name` | `name` |
| `bio` | `bio` |
| `avatar_url` (diminta ukuran `s=600`) | `avatarUrl` |
| `html_url` | `profileUrl` |

### 3.3 Kode implementasi integrasi API

#### a) `src/services/projectsApi.js` — request dasar + timeout + error

```js
const REQUEST_TIMEOUT_MS = 10000

function getBaseUrl() {
  const url = import.meta.env.VITE_API_URL
  return url ? url.trim().replace(/\/+$/, '') : ''
}

async function request(path, { signal, ...options } = {}) {
  const baseUrl = getBaseUrl()
  if (!baseUrl) {
    throw new ProjectsApiError('Alamat MockAPI belum diatur. Isi VITE_API_URL di file .env ...', 'config')
  }

  // timeout 10 detik supaya status "loading" tidak menggantung
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, REQUEST_TIMEOUT_MS)

  let response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, signal: controller.signal })
  } catch (error) {
    throw new ProjectsApiError(
      timedOut ? 'Server terlalu lama merespons. ...' : 'Tidak bisa terhubung ke server. ...',
      'network',
    )
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const message =
      response.status === 404 ? 'Data proyek tidak ditemukan di server ...'
      : response.status === 429 ? 'Terlalu banyak permintaan ke server. ...'
      : `Server mengembalikan error (status ${response.status}).`
    throw new ProjectsApiError(message, 'http', response.status)
  }
  return await response.json()
}

// GET /projects
export async function fetchProjects({ signal } = {}) {
  const data = await request('/projects', { signal })
  if (!Array.isArray(data)) throw new ProjectsApiError('Data proyek tidak valid.', 'invalid')
  return data.map(mapProject)
}

// PUT /projects/:id
export async function updateProject(id, fields) {
  const data = await request(`/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
  return mapProject(data)
}
```

#### b) `src/services/membersApi.js` — `GET /members`

Pola yang sama (timeout 10 detik, error `config | network | http | invalid`), lalu hasil diurutkan berdasarkan id:

```js
export async function fetchMembersData({ signal } = {}) {
  // ... cek baseUrl, AbortController + timeout ...
  response = await fetch(`${baseUrl}/members`, { signal: controller.signal })
  // ... terjemahkan status 404 / 429 / lainnya ...
  const data = await response.json()
  if (!Array.isArray(data)) throw new MembersApiError('Data anggota tidak valid.', 'invalid')
  return data.map(mapMember).sort((a, b) => a.id - b.id)
}
```

#### c) `src/services/githubApi.js` — GitHub + cache `sessionStorage`

GitHub tanpa token dibatasi **60 request/jam per IP**, jadi hasilnya di-cache 15 menit:

```js
const BASE_URL = 'https://api.github.com'
const CACHE_TTL_MS = 15 * 60 * 1000

async function request(path, { force = false, signal } = {}) {
  const cacheKey = `github-api:${path}`
  if (!force) {
    const cached = readCache(cacheKey)          // sessionStorage
    if (cached) return cached
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal,
  })
  if (!response.ok) throw toApiError(response) // 404 / rate-limit / http

  const data = await response.json()
  writeCache(cacheKey, data)
  return data
}

export function fetchGithubUser(username, options) {
  return request(`/users/${encodeURIComponent(username)}`, options)
}
```

`toApiError()` membaca header `x-ratelimit-remaining` dan `x-ratelimit-reset` agar pesan error bisa menyebut jam kuota pulih, mis. *"Batas request GitHub habis. Coba lagi sekitar pukul 14.30."*

#### d) Pemanggilan dari komponen

Komponen tidak memanggil `fetch` langsung; cukup memanggil action store di `onMounted`, dan hanya jika data belum pernah dimuat:

```js
// src/views/ProjectShowcase.vue
onMounted(() => {
  if (store.status === 'idle') store.fetchProjects()
})

// src/views/ProjectDetail.vue
onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
  if (membersStore.status === 'idle') membersStore.fetchMembers()
})

// src/views/ProjectEdit.vue
await projectsStore.updateProject(project.value.id, { title: form.title.trim(), ... })
```

### 3.4 Penanganan loading / error / empty

| Kondisi | Asal | Tampilan di UI |
| --- | --- | --- |
| **Loading** | `status === 'idle' \| 'loading'` | skeleton card (Showcase, Home, Detail) / teks "Memuat…" (About, Contact) |
| **Error koneksi / timeout** | `ProjectsApiError` / `MembersApiError` kind `network` | pesan error + tombol **Try again** (`fetch...({ force: true })`) |
| **Error HTTP 404 / 429 / lainnya** | kind `http` | pesan sesuai status code |
| **Data tidak valid** | kind `invalid` | "Data proyek/anggota tidak valid." |
| **`.env` belum diisi** | kind `config` | instruksi mengisi `VITE_API_URL` |
| **Data kosong** | `projects.length === 0` / `status === 'empty'` | pesan "belum ada data" |
| **Hasil filter kosong** | `filteredProjects.length === 0` | pesan + tombol **Clear filters** |
| **Proyek tidak ditemukan** | `status === 'success' && !getById(id)` | halaman *Not found* + Back to projects / Go to home |
| **GitHub gagal sebagian** | `failures` | info jumlah profil gagal; kartu tetap tampil dengan data MockAPI |
| **GitHub gagal semua / rate limit** | `githubStatus === 'error'` | pesan + tombol coba lagi; foto diganti inisial |
| **Gambar gagal dimuat** | event `@error` pada `<img>` | foto dilewati (cover/carousel) atau diganti inisial (avatar) |
| **Simpan gagal (Edit)** | `saveStatus === 'error'` | pesan di bawah form, form tetap terbuka |
