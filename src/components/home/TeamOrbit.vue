<script setup>
import { computed, onMounted } from 'vue'
import { useMembersStore } from '../../stores/members'

// Foto anggota (avatar GitHub, lewat store members) yang berputar
// mengelilingi lingkaran. Avatar gagal dimuat / belum ada -> inisial.
const store = useMembersStore()

onMounted(() => {
  if (store.status === 'idle') store.fetchProfiles()
})

const total = computed(() => store.members.length)
// Butiran salju di bulatan tengah. Nilainya dibuat tetap (bukan acak tiap render)
// supaya tampilan konsisten dan tidak berubah saat komponen dirender ulang.
const flakes = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  style: {
    left: `${(i * 37) % 100}%`,
    '--size': `${5 + ((i * 5) % 6)}px`,
    '--drift': `${((i % 5) - 2) * 6}px`,
    animationDuration: `${5 + ((i * 7) % 6)}s`,
    animationDelay: `${-((i * 13) % 10)}s`,
    opacity: 0.5 + ((i * 3) % 5) / 10,
  },
}))

function initial(name) {
  return name.trim().charAt(0).toUpperCase()
}

// foto gagal dimuat -> sembunyikan <img>, inisial di belakangnya terlihat
function onError(event) {
  event.target.style.display = 'none'
}
</script>

<template>
  <div class="team-orbit" aria-label="Foto anggota Kelompok 4">
    <div class="orbit-ring" aria-hidden="true"></div>

    <div class="orbit-center" aria-hidden="true">
      <span v-for="flake in flakes" :key="flake.id" class="snowflake" :style="flake.style"></span>
    </div>

    <ul class="orbit-track">
      <li
        v-for="(member, index) in store.members"
        :key="member.id"
        class="orbit-item"
        :style="{ '--angle': `${(360 / total) * index}deg` }"
      >
        <a
          class="orbit-avatar"
          :href="member.githubUrl"
          target="_blank"
          rel="noopener noreferrer"
          :title="member.name"
        >
          <span class="orbit-initial">{{ initial(member.name) }}</span>
          <img
            v-if="member.avatarUrl"
            :src="member.avatarUrl"
            :alt="`Foto profil GitHub ${member.name}`"
            loading="lazy"
            @error="onError"
          />
        </a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.team-orbit {
  --avatar: clamp(64px, 15vw, 92px);
  --duration: 32s;

  position: relative;
  display: grid;
  container-type: size;
  width: min(460px, 100%);
  aspect-ratio: 1;
  margin-inline: auto;
  place-items: center;
}

.orbit-ring {
  position: absolute;
  inset: calc(var(--avatar) / 2 + 4px);
  border: 1.5px dashed var(--pink-line);
  border-radius: 50%;
}

.orbit-center {
  position: relative;
  width: 34%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  /* latar pink pekat supaya salju putih terlihat jelas */
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--pink) 70%, white), var(--pink));
  box-shadow: 0 10px 30px color-mix(in srgb, var(--pink) 35%, transparent);
}

.snowflake {
  position: absolute;
  top: -8%;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #fff;
  filter: blur(0.4px);
  animation: snow-fall linear infinite;
}

@keyframes snow-fall {
  from {
    transform: translate(0, 0);
  }
  to {
    transform: translate(var(--drift), 38cqw);
  }
}

.orbit-track {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  animation: orbit-spin var(--duration) linear infinite;
}

.orbit-item {
  /* cqw = lebar .team-orbit, jadi radius ikut ukuran kontainer */
  --radius: calc(50cqw - var(--avatar) / 2 - 4px);

  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--avatar);
  height: var(--avatar);
  margin: calc(var(--avatar) / -2) 0 0 calc(var(--avatar) / -2);
  /* taruh di sudut lingkaran, lalu batalkan rotasinya sendiri */
  transform: rotate(var(--angle)) translateY(calc(var(--radius) * -1)) rotate(calc(var(--angle) * -1));
}

.orbit-avatar {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  overflow: hidden;
  place-items: center;
  border: 3px solid #fff;
  border-radius: 50%;
  background: var(--pink-soft);
  box-shadow: 0 8px 22px rgb(0 0 0 / 14%);
  color: var(--pink);
  font-weight: 800;
  text-decoration: none;
  /* putar balik agar foto tetap tegak saat track berputar */
  animation: orbit-spin var(--duration) linear infinite reverse;
  transition: scale 0.25s ease;
}

.orbit-avatar:hover,
.orbit-avatar:focus-visible {
  scale: 1.15;
}

.orbit-avatar img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.orbit-initial {
  font-size: 26px;
}

/* hover di salah satu foto -> semua berhenti supaya mudah diklik */
.team-orbit:hover .orbit-track,
.team-orbit:hover .orbit-avatar {
  animation-play-state: paused;
}

@keyframes orbit-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .orbit-track,
  .orbit-avatar,
  .snowflake {
    animation: none;
  }
}
</style>
