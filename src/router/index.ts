import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

/** Routage par hash : compatible avec GitHub Pages sans configuration serveur. */
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'GéoChouette' } },
    {
      path: '/nez',
      name: 'nez',
      component: () => import('@/views/NezView.vue'),
      meta: { title: 'Ça monte au nez ! · GéoChouette' },
    },
    {
      path: '/chouette',
      name: 'chouette',
      component: () => import('@/views/ChouetteView.vue'),
      meta: { title: 'Sauve la chouette · GéoChouette' },
    },
    {
      path: '/toits',
      name: 'toits',
      component: () => import('@/views/ToitsView.vue'),
      meta: { title: 'De toit en toit · GéoChouette' },
    },
    {
      path: '/visite',
      name: 'visite',
      component: () => import('@/views/VisiteView.vue'),
      meta: { title: 'Visite express de Dijon · GéoChouette' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.afterEach((to) => {
  document.title = (to.meta.title as string | undefined) ?? 'GéoChouette'
})
