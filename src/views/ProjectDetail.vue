<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useMembersStore } from '../stores/members'
import { useProjectsStore } from '../stores/projects'
import { toSafeUrl } from '../utils/safeLink'

const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()
const membersStore = useMembersStore()

const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => projectsStore.getById(projectId.value))

const isLoading = computed(
  () => projectsStore.status === 'idle' || projectsStore.status === 'loading',
)
const isError = computed(() => projectsStore.status === 'error')
const isNotFound = computed(() => projectsStore.status === 'success' && !project.value)

const backToProjectsHref = computed(() => router.resolve({ name: 'projects' }).href)

const backgroundParagraphs = computed(() => {
  const raw = project.value?.background || project.value?.summary || ''
  return raw
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
})

const goalLines = computed(() => {
  const rawGoals = project.value?.goals
  if (Array.isArray(rawGoals)) {
    return rawGoals.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof rawGoals === 'string' && rawGoals.trim()) {
    return rawGoals
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
  }
  return []
})

const features = computed(() =>
  (project.value?.features ?? []).map((item) => String(item).trim()).filter(Boolean),
)

const technologies = computed(() =>
  (project.value?.technologies ?? []).map((item) => String(item).trim()).filter(Boolean),
)

const screenshots = computed(() =>
  (project.value?.screenshots ?? []).filter((item) => item && typeof item.src === 'string' && item.src.trim()),
)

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
      shortName: member?.shortName || name,
      avatarUrl: member?.avatarUrl ?? null,
      initial: name.trim().charAt(0).toUpperCase() || '?',
      role: role || 'Contributor',
    }
  })
})

const lightboxDialog = ref(null)
const activeShotIndex = ref(null)

const activeShot = computed(() => {
  if (activeShotIndex.value === null) return null
  return screenshots.value[activeShotIndex.value] ?? null
})

function getShotKey(shot, index) {
  return `${index}-${shot.src}`
}

function openLightbox(index) {
  const shot = screenshots.value[index]
  if (!shot || failedScreenshots.has(getShotKey(shot, index))) return

  activeShotIndex.value = index
  nextTick(() => {
    if (lightboxDialog.value && !lightboxDialog.value.open) {
      lightboxDialog.value.showModal()
    }
  })
}

function closeLightbox() {
  if (lightboxDialog.value?.open) {
    lightboxDialog.value.close()
  }
  activeShotIndex.value = null
}

function stepLightbox(direction) {
  if (screenshots.value.length <= 1 || activeShotIndex.value === null) return

  const total = screenshots.value.length
  for (let step = 1; step <= total; step += 1) {
    const nextIndex = (activeShotIndex.value + direction * step + total) % total
    const candidate = screenshots.value[nextIndex]
    if (!failedScreenshots.has(getShotKey(candidate, nextIndex))) {
      activeShotIndex.value = nextIndex
      return
    }
  }
}

function handleDialogClick(event) {
  if (event.target === lightboxDialog.value) {
    closeLightbox()
  }
}

function handleBackClick(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return
  }

  event.preventDefault()

  const backPath = window.history.state?.back
  if (typeof backPath === 'string' && router.resolve(backPath).name === 'projects') {
    router.back()
    return
  }

  router.push({ name: 'projects' })
}

function retryLoad() {
  projectsStore.fetchProjects({ force: true })
}

watch(projectId, () => {
  failedAvatars.clear()
  failedScreenshots.clear()
  closeLightbox()
})

watch(
  () => membersStore.githubStatus,
  () => {
    failedAvatars.clear()
  },
)

onMounted(() => {
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
  if (membersStore.status === 'idle') membersStore.fetchMembers()
})

// Link repo/demo bisa diubah lewat Kelola Proyek -> hanya http(s) yang dipasang
const repoLink = computed(() => toSafeUrl(project.value?.repoUrl))
const demoLink = computed(() => toSafeUrl(project.value?.demoUrl))
</script>

<template>
  <!-- 1. Loading state -->
  <section
    v-if="isLoading"
    class="container detail-page"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <p class="detail-loading-label">Loading project...</p>

    <div class="detail-skeleton-breadcrumb" aria-hidden="true" />
    <div class="detail-skeleton-cover" aria-hidden="true" />

    <div class="detail-layout" aria-hidden="true">
      <div class="detail-skeleton-main">
        <div class="detail-skeleton-line detail-skeleton-line--short" />
        <div class="detail-skeleton-line detail-skeleton-line--title" />
        <div class="detail-skeleton-line" />
        <div class="detail-skeleton-line" />
        <div class="detail-skeleton-line detail-skeleton-line--mid" />
      </div>

      <div class="detail-skeleton-sidebar">
        <div class="detail-skeleton-card" />
        <div class="detail-skeleton-card" />
      </div>
    </div>
  </section>

  <!-- 2. Error state -->
  <section v-else-if="isError" class="container detail-page">
    <div class="detail-state-card" role="alert">
      <div class="detail-state-icon" aria-hidden="true">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <h1>Failed to load project</h1>
      <p>{{ projectsStore.errorMessage || 'Unable to load project details right now.' }}</p>
      <div class="detail-state-actions">
        <AppButton @click="retryLoad">Try again</AppButton>
        <AppButton :to="{ name: 'projects' }" variant="ghost">Back to projects</AppButton>
      </div>
    </div>
  </section>

  <!-- 3. Not found state -->
  <section v-else-if="isNotFound" class="container detail-page">
    <div class="detail-state-card detail-not-found">
      <div class="detail-state-icon" aria-hidden="true">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
          <path d="m8.5 8.5 5 5" />
          <path d="m13.5 8.5-5 5" />
        </svg>
      </div>
      <h1>Project not found</h1>
      <p>The project you are looking for does not exist or may have been removed.</p>
      <div class="detail-state-actions">
        <AppButton :to="{ name: 'projects' }">Back to projects</AppButton>
        <AppButton :to="{ name: 'home' }" variant="ghost">Go to home</AppButton>
      </div>
    </div>
  </section>

  <!-- 4. Success state -->
  <section v-else-if="project" class="container detail-page">
    <nav class="detail-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li>
          <RouterLink :to="{ name: 'home' }">Home</RouterLink>
        </li>
        <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
        <li>
          <RouterLink :to="{ name: 'projects' }">Projects Showcase</RouterLink>
        </li>
        <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
        <li aria-current="page">{{ project.title }}</li>
      </ol>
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
        <path d="m12 19-7-7 7-7" />
        <path d="M19 12H5" />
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
          <template v-if="backgroundParagraphs.length">
            <p v-for="(paragraph, index) in backgroundParagraphs" :key="index">
              {{ paragraph }}
            </p>
          </template>
          <p v-else class="detail-empty-note">No background information yet.</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">02 / OBJECTIVES</span>
          <h2>Project goals</h2>
          <template v-if="goalLines.length === 1">
            <p>{{ goalLines[0] }}</p>
          </template>
          <ul v-else-if="goalLines.length > 1" class="detail-feature-list">
            <li v-for="(goal, index) in goalLines" :key="index">{{ goal }}</li>
          </ul>
          <p v-else class="detail-empty-note">Project goals have not been added yet.</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">03 / FEATURES</span>
          <h2>What it does</h2>
          <ul v-if="features.length" class="detail-feature-list">
            <li v-for="(feature, index) in features" :key="index">{{ feature }}</li>
          </ul>
          <p v-else class="detail-empty-note">Key features have not been added yet.</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">04 / CONTRIBUTIONS</span>
          <h2>Made together</h2>
          <ul v-if="contributorRows.length" class="detail-contribution-list">
            <li v-for="member in contributorRows" :key="member.id" class="detail-contribution-item">
              <div class="detail-contribution-avatar">
                <img
                  v-if="member.avatarUrl && !failedAvatars.has(member.id)"
                  :src="member.avatarUrl"
                  :alt="`Avatar of ${member.name}`"
                  loading="lazy"
                  @error="failedAvatars.add(member.id)"
                />
                <span v-else aria-hidden="true">{{ member.initial }}</span>
              </div>
              <div class="detail-contribution-body">
                <p class="detail-contribution-name">{{ member.name }}</p>
                <p class="detail-contribution-role">{{ member.role }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="detail-empty-note">No contribution details listed yet.</p>
        </section>

        <section class="detail-section">
          <span class="detail-eyebrow">05 / VISUAL DOCUMENTATION</span>
          <h2>Project gallery</h2>

          <div v-if="screenshots.length" class="detail-gallery">
            <figure
              v-for="(shot, index) in screenshots"
              :key="getShotKey(shot, index)"
              class="detail-gallery-card"
            >
              <button
                v-if="!failedScreenshots.has(getShotKey(shot, index))"
                type="button"
                class="detail-gallery-trigger"
                :aria-label="`Open full preview: ${shot.caption || `${project.title} screenshot ${index + 1}`}`"
                @click="openLightbox(index)"
              >
                <img
                  :src="shot.src"
                  :alt="shot.caption || `${project.title} screenshot ${index + 1}`"
                  loading="lazy"
                  @error="failedScreenshots.add(getShotKey(shot, index))"
                />
                <span class="detail-gallery-badge" aria-hidden="true">View full</span>
              </button>

              <div v-else class="detail-gallery-fallback" role="img" :aria-label="shot.caption || 'Image unavailable'">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
                <span>Image unavailable</span>
              </div>

              <figcaption v-if="shot.caption" class="detail-gallery-caption">
                {{ shot.caption }}
              </figcaption>
            </figure>
          </div>

          <div v-else class="detail-gallery-empty">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            <p>No visual documentation yet.</p>
          </div>
        </section>
      </article>

      <aside class="detail-sidebar">
        <section class="detail-sidebar-card">
          <span class="detail-eyebrow">TECH STACK</span>
          <div v-if="technologies.length" class="detail-tag-list">
            <span v-for="tech in technologies" :key="tech" class="detail-tag">
              {{ tech }}
            </span>
          </div>
          <p v-else class="detail-empty-note">No technologies listed.</p>
        </section>

        <section class="detail-sidebar-card">
          <span class="detail-eyebrow">CONTRIBUTORS</span>
          <ul v-if="contributorRows.length" class="detail-contributor-list">
            <li v-for="member in contributorRows" :key="member.id">
              <RouterLink
                :to="{ name: 'contact', query: { member: member.id } }"
                class="detail-contributor"
              >
                <span>{{ member.name }}</span>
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
                  <path d="M7 17 17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </RouterLink>
            </li>
          </ul>
          <p v-else class="detail-empty-note">No contributors listed.</p>
        </section>

        <div v-if="repoLink || demoLink" class="detail-project-links">
          <a
            v-if="repoLink"
            :href="repoLink"
            class="button detail-action-button"
            target="_blank"
            rel="noopener"
          >
            View repository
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
          </a>

          <a
            v-if="demoLink"
            :href="demoLink"
            class="button button-ghost detail-action-button"
            target="_blank"
            rel="noopener"
          >
            Live demo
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
          </a>
        </div>
      </aside>
    </div>

    <dialog
      ref="lightboxDialog"
      class="detail-lightbox"
      aria-label="Screenshot preview"
      @close="activeShotIndex = null"
      @click="handleDialogClick"
    >
      <div v-if="activeShot" class="detail-lightbox-content">
        <div class="detail-lightbox-bar">
          <p class="detail-lightbox-caption">
            {{ activeShot.caption || `${project.title} screenshot` }}
          </p>
          <div class="detail-lightbox-actions">
            <a
              :href="activeShot.src"
              class="detail-lightbox-open"
              target="_blank"
              rel="noopener"
            >
              Open original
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
                <path d="M7 17 17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </a>
            <button
              type="button"
              class="detail-lightbox-close"
              aria-label="Close preview"
              @click="closeLightbox"
            >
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
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div class="detail-lightbox-stage">
          <button
            v-if="screenshots.length > 1"
            type="button"
            class="detail-lightbox-nav"
            aria-label="Previous screenshot"
            @click="stepLightbox(-1)"
          >
            <svg
              width="20"
              height="20"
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
          </button>

          <img
            :src="activeShot.src"
            :alt="activeShot.caption || `${project.title} screenshot`"
            class="detail-lightbox-image"
          />

          <button
            v-if="screenshots.length > 1"
            type="button"
            class="detail-lightbox-nav"
            aria-label="Next screenshot"
            @click="stepLightbox(1)"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>
    </dialog>
  </section>
</template>
