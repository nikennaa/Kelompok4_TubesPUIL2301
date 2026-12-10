<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// Cover card proyek.
// - Ada dokumentasi (project.screenshots) -> foto tampil bergantian (crossfade).
// - Tidak ada / semua gagal dimuat      -> cover gradient + label (seperti sebelumnya).
// Berlaku otomatis untuk semua proyek dari MockAPI (resource /projects), termasuk yang ditambah nanti:
// cukup isi "screenshots": [{ "src": "...", "caption": "..." }] pada proyek itu.
const props = defineProps({
  project: { type: Object, required: true },
  // jeda antar foto (ms)
  interval: { type: Number, default: 3500 },
})

const failed = ref(new Set()) // src yang gagal dimuat -> dilewati
const images = computed(() =>
  (props.project.screenshots ?? []).filter(
    (shot) => shot && typeof shot.src === 'string' && shot.src.trim() && !failed.value.has(shot.src),
  ),
)

const active = ref(0)
watch(
  () => images.value.length,
  (length) => {
    if (active.value >= length) active.value = 0
  },
)

function onError(src) {
  failed.value = new Set(failed.value).add(src)
}

/* ---------- slideshow ---------- */
const root = ref(null)
let timer = null
let observer = null
let visible = false

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// offset tetap per proyek (dari id) supaya card di satu baris tidak ganti foto serempak -> selang-seling
function startDelay() {
  let hash = 0
  for (const char of props.project.id ?? '') hash = (hash * 31 + char.charCodeAt(0)) % 1000
  return (hash / 1000) * props.interval
}

function stop() {
  clearTimeout(timer)
  timer = null
}

function schedule(delay = props.interval) {
  stop()
  if (reducedMotion || !visible || images.value.length < 2) return
  timer = setTimeout(() => {
    if (!document.hidden) active.value = (active.value + 1) % images.value.length
    schedule()
  }, delay)
}

watch(() => images.value.length, () => schedule(startDelay()))

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visible ? schedule(startDelay()) : stop()
  })
  observer.observe(root.value)
})

onBeforeUnmount(() => {
  stop()
  observer?.disconnect()
})
</script>

<template>
  <div
    ref="root"
    class="project-cover"
    :class="{ 'project-cover--photo': images.length }"
    @mouseenter="stop"
    @mouseleave="schedule()"
  >
    <template v-if="images.length">
      <img
        v-for="(shot, index) in images"
        :key="shot.src"
        class="project-cover-img"
        :class="{ 'is-active': index === active }"
        :src="shot.src"
        :alt="index === active ? shot.caption || `Dokumentasi ${project.title}` : ''"
        :loading="index === 0 ? 'eager' : 'lazy'"
        @error="onError(shot.src)"
      />
      <div v-if="images.length > 1" class="project-cover-dots" aria-hidden="true">
        <span v-for="(shot, index) in images" :key="shot.src" :class="{ 'is-active': index === active }"></span>
      </div>
    </template>

    <span class="project-cover-label">PROJECT / {{ project.id.toUpperCase() }}</span>
  </div>
</template>

<style scoped>
.project-cover {
  position: relative;
  flex-shrink: 0;
  aspect-ratio: 2 / 1; /* semua cover sama rasio -> card sejajar */
  overflow: hidden;
  padding: 24px;
  background: linear-gradient(135deg, var(--pink), var(--pink-deep));
}

/* tanpa foto: pola grid tipis */
.project-cover:not(.project-cover--photo)::after {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.18) 1px, transparent 1px);
  background-size: 32px 32px;
  content: '';
}

/* dengan foto: bayangan tipis di atas agar label tetap terbaca */
.project-cover--photo::after {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(180deg, rgba(16, 5, 38, 0.55), transparent 45%);
  content: '';
}

.project-cover-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top; /* screenshot halaman: bagian atas paling informatif */
  opacity: 0;
  transition: opacity 0.8s ease;
}

.project-cover-img.is-active {
  opacity: 1;
}

.project-cover-label {
  position: relative;
  z-index: 2;
  color: var(--white);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-cover-dots {
  position: absolute;
  right: 0;
  bottom: 12px;
  left: 0;
  z-index: 2;
  display: flex;
  justify-content: center;
  gap: 6px;
}

.project-cover-dots span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.55);
  transition:
    width 0.3s,
    background 0.3s;
}

.project-cover-dots span.is-active {
  width: 18px;
  border-radius: 3px;
  background: var(--white);
}

@media (prefers-reduced-motion: reduce) {
  .project-cover-img {
    transition: none;
  }
}
</style>
