import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchMembersData } from '../services/membersApi'
import { fetchGithubUser, mapGithubUser } from '../services/githubApi'

// Store anggota tim. Dua sumber API:
//   1) MockAPI  (GET /members)       -> data utama: nama, peran, keahlian, bio, kontak
//   2) GitHub   (GET /users/{name})  -> pelengkap: avatar, nama lengkap, bio terbaru
//
// status (data anggota dari MockAPI): 'idle' | 'loading' | 'success' | 'error' | 'empty'
//   error = gagal mengambil dari MockAPI (belum ada anggota yang bisa ditampilkan)
//   empty = MockAPI menjawab, tetapi daftarnya kosong
//
// githubStatus (profil GitHub, berjalan setelah anggota tampil): 'idle' | 'loading' | 'success' | 'error'
//   error = SEMUA permintaan GitHub gagal (kartu tetap tampil dari data MockAPI)
export const useMembersStore = defineStore('members', () => {
  const status = ref('idle')
  const errorMessage = ref('')
  const baseMembers = ref([]) // data dari MockAPI

  const githubStatus = ref('idle')
  const profiles = ref({}) // { [username]: profil hasil mapGithubUser }
  const failures = ref({}) // { [username]: GithubApiError }

  const members = computed(() =>
    baseMembers.value.map((member) => {
      const profile = profiles.value[member.githubUsername]
      const username = member.githubUsername

      return {
        ...member,
        // nama diambil dari field "name" GitHub; cadangan: nama dari MockAPI
        name: profile?.name || member.name,
        // nama depan pendek untuk tombol (mis. "Contact Niken"); 'NIKEN' -> 'Niken'
        shortName: member.name.charAt(0).toUpperCase() + member.name.slice(1).toLowerCase(),
        avatarUrl: profile?.avatarUrl ?? null,
        // bio GitHub sering kosong -> pakai bio dari MockAPI sebagai cadangan
        bio: profile?.bio || member.bio,
        githubUrl: profile?.profileUrl || (username ? `https://github.com/${username}` : member.github),
        fromGithub: Boolean(profile),
      }
    }),
  )

  const failedCount = computed(() => Object.keys(failures.value).length)
  const githubErrorMessage = computed(() => Object.values(failures.value)[0]?.message ?? '')

  async function fetchGithubProfiles({ force = false } = {}) {
    if (githubStatus.value === 'loading') return

    const withUsername = baseMembers.value.filter((member) => member.githubUsername)
    if (withUsername.length === 0) {
      githubStatus.value = 'success'
      return
    }

    githubStatus.value = 'loading'

    // allSettled: satu anggota gagal tidak menggagalkan anggota lain
    const results = await Promise.allSettled(
      withUsername.map((member) => fetchGithubUser(member.githubUsername, { force })),
    )

    const nextProfiles = {}
    const nextFailures = {}
    results.forEach((result, index) => {
      const username = withUsername[index].githubUsername
      if (result.status === 'fulfilled') nextProfiles[username] = mapGithubUser(result.value)
      else nextFailures[username] = result.reason
    })

    profiles.value = nextProfiles
    failures.value = nextFailures
    githubStatus.value = Object.keys(nextProfiles).length === 0 ? 'error' : 'success'
  }

  async function fetchMembers({ force = false } = {}) {
    if (status.value === 'loading') return
    if (status.value === 'success' && !force) return

    status.value = 'loading'
    errorMessage.value = ''

    try {
      baseMembers.value = await fetchMembersData()
    } catch (error) {
      baseMembers.value = []
      errorMessage.value = error.message || 'Terjadi kesalahan saat memuat anggota.'
      status.value = 'error'
      return
    }

    if (baseMembers.value.length === 0) {
      status.value = 'empty'
      return
    }

    // kartu anggota langsung tampil; avatar GitHub menyusul
    status.value = 'success'
    fetchGithubProfiles({ force })
  }

  return {
    status,
    errorMessage,
    members,
    githubStatus,
    failedCount,
    githubErrorMessage,
    fetchMembers,
    fetchGithubProfiles,
  }
})
