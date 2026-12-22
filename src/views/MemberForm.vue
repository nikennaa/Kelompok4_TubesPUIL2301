<script setup>
// Form Tambah / Edit data anggota (bagian dari halaman Kelola Anggota)
//   - Tambah : route 'member-create'  ->  POST {VITE_API_URL}/members
//   - Edit   : route 'member-edit'    ->  PUT  {VITE_API_URL}/members/:id
// Field form = field resource "members" di MockAPI:
//   name, githubUsername, role, skills[], bio, github, email, linkedin
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useMembersStore } from '../stores/members'
import { splitUnique } from '../utils/list'
import { toMailto, toSafeUrl } from '../utils/safeLink'

const route = useRoute()
const router = useRouter()
const store = useMembersStore()

const isCreate = computed(() => route.name === 'member-create')
const member = computed(() => (isCreate.value ? null : store.getRawById(route.params.id)))

// Form TAMBAH tidak butuh data anggota yang sudah ada, jadi tetap tampil walau GET /members
// masih memuat atau gagal. Status loading/error hanya menahan form EDIT.
const isLoading = computed(() => !isCreate.value && ['idle', 'loading'].includes(store.status))
const isError = computed(() => !isCreate.value && store.status === 'error')
const isNotFound = computed(
  () => !isCreate.value && ['success', 'empty'].includes(store.status) && !member.value,
)
const showForm = computed(() => !isLoading.value && !isError.value && !isNotFound.value)

const saveStatus = ref('idle') // 'idle' | 'saving' | 'success' | 'error'
const saveError = ref('')
const form = reactive({
  name: '',
  githubUsername: '',
  role: '',
  skills: '',
  bio: '',
  github: '',
  email: '',
  linkedin: '',
})

const filledFor = ref(null)
function fillForm() {
  const current = member.value
  if (!current || filledFor.value === current.id) return

  form.name = current.name
  form.githubUsername = current.githubUsername
  form.role = current.role
  form.skills = current.skills.join(', ')
  form.bio = current.bio
  // link dirapikan jadi https://... ('#' atau link tidak valid -> kosong) agar lolos validasi type="url"
  form.github = toSafeUrl(current.github)
  form.email = current.email
  form.linkedin = toSafeUrl(current.linkedin)
  filledFor.value = current.id
}

// Isi otomatis link GitHub dari username bila link masih kosong
function syncGithubLink() {
  const username = form.githubUsername.trim()
  if (username && (!form.github.trim() || form.github.trim() === '#')) {
    form.github = `https://github.com/${username}`
  }
}

function buildPayload() {
  return {
    name: form.name.trim(),
    githubUsername: form.githubUsername.trim(),
    role: form.role.trim(),
    skills: splitUnique(form.skills), // duplikat dibuang
    bio: form.bio.trim(),
    github: toSafeUrl(form.github),
    email: form.email.trim(),
    linkedin: toSafeUrl(form.linkedin),
  }
}

async function saveMember() {
  if (saveStatus.value === 'saving' || saveStatus.value === 'success') return
  if (!isCreate.value && !member.value) return

  if (!form.name.trim() || !form.role.trim()) {
    saveStatus.value = 'error'
    saveError.value = 'Nama dan peran anggota wajib diisi.'
    return
  }

  // link boleh kosong, tetapi bila diisi harus http(s) / email yang valid (tolak javascript: dll.)
  const filled = (value) => !['', '#'].includes(value.trim())
  const invalid = [
    filled(form.github) && !toSafeUrl(form.github) && 'Link GitHub',
    filled(form.linkedin) && !toSafeUrl(form.linkedin) && 'LinkedIn',
    filled(form.email) && !toMailto(form.email) && 'Email',
  ].filter(Boolean)
  if (invalid.length) {
    saveStatus.value = 'error'
    saveError.value = `${invalid.join(', ')} tidak valid. Gunakan alamat https:// atau email yang benar.`
    return
  }

  saveStatus.value = 'saving'
  saveError.value = ''
  try {
    if (isCreate.value) await store.createMember(buildPayload())
    else await store.updateMember(member.value.id, buildPayload())
    saveStatus.value = 'success'
    setTimeout(() => router.push({ name: 'member-manage' }), 900)
  } catch (error) {
    saveStatus.value = 'error'
    saveError.value = error.message || 'Gagal menyimpan data anggota.'
  }
}

watch(member, fillForm)

onMounted(() => {
  if (store.status === 'idle') store.fetchMembers()
  fillForm()
})
</script>

<template>
  <section v-if="isLoading" class="container detail-page" role="status" aria-busy="true">
    <p class="detail-loading-label">Memuat data anggota…</p>
    <div class="detail-skeleton-card" aria-hidden="true" />
  </section>

  <section v-else-if="isError" class="container detail-page">
    <div class="detail-state-card" role="alert">
      <h1>Gagal memuat data anggota</h1>
      <p>{{ store.errorMessage }}</p>
      <div class="detail-state-actions">
        <AppButton @click="store.fetchMembers({ force: true })">Coba lagi</AppButton>
        <AppButton :to="{ name: 'member-manage' }" variant="ghost">Kembali ke Kelola Anggota</AppButton>
      </div>
    </div>
  </section>

  <section v-else-if="isNotFound" class="container detail-page">
    <div class="detail-state-card detail-not-found">
      <h1>Anggota tidak ditemukan</h1>
      <p>Data anggota yang dicari tidak ada atau sudah dihapus.</p>
      <div class="detail-state-actions">
        <AppButton :to="{ name: 'member-manage' }">Kembali ke Kelola Anggota</AppButton>
      </div>
    </div>
  </section>

  <div v-else-if="showForm" class="detail-edit-bg">
    <section class="container detail-page">
      <nav class="detail-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><RouterLink :to="{ name: 'home' }">Home</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li><RouterLink :to="{ name: 'about' }">About Team</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li><RouterLink :to="{ name: 'member-manage' }">Kelola Anggota</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li aria-current="page">{{ isCreate ? 'Tambah' : 'Edit' }}</li>
        </ol>
      </nav>

      <RouterLink :to="{ name: 'member-manage' }" class="detail-back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </svg>
        Kembali ke Kelola Anggota
      </RouterLink>

      <form class="detail-edit-form" @submit.prevent="saveMember">
        <div class="detail-edit-head">
          <span class="detail-eyebrow">{{ isCreate ? 'ADD MEMBER' : 'EDIT MEMBER' }}</span>
          <h1>{{ isCreate ? 'Tambah anggota baru' : 'Edit data anggota' }}</h1>
          <p>
            Data disimpan ke MockAPI. Foto profil diambil otomatis dari akun GitHub sesuai
            username.
          </p>
        </div>

        <div class="detail-edit-fields">
          <label>Nama <small>(wajib, nama panggilan / lengkap)</small>
            <input v-model="form.name" type="text" required />
          </label>
          <label>Peran <small>(wajib)</small>
            <input v-model="form.role" type="text" placeholder="Frontend Developer" required />
          </label>
          <label class="detail-edit-wide">Keahlian <small>(pisahkan dengan koma)</small>
            <input v-model="form.skills" type="text" placeholder="UI/UX Design, Frontend" />
          </label>
          <label class="detail-edit-wide">Bio
            <textarea v-model="form.bio" rows="4" />
          </label>
          <label>Username GitHub
            <input v-model="form.githubUsername" type="text" placeholder="username" @blur="syncGithubLink" />
          </label>
          <label>Link GitHub
            <input v-model="form.github" type="url" placeholder="https://github.com/username" />
          </label>
          <label>Email
            <input v-model="form.email" type="email" placeholder="nama@email.com" />
          </label>
          <label>LinkedIn
            <input v-model="form.linkedin" type="url" placeholder="https://www.linkedin.com/in/..." />
          </label>
        </div>

        <p
          v-if="saveStatus === 'error'"
          class="detail-edit-message detail-edit-message--error"
          role="alert"
        >
          {{ saveError }}
        </p>
        <p v-else-if="saveStatus === 'success'" class="detail-edit-message" role="status">
          {{ isCreate ? 'Anggota berhasil ditambahkan.' : 'Perubahan berhasil disimpan.' }}
          Kembali ke Kelola Anggota…
        </p>

        <div class="detail-edit-actions">
          <AppButton :to="{ name: 'member-manage' }" variant="ghost" size="sm">Batal</AppButton>
          <AppButton
            type="submit"
            size="sm"
            :disabled="saveStatus === 'saving' || saveStatus === 'success'"
          >
            {{ saveStatus === 'saving' ? 'Menyimpan…' : isCreate ? 'Tambah Anggota' : 'Simpan' }}
          </AppButton>
        </div>
      </form>
    </section>
  </div>
</template>
