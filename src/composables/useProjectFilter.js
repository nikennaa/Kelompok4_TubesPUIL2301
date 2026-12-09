import { computed, ref, toValue } from 'vue'
import { useMembersStore } from '../stores/members'

export const ALL_MEMBERS = 'all'
export const ALL_CATEGORIES = 'All categories'

// State + logika pencarian dan filter Project Showcase.
// `projectsSource` = array proyek (atau ref/getter) dari store, bukan import data langsung.
export function useProjectFilter(projectsSource) {
  const membersStore = useMembersStore()

  const search = ref('')
  const memberFilter = ref(ALL_MEMBERS) // 'all' atau memberId (angka)
  const categoryFilter = ref(ALL_CATEGORIES)

  const memberOptions = computed(() =>
    membersStore.members.map((member) => ({ value: member.id, label: member.name })),
  )

  const categoryOptions = computed(() => [
    ALL_CATEGORIES,
    ...new Set(toValue(projectsSource).map((project) => project.category)),
  ])

  const filteredProjects = computed(() => {
    const keyword = search.value.trim().replace(/\s+/g, ' ').toLowerCase()

    return toValue(projectsSource).filter((project) => {
      const matchesSearch = `${project.title} ${project.summary}`.toLowerCase().includes(keyword)
      const matchesMember =
        memberFilter.value === ALL_MEMBERS || project.memberIds.includes(memberFilter.value)
      const matchesCategory =
        categoryFilter.value === ALL_CATEGORIES || project.category === categoryFilter.value

      return matchesSearch && matchesMember && matchesCategory
    })
  })

  const hasActiveFilters = computed(
    () =>
      search.value.trim() !== '' ||
      memberFilter.value !== ALL_MEMBERS ||
      categoryFilter.value !== ALL_CATEGORIES,
  )

  function resetFilters() {
    search.value = ''
    memberFilter.value = ALL_MEMBERS
    categoryFilter.value = ALL_CATEGORIES
  }

  return {
    search,
    memberFilter,
    categoryFilter,
    memberOptions,
    categoryOptions,
    filteredProjects,
    hasActiveFilters,
    resetFilters,
  }
}