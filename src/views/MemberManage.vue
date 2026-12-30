<script setup>
// Halaman Kelola Anggota (CRUD ke MockAPI resource "members")
//   Read   : GET    /members       -> tabel daftar anggota (nama, peran, keahlian, kontak)
//   Create : tombol "Tambah Anggota" -> form (POST /members)
//   Update : tombol "Edit"           -> form (PUT /members/:id)
//   Delete : tombol "Hapus"          -> konfirmasi -> DELETE /members/:id
// Data ini dipakai Ringkasan (Home), About Team, Contact, dan filter anggota di Projects.
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { useMembersStore } from '../stores/members'
import { useProjectsStore } from '../stores/projects'

const membersStore = useMembersStore()
const projectsStore = useProjectsStore()

const confirmId = ref(null)
const deletingId = ref(null)
const notice = ref({ type: '', text: '' })

const isLoading = computed(() => ['idle', 'loading'].includes(membersStore.status))

// jumlah proyek yang mencantumkan anggota ini (diperingatkan sebelum dihapus)
const projectCount = (id) =>
  projectsStore.projects.filter((project) => project.memberIds.map(Number).includes(id)).length

async function removeMember(member) {
  deletingId.value = member.id
  notice.value = { type: '', text: '' }
  try {
    await membersStore.deleteMember(member.id)
    notice.value = { type: 'success', text: `Anggota "${member.name}" berhasil dihapus.` }
  } catch (error) {
    notice.value = { type: 'error', text: error.message || 'Gagal menghapus anggota.' }
  } finally {
    deletingId.value = null
    confirmId.value = null
  }
}

onMounted(() => {
  if (membersStore.status === 'idle') membersStore.fetchMembers()
  if (projectsStore.status === 'idle') projectsStore.fetchProjects()
})
</script>

<template>
  <div class="manage-bg">
    <section class="container manage-page">
      <nav class="detail-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><RouterLink :to="{ name: 'home' }">Home</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li><RouterLink :to="{ name: 'about' }">About Team</RouterLink></li>
          <li aria-hidden="true" class="detail-breadcrumb-sep">/</li>
          <li aria-current="page">Kelola Anggota</li>
        </ol>
      </nav>

      <RouterLink :to="{ name: 'about' }" class="detail-back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </svg>
        Back to members
      </RouterLink>

      <header class="manage-head">
        <div>
          <span class="page-eyebrow">MANAGE DATA</span>
          <h1 class="manage-title">Kelola Anggota</h1>
          <p>
            Tambah, ubah, dan hapus data anggota (nama, peran, keahlian, bio, kontak). Semua
            perubahan tersimpan di MockAPI.
          </p>
        </div>
        <AppButton :to="{ name: 'member-create' }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          Tambah Anggota
        </AppButton>
      </header>

      <div class="manage-card">
        <div class="manage-toolbar">
          <span class="manage-count" aria-live="polite">
            {{ membersStore.baseMembers.length }} anggota
          </span>
        </div>

        <p
          v-if="notice.text"
          :class="['manage-notice', { 'manage-notice--error': notice.type === 'error' }]"
          :role="notice.type === 'error' ? 'alert' : 'status'"
        >
          {{ notice.text }}
        </p>

        <p v-if="isLoading" class="manage-state" role="status">Memuat data anggota…</p>

        <div v-else-if="membersStore.status === 'error'" class="manage-state" role="alert">
          <p>{{ membersStore.errorMessage }}</p>
          <AppButton size="sm" @click="membersStore.fetchMembers({ force: true })">Coba lagi</AppButton>
        </div>

        <p v-else-if="membersStore.baseMembers.length === 0" class="manage-state">
          Belum ada data anggota.
        </p>

        <div v-else class="manage-table-wrap">
          <table class="manage-table">
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">Nama</th>
                <th scope="col">Peran</th>
                <th scope="col">Keahlian</th>
                <th scope="col">GitHub</th>
                <th scope="col">Email</th>
                <th scope="col" class="manage-col-actions">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(member, index) in membersStore.baseMembers" :key="member.id">
                <td>{{ index + 1 }}</td>
                <td class="manage-cell-title">{{ member.name }}</td>
                <td>{{ member.role }}</td>
                <td>
                  <div class="manage-chips">
                    <span v-for="skill in member.skills" :key="skill" class="manage-chip">
                      {{ skill }}
                    </span>
                  </div>
                </td>
                <td>{{ member.githubUsername || '-' }}</td>
                <td>{{ member.email || '-' }}</td>
                <td class="manage-col-actions">
                  <div v-if="confirmId === member.id" class="manage-confirm">
                    <span>
                      Hapus anggota ini?
                      <template v-if="projectCount(member.id) > 0">
                        (tercatat di {{ projectCount(member.id) }} proyek)
                      </template>
                    </span>
                    <button
                      type="button"
                      class="manage-action manage-action--danger"
                      :disabled="deletingId === member.id"
                      @click="removeMember(member)"
                    >
                      {{ deletingId === member.id ? 'Menghapus…' : 'Ya, hapus' }}
                    </button>
                    <button
                      type="button"
                      class="manage-action"
                      :disabled="deletingId === member.id"
                      @click="confirmId = null"
                    >
                      Batal
                    </button>
                  </div>
                  <div v-else class="manage-actions">
                    <RouterLink
                      class="manage-action"
                      :to="{ name: 'member-edit', params: { id: member.id } }"
                    >
                      Edit
                    </RouterLink>
                    <button
                      type="button"
                      class="manage-action manage-action--danger"
                      @click="confirmId = member.id"
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>
