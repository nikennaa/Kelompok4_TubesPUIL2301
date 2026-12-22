<script setup>
// Form Tambah / Edit data proyek (bagian dari halaman Kelola Proyek)
//   - Tambah : route 'project-create'  ->  POST {VITE_API_URL}/projects
//   - Edit   : route 'project-edit'    ->  PUT  {VITE_API_URL}/projects/:id
// Field form = field resource "projects" di MockAPI:
//   title, summary, category, technologies[], memberIds[], background, goals, features[],
//   contributions[{ memberId, role }], screenshots[{ src, caption }], repoUrl, demoUrl
// Status: loading / error / not found (data proyek), lalu saat menyimpan:
// idle -> saving -> success (kembali ke Kelola Proyek) | error (pesan, form tetap terbuka)
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useMembersStore } from '../stores/members'
import { useProjectsStore } from '../stores/projects'
import { splitUnique } from '../utils/list'

const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()
const membersStore = useMembersStore()

const isCreate = computed(() => route.name === 'project-create')
const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => (isCreate.value ? null : projectsStore.getById(projectId.value)))

// Form TAMBAH tidak butuh daftar proyek, jadi tetap tampil walau GET /projects
// masih memuat atau gagal. Status loading/error hanya menahan form EDIT.
const isLoading = computed(
  () => !isCreate.value && ['idle', 'loading'].includes(projectsStore.status),
)
const isError = computed(() => !isCreate.value && projectsStore.status === 'error')
const isNotFound = computed(
  () => !isCreate.value && projectsStore.status === 'success' && !project.value,
)
const showForm = computed(() => !isLoading.value && !isError.value && !isNotFound.value)

const saveStatus = ref('idle') // 'idle' | 'saving' | 'success' | 'error'
const saveError = ref('')
const form = reactive({
  title: '',
  summary: '',
  category: '',
  technologies: '',
  background: '',
  goals: '',
  features: '',
  screenshots: '',
  repoUrl: '',
  demoUrl: '',
})
// peran tiap anggota yang dicentang: { [memberId]: 'Frontend Developer' }
const contributors = reactive({})

const members = computed(() => membersStore.baseMembers)

const splitLines = (text) =>
  String(text)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

function toggleMember(id, checked) {
  if (checked) contributors[id] = contributors[id] ?? 'Contributor'
  else delete contributors[id]
}

// Isi form dari data proyek (sekali, setelah data tersedia)
const filledFor = ref('')
function fillForm() {
  const current = project.value
  if (!current || filledFor.value === current.id) return

  form.title = current.title
  form.summary = current.summary
  form.category = current.category
  form.technologies = current.technologies.join(', ')
  form.background = current.background
  form.goals = Array.isArray(current.goals) ? current.goals.join('\n') : current.goals
  form.features = current.features.join('\n')
  form.screenshots = current.screenshots
    .map((shot) => (shot.caption ? `${shot.src} | ${shot.caption}` : shot.src))
    .join('\n')
  form.repoUrl = current.repoUrl
  form.demoUrl = current.demoUrl

  current.memberIds.forEach((id) => {
    const found = current.contributions.find((item) => Number(item.memberId) === Number(id))
    contributors[Number(id)] = found?.role || 'Contributor'
  })
  filledFor.value = current.id
}

function buildPayload() {
  const memberIds = Object.keys(contributors)
    .map(Number)
    .sort((a, b) => a - b)

  return {
    title: form.title.trim(),
    summary: form.summary.trim(),
    category: form.category.trim(),
    technologies: splitUnique(form.technologies), // "Vue.js, Vue.js" -> ['Vue.js']
    memberIds,
    background: form.background.trim(),
    goals: form.goals.trim(),
    features: splitLines(form.features),
    contributions: memberIds.map((memberId) => ({
      memberId,
      role: String(contributors[memberId] ?? '').trim() || 'Contributor',
    })),
    screenshots: splitLines(form.screenshots).map((line) => {
      const [src, ...rest] = line.split('|')
      return { src: src.trim(), caption: rest.join('|').trim() }
    }),
    repoUrl: form.repoUrl.trim(),
    demoUrl: form.demoUrl.trim(),
  }
}

async function saveProject() {
  if (saveStatus.value === 'saving' || saveStatus.value === 'success') return
  if (!isCreate.value && !project.value) return

  if (!form.title.trim() || !form.category.trim()) {
    saveStatus.value = 'error'
    saveError.value = 'Judul dan kategori proyek wajib diisi.'
    return
  }
  if (Object.keys(contributors).length === 0) {
    saveStatus.value = 'error'
    saveError.value = 'Pilih minimal satu anggota yang terlibat di proyek ini.'
    return
  }

  saveStatus.value = 'saving'
  saveError.value = ''
  try {
    if (isCreate.value) await projectsStore.createProject(buildPayload())
    else await projectsStore.updateProject(project.value.id, buildPayload())
    saveStatus.value = 'success'
    setTimeout(() => router.push({ name: 'project-manage' }), 900)
  } catch (error) {
    saveStatus.value = 'error'
    saveError.value = error.message || 'Gagal menyimpan data proyek.'
  }
}

function retryLoad() {
  projectsStore.fetchProjects({ force: true })
}

watch(project, fillForm)

onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
  if (membersStore.status === 'idle') membersStore.fetchMembers()
  fillForm()
})
</script>

<template>
  <!-- 1. Loading state -->
  <section
    v-if="isLoading"
    class="container detail-page"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <p class="detail-loading-label">Loading project...</p>
    <div class="detail-skeleton-breadcrumb" aria-hidden="true" />
    <div class="detail-skeleton-card" aria-hidden="true" />
  </section>

  <!-- 2. Error state -->
  <section v-else-if="isError" class="container detail-page">
    <div class="detail-state-card" role="alert">
      <h1>Failed to load project</h1>
      <p>{{ projectsStore.errorMessage || 'Unable to load project right now.' }}</p>
      <div class="detail-state-actions">
        <AppButton @click="retryLoad">Try again</AppButton>
        <AppButton :to="{ name: 'project-manage' }" variant="ghost">Kembali ke Kelola Proyek</AppButton>
      </div>
    </div>
  </section>

  <!-- 3. Not found state -->
  <section v-else-if="isNotFound" class="container detail-page">
    <div class="detail-state-card detail-not-found">
      <h1>Project not found</h1>
      <p>The project you are looking for does not exist or may have been removed.</p>
      <div class="detail-state-actions">
        <AppButton :to="{ name: 'project-manage' }">Kembali ke Kelola Proyek</AppButton>
      </div>
    </div>
  </section>

  <!-- 4. Form -->
  <div v-else-if="showForm" class="detail-edit-bg">
    <section class="container detail-page">
      <nav class="detail-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <RouterLink :to="{ name: 'home' }">Home</RouterLink>
          </li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li>
            <RouterLink :to="{ name: 'projects' }">Projects Showcase</RouterLink>
          </li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li>
            <RouterLink :to="{ name: 'project-manage' }">Kelola Proyek</RouterLink>
          </li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li aria-current="page">{{ isCreate ? 'Tambah' : 'Edit' }}</li>
        </ol>
      </nav>

      <RouterLink :to="{ name: 'project-manage' }" class="detail-back-link">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </svg>
        Kembali ke Kelola Proyek
      </RouterLink>

      <form class="detail-edit-form" @submit.prevent="saveProject">
        <div class="detail-edit-head">
          <span class="detail-eyebrow">{{ isCreate ? 'ADD PROJECT' : 'EDIT PROJECT' }}</span>
          <h1>{{ isCreate ? 'Tambah proyek baru' : 'Edit data proyek' }}</h1>
          <p>Data disimpan ke MockAPI dan langsung terlihat di semua halaman.</p>
        </div>

        <div class="detail-edit-fields">
          <label>Judul <small>(wajib)</small>
            <input v-model="form.title" type="text" required />
          </label>
          <label>Kategori <small>(wajib)</small>
            <input v-model="form.category" type="text" list="project-categories" required />
            <datalist id="project-categories">
              <option v-for="item in projectsStore.categories" :key="item" :value="item" />
            </datalist>
          </label>
          <label class="detail-edit-wide">Ringkasan
            <textarea v-model="form.summary" rows="4" />
          </label>
          <label class="detail-edit-wide">Teknologi <small>(pisahkan dengan koma)</small>
            <input v-model="form.technologies" type="text" placeholder="Vue.js, Laravel, MySQL" />
          </label>

          <fieldset class="detail-edit-wide manage-members-field">
            <legend>
              Anggota &amp; peran kontribusi
              <small>(centang anggota yang terlibat, lalu isi perannya)</small>
            </legend>
            <p v-if="membersStore.status === 'loading' || membersStore.status === 'idle'">
              Memuat data anggota…
            </p>
            <p v-else-if="membersStore.status === 'error'" role="alert">
              {{ membersStore.errorMessage }}
            </p>
            <div v-else class="manage-members-list">
              <div v-for="member in members" :key="member.id" class="manage-member-row">
                <label class="manage-member-check">
                  <input
                    type="checkbox"
                    :checked="member.id in contributors"
                    @change="toggleMember(member.id, $event.target.checked)"
                  />
                  {{ member.name }}
                </label>
                <input
                  v-if="member.id in contributors"
                  v-model="contributors[member.id]"
                  type="text"
                  :aria-label="`Peran ${member.name}`"
                  placeholder="Peran, mis. Frontend Developer"
                />
              </div>
            </div>
          </fieldset>

          <label class="detail-edit-wide">Latar belakang
            <textarea v-model="form.background" rows="5" />
          </label>
          <label class="detail-edit-wide">Tujuan <small>(satu per baris)</small>
            <textarea v-model="form.goals" rows="4" />
          </label>
          <label class="detail-edit-wide">Fitur <small>(satu per baris)</small>
            <textarea v-model="form.features" rows="4" />
          </label>
          <label class="detail-edit-wide">Screenshot
            <small>(satu per baris: /images/projects/slug/file.jpg | keterangan)</small>
            <textarea v-model="form.screenshots" rows="4" />
          </label>
          <label>URL repository
            <input v-model="form.repoUrl" type="url" placeholder="https://" />
          </label>
          <label>URL demo
            <input v-model="form.demoUrl" type="url" placeholder="https://" />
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
          {{ isCreate ? 'Proyek berhasil ditambahkan.' : 'Perubahan berhasil disimpan.' }}
          Kembali ke Kelola Proyek…
        </p>

        <div class="detail-edit-actions">
          <AppButton :to="{ name: 'project-manage' }" variant="ghost" size="sm">Batal</AppButton>
          <AppButton
            type="submit"
            size="sm"
            :disabled="saveStatus === 'saving' || saveStatus === 'success'"
          >
            {{ saveStatus === 'saving' ? 'Menyimpan…' : isCreate ? 'Tambah Proyek' : 'Simpan' }}
          </AppButton>
        </div>
      </form>
    </section>
  </div>
</template>
