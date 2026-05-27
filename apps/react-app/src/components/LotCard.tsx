import React, { useState, useEffect } from 'react';
import { useAuctionStore } from '../store/useAuctionStore';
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
  image_url: string;
  winner_id: string | null;
  reserve_price?: number;
}

interface LotCardProps {
  lot: Lot;
  auction?: any;
  onSelect: () => void;
  onBidSuccess: () => void;
}

export const LotCard: React.FC<LotCardProps> = ({ lot, auction, onSelect, onBidSuccess }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [bidding, setBidding] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { token, user, addBiddedLot } = useAuctionStore();

  // Simulated countdown timer (ends tomorrow or at a custom interval)
  useEffect(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 0); // End of today

    const updateTimer = () => {
      const diff = end.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Ended');
        return;
      }
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${hrs}h ${mins}m ${secs}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickBid = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Don't trigger onSelect card click
    
    if (!token) {
      alert('Please log in to place bids!');
      return;
    }

    const minStep = 100;
    const bidAmount = lot.current_price + minStep;
    
    setBidding(true);
    setErrorMessage(null);

    try {
      await api.post('/bids', {
        lot_id: lot.lot_id,
        amount: bidAmount
      });
      addBiddedLot(lot.lot_id);
      onBidSuccess();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to place quick bid';
      setErrorMessage(errorMsg);
      // Automatically clear error after 3 seconds
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setBidding(false);
    }
  };

  const isUserWinner = user && lot.winner_id === user.user_id;

  return (
    <div 
      className="m3-card" 
      onClick={onSelect}
      style={{
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        minHeight: '240px',
        backgroundColor: 'var(--md-sys-color-surface)'
      }}
    >
      {/* Top Metadata Header instead of photo */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px'
      }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            color: 'var(--md-sys-color-primary)',
            padding: '4px 10px',
            borderRadius: '16px',
            fontSize: '11px',
            fontWeight: 600,
            border: '1px solid var(--md-sys-color-outline)'
          }}>
            ID: {lot.lot_id.substring(0, 8)}
          </span>
          {isUserWinner && (
            <span style={{
              backgroundColor: 'var(--md-sys-color-success)',
              color: 'var(--md-sys-color-on-primary)',
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '11px',
              fontWeight: 700,
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
            }}>
              LEADING
            </span>
          )}
        </div>

        <div style={{
          color: 'var(--md-sys-color-on-background)',
          opacity: 0.8,
          fontSize: '12px',
          fontWeight: 600
        }}>
          ⏱ {timeLeft}
        </div>
      </div>

      {/* Info */}
      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: 600,
          margin: '0 0 8px 0',
          color: 'var(--md-sys-color-on-background)',
          lineHeight: 1.3
        }}>
          {lot.title}
        </h3>
        
        <p style={{
          fontSize: '14px',
          opacity: 0.7,
          margin: '0 0 20px 0',
          lineHeight: 1.5,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}>
          {lot.description}
        </p>

        {/* Pricing Area */}
        <div style={{
          marginTop: 'auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          paddingTop: '16px',
          borderTop: '1px solid var(--md-sys-color-outline)'
        }}>
          <div>
            <div style={{ fontSize: '12px', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {auction?.type === 'offline' ? 'Starting Price' : 'Current Price'}
            </div>
            <div style={{
              fontSize: '24px',
              fontWeight: 700,
              color: isUserWinner ? 'var(--md-sys-color-success)' : 'var(--md-sys-color-primary)',
              transition: 'color 0.3s ease'
            }}>
              ${lot.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>

          {auction?.type === 'offline' ? (
            <div style={{
              fontSize: '11px',
              textAlign: 'right',
              opacity: 0.8,
              maxWidth: '160px',
              lineHeight: 1.3
            }}>
              <div style={{ fontWeight: 700, color: 'var(--color-primary)', marginBottom: '3px' }}>🔒 ОФФЛАЙН</div>
              <div style={{ fontSize: '10px', opacity: 0.5 }}>Начало: {auction.start_time?.split(' ')[0]}</div>
              <div style={{ fontSize: '10px', opacity: 0.5 }}>Конец: {auction.end_time?.split(' ')[0]}</div>
            </div>
          ) : (
            <button
              onClick={handleQuickBid}
              disabled={bidding}
              className={`m3-btn ${isUserWinner ? 'm3-btn-secondary' : 'm3-btn-pink'}`}
              style={{
                padding: '10px 18px',
                fontSize: '14px',
                borderRadius: 'var(--md-sys-shape-corner-md)'
              }}
            >
              {bidding ? '...' : isUserWinner ? 'Bid +$100' : 'Quick Bid'}
            </button>
          )}
        </div>

        {/* Inline Error Toast */}
        {errorMessage && (
          <div style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            right: '10px',
            backgroundColor: 'var(--md-sys-color-error)',
            color: '#fff',
            fontSize: '12px',
            padding: '8px 12px',
            borderRadius: 'var(--md-sys-shape-corner-sm)',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(255, 82, 82, 0.4)',
            zIndex: 10,
            animation: 'fadeIn 0.2s ease'
          }}>
            ⚠️ {errorMessage}
          </div>
        )}
      </div>

      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
