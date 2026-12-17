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
          component: () => import('../views/Home.vue'),
        },
        {
          path: 'about',
          name: 'about',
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
          component: () => import('../views/ProjectDetail.vue'),
        },
        // ---------- Kelola Proyek (CRUD MockAPI /projects) ----------
        {
          path: 'project/kelola',
          name: 'project-manage',
          component: () => import('../views/ProjectManage.vue'),
        },
        {
          path: 'project/kelola/tambah',
          name: 'project-create',
          component: () => import('../views/ProjectEdit.vue'),
        },
        {
          path: 'project/kelola/:id/edit',
          name: 'project-edit',
          // alamat lama tetap bisa dibuka
          alias: 'project-showcase/:id/edit-1',
          component: () => import('../views/ProjectEdit.vue'),
        },
        // ---------- Kelola Anggota (CRUD MockAPI /members) ----------
        {
          path: 'about/kelola',
          name: 'member-manage',
          component: () => import('../views/MemberManage.vue'),
        },
        {
          path: 'about/kelola/tambah',
          name: 'member-create',
          component: () => import('../views/MemberForm.vue'),
        },
        {
          path: 'about/kelola/:id/edit',
          name: 'member-edit',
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

export default router