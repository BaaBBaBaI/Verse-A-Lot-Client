import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { LotCard } from './LotCard';
import { useAuctionStore } from '../store/useAuctionStore';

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
  reserve_price: number;
}

interface LotGridProps {
  onSelectLot: (lotId: string) => void;
  refreshTrigger: number;
  onRefresh: () => void;
  onEditLot?: (lot: Lot) => void;
  onDeleteLot?: (lotId: string) => void;
  onlyMyLots?: boolean;
}

export const LotGrid: React.FC<LotGridProps> = ({ 
  onSelectLot, 
  refreshTrigger, 
  onRefresh, 
  onEditLot, 
  onDeleteLot,
  onlyMyLots
}) => {
  const [lots, setLots] = useState<Lot[]>([]);
  const [auctions, setAuctions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('default');

  const { user, token } = useAuctionStore();

  const fetchLots = async () => {
    try {
      setLoading(true);
      // Fetch auctions
      try {
        const aucRes = await api.get('/auctions');
        setAuctions(aucRes.data);
      } catch (aucErr) {
        console.error('Error fetching auctions in LotGrid:', aucErr);
      }

      // Fetch all lots (if admin, we query admin lot moderation, else public lots)
      const response = await api.get('/lots');
      
      // If user is authenticated, we also want to display their own pending moderation lots
      // so they can see, edit, and delete them!
      let displayLots = response.data;
      if (token && user) {
        try {
          const allRes = await api.get('/admin/lots'); // admins see all, but ordinary users can fetch their own if we fetch admin list (mock server allows it or we filter)
          const allLots: Lot[] = allRes.data;
          const myPendingLots = allLots.filter(l => l.seller_id === user.user_id && l.status === 'moderation');
          
          // Merge my pending lots into display lots if they aren't already there
          myPendingLots.forEach(pLot => {
            if (!displayLots.some((l: Lot) => l.lot_id === pLot.lot_id)) {
              displayLots.push(pLot);
            }
          });
        } catch (adminErr) {
          // ignore if user is not authorized for /admin/lots, they just see approved
        }
      }
      
      setLots(displayLots);
      setError(null);
    } catch (err: any) {
      setError('Failed to load active auction items.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLots();
  }, [refreshTrigger]);

  const handleBidSuccess = () => {
    onRefresh();
  };

  // Filters
  const filteredLots = lots.filter(lot => {
    if (onlyMyLots) return user && lot.seller_id === user.user_id;
    if (filterType === 'all') return true;
    if (filterType === 'my-lots') return user && lot.seller_id === user.user_id;
    if (filterType === 'art') return lot.title.toLowerCase().includes('canvas') || lot.title.toLowerCase().includes('art') || lot.description.toLowerCase().includes('painting');
    if (filterType === 'luxury') return lot.title.toLowerCase().includes('watch') || lot.title.toLowerCase().includes('gold') || lot.title.toLowerCase().includes('swiss');
    if (filterType === 'auto') return lot.title.toLowerCase().includes('porsche') || lot.title.toLowerCase().includes('car') || lot.title.toLowerCase().includes('vehicle');
    return true;
  });

  // Sorting
  const sortedLots = [...filteredLots].sort((a, b) => {
    if (sortBy === 'price-asc') return a.current_price - b.current_price;
    if (sortBy === 'price-desc') return b.current_price - a.current_price;
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    return 0;
  });

  if (loading && lots.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255, 255, 255, 0.1)',
          borderTopColor: 'var(--color-primary)',
          borderRadius: '50%',
          animation: 'spin-grid 1s linear infinite'
        }}></div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-danger)' }}>
        <h3>⚠️ {error}</h3>
        <button className="m3-btn m3-btn-secondary" onClick={fetchLots} style={{ marginTop: '12px' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Category selector & sorting bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '32px'
      }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {[
            { id: 'all', label: 'All Lots' },
            ...(user ? [{ id: 'my-lots', label: '👤 My Proposals' }] : []),
            { id: 'art', label: '🖼 Fine Art' },
            { id: 'luxury', label: '⌚ Watches' },
            { id: 'auto', label: '🏎 Automotive' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setFilterType(cat.id)}
              className="m3-btn"
              style={{
                padding: '8px 18px',
                fontSize: '13px',
                borderRadius: '16px',
                background: filterType === cat.id ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.03)',
                color: filterType === cat.id ? 'var(--color-bg-primary)' : 'var(--color-text-primary)',
                border: '1px solid var(--color-border)'
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', opacity: 0.6 }}>Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              background: 'rgba(255,255,255,0.03)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              padding: '8px 16px',
              borderRadius: '14px',
              fontSize: '13px',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="default" style={{ background: 'var(--color-bg-card)' }}>Featured</option>
            <option value="price-asc" style={{ background: 'var(--color-bg-card)' }}>Price: Low to High</option>
            <option value="price-desc" style={{ background: 'var(--color-bg-card)' }}>Price: High to Low</option>
            <option value="title" style={{ background: 'var(--color-bg-card)' }}>Alphabetical</option>
          </select>
        </div>
      </div>

      {sortedLots.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid var(--color-border)',
          borderRadius: '28px',
          color: 'var(--color-text-primary)',
          opacity: 0.6
        }}>
          No items found.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '24px'
        }}>
          {sortedLots.map(lot => {
            const isMyLot = user && lot.seller_id === user.user_id;
            const isPending = lot.status === 'moderation';
            const auction = auctions.find(a => a.auction_id === lot.auction_id);
            return (
              <div key={lot.lot_id} style={{ position: 'relative' }}>
                <LotCard
                  lot={lot}
                  auction={auction}
                  onSelect={() => onSelectLot(lot.lot_id)}
                  onBidSuccess={handleBidSuccess}
                />
                
                {/* Moderation Overlay badge */}
                {isMyLot && isPending && (
                  <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    backgroundColor: 'var(--color-primary-dark)',
                    color: 'var(--color-primary)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 700,
                    zIndex: 2,
                    boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                    border: '1px solid var(--color-primary)'
                  }}>
                    PENDING MODERATION
                  </div>
                )}

                {/* Edit/Delete Controls for own lots in moderation */}
                {isMyLot && isPending && (
                  <div 
                    style={{
                      position: 'absolute',
                      top: '70px',
                      right: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      zIndex: 5
                    }}
                    onClick={(e) => e.stopPropagation()} // block card click
                  >
                    <button
                      onClick={() => onEditLot && onEditLot(lot)}
                      className="m3-btn"
                      style={{
                        padding: '6px 12px',
                        fontSize: '11px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--color-primary)',
                        color: 'var(--color-bg-primary)'
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDeleteLot && onDeleteLot(lot.lot_id)}
                      className="m3-btn m3-btn-danger"
                      style={{
                        padding: '6px 12px',
                        fontSize: '11px',
                        borderRadius: '8px'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
