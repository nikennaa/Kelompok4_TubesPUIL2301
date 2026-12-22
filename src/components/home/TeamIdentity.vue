<script setup>
import { computed } from 'vue'
import { useMembersStore } from '../../stores/members'
import AppButton from '../ui/AppButton.vue'
import TeamOrbit from './TeamOrbit.vue'

// Jumlah anggota ikut data MockAPI (Kelola Anggota), bukan angka tetap.
//   success -> jumlah anggota dalam kata (mis. "enam"); empty (API mengembalikan []) -> "nol"
//   loading / error -> belum ada angka pasti, jadi tidak menebak angka ("beberapa")
// Store di-fetch oleh TeamOrbit/TeamSummary di halaman yang sama.
const membersStore = useMembersStore()
const NUMBER_WORDS = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh']
const memberCount = computed(() => {
  if (membersStore.status === 'empty') return NUMBER_WORDS[0]
  if (membersStore.status !== 'success') return 'beberapa'
  const total = membersStore.members.length
  return NUMBER_WORDS[total] ?? String(total)
})
</script>

<template>
  <section class="home-identity container">
    <div class="home-identity-copy">
      <h1 class="home-chapter-title">Halo semua, kami</h1>
      <h3 class="home-subchapter-title">KELOMPOK 4-SAGE2301</h3>
      <p class="home-identity-description">
        Kelompok 4 merupakan tim kolaboratif beranggotakan {{ memberCount }} mahasiswa yang merancang dan
        mengembangkan berbagai proyek digital, mulai dari aplikasi web, sistem desain antarmuka,
        hingga portal analitik.
      </p>

      <AppButton :to="{ name: 'about' }">
        Meet Our Team
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </AppButton>
    </div>

    <TeamOrbit />
  </section>
</template>

<style scoped>
.home-identity {
  display: grid;
  min-height: 560px;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 56px;
  padding-block: 60px;
}

.home-chapter-title {
  margin: 0 0 14px;
  color: var(--pink);
  font:
    800 clamp(38px, 5.5vw, 64px) / 1.1 Manrope,
    sans-serif;
  letter-spacing: -0.04em;
}

.home-subchapter-title {
  margin: 0 0 18px;
  font:
    700 clamp(20px, 2.4vw, 26px) / 1.3 Manrope,
    sans-serif;
  letter-spacing: 0.04em;
}

.home-identity-description {
  max-width: 540px;
  margin: 0 0 30px;
  font-size: 15px;
  line-height: 1.85;
}

@media (max-width: 900px) {
  .home-identity {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}

@media (max-width: 700px) {
  .home-identity {
    min-height: auto;
    padding-block: 40px;
  }
}
</style>
