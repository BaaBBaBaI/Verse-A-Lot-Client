<template>
  <div class="financial-ledger-page">
    <div class="header-sec">
      <div>
        <h1 style="margin: 0; font-size: 28px; font-weight: 700;">Financial Ledger & Analytics</h1>
        <p style="margin: 4px 0 0 0; opacity: 0.7; font-size: 14px;">Review platform transactions, aggregated deposits, active bids, and refund actions.</p>
      </div>
      <button @click="fetchTransactions" class="m3-btn m3-btn-secondary" :disabled="loading">
        🔄 Sync Transactions
      </button>
    </div>

    <!-- Analytics Dashboard Cards -->
    <div class="analytics-row">
      <div class="m3-card analytic-card">
        <span class="card-label">Total Deposits</span>
        <h2 class="card-value">${{ totalDeposits.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}</h2>
        <span class="card-hint">Total liquidity injected by users</span>
      </div>

      <div class="m3-card analytic-card">
        <span class="card-label">Active Bid Volume</span>
        <h2 class="card-value" style="color: var(--md-sys-color-primary);">${{ totalBids.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}</h2>
        <span class="card-hint">Cumulative locked bidding value</span>
      </div>

      <div class="m3-card analytic-card">
        <span class="card-label">Total Refund Volume</span>
        <h2 class="card-value" style="color: var(--md-sys-color-secondary);">${{ totalRefunds.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}</h2>
        <span class="card-hint">Autoreturned funds from outbids</span>
      </div>
    </div>

    <!-- SVG Bar Chart -->
    <div class="m3-card chart-card">
      <h3 style="margin: 0 0 20px 0; font-size: 18px; font-weight: 600;">Transaction Volumes by Type</h3>
      <div class="chart-wrapper">
        <svg viewBox="0 0 600 240" style="width: 100%; height: 100%; overflow: visible;">
          <!-- Chart gridlines -->
          <line x1="50" y1="40" x2="550" y2="40" stroke="rgba(255,255,255,0.05)" />
          <line x1="50" y1="110" x2="550" y2="110" stroke="rgba(255,255,255,0.05)" />
          <line x1="50" y1="180" x2="550" y2="180" stroke="rgba(255,255,255,0.05)" />

          <!-- Y Axis Label -->
          <text x="40" y="44" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="end">Max</text>
          <text x="40" y="114" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="end">Mid</text>
          <text x="40" y="184" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="end">Min</text>

          <!-- Bars representing values -->
          <!-- Deposit bar -->
          <g>
            <rect 
              x="120" 
              :y="180 - depositBarHeight" 
              width="60" 
              :height="depositBarHeight" 
              fill="var(--md-sys-color-success)" 
              rx="8" 
              style="transition: all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);"
            />
            <text x="150" y="200" fill="rgba(255,255,255,0.7)" font-size="12" text-anchor="middle">Deposits</text>
            <text x="150" :y="170 - depositBarHeight" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">
              ${{ Math.round(totalDeposits) }}
            </text>
          </g>

          <!-- Bids bar -->
          <g>
            <rect 
              x="270" 
              :y="180 - bidsBarHeight" 
              width="60" 
              :height="bidsBarHeight" 
              fill="var(--md-sys-color-primary)" 
              rx="8"
              style="transition: all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);"
            />
            <text x="300" y="200" fill="rgba(255,255,255,0.7)" font-size="12" text-anchor="middle">Bids</text>
            <text x="300" :y="170 - bidsBarHeight" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">
              ${{ Math.round(totalBids) }}
            </text>
          </g>

          <!-- Refund bar -->
          <g>
            <rect 
              x="420" 
              :y="180 - refundBarHeight" 
              width="60" 
              :height="refundBarHeight" 
              fill="var(--md-sys-color-secondary)" 
              rx="8"
              style="transition: all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);"
            />
            <text x="450" y="200" fill="rgba(255,255,255,0.7)" font-size="12" text-anchor="middle">Refunds</text>
            <text x="450" :y="170 - refundBarHeight" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">
              ${{ Math.round(totalRefunds) }}
            </text>
          </g>
        </svg>
      </div>
    </div>

    <!-- Transaction Logs Table -->
    <div class="table-card m3-card">
      <h3 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">Global Transaction Ledger</h3>

      <div v-if="loading && transactions.length === 0" class="spinner-container">
        <div class="spinner"></div>
      </div>

      <div v-else-if="error" class="error-banner">
        ⚠️ {{ error }}
      </div>

      <div v-else class="m3-table-container">
        <table class="m3-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>User ID</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Asset Target</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tx in transactions" :key="tx.transaction_id">
              <td style="font-family: monospace; font-size: 12px; opacity: 0.8;">
                {{ tx.transaction_id.substring(0, 8) }}...
              </td>
              <td style="font-family: monospace; font-size: 12px; opacity: 0.8;">{{ tx.user_id.substring(0, 8) }}...</td>
              <td>
                <span :class="['type-tag', tx.type]">
                  {{ tx.type }}
                </span>
              </td>
              <td :style="{ color: tx.amount > 0 ? 'var(--md-sys-color-success)' : 'var(--md-sys-color-error)', fontWeight: 700 }">
                {{ tx.amount > 0 ? '+' : '' }}${{ tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) }}
              </td>
              <td style="font-size: 13px;">
                {{ tx.lot_id ? `Lot ${tx.lot_id.substring(0, 8)}...` : 'N/A (Balance Injected)' }}
              </td>
              <td>{{ tx.created_at }}</td>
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

interface Transaction {
  transaction_id: string;
  user_id: string;
  lot_id: string | null;
  amount: number;
  type: string;
  created_at: string;
}

export default defineComponent({
  name: 'FinancialLedger',
  data() {
    return {
      transactions: [] as Transaction[],
      loading: false,
      error: null as string | null
    };
  },
  computed: {
    totalDeposits(): number {
      return this.transactions
        .filter(t => t.type === 'deposit')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    },
    totalBids(): number {
      return this.transactions
        .filter(t => t.type === 'bid')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    },
    totalRefunds(): number {
      return this.transactions
        .filter(t => t.type === 'refund')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    },
    // Chart height multipliers
    depositBarHeight(): number {
      const maxVal = Math.max(this.totalDeposits, this.totalBids, this.totalRefunds) || 1;
      return (this.totalDeposits / maxVal) * 120;
    },
    bidsBarHeight(): number {
      const maxVal = Math.max(this.totalDeposits, this.totalBids, this.totalRefunds) || 1;
      return (this.totalBids / maxVal) * 120;
    },
    refundBarHeight(): number {
      const maxVal = Math.max(this.totalDeposits, this.totalBids, this.totalRefunds) || 1;
      return (this.totalRefunds / maxVal) * 120;
    }
  },
  methods: {
    async fetchTransactions() {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.get('/admin/transactions');
        this.transactions = response.data;
      } catch (err) {
        this.error = 'Failed to load transaction ledgers from system.';
        console.error(err);
      } finally {
        this.loading = false;
      }
    }
  },
  mounted() {
    this.fetchTransactions();
  }
});
</script>

<style scoped>
.financial-ledger-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.header-sec {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analytics-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 24px;
}

.analytic-card {
  background: var(--md-sys-color-surface);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.card-label {
  font-size: 13px;
  opacity: 0.5;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 600;
}
.card-value {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
  color: var(--md-sys-color-success);
}
.card-hint {
  font-size: 11px;
  opacity: 0.5;
}

.chart-card {
  background: var(--md-sys-color-surface);
  text-align: left;
}
.chart-wrapper {
  height: 240px;
  width: 100%;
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

.type-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}
.type-tag.deposit {
  background-color: rgba(0, 230, 118, 0.15);
  color: var(--md-sys-color-success);
}
.type-tag.bid {
  background-color: rgba(164, 153, 255, 0.15);
  color: var(--md-sys-color-primary);
}
.type-tag.refund {
  background-color: rgba(255, 143, 178, 0.15);
  color: var(--md-sys-color-secondary);
}
</style>
