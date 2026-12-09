<script setup>
import { computed, onMounted, reactive, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useMembersStore } from '../stores/members'
import { useProjectsStore } from '../stores/projects'

const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()
const membersStore = useMembersStore()

const projectId = computed(() => route.params.id)
const project = computed(() => projectsStore.getById(projectId.value))
const isLoading = computed(
  () => projectsStore.status === 'idle' || projectsStore.status === 'loading',
)
const isError = computed(() => projectsStore.status === 'error')
const isNotFound = computed(() => projectsStore.status === 'success' && !project.value)
const backToProjectsHref = computed(() => router.resolve({ name: 'projects' }).href)
const screenshots = computed(() => project.value?.screenshots ?? [])
const failedAvatars = reactive(new Set())
const failedScreenshots = reactive(new Set())

const contributorRows = computed(() => {
  if (!project.value) return []

  const contributions =
    project.value.contributions?.length > 0
      ? project.value.contributions
      : (project.value.memberIds ?? []).map((memberId) => ({ memberId, role: 'Contributor' }))

  return contributions.map(({ memberId, role }) => {
    const member = membersStore.members.find((item) => item.id === memberId)
    const name = member?.name || `Member ${memberId}`

    return {
      id: memberId,
      name,
      avatarUrl: member?.avatarUrl,
      initial: name.charAt(0).toUpperCase() || '?',
      role: role || 'Contributor',
    }
  })
})

watch(projectId, () => {
  failedAvatars.clear()
  failedScreenshots.clear()
})

onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
  if (membersStore.status === 'idle') membersStore.fetchProfiles()
})

function handleBackClick(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return
  }

  event.preventDefault()
  const previousPath = window.history.state?.back
  const projectsPath = router.resolve({ name: 'projects' }).path

  if (
    typeof previousPath === 'string' &&
    (previousPath === projectsPath ||
      previousPath.startsWith(`${projectsPath}?`) ||
      previousPath.startsWith(`${projectsPath}#`))
  ) {
    router.back()
    return
  }

  router.push({ name: 'projects' })
}
</script>

<template>
  <section v-if="isLoading" class="container detail-state-card" role="status">
    <span class="detail-state-icon" aria-hidden="true">
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12"
        />
      </svg>
    </span>
    <p>Loading project...</p>
  </section>

  <section v-else-if="isError" class="container detail-state-card" role="alert">
    <h1>Unable to load project</h1>
    <p>{{ projectsStore.errorMessage }}</p>
    <button
      class="detail-button"
      type="button"
      @click="projectsStore.fetchProjects({ force: true })"
    >
      Try again
    </button>
  </section>

  <section v-else-if="isNotFound" class="container detail-state-card detail-not-found">
    <h1>Project not found</h1>
    <p>The project you are looking for is not available.</p>
    <div class="detail-state-actions">
      <RouterLink class="detail-button" :to="{ name: 'projects' }">Back to projects</RouterLink>
      <RouterLink class="detail-button detail-button--secondary" :to="{ name: 'home' }">
        Go home
      </RouterLink>
    </div>
  </section>

  <section v-else-if="project" class="container detail-page">
    <nav class="detail-breadcrumb" aria-label="Breadcrumb">
      <RouterLink :to="{ name: 'home' }">Home</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink :to="{ name: 'projects' }">Projects Showcase</RouterLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ project.title }}</span>
    </nav>

    <a :href="backToProjectsHref" class="detail-back-link" @click="handleBackClick">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
      Back to projects
    </a>

    <header class="detail-cover">
      <span class="detail-eyebrow">PROJECT DETAIL / {{ project.category }}</span>
      <h1>{{ project.title }}</h1>
      <p>{{ project.summary }}</p>
    </header>

    <div class="detail-layout">
      <article class="detail-main">
        <section class="detail-section">
          <span class="detail-eyebrow">01 / BACKGROUND</span>
          <h2>Why we built it</h2>
          <p>{{ project.background || 'Background information has not been provided yet.' }}</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">02 / OBJECTIVES</span>
          <h2>Project goals</h2>
          <p>{{ project.goals || 'Project objectives have not been documented yet.' }}</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">03 / FEATURES</span>
          <h2>What it does</h2>
          <ul v-if="project.features?.length" class="detail-feature-list">
            <li v-for="feature in project.features" :key="feature">{{ feature }}</li>
          </ul>
          <p v-else>No features have been documented yet.</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">04 / CONTRIBUTIONS</span>
          <h2>Made together</h2>
          <ul v-if="contributorRows.length" class="detail-contribution-list">
            <li v-for="member in contributorRows" :key="member.id" class="detail-contribution">
              <img
                v-if="member.avatarUrl && !failedAvatars.has(member.id)"
                class="detail-avatar"
                :src="member.avatarUrl"
                :alt="`${member.name} avatar`"
                loading="lazy"
                @error="failedAvatars.add(member.id)"
              />
              <span v-else class="detail-avatar detail-avatar--initial" aria-hidden="true">
                {{ member.initial }}
              </span>
              <span class="detail-contribution-copy">
                <strong>{{ member.name }}</strong>
                <span>{{ member.role }}</span>
              </span>
            </li>
          </ul>
          <p v-else>No contributor details are available yet.</p>
        </section>

        <section class="detail-section detail-visual-section">
          <span class="detail-eyebrow">05 / VISUAL DOCUMENTATION</span>
          <h2>Project visuals</h2>
          <p v-if="screenshots.length === 0" class="detail-empty-note">
            No visual documentation yet.
          </p>
          <div v-else class="detail-gallery">
            <figure
              v-for="(screenshot, index) in screenshots"
              :key="screenshot.src"
              class="detail-gallery-item"
            >
              <a
                v-if="!failedScreenshots.has(screenshot.src)"
                class="detail-gallery-link"
                :href="screenshot.src"
                target="_blank"
                rel="noopener"
                :aria-label="`Open full-size image: ${screenshot.caption || project.title}`"
              >
                <img
                  :src="screenshot.src"
                  :alt="screenshot.caption || `${project.title} screenshot ${index + 1}`"
                  loading="lazy"
                  @error="failedScreenshots.add(screenshot.src)"
                />
              </a>
              <div
                v-else
                class="detail-image-placeholder"
                role="img"
                aria-label="Image unavailable"
              >
                Image unavailable
              </div>
              <figcaption v-if="screenshot.caption">{{ screenshot.caption }}</figcaption>
            </figure>
          </div>
        </section>
      </article>

      <aside class="detail-sidebar">
        <section class="detail-sidebar-card">
          <span class="detail-eyebrow">TECH STACK</span>
          <div class="detail-tag-list">
            <span v-for="technology in project.technologies" :key="technology" class="detail-tag">
              {{ technology }}
            </span>
          </div>
        </section>

        <section class="detail-sidebar-card">
          <span class="detail-eyebrow">CONTRIBUTORS</span>
          <ul v-if="contributorRows.length" class="detail-sidebar-contributors">
            <li v-for="member in contributorRows" :key="member.id">
              <RouterLink :to="{ name: 'contact', query: { member: member.id } }">
                {{ member.name }}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </RouterLink>
            </li>
          </ul>
          <p v-else>No contributors listed.</p>
        </section>

        <div v-if="project.repoUrl || project.demoUrl" class="detail-project-links">
          <a
            v-if="project.repoUrl"
            class="detail-button"
            :href="project.repoUrl"
            target="_blank"
            rel="noopener"
          >
            View repository
            <span aria-hidden="true">↗</span>
          </a>
          <a
            v-if="project.demoUrl"
            class="detail-button detail-button--secondary"
            :href="project.demoUrl"
            target="_blank"
            rel="noopener"
          >
            Live demo
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </aside>
    </div>
  </section>
</template>
