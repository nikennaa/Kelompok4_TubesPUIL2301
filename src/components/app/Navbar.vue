<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { navLinks as links } from '../../data/navigation'

const menuOpen = ref(false)
const toggleButton = ref(null)
const route = useRoute()

const isActive = (link) => link.match.includes(route.name)

// Tombol Escape menutup menu mobile, lalu fokus kembali ke tombol menu (aksesibilitas keyboard)
function onKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    menuOpen.value = false
    toggleButton.value?.focus()
  }
}

// Listener hanya aktif selama menu terbuka
watch(menuOpen, (open) => {
  if (open) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})

// Pindah halaman (termasuk tombol back browser) -> menu ditutup
watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header class="navbar">
    <RouterLink :to="{ name: 'home' }" class="brand" @click="menuOpen = false">
      GROUP04
    </RouterLink>

    <button
      ref="toggleButton"
      class="mobile-menu"
      type="button"
      aria-label="Toggle menu"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      <!-- ikon inline SVG (tanpa library ikon tambahan) -->
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <template v-if="menuOpen">
          <path d="M6 6l12 12M18 6L6 18" />
        </template>
        <template v-else>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </template>
      </svg>
    </button>

    <nav :class="['nav-links', { open: menuOpen }]" aria-label="Main navigation">
      <RouterLink
        v-for="link in links"
        :key="link.label"
        :to="link.to"
        :class="{ active: isActive(link) }"
        @click="menuOpen = false"
      >
        {{ link.label }}
      </RouterLink>
    </nav>
  </header>
</template>
