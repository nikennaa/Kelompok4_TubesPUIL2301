<script setup>
import { computed, onMounted } from 'vue'
import { useProjectsStore } from '../stores/projects'
import { useMembersStore } from '../stores/members'
import { useProjectFilter } from '../composables/useProjectFilter'
import ProjectCard from '../components/project/ProjectCard.vue'
import ProjectSpotlight from '../components/project/ProjectSpotlight.vue'
import AppButton from '../components/ui/AppButton.vue'

const store = useProjectsStore()
const membersStore = useMembersStore()

const {
  search,
  memberFilter,
  categoryFilter,
  memberOptions,
  categoryOptions,
  filteredProjects,
  resetFilters,
} = useProjectFilter(() => store.projects)

const isLoading = computed(() => store.status === 'loading' || store.status === 'idle')
const isError = computed(() => store.status === 'error')
const isSuccess = computed(() => store.status === 'success')
const isSourceEmpty = computed(() => isSuccess.value && store.projects.length === 0)
const isFilteredEmpty = computed(
  () => isSuccess.value && store.projects.length > 0 && filteredProjects.value.length === 0,
)

onMounted(() => {
  if (store.status === 'idle') store.fetchProjects()
  // opsi filter kontributor berasal dari data anggota -> muat juga saat /project dibuka langsung
  if (membersStore.status === 'idle') membersStore.fetchMembers()
})
</script>

<template>
  <div>
    <section class="page-hero container">
      <div class="showcase-hero-copy">
        <span class="page-eyebrow">OUR WORK</span>
        <h1 class="page-title">Projects Showcase</h1>
        <p class="page-lead">
          Kumpulan proyek, eksplorasi, dan solusi digital dari anggota Kelompok 4.
        </p>
      </div>

      <!-- dokumentasi tiap proyek bergantian; klik -> detail proyek -->
      <ProjectSpotlight v-if="isSuccess" :projects="store.projects" />
    </section>

    <section class="showcase-section container">
      <div class="showcase-filter" role="search">
        <label class="showcase-search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="search"
            type="search"
            placeholder="Cari judul proyek atau teknologi..."
            aria-label="Cari judul proyek atau teknologi"
            :disabled="isLoading"
          />
        </label>

        <label class="showcase-select">
          <select v-model="categoryFilter" aria-label="Filter by category" :disabled="isLoading">
            <option v-for="item in categoryOptions" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>

        <label class="showcase-select">
          <select v-model="memberFilter" aria-label="Filter by contributor" :disabled="isLoading">
            <option value="all">All members</option>
            <option v-for="item in memberOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </label>

        <button class="showcase-reset" type="button" :disabled="isLoading" @click="resetFilters">
          Reset
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" role="status">
        <p class="showcase-results">Loading projects...</p>
        <div class="showcase-grid" aria-hidden="true">
          <div v-for="n in 3" :key="n" class="showcase-skeleton">
            <div class="showcase-skeleton-cover"></div>
            <div class="showcase-skeleton-body">
              <span class="showcase-skeleton-line"></span>
              <span class="showcase-skeleton-line showcase-skeleton-line-wide"></span>
              <span class="showcase-skeleton-line"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="isError" class="showcase-state" role="alert">
        <h3>Something went wrong</h3>
        <p>{{ store.errorMessage }}</p>
        <AppButton @click="store.fetchProjects({ force: true })">Try again</AppButton>
      </div>

      <!-- Empty: tidak ada data dari sumber -->
      <div v-else-if="isSourceEmpty" class="showcase-state">
        <h3>No projects yet</h3>
        <p>Proyek akan tampil di sini setelah ditambahkan.</p>
      </div>

      <!-- Success -->
      <template v-else>
        <div class="showcase-results" aria-live="polite">
          {{ filteredProjects.length }} project(s) found
        </div>

        <!-- Empty: hasil filter kosong -->
        <div v-if="isFilteredEmpty" class="showcase-state">
          <h3>No projects found</h3>
          <p>Coba gunakan kata kunci atau filter yang berbeda.</p>
          <AppButton variant="ghost" @click="resetFilters">Clear filters</AppButton>
        </div>

        <div v-else class="showcase-grid">
          <ProjectCard v-for="project in filteredProjects" :key="project.id" :project="project" />
        </div>
      </template>

      <!-- Masuk ke halaman CRUD proyek (tambah / edit / hapus) -->
      <div class="manage-entry">
        <AppButton :to="{ name: 'project-manage' }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          Kelola Proyek
        </AppButton>
      </div>
    </section>
  </div>
</template>

<style scoped>

.showcase-section {
  padding-block: 40px 80px;
}

/* ---------- Filter ---------- */
.showcase-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--pink-line);
  border-radius: 14px;
  background: var(--white);
}

.showcase-search,
.showcase-select {
  display: flex;
  height: 44px;
  align-items: center;
  gap: 9px;
  padding-inline: 12px;
  border: 1px solid var(--pink-line);
  border-radius: 9px;
  background: var(--white);
  color: var(--ink);
}

.showcase-search:focus-within,
.showcase-select:focus-within {
  border-color: var(--pink);
}

.showcase-search {
  min-width: 220px;
  flex: 1;
}

.showcase-search input {
  width: 100%;
  border: 0;
  outline: 0;
  background: none;
  color: var(--ink);
  font-size: 12px;
}

.showcase-search input::placeholder {
  color: var(--ink);
  opacity: 0.55;
}

.showcase-select select {
  max-width: 170px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ink);
  font-size: 12px;
}

.showcase-select option {
  background: var(--white);
  color: var(--ink);
}

.showcase-reset {
  padding: 10px;
  border: 0;
  background: none;
  color: var(--pink);
  font-size: 12px;
  font-weight: 700;
}

.showcase-reset:hover:not(:disabled) {
  text-decoration: underline;
}

.showcase-filter :disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.showcase-results {
  margin-block: 20px;
  font-size: 12px;
}

/* ---------- Grid ---------- */
/* Grid 12 kolom: card = 4 kolom (3 per baris). Tablet 8 kolom: 2 per baris. Mobile 4 kolom: 1 per baris. */
.showcase-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

@media (max-width: 1000px) {
  .showcase-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* ---------- Skeleton ---------- */
.showcase-skeleton {
  overflow: hidden;
  border: 1px solid var(--pink-line);
  border-radius: 17px;
  background: var(--white);
}

.showcase-skeleton-cover {
  aspect-ratio: 2 / 1; /* sama dengan cover card */
  background: var(--pink-soft);
}

.showcase-skeleton-body {
  display: grid;
  gap: 12px;
  padding: 24px;
}

.showcase-skeleton-line {
  height: 12px;
  border-radius: 6px;
  background: var(--pink-soft);
}

.showcase-skeleton-line-wide {
  width: 70%;
  height: 18px;
}

.showcase-skeleton-cover,
.showcase-skeleton-line {
  animation: showcase-pulse 1.4s ease-in-out infinite;
}

@keyframes showcase-pulse {
  50% {
    opacity: 0.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .showcase-skeleton-cover,
  .showcase-skeleton-line {
    animation: none;
  }
}

/* ---------- State (error / kosong) ---------- */
.showcase-state {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 55px 20px;
  border: 1px dashed var(--pink);
  border-radius: 16px;
  text-align: center;
}

.showcase-state h3 {
  margin: 0;
  font: 700 19px Manrope, sans-serif;
}

.showcase-state p {
  max-width: 420px;
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

/* ---------- Responsive ---------- */
@media (max-width: 700px) {

  .showcase-section {
    padding-block: 60px;
  }

  .showcase-grid {
    grid-template-columns: 1fr;
  }

  .showcase-filter {
    align-items: stretch;
  }

  .showcase-search {
    flex-basis: 100%;
  }

  .showcase-select {
    flex: 1;
  }

  .showcase-select select {
    width: 100%;
    max-width: 100%;
  }
}
</style>