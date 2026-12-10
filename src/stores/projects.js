import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchProjects as fetchProjectsApi, updateProject as updateProjectApi } from '../services/projectsApi'

export const useProjectsStore = defineStore('projects', () => {
  const status = ref('idle') // 'idle' | 'loading' | 'success' | 'error'
  const errorMessage = ref('')
  const projects = ref([])

  const categories = computed(() => [...new Set(projects.value.map((project) => project.category))])

  function getById(id) {
    return projects.value.find((project) => project.id === id) ?? null
  }

  async function fetchProjects({ force = false } = {}) {
    if (status.value === 'loading') return
    if (status.value === 'success' && !force) return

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

  // Edit data proyek -> PUT ke MockAPI, lalu perbarui store agar UI langsung berubah.
  // Error dilempar ke pemanggil (form edit menampilkan pesannya sendiri).
  async function updateProject(id, fields) {
    const saved = await updateProjectApi(id, fields)
    const index = projects.value.findIndex((project) => project.id === id)
    if (index !== -1) projects.value[index] = saved
    return saved
  }

  return { status, errorMessage, projects, categories, getById, fetchProjects, updateProject }
})