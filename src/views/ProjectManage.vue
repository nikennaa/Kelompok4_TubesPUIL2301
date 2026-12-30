<script setup>
// Halaman Kelola Proyek (CRUD ke MockAPI resource "projects")
//   Read   : GET    /projects      -> tabel daftar proyek
//   Create : tombol "Tambah Proyek" -> form (POST /projects)
//   Update : tombol "Edit"          -> form (PUT /projects/:id)
//   Delete : tombol "Hapus"         -> konfirmasi -> DELETE /projects/:id
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useMembersStore } from '../stores/members'
import { useProjectsStore } from '../stores/projects'

const projectsStore = useProjectsStore()
const membersStore = useMembersStore()

const search = ref('')
const confirmId = ref(null) // id proyek yang sedang dikonfirmasi untuk dihapus
const deletingId = ref(null)
const notice = ref({ type: '', text: '' })

const isLoading = computed(() => ['idle', 'loading'].includes(projectsStore.status))

const memberName = (id) =>
  membersStore.baseMembers.find((member) => member.id === Number(id))?.name ?? `#${id}`

const rows = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return projectsStore.projects.filter(
    (project) =>
      !keyword ||
      project.title.toLowerCase().includes(keyword) ||
      project.category.toLowerCase().includes(keyword),
  )
})

async function removeProject(project) {
  deletingId.value = project.id
  notice.value = { type: '', text: '' }
  try {
    await projectsStore.deleteProject(project.id)
    notice.value = { type: 'success', text: `Proyek "${project.title}" berhasil dihapus.` }
  } catch (error) {
    notice.value = { type: 'error', text: error.message || 'Gagal menghapus proyek.' }
  } finally {
    deletingId.value = null
    confirmId.value = null
  }
}

onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
  if (membersStore.status === 'idle') membersStore.fetchMembers()
})
</script>

<template>
  <div class="manage-bg">
    <section class="container manage-page">
      <nav class="detail-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><RouterLink :to="{ name: 'home' }">Home</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li><RouterLink :to="{ name: 'projects' }">Projects Showcase</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li aria-current="page">Kelola Proyek</li>
        </ol>
      </nav>

      <RouterLink :to="{ name: 'projects' }" class="detail-back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </svg>
        Back to projects
      </RouterLink>

      <header class="manage-head">
        <div>
          <span class="page-eyebrow">MANAGE DATA</span>
          <h1 class="manage-title">Kelola Proyek</h1>
          <p>Tambah, ubah, dan hapus data proyek. Semua perubahan tersimpan di MockAPI.</p>
        </div>
        <AppButton :to="{ name: 'project-create' }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          Tambah Proyek
        </AppButton>
      </header>

      <div class="manage-card">
        <div class="manage-toolbar">
          <input
            v-model="search"
            type="search"
            class="manage-search"
            placeholder="Cari judul atau kategori..."
            aria-label="Cari proyek"
            :disabled="isLoading"
          />
          <span class="manage-count" aria-live="polite">{{ rows.length }} proyek</span>
        </div>

        <p
          v-if="notice.text"
          :class="['manage-notice', { 'manage-notice--error': notice.type === 'error' }]"
          :role="notice.type === 'error' ? 'alert' : 'status'"
        >
          {{ notice.text }}
        </p>

        <p v-if="isLoading" class="manage-state" role="status">Memuat data proyek…</p>

        <div v-else-if="projectsStore.status === 'error'" class="manage-state" role="alert">
          <p>{{ projectsStore.errorMessage }}</p>
          <AppButton size="sm" @click="projectsStore.fetchProjects({ force: true })">Coba lagi</AppButton>
        </div>

        <p v-else-if="rows.length === 0" class="manage-state">Belum ada proyek yang cocok.</p>

        <div v-else class="manage-table-wrap">
          <table class="manage-table">
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">Judul Proyek</th>
                <th scope="col">Kategori</th>
                <th scope="col">Anggota</th>
                <th scope="col" class="manage-col-actions">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(project, index) in rows" :key="project.id">
                <td>{{ index + 1 }}</td>
                <td class="manage-cell-title">{{ project.title }}</td>
                <td><span class="manage-chip">{{ project.category }}</span></td>
                <td>{{ project.memberIds.map(memberName).join(', ') }}</td>
                <td class="manage-col-actions">
                  <div v-if="confirmId === project.id" class="manage-confirm">
                    <span>Hapus proyek ini?</span>
                    <button
                      type="button"
                      class="manage-action manage-action--danger"
                      :disabled="deletingId === project.id"
                      @click="removeProject(project)"
                    >
                      {{ deletingId === project.id ? 'Menghapus…' : 'Ya, hapus' }}
                    </button>
                    <button
                      type="button"
                      class="manage-action"
                      :disabled="deletingId === project.id"
                      @click="confirmId = null"
                    >
                      Batal
                    </button>
                  </div>
                  <div v-else class="manage-actions">
                    <RouterLink
                      class="manage-action"
                      :to="{ name: 'project-detail', params: { id: project.id } }"
                    >
                      Lihat
                    </RouterLink>
                    <RouterLink
                      class="manage-action"
                      :to="{ name: 'project-edit', params: { id: project.id } }"
                    >
                      Edit
                    </RouterLink>
                    <button
                      type="button"
                      class="manage-action manage-action--danger"
                      @click="confirmId = project.id"
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>
