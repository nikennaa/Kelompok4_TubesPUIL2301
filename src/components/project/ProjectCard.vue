<script setup>
import AppButton from '../ui/AppButton.vue'
import ProjectCover from './ProjectCover.vue'

defineProps({
  project: { type: Object, required: true },
})
</script>

<template>
  <article class="project-card">
    <ProjectCover :project="project" />

    <div class="project-card-content">
      <div class="project-card-meta">
        <span>{{ project.category }}</span>
        <span>{{ project.memberIds.length }} contributors</span>
      </div>

      <h3 class="project-card-title">{{ project.title }}</h3>
      <p class="project-card-summary">{{ project.summary }}</p>

      <div class="project-card-tags">
        <span v-for="tech in project.technologies" :key="tech" class="project-card-tag">
          {{ tech }}
        </span>
      </div>

      <AppButton :to="{ name: 'project-detail', params: { id: project.id } }" size="sm">
        View Detail Project
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M7 17 17 7" />
          <path d="M7 7h10v10" />
        </svg>
      </AppButton>
    </div>
  </article>
</template>

<style scoped>
/* Spacing mengikuti skala 8px: padding 24, jarak antar elemen 8/16 (proximity),
   body 14px, judul 20px, label kecil 12px (hierarki tipografi). */
.project-card {
  display: flex;
  height: 100%; /* semua card di satu baris sama tinggi (consistency) */
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--pink-line);
  border-radius: 16px;
  background: var(--white);
  transition:
    transform 0.25s,
    border-color 0.25s,
    box-shadow 0.25s;
}

.project-card:hover {
  transform: translateY(-5px);
  border-color: var(--pink);
  box-shadow: 0 12px 30px var(--pink-shadow);
}

.project-card-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  padding: 24px;
}

.project-card-meta {
  display: flex;
  width: 100%;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.project-card-title {
  margin: 8px 0;
  font: 700 20px / 1.3 Manrope, sans-serif;
  overflow-wrap: anywhere;
}

/* maks. 3 baris -> kurangi "noise" (heuristic 8), tinggi card tetap rata */
.project-card-summary {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.project-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 24px;
}

.project-card-tag {
  padding: 4px 8px;
  border: 1px solid var(--pink-line);
  border-radius: 6px;
  background: var(--pink-soft);
  color: var(--ink);
  font-size: 12px;
  overflow-wrap: anywhere;
}

/* tombol selalu di dasar card */
.project-card-content > :last-child {
  margin-top: auto;
}
</style>