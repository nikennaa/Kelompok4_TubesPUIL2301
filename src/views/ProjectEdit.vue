<script setup>
// Halaman Edit data proyek  ->  PUT {VITE_API_URL}/projects/:id (MockAPI)
// Status: loading / error / not found (data proyek), lalu saat menyimpan:
// idle -> saving -> success (kembali ke detail) | error (pesan, form tetap terbuka)
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useProjectsStore } from '../stores/projects'

const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()

const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => projectsStore.getById(projectId.value))

const isLoading = computed(
  () => projectsStore.status === 'idle' || projectsStore.status === 'loading',
)
const isError = computed(() => projectsStore.status === 'error')
const isNotFound = computed(() => projectsStore.status === 'success' && !project.value)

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

const splitLines = (text) =>
  String(text)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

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
  filledFor.value = current.id
}

async function saveProject() {
  if (saveStatus.value === 'saving' || saveStatus.value === 'success' || !project.value) return

  if (!form.title.trim()) {
    saveStatus.value = 'error'
    saveError.value = 'Judul proyek tidak boleh kosong.'
    return
  }

  saveStatus.value = 'saving'
  saveError.value = ''
  try {
    await projectsStore.updateProject(project.value.id, {
      title: form.title.trim(),
      summary: form.summary.trim(),
      category: form.category.trim(),
      technologies: form.technologies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      background: form.background.trim(),
      goals: form.goals.trim(),
      features: splitLines(form.features),
      screenshots: splitLines(form.screenshots).map((line) => {
        const [src, ...rest] = line.split('|')
        return { src: src.trim(), caption: rest.join('|').trim() }
      }),
      repoUrl: form.repoUrl.trim(),
      demoUrl: form.demoUrl.trim(),
    })
    saveStatus.value = 'success'
    setTimeout(() => router.push({ name: 'project-detail', params: { id: projectId.value } }), 900)
  } catch (error) {
    saveStatus.value = 'error'
    saveError.value = error.message || 'Gagal menyimpan perubahan.'
  }
}

function retryLoad() {
  projectsStore.fetchProjects({ force: true })
}

watch(project, fillForm)

onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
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
        <AppButton :to="{ name: 'projects' }" variant="ghost">Back to projects</AppButton>
      </div>
    </div>
  </section>

  <!-- 3. Not found state -->
  <section v-else-if="isNotFound" class="container detail-page">
    <div class="detail-state-card detail-not-found">
      <h1>Project not found</h1>
      <p>The project you are looking for does not exist or may have been removed.</p>
      <div class="detail-state-actions">
        <AppButton :to="{ name: 'projects' }">Back to projects</AppButton>
      </div>
    </div>
  </section>

  <!-- 4. Form -->
  <div v-else-if="project" class="detail-edit-bg">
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
          <RouterLink :to="{ name: 'project-detail', params: { id: project.id } }">
            {{ project.title }}
          </RouterLink>
        </li>
        <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
        <li aria-current="page">Edit</li>
      </ol>
    </nav>

    <RouterLink
      :to="{ name: 'project-detail', params: { id: project.id } }"
      class="detail-back-link"
    >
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
      Back to project detail
    </RouterLink>

    <form class="detail-edit-form" @submit.prevent="saveProject">
      <div class="detail-edit-head">
        <span class="detail-eyebrow">EDIT PROJECT</span>
        <h1>Edit data proyek</h1>
        <p>Perubahan disimpan ke MockAPI dan langsung terlihat di semua halaman.</p>
      </div>

      <div class="detail-edit-fields">
        <label>Judul
          <input v-model="form.title" type="text" required />
        </label>
        <label>Kategori
          <input v-model="form.category" type="text" />
        </label>
        <label class="detail-edit-wide">Ringkasan
          <textarea v-model="form.summary" rows="4" />
        </label>
        <label class="detail-edit-wide">Teknologi <small>(pisahkan dengan koma)</small>
          <input v-model="form.technologies" type="text" />
        </label>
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
        Perubahan berhasil disimpan. Kembali ke detail proyek…
      </p>

      <div class="detail-edit-actions">
        <AppButton
          :to="{ name: 'project-detail', params: { id: project.id } }"
          variant="ghost"
          size="sm"
        >
          Batal
        </AppButton>
        <AppButton type="submit" size="sm" :disabled="saveStatus === 'saving' || saveStatus === 'success'">
          {{ saveStatus === 'saving' ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </section>
  </div>
</template>
