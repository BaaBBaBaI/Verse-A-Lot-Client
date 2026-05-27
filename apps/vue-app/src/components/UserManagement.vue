<template>
  <div class="user-management-page">
    <div class="header-sec">
      <div>
        <h1 style="margin: 0; font-size: 28px; font-weight: 700;">User Management</h1>
        <p style="margin: 4px 0 0 0; opacity: 0.7; font-size: 14px;">Monitor user profiles, virtual balances, and toggle user lock states.</p>
      </div>
      <button @click="fetchUsers" class="m3-btn m3-btn-secondary" :disabled="loading">
        🔄 Refresh User Directory
      </button>
    </div>

    <!-- Main Table Container -->
    <div class="table-card m3-card">
      <div v-if="loading && users.length === 0" class="spinner-container">
        <div class="spinner"></div>
      </div>

      <div v-else-if="error" class="error-banner">
        ⚠️ {{ error }}
      </div>

      <div v-else class="m3-table-container">
        <table class="m3-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>User ID</th>
              <th>Role</th>
              <th>Virtual Balance</th>
              <th>Account Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.user_id">
              <td style="font-weight: 600;">
                {{ user.username }}
              </td>
              <td>{{ user.email }}</td>
              <td style="font-family: monospace; font-size: 12px; opacity: 0.7;">{{ user.user_id }}</td>
              <td>
                <span :class="['role-badge', user.role]">
                  {{ user.role }}
                </span>
              </td>
              <td style="font-weight: 700; color: var(--md-sys-color-success);">
                ${{ user.balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
              </td>
              <td>
                <span :class="['status-indicator', user.blocked ? 'blocked' : 'active']">
                  {{ user.blocked ? '❌ Blocked' : '🟢 Active' }}
                </span>
              </td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <button
                    v-if="user.role !== 'admin'"
                    @click="toggleBlock(user.user_id)"
                    :class="['m3-btn', user.blocked ? 'm3-btn-primary' : 'm3-btn-danger']"
                    style="padding: 6px 14px; font-size: 12px; border-radius: 12px; font-weight: 600;"
                  >
                    {{ user.blocked ? 'Unblock' : 'Block' }}
                  </button>
                  <button
                    @click="addFunds(user)"
                    class="m3-btn"
                    style="padding: 6px 14px; font-size: 12px; border-radius: 12px; font-weight: 600; background-color: var(--color-primary-dark); color: var(--color-primary); border: 1px solid var(--color-border);"
                  >
                    💸 + Funds
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { api } from '../api';

interface UserInfo {
  user_id: string;
  username: string;
  email: string;
  role: string;
  balance: number;
  blocked?: boolean;
}

export default defineComponent({
  name: 'UserManagement',
  data() {
    return {
      users: [] as UserInfo[],
      loading: false,
      error: null as string | null
    };
  },
  methods: {
    async fetchUsers() {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.get('/admin/users');
        this.users = response.data;
      } catch (err) {
        this.error = 'Failed to load user directories from server.';
        console.error(err);
      } finally {
        this.loading = false;
      }
    },
    async toggleBlock(userId: string) {
      try {
        await api.put(`/admin/users/${userId}/block`);
        await this.fetchUsers();
      } catch (err) {
        alert('Failed to modify user access level.');
        console.error(err);
      }
    },
    async addFunds(user: UserInfo) {
      const amountStr = prompt(`Enter amount (USD) to credit to user "${user.username}":`);
      if (amountStr === null) return;
      const amount = parseFloat(amountStr);
      if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid positive amount.');
        return;
      }
      try {
        await api.post(`/admin/users/${user.user_id}/credit`, { amount });
        await this.fetchUsers();
      } catch (err: any) {
        alert(err.response?.data?.error || 'Failed to add funds.');
        console.error(err);
      }
    }
  },
  mounted() {
    this.fetchUsers();
  }
});
</script>

<style scoped>
.user-management-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.header-sec {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.table-card {
  background: var(--md-sys-color-surface);
}

.spinner-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-top-color: var(--md-sys-color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-banner {
  background: rgba(255, 82, 82, 0.1);
  border-left: 4px solid var(--md-sys-color-error);
  color: var(--md-sys-color-error);
  padding: 16px;
  border-radius: var(--md-sys-shape-corner-sm);
  margin-bottom: 20px;
}

.role-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}
.role-badge.admin {
  background-color: rgba(255, 143, 178, 0.15);
  color: var(--md-sys-color-secondary);
}
.role-badge.user {
  background-color: rgba(255, 255, 255, 0.05);
  color: var(--md-sys-color-on-background);
  border: 1px solid var(--md-sys-color-outline);
}

.status-indicator {
  font-size: 13px;
  font-weight: 600;
}
</style>
