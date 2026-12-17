<script setup>
import { computed, onMounted } from 'vue'
import { featuredProjectIds } from '../../data/home'
import { useProjectsStore } from '../../stores/projects'
import ProjectCard from '../project/ProjectCard.vue'
import AppButton from '../ui/AppButton.vue'

// Memakai ProjectCard & data yang sama dengan halaman Projects Showcase
// (MockAPI lewat stores/projects.js), jadi tampilan dan cover foto selalu konsisten.
const store = useProjectsStore()

onMounted(() => {
  if (store.status === 'idle') store.fetchProjects()
})

const featured = computed(() =>
  featuredProjectIds.map((id) => store.getById(id)).filter(Boolean),
)
const isLoading = computed(() => store.status === 'idle' || store.status === 'loading')
const isError = computed(() => store.status === 'error')
</script>

<template>
  <section class="home-section home-section--tint">
    <div class="container">
      <div class="home-project-head">
        <header class="home-section-heading">
          <h2>Projects Highlight</h2>
          <h3>Featured Projects</h3>
          <p>Tiga proyek pilihan yang menjadi bagian dari perjalanan kami.</p>
        </header>

        <AppButton :to="{ name: 'projects' }" size="sm" class="home-project-more">
          Lihat selengkapnya
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </AppButton>
      </div>

      <div v-if="isLoading" class="home-project-grid" role="status" aria-label="Memuat proyek">
        <div v-for="n in 3" :key="n" class="home-project-skeleton" aria-hidden="true"></div>
      </div>

      <div v-else-if="isError" class="home-project-state" role="alert">
        <p>{{ store.errorMessage }}</p>
        <AppButton @click="store.fetchProjects({ force: true })">Try again</AppButton>
      </div>

      <div v-else class="home-project-grid">
        <ProjectCard v-for="project in featured" :key="project.id" :project="project" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-project-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 24px;
  margin-bottom: 36px;
}

.home-project-head .home-section-heading {
  margin-bottom: 0;
}

.home-project-more {
  flex-shrink: 0;
}

/* grid 12 kolom: 3 card (masing-masing 4 kolom), gap 24px */
.home-project-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.home-project-skeleton {
  min-height: 420px;
  border: 1px solid var(--pink-line);
  border-radius: 16px;
  background: var(--pink-soft);
}

.home-project-state {
  display: grid;
  justify-items: center;
  gap: 16px;
  padding: 48px 24px;
  border: 1px dashed var(--pink);
  border-radius: 16px;
  text-align: center;
}

.home-project-state p {
  margin: 0;
  font-size: 14px;
}

@media (max-width: 1000px) {
  .home-project-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .home-project-grid {
    grid-template-columns: 1fr;
  }
}
</style>
