<script setup>
import { computed, onMounted } from 'vue'
import { useProjectsStore } from '../stores/projects'
import { useProjectFilter } from '../composables/useProjectFilter'
import ProjectCard from '../components/project/ProjectCard.vue'
import AppButton from '../components/ui/AppButton.vue'

const store = useProjectsStore()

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
})
</script>

<template>
  <div>
    <section class="showcase-hero container">
      <span class="showcase-eyebrow">OUR WORK / SELECTED PROJECTS</span>
      <h1>Ideas made tangible.</h1>
      <p>Kumpulan proyek, eksplorasi, dan solusi digital dari anggota Kelompok 4.</p>
    </section>

    <section class="showcase-section container">
      <div class="showcase-heading">
        <h2>Projects Showcase</h2>
        <h3>Explore our projects</h3>
        <p>Cari proyek berdasarkan judul, kategori, atau anggota yang berkontribusi.</p>
      </div>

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
            placeholder="Cari proyek..."
            aria-label="Search projects"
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
    </section>
  </div>
</template>

<style scoped>
.showcase-hero {
  padding-block: 80px 20px;
}

.showcase-eyebrow {
  color: var(--ink);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.17em;
}

.showcase-hero h1 {
  max-width: 680px;
  margin-block: 18px;
  color: var(--pink);
  font: 800 clamp(38px, 5vw, 60px) / 1.1 Manrope, sans-serif;
  letter-spacing: -0.04em;
}

.showcase-hero > p {
  max-width: 560px;
  font-size: 14px;
  line-height: 1.85;
}

.showcase-section {
  padding-block: 80px;
}

.showcase-heading {
  margin-bottom: 36px;
}

.showcase-heading h2 {
  margin: 0 0 10px;
  color: var(--pink);
  font: 800 clamp(30px, 4vw, 44px) / 1.2 Manrope, sans-serif;
  letter-spacing: -0.03em;
}

.showcase-heading h3 {
  margin: 0 0 10px;
  font: 700 20px Manrope, sans-serif;
}

.showcase-heading p {
  max-width: 600px;
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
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
.showcase-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

/* ---------- Skeleton ---------- */
.showcase-skeleton {
  overflow: hidden;
  border: 1px solid var(--pink-line);
  border-radius: 17px;
  background: var(--white);
}

.showcase-skeleton-cover {
  height: 170px;
  background: var(--pink-soft);
}

.showcase-skeleton-body {
  display: grid;
  gap: 12px;
  padding: 23px;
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
  .showcase-hero {
    padding-top: 55px;
  }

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