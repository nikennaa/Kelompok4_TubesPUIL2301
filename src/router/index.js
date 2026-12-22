import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(),

  scrollBehavior(to) {
    const id = Number(to.query.member)

    if (to.name === 'contact' && Number.isInteger(id) && id > 0) {
      const memberElement = document.getElementById(`member-${id}`)

      if (memberElement) {
        return {
          el: `#member-${id}`,
          behavior: 'smooth',
          top: 24,
        }
      }

      return false
    }

    return { top: 0 }
  },

  routes: [
    { path: '/', redirect: '/home' },

    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: 'home',
          name: 'home',
          meta: { title: 'Home' },
          component: () => import('../views/Home.vue'),
        },
        {
          path: 'about',
          name: 'about',
          meta: { title: 'About Team' },
          component: () => import('../views/AboutTeam.vue'),
        },
        {
          path: 'project',
          name: 'projects',
          component: () => import('../views/ProjectShowcase.vue'),
          meta: { title: 'Projects Showcase' },
        },
        {
          path: 'project-showcase/:id',
          name: 'project-detail',
          meta: { title: 'Detail Proyek' },
          component: () => import('../views/ProjectDetail.vue'),
        },
        // ---------- Kelola Proyek (CRUD MockAPI /projects) ----------
        {
          path: 'project/kelola',
          name: 'project-manage',
          meta: { title: 'Kelola Proyek' },
          component: () => import('../views/ProjectManage.vue'),
        },
        {
          path: 'project/kelola/tambah',
          name: 'project-create',
          meta: { title: 'Tambah Proyek' },
          component: () => import('../views/ProjectEdit.vue'),
        },
        {
          path: 'project/kelola/:id/edit',
          name: 'project-edit',
          meta: { title: 'Edit Proyek' },
          // alamat lama tetap bisa dibuka
          alias: 'project-showcase/:id/edit-1',
          component: () => import('../views/ProjectEdit.vue'),
        },
        // ---------- Kelola Anggota (CRUD MockAPI /members) ----------
        {
          path: 'about/kelola',
          name: 'member-manage',
          meta: { title: 'Kelola Anggota' },
          component: () => import('../views/MemberManage.vue'),
        },
        {
          path: 'about/kelola/tambah',
          name: 'member-create',
          meta: { title: 'Tambah Anggota' },
          component: () => import('../views/MemberForm.vue'),
        },
        {
          path: 'about/kelola/:id/edit',
          name: 'member-edit',
          meta: { title: 'Edit Anggota' },
          component: () => import('../views/MemberForm.vue'),
        },
        {
          path: 'contact',
          name: 'contact',
          component: () => import('../views/Contact.vue'),
          meta: { title: 'Contact' },
        },
      ],
    },

    { path: '/:pathMatch(.*)*', redirect: '/home' },
  ],
})

// Judul tab browser mengikuti meta.title tiap rute, mis. "Projects Showcase | Kelompok 4 — Portfolio Tim".
// Rute tanpa meta.title memakai judul default dari index.html.
const BASE_TITLE = 'Kelompok 4 — Portfolio Tim'
router.afterEach((to) => {
  const title = to.meta?.title
  document.title = title ? `${title} | ${BASE_TITLE}` : BASE_TITLE
})

export default router