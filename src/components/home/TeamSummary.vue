<script setup>
import { computed, onMounted } from 'vue'
import { useMembersStore } from '../../stores/members'
import { useProjectsStore } from '../../stores/projects'
import AppButton from '../ui/AppButton.vue'

// Ringkasan dihitung dari data API (MockAPI) lewat store, bukan dari array lokal.
const membersStore = useMembersStore()
const projectsStore = useProjectsStore()

onMounted(() => {
  if (membersStore.status === 'idle') membersStore.fetchMembers()
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
})

const membersLoading = computed(() => ['idle', 'loading'].includes(membersStore.status))
const projectsLoading = computed(() => ['idle', 'loading'].includes(projectsStore.status))

// nama pendek: 'ALIFFIA HUMAIRA' -> 'ALIFFIA'
const memberNames = computed(() =>
  membersStore.members.map((member) => member.name.split(' ')[0].toUpperCase()).join(', '),
)

const categorySummary = computed(() => {
  const counts = {}
  projectsStore.projects.forEach((project) => {
    counts[project.category] = (counts[project.category] || 0) + 1
  })

  return Object.entries(counts)
    .map(([category, total]) => `${category} (${total})`)
    .join(', ')
})
</script>

<template>
  <section class="home-section home-section--tint">
    <div class="container">
      <header class="home-section-heading">
        <h2>Ringkasan</h2>
      </header>

      <div class="home-summary-grid">
        <div class="home-summary-item">
          <h3>Total Anggota Kelompok</h3>

          <template v-if="membersLoading">
            <strong class="home-summary-number">…</strong>
            <p role="status">Memuat data anggota…</p>
          </template>

          <template v-else-if="membersStore.status === 'error'">
            <strong class="home-summary-number">–</strong>
            <p role="alert">{{ membersStore.errorMessage }}</p>
            <AppButton variant="ghost" size="sm" @click="membersStore.fetchMembers({ force: true })">
              Coba lagi
            </AppButton>
          </template>

          <template v-else>
            <strong class="home-summary-number">{{ membersStore.members.length }}</strong>
            <p>{{ membersStore.members.length }} anggota: {{ memberNames }}.</p>
          </template>
        </div>

        <div class="home-summary-item">
          <h3>Total Proyek</h3>

          <template v-if="projectsLoading">
            <strong class="home-summary-number">…</strong>
            <p role="status">Memuat data proyek…</p>
          </template>

          <template v-else-if="projectsStore.status === 'error'">
            <strong class="home-summary-number">–</strong>
            <p role="alert">{{ projectsStore.errorMessage }}</p>
            <AppButton variant="ghost" size="sm" @click="projectsStore.fetchProjects({ force: true })">
              Coba lagi
            </AppButton>
          </template>

          <template v-else>
            <strong class="home-summary-number">{{ projectsStore.projects.length }}</strong>
            <p>{{ projectsStore.projects.length }} proyek dengan kategori: {{ categorySummary }}.</p>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 48px;
}

.home-summary-item h3 {
  margin: 0 0 6px;
  font:
    700 20px Manrope,
    sans-serif;
}

.home-summary-number {
  display: block;
  margin-bottom: 8px;
  color: var(--ink);
  font:
    800 64px / 1.1 Manrope,
    sans-serif;
}

.home-summary-item p {
  max-width: 460px;
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
}

@media (max-width: 700px) {
  .home-summary-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }
}
</style>
