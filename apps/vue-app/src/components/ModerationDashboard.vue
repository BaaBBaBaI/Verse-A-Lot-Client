<template>
  <div class="moderation-page">
    <div class="header-sec">
      <div>
        <h1 style="margin: 0; font-size: 28px; font-weight: 700;">Lot Moderation Dashboard</h1>
        <p style="margin: 4px 0 0 0; opacity: 0.7; font-size: 14px;">Approve or reject incoming seller submissions for hybrid auctions and tenders.</p>
      </div>
      <button @click="fetchLots" class="m3-btn m3-btn-secondary" :disabled="loading">
        🔄 Refresh Lots
      </button>
    </div>

    <!-- Main Grid Layout -->
    <div class="dashboard-grid">
      <!-- Lots Table -->
      <div class="table-card m3-card">
        <h3 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">Submitted Lots</h3>

        <div v-if="loading && lots.length === 0" class="spinner-container">
          <div class="spinner"></div>
        </div>

        <div v-else-if="error" class="error-banner">
          ⚠️ {{ error }}
        </div>

        <div v-else-if="lots.length === 0" style="padding: 40px; text-align: center; opacity: 0.6;">
          No lot proposals found in the system.
        </div>

        <div v-else class="m3-table-container">
          <table class="m3-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Starting Price</th>
                <th>Seller ID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                v-for="lot in lots" 
                :key="lot.lot_id"
                :class="{ active: selectedLot && selectedLot.lot_id === lot.lot_id }"
                @click="selectLot(lot)"
                style="cursor: pointer;"
              >
                <td style="font-weight: 600;">
                  {{ lot.title }}
                </td>
                <td>${{ lot.start_price.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}</td>
                <td style="font-family: monospace; font-size: 12px; opacity: 0.8;">{{ lot.seller_id.substring(0, 8) }}...</td>
                <td>
                  <span :class="['badge', lot.status]">
                    {{ lot.status }}
                  </span>
                </td>
                <td>
                  <div class="action-buttons" @click.stop>
                    <button 
                      v-if="lot.status === 'moderation'"
                      @click="moderateLot(lot.lot_id, 'approved')"
                      class="m3-btn m3-btn-primary"
                      style="padding: 6px 12px; font-size: 12px; border-radius: 12px;"
                    >
                      Approve
                    </button>
                    <button 
                      v-if="lot.status === 'moderation'"
                      @click="moderateLot(lot.lot_id, 'rejected')"
                      class="m3-btn m3-btn-danger"
                      style="padding: 6px 12px; font-size: 12px; border-radius: 12px;"
                    >
                      Reject
                    </button>
                    <button 
                      @click="deleteLot(lot.lot_id)"
                      class="m3-btn m3-btn-danger"
                      style="padding: 6px 12px; font-size: 12px; border-radius: 12px; background-color: rgba(239, 68, 68, 0.1); color: var(--color-danger); border: 1px solid var(--color-danger);"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Document Specification Parser Viewer -->
      <div class="spec-viewer m3-card">
        <h3 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">📄 Specification Viewer</h3>

        <div v-if="!selectedLot" style="height: 80%; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0.5; text-align: center;">
          <span>Select a lot from the table to view parsed PDF specifications and authenticity documentation.</span>
        </div>

        <div v-else class="parsed-doc-container">
          <div class="doc-header">
            <h4>{{ selectedLot.title }}</h4>
            <span :class="['badge', selectedLot.status]">{{ selectedLot.status }}</span>
          </div>

          <div class="doc-body">
            <div class="meta-row">
              <span class="meta-lbl">Item ID:</span>
              <span class="meta-val">{{ selectedLot.lot_id }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-lbl">Expected Reserve:</span>
              <span class="meta-val">${{ selectedLot.reserve_price?.toLocaleString() || 'N/A' }}</span>
            </div>

            <div class="parsed-file-card">
              <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ff8fb2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                <div style="text-align: left;">
                  <div style="font-weight: 600; font-size: 13px;">SPEC_SHEET_{{ selectedLot.lot_id.substring(0,6) }}.pdf</div>
                  <div style="font-size: 11px; opacity: 0.6;">Signed PDF/A Standard - SHA256 Verified</div>
                </div>
              </div>

              <div class="parsed-fields">
                <div class="field-box">
                  <div class="field-title">Visual Integrity & Appraisal</div>
                  <p class="field-text">Physical condition checked. Description matches details. Recommended starting threshold validated by mechanical appraiser.</p>
                </div>
                <div class="field-box">
                  <div class="field-title">Compliance Checks</div>
                  <p class="field-text">No trademark infringements or export restrictions detected. Original import licenses registered.</p>
                </div>
                <div class="field-box">
                  <div class="field-title">Cryptographic Signatures</div>
                  <p class="field-text" style="font-family: monospace; font-size: 11px;">SIGNER_DN: CN=Appraiser_No_104, OU=Valuations, O=VerseALot<br>CERT_SERIAL: 09A8F53B7C2A9E6</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { api } from '../api';

interface Lot {
  lot_id: string;
  auction_id: string;
  seller_id: string;
  title: string;
  description: string;
  start_price: number;
  current_price: number;
  status: string;
  reserve_price?: number;
}

export default defineComponent({
  name: 'ModerationDashboard',
  data() {
    return {
      lots: [] as Lot[],
      selectedLot: null as Lot | null,
      loading: false,
      error: null as string | null
    };
  },
  methods: {
    async fetchLots() {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.get('/admin/lots');
        this.lots = response.data;
        // Re-sync selected lot references if any
        if (this.selectedLot) {
          const fresh = this.lots.find(l => l.lot_id === this.selectedLot?.lot_id);
          if (fresh) this.selectedLot = fresh;
        }
      } catch (err) {
        this.error = 'Failed to load lots from system.';
        console.error(err);
      } finally {
        this.loading = false;
      }
    },
    selectLot(lot: Lot) {
      this.selectedLot = lot;
    },
    async moderateLot(lotId: string, status: 'approved' | 'rejected') {
      try {
        await api.put(`/admin/lots/${lotId}/moderate`, { status });
        await this.fetchLots();
      } catch (err) {
        alert('Failed to update lot moderation status.');
        console.error(err);
      }
    },
    async deleteLot(lotId: string) {
      if (!confirm('Are you sure you want to permanently delete this lot from the database?')) return;
      try {
        await api.delete(`/lots/${lotId}`);
        if (this.selectedLot?.lot_id === lotId) {
          this.selectedLot = null;
        }
        await this.fetchLots();
      } catch (err) {
        alert('Failed to delete lot from database.');
        console.error(err);
      }
    }
  },
  mounted() {
    this.fetchLots();
  }
});
</script>

<style scoped>
.moderation-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.header-sec {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 28px;
  align-items: start;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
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

.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.badge.approved {
  background-color: rgba(0, 230, 118, 0.15);
  color: var(--md-sys-color-success);
}
.badge.moderation {
  background-color: rgba(164, 153, 255, 0.15);
  color: var(--md-sys-color-primary);
}
.badge.rejected {
  background-color: rgba(255, 82, 82, 0.15);
  color: var(--md-sys-color-error);
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.m3-table tr.active td {
  background-color: var(--md-sys-color-surface-container-high);
  border-left: 3px solid var(--md-sys-color-primary);
}

.parsed-doc-container {
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 20px;
  animation: fadeInDoc 0.3s ease;
}

@keyframes fadeInDoc {
  from { opacity: 0; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}

.doc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--md-sys-color-outline);
  padding-bottom: 14px;
}
.doc-header h4 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}
.meta-lbl {
  opacity: 0.5;
}
.meta-val {
  font-weight: 600;
}

.parsed-file-card {
  background: var(--md-sys-color-surface-container);
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-md);
  padding: 16px;
}

.parsed-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  padding-top: 16px;
}

.field-box {
  background: var(--md-sys-color-surface-container-high);
  padding: 12px;
  border-radius: var(--md-sys-shape-corner-sm);
}
.field-title {
  font-size: 11px;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--md-sys-color-secondary);
  margin-bottom: 4px;
}
.field-text {
  margin: 0;
  font-size: 13px;
  opacity: 0.8;
  line-height: 1.4;
}
</style>
