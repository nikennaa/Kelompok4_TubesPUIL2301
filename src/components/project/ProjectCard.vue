<script setup>
import AppButton from '../ui/AppButton.vue'

defineProps({
  project: { type: Object, required: true },
})
</script>

<template>
  <article class="project-card">
    <div class="project-card-cover">
      <span class="project-card-cover-label">PROJECT / {{ project.id.toUpperCase() }}</span>
    </div>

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

      <!-- Sementara menuju 'projects'; ganti ke { name: 'project-detail', params: { id: project.id } }
           setelah route detail ada di main. -->
      <AppButton :to="{ name: 'projects' }" size="sm">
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
.project-card {
  overflow: hidden;
  border: 1px solid var(--pink-line);
  border-radius: 17px;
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

.project-card-cover {
  position: relative;
  height: 170px;
  overflow: hidden;
  padding: 20px;
  background: linear-gradient(135deg, var(--pink), var(--pink-deep));
}

.project-card-cover::after {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.18) 1px, transparent 1px);
  background-size: 28px 28px;
  content: '';
}

.project-card-cover-label {
  position: relative;
  z-index: 1;
  color: var(--white);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.15em;
  overflow-wrap: anywhere;
}

.project-card-content {
  padding: 23px;
}

.project-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 10px;
}

.project-card-title {
  margin: 12px 0 8px;
  font: 700 19px Manrope, sans-serif;
  overflow-wrap: anywhere;
}

.project-card-summary {
  min-height: 42px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.project-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 17px 0;
}

.project-card-tag {
  padding: 6px 9px;
  border: 1px solid var(--pink-line);
  border-radius: 6px;
  background: var(--pink-soft);
  color: var(--ink);
  font-size: 10px;
  overflow-wrap: anywhere;
}
</style>