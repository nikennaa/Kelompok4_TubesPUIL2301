import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchProjects as fetchProjectsApi } from '../services/projectsApi'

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

  return { status, errorMessage, projects, categories, getById, fetchProjects }
})