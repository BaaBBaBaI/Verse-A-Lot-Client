import React, { useState } from 'react';
import { api } from '../api';
import { useAuctionStore } from '../store/useAuctionStore';

interface DepositFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const DepositForm: React.FC<DepositFormProps> = ({ onClose, onSuccess }) => {
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const updateBalance = useAuctionStore((state) => state.updateBalance);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const depAmount = parseFloat(amount);
    if (isNaN(depAmount) || depAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/transactions/deposit', { amount: depAmount });
      if (response.data && response.data.status === 'success') {
        updateBalance(response.data.new_balance);
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to deposit virtual balance.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 15, 21, 0.85)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(10px)'
    }}>
      <div className="m3-card" style={{
        maxWidth: '440px',
        width: '100%',
        margin: '20px',
        boxSizing: 'border-box',
        backgroundColor: 'var(--md-sys-color-surface-container)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 600 }}>Top Up Balance</h2>
          <button 
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--md-sys-color-on-background)',
              cursor: 'pointer',
              fontSize: '20px'
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 500, opacity: 0.8 }}>Amount (USD)</label>
            <input
              type="number"
              className="m3-input"
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="1"
              step="any"
              autoFocus
            />
          </div>

          {error && (
            <div style={{
              color: 'var(--md-sys-color-error)',
              fontSize: '14px',
              backgroundColor: 'rgba(255, 82, 82, 0.1)',
              padding: '12px 16px',
              borderRadius: 'var(--md-sys-shape-corner-sm)',
              borderLeft: '4px solid var(--md-sys-color-error)'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              type="button"
              className="m3-btn m3-btn-secondary"
              onClick={onClose}
              style={{ flex: 1 }}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="m3-btn m3-btn-pink"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading ? 'Depositing...' : 'Deposit Funds'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
