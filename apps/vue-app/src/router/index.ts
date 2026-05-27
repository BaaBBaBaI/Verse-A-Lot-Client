import { createRouter, createWebHistory } from 'vue-router';
import ModerationDashboard from '../components/ModerationDashboard.vue';
import UserManagement from '../components/UserManagement.vue';
import FinancialLedger from '../components/FinancialLedger.vue';

const routes = [
  {
    path: '/',
    name: 'moderation',
    component: ModerationDashboard
  },
  {
    path: '/users',
    name: 'users',
    component: UserManagement
  },
  {
    path: '/ledger',
    name: 'ledger',
    component: FinancialLedger
  }
];

export const router = createRouter({
  history: createWebHistory(),
  routes
});
