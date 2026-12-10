<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// Carousel dokumentasi (gaya "match & move"): foto aktif besar di tengah,
// foto lain mengecil di kiri-kanan, semuanya bergeser mulus setiap beberapa detik.
// Setiap foto adalah link ke detail proyeknya.
// Sumber: project.screenshots dari MockAPI (resource /projects) (proyek baru ikut otomatis).
const props = defineProps({
  projects: { type: Array, default: () => [] },
  interval: { type: Number, default: 2800 },
})

const failed = ref(new Set())

// Urutan selang-seling antar proyek: foto ke-1 tiap proyek, lalu foto ke-2 tiap proyek, dst.
const slides = computed(() => {
  const withShots = props.projects
    .map((project) => ({
      project,
      shots: (project.screenshots ?? []).filter(
        (shot) => shot && typeof shot.src === 'string' && shot.src.trim() && !failed.value.has(shot.src),
      ),
    }))
    .filter((item) => item.shots.length > 0)

  const rounds = Math.max(0, ...withShots.map((item) => item.shots.length))
  const list = []
  for (let round = 0; round < rounds; round++) {
    for (const { project, shots } of withShots) {
      if (round < shots.length) list.push({ project, shot: shots[round] })
    }
  }
  return list
})

const active = ref(0)
const total = computed(() => slides.value.length)
const current = computed(() => slides.value[active.value] ?? null)

watch(total, (length) => {
  if (active.value >= length) active.value = 0
})

// Posisi "kamera" (pecahan): active + seretan. Saat menyeret, foto mengikuti jari/kursor.
const drag = ref(0) // satuan = jumlah foto (bisa pecahan)
const dragging = ref(false)

// jarak (bertanda) slide ke posisi kamera, melingkar: -n/2 .. n/2
function offsetOf(index) {
  const n = total.value
  let o = (index - (active.value + drag.value)) % n
  if (o > n / 2) o -= n
  if (o < -n / 2) o += n
  return o
}

const VISIBLE = 2 // berapa foto terlihat di tiap sisi
function fade(abs) {
  if (abs <= 1) return 1 - 0.2 * abs
  if (abs <= VISIBLE) return 0.8 - 0.35 * (abs - 1)
  return Math.max(0, 0.45 - 0.45 * (abs - VISIBLE))
}

function slideStyle(index) {
  const o = offsetOf(index)
  const abs = Math.abs(o)
  return {
    '--o': o,
    '--abs': Math.min(abs, VISIBLE + 1),
    zIndex: 10 - Math.min(Math.round(abs), 9),
    opacity: fade(abs),
    pointerEvents: abs > VISIBLE ? 'none' : 'auto',
  }
}

/* ---------- geser manual (mouse & sentuh) ---------- */
const track = ref(null)
let startX = 0
let lastX = 0
let lastT = 0
let velocity = 0 // px per ms
let moved = 0
let stepPx = 1
let pointerId = null
let captured = false
const DRAG_THRESHOLD = 6 // di bawah ini dianggap klik, bukan seretan

function onPointerDown(event) {
  if (total.value < 2 || (event.pointerType === 'mouse' && event.button !== 0)) return
  stop()
  dragging.value = true
  captured = false
  moved = 0
  velocity = 0
  pointerId = event.pointerId
  startX = lastX = event.clientX
  lastT = performance.now()
  // satu langkah foto = 20% lebar carousel -> foto mengikuti kursor 1:1
  stepPx = (track.value?.getBoundingClientRect().width ?? 400) * 0.2
}

function onPointerMove(event) {
  if (!dragging.value || event.pointerId !== pointerId) return
  const now = performance.now()
  const dx = event.clientX - lastX
  if (now > lastT) velocity = 0.7 * velocity + 0.3 * (dx / (now - lastT))
  lastX = event.clientX
  lastT = now
  moved = Math.max(moved, Math.abs(event.clientX - startX))
  if (moved <= DRAG_THRESHOLD) return // masih bisa jadi klik biasa

  // baru "menangkap" pointer setelah benar-benar menyeret, supaya klik tetap sampai ke link
  if (!captured) {
    captured = true
    track.value?.setPointerCapture(pointerId)
  }
  // seret ke kiri (dx<0) = maju ke foto berikutnya
  drag.value = -(event.clientX - startX) / stepPx
}

function onPointerUp(event) {
  if (!dragging.value || event.pointerId !== pointerId) return
  dragging.value = false

  if (captured) {
    track.value?.releasePointerCapture?.(pointerId)
    // momentum: lanjut meluncur sesuai kecepatan lepasan, lalu menempel ke foto terdekat
    const projected = drag.value - (velocity * 220) / stepPx
    const steps = Math.max(-4, Math.min(4, Math.round(projected)))
    goTo(active.value + steps)
    drag.value = 0
  }
  captured = false
  if (event.pointerType !== 'mouse') start() // mouse: lanjut saat kursor keluar
}

function goTo(index) {
  const n = total.value
  active.value = ((index % n) + n) % n
}

// seretan yang cukup jauh bukan klik -> jangan buka link
function onClickCapture(event) {
  if (moved > DRAG_THRESHOLD) {
    event.preventDefault()
    event.stopPropagation()
    moved = 0
  }
}

function onKeydown(event) {
  if (event.key === 'ArrowRight') goTo(active.value + 1)
  else if (event.key === 'ArrowLeft') goTo(active.value - 1)
}

function onError(src) {
  failed.value = new Set(failed.value).add(src)
}

/* ---------- autoplay ---------- */
let timer = null
const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function stop() {
  clearInterval(timer)
  timer = null
}

function start() {
  stop()
  if (reducedMotion || total.value < 2) return
  timer = setInterval(() => {
    if (!document.hidden) active.value = (active.value + 1) % total.value
  }, props.interval)
}

watch(total, start)
onMounted(start)
onBeforeUnmount(stop)
</script>

<template>
  <div
    v-if="current"
    class="carousel"
    role="region"
    aria-roledescription="carousel"
    aria-label="Dokumentasi proyek"
    @mouseenter="stop"
    @mouseleave="start"
    @focusin="stop"
    @focusout="start"
    @keydown="onKeydown"
  >
    <ul
      ref="track"
      class="carousel-track"
      :class="{ 'is-dragging': dragging }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click.capture="onClickCapture"
      @dragstart.prevent
    >
      <li v-for="(slide, index) in slides" :key="slide.shot.src" class="carousel-slide" :style="slideStyle(index)" :aria-hidden="Math.abs(offsetOf(index)) > VISIBLE">
        <RouterLink
          :to="{ name: 'project-detail', params: { id: slide.project.id } }"
          :aria-label="`Lihat detail proyek ${slide.project.title}`"
          :tabindex="offsetOf(index) === 0 ? 0 : -1"
          draggable="false"
        >
          <img
            :src="slide.shot.src"
            :alt="slide.shot.caption || `Dokumentasi ${slide.project.title}`"
            loading="lazy"
            draggable="false"
            @error="onError(slide.shot.src)"
          />
        </RouterLink>
      </li>
    </ul>

    <Transition name="caption" mode="out-in">
      <p :key="current.project.id" class="carousel-caption" aria-live="polite">
        <strong>{{ current.project.title }}</strong>
        <span>{{ current.project.category }}</span>
      </p>
    </Transition>
  </div>
</template>

<style scoped>
.carousel {
  container-type: inline-size;
  overflow-x: clip; /* foto di tepi tidak keluar dari kolomnya */
  width: clamp(300px, 40vw, 500px);
}

.carousel-track {
  position: relative;
  height: 32cqw; /* tinggi mengikuti lebar -> tidak menambah tinggi hero */
  margin: 0;
  padding: 0;
  list-style: none;
  perspective: 900px;
  cursor: grab;
  touch-action: pan-y; /* geser horizontal = carousel, vertikal tetap scroll halaman */
  user-select: none;
}

.carousel-track.is-dragging {
  cursor: grabbing;
}

/* saat diseret, ikut jari tanpa jeda animasi */
.carousel-track.is-dragging .carousel-slide {
  transition: none;
}

.carousel-slide {
  --w: 54cqw;

  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--w);
  aspect-ratio: 16 / 10;
  margin: 0;
  /* geser per langkah 20cqw, makin jauh makin kecil & miring */
  transform: translate(-50%, -50%) translateX(calc(var(--o) * 20cqw))
    scale(calc(1 - var(--abs) * 0.17)) rotateY(calc(var(--o) * -14deg));
  transition:
    transform 0.8s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.8s ease;
  will-change: transform;
}

.carousel-slide a {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border: 4px solid var(--white);
  border-radius: 14px;
  background: var(--pink-soft);
  box-shadow: 0 12px 30px var(--pink-shadow);
}

.carousel-slide img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.carousel-caption {
  display: grid;
  min-height: 40px;
  margin: 12px 0 0;
  gap: 2px;
  text-align: center;
}

.carousel-caption strong {
  overflow: hidden;
  font: 700 14px / 1.3 Manrope, sans-serif;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.carousel-caption span {
  color: var(--pink);
  font-size: 12px;
  font-weight: 600;
}

.caption-enter-active,
.caption-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}

.caption-enter-from,
.caption-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 800px) {
  .carousel {
    width: min(100%, 440px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .carousel-slide {
    transition: opacity 0.3s;
  }
}
</style>
