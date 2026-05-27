<template>
  <div class="admin-app-layout" :style="themeStyles">
    <!-- Login Overlay if not Authenticated -->
    <div v-if="authenticating" class="auth-overlay">
      <div class="m3-card auth-card">
        <h3>🔐 Authenticating Admin Session...</h3>
        <div class="spinner"></div>
      </div>
    </div>

    <!-- Main Layout -->
    <div v-else class="main-shell">
      <!-- Sidebar Navigation -->
      <aside class="sidebar m3-card">
        <div class="brand">
          <div class="logo">A</div>
          <div>
            <span class="brand-title">Verse-A-Lot</span>
            <span class="brand-subtitle">System Administration</span>
          </div>
        </div>

        <nav class="nav-links">
          <router-link to="/" class="nav-item" active-class="active">
            📄 Lot Moderation
          </router-link>
          <router-link to="/users" class="nav-item" active-class="active">
            👥 User Registry
          </router-link>
          <router-link to="/ledger" class="nav-item" active-class="active">
            📊 Financial Ledger
          </router-link>
        </nav>

        <div class="footer-note">
          <span style="display: block; opacity: 0.5; font-size: 11px;">CONNECTED BACKEND</span>
          <span style="font-size: 12px; color: var(--md-sys-color-primary); font-weight: 600;">http://localhost:8080</span>
        </div>
      </aside>

      <!-- Content Area -->
      <div class="content-container">
        <!-- Top bar -->
        <header class="topbar m3-card">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="status-dot"></span>
            <span style="font-size: 14px; font-weight: 600; opacity: 0.8;">Admin Terminal Active</span>
          </div>

          <div style="display: flex; align-items: center; gap: 16px;">
            <button @click="toggleTheme" class="theme-btn" title="Toggle Theme Preset">
              🎨
            </button>

            <!-- Link to React App -->
            <a 
              href="http://localhost:5173" 
              target="_blank" 
              class="m3-btn"
              style="padding: 8px 16px; font-size: 13px; border-radius: 12px; font-weight: 600; border: 1px dashed var(--md-sys-color-outline);"
            >
              🏛 Public Auction Site
            </a>

            <!-- Admin Badge -->
            <div class="admin-badge">
              <span class="admin-name">Administrator</span>
              <span class="admin-role">System Root</span>
            </div>
          </div>
        </header>

        <!-- Vue Router View -->
        <main class="page-content">
          <router-view />
        </main>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { api } from './api';

export default defineComponent({
  name: 'App',
  data() {
    return {
      authenticating: true,
      activeThemePreset: 'oliveGold' as 'oliveGold' | 'cyberpunk' | 'deepOcean',
      themePresets: {
        oliveGold: {
          bgPrimary: '#0F1210',
          bgSidebar: '#121613',
          bgCard: '#1A221C',
          bgCardWarning: '#291B15',
          textPrimary: '#E4E9E4',
          textMuted: 'rgba(228, 233, 228, 0.45)',
          primary: '#E5C158',
          primaryHover: '#D4AF37',
          primaryDark: '#3C4E3F',
          primaryDarkHover: '#253028',
          success: '#10B981',
          danger: '#EF4444',
          warning: '#B25329',
          border: 'rgba(255, 255, 255, 0.06)'
        },
        cyberpunk: {
          bgPrimary: '#090514',
          bgSidebar: '#0E081F',
          bgCard: '#170E30',
          bgCardWarning: '#290B20',
          textPrimary: '#F5F3F7',
          textMuted: 'rgba(245, 243, 247, 0.5)',
          primary: '#00F0FF',
          primaryHover: '#00B8D9',
          primaryDark: '#3D0066',
          primaryDarkHover: '#290045',
          success: '#39FF14',
          danger: '#FF0055',
          warning: '#FF00AA',
          border: 'rgba(0, 240, 255, 0.15)'
        },
        deepOcean: {
          bgPrimary: '#050B14',
          bgSidebar: '#08101F',
          bgCard: '#0E1A30',
          bgCardWarning: '#1C1226',
          textPrimary: '#E6EEFA',
          textMuted: 'rgba(230, 238, 250, 0.5)',
          primary: '#38BDF8',
          primaryHover: '#0284C7',
          primaryDark: '#1E293B',
          primaryDarkHover: '#0F172A',
          success: '#34D399',
          danger: '#F87171',
          warning: '#F59E0B',
          border: 'rgba(56, 189, 248, 0.1)'
        }
      }
    };
  },
  computed: {
    themeStyles(): Record<string, string> {
      const colors = this.themePresets[this.activeThemePreset];
      return {
        '--color-bg-primary': colors.bgPrimary,
        '--color-bg-sidebar': colors.bgSidebar,
        '--color-bg-card': colors.bgCard,
        '--color-bg-card-warning': colors.bgCardWarning,
        '--color-text-primary': colors.textPrimary,
        '--color-text-muted': colors.textMuted,
        '--color-primary': colors.primary,
        '--color-primary-hover': colors.primaryHover,
        '--color-primary-dark': colors.primaryDark,
        '--color-primary-dark-hover': colors.primaryDarkHover,
        '--color-success': colors.success,
        '--color-danger': colors.danger,
        '--color-warning': colors.warning,
        '--color-border': colors.border
      };
    }
  },
  methods: {
    async authenticateAdmin() {
      try {
        const response = await api.post('/auth/login', {
          username: 'admin',
          password: 'admin123'
        });
        localStorage.setItem('val_admin_token', response.data.token);
        this.authenticating = false;
      } catch (err) {
        console.error('Failed to auto-authenticate admin:', err);
        alert('Could not authenticate admin. Please ensure the C++ backend server is running at port 8080.');
      }
    },
    toggleTheme() {
      const keys = Object.keys(this.themePresets) as Array<keyof typeof this.themePresets>;
      const currentIdx = keys.indexOf(this.activeThemePreset);
      const nextIdx = (currentIdx + 1) % keys.length;
      this.activeThemePreset = keys[nextIdx];
    }
  },
  mounted() {
    this.authenticateAdmin();
  }
});
</script>

<style scoped>
.admin-app-layout {
  min-height: 100vh;
  box-sizing: border-box;
}

.auth-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--md-sys-color-background);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}
.auth-card {
  max-width: 320px;
  width: 100%;
  text-align: center;
  background: var(--md-sys-color-surface-container);
  padding: 32px;
}

.spinner {
  width: 36px;
  height: 36px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-top-color: var(--md-sys-color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 20px auto 0 auto;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.main-shell {
  display: grid;
  grid-template-columns: 280px 1fr;
  min-height: 100vh;
  gap: 24px;
  padding: 24px;
  box-sizing: border-box;
}

@media (max-width: 900px) {
  .main-shell {
    grid-template-columns: 1fr;
  }
}

.sidebar {
  background: var(--md-sys-color-surface);
  display: flex;
  flex-direction: column;
  padding: 30px 24px;
  box-sizing: border-box;
  text-align: left;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 40px;
}
.logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--md-sys-color-secondary), var(--md-sys-color-accent-pink));
  color: #fff;
  font-weight: 800;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-title {
  display: block;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.5px;
}
.brand-subtitle {
  display: block;
  font-size: 10px;
  color: var(--md-sys-color-secondary);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-top: -2px;
}

.nav-links {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-item {
  color: var(--md-sys-color-on-background);
  text-decoration: none;
  padding: 14px 18px;
  border-radius: var(--md-sys-shape-corner-md);
  font-weight: 500;
  transition: var(--md-sys-transition-elastic);
  display: block;
}
.nav-item:hover {
  background: var(--md-sys-color-surface-container);
}
.nav-item.active {
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font-weight: 600;
}

.footer-note {
  margin-top: auto;
  border-top: 1px solid var(--md-sys-color-outline);
  padding-top: 20px;
  font-size: 12px;
}

.content-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow: hidden;
}

.topbar {
  background: var(--md-sys-color-surface);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
}

.status-dot {
  width: 8px;
  height: 8px;
  background-color: var(--md-sys-color-success);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--md-sys-color-success);
  display: inline-block;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.theme-btn {
  background: var(--md-sys-color-surface-container);
  border: 1px solid var(--md-sys-color-outline);
  color: var(--md-sys-color-on-background);
  border-radius: 50%;
  width: 36px;
  height: 36px;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.admin-badge {
  text-align: right;
}
.admin-name {
  display: block;
  font-weight: 600;
  font-size: 14px;
}
.admin-role {
  display: block;
  font-size: 11px;
  color: var(--md-sys-color-secondary);
  font-weight: 600;
}

.page-content {
  flex-grow: 1;
}
</style>
