import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';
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

interface BidRecord {
  amount: number;
  created_at: string;
}

interface LotDetailPageProps {
  lotId: string;
  onBack: () => void;
  onRefreshBalance: () => void;
}

export const LotDetailPage: React.FC<LotDetailPageProps> = ({ lotId, onBack, onRefreshBalance }) => {
  const [lot, setLot] = useState<Lot | null>(null);
  const [auction, setAuction] = useState<any | null>(null);
  const [bids, setBids] = useState<BidRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [bidAmount, setBidAmount] = useState<string>('');
  const [bidStatus, setBidStatus] = useState<'winning' | 'outbid' | 'none'>('none');
  const [bidError, setBidError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [activeTooltip, setActiveTooltip] = useState<{ x: number, y: number, amount: number, time: string } | null>(null);

  const { token, user, addBiddedLot } = useAuctionStore();
  const wsRef = useRef<WebSocket | null>(null);

  const fetchLotDetails = async () => {
    try {
      const lotRes = await api.get('/lots');
      const allLots: Lot[] = lotRes.data;
      const found = allLots.find(l => l.lot_id === lotId);
      
      if (!found) {
        // Might be in moderation, check admin if admin
        if (user?.role === 'admin') {
          const adminLotsRes = await api.get('/admin/lots');
          const foundAdmin = adminLotsRes.data.find((l: Lot) => l.lot_id === lotId);
          if (foundAdmin) setLot(foundAdmin);
          else throw new Error('Lot not found');
        } else {
          throw new Error('Lot not found or approved');
        }
      } else {
        setLot(found);
      }

      // Fetch auction to know type and dates
      try {
        const targetLot = found || lot;
        if (targetLot) {
          const auctionsRes = await api.get('/auctions');
          const foundAuction = auctionsRes.data.find((a: any) => a.auction_id === targetLot.auction_id);
          setAuction(foundAuction);
        }
      } catch (aucErr) {
        console.error('Error fetching auction inside LotDetailPage:', aucErr);
      }

      // Fetch history
      const historyRes = await api.get(`/lots/${lotId}/bids/history`);
      setBids(historyRes.data);
      
      setError(null);
    } catch (err) {
      setError('Could not fetch lot details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLotDetails();

    // Establish WebSocket Connection
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Use specified port 8080
    const wsUrl = `${protocol}//localhost:8080/api/lots/${lotId}/live`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log(`[WS] Subscribed to live lot: ${lotId}`);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'new_bid' && data.lot_id === lotId) {
          // Update local lot state
          setLot(prev => {
            if (!prev) return null;
            return {
              ...prev,
              current_price: data.current_price,
              winner_id: data.winner_id
            };
          });

          // Append to chart bid history
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          setBids(prev => [...prev, {
            amount: data.current_price,
            created_at: timeStr
          }]);

          // Trigger balance sync
          onRefreshBalance();
        }
      } catch (err) {
        console.error('Error handling websocket message:', err);
      }
    };

    ws.onerror = (err) => {
      console.error('[WS] Connection error', err);
    };

    ws.onclose = () => {
      console.log(`[WS] Connection closed for lot: ${lotId}`);
    };

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, [lotId]);

  // Handle local state changes for bid winning/outbid status lights
  useEffect(() => {
    if (!lot || !user) {
      setBidStatus('none');
      return;
    }
    
    if (lot.winner_id === user.user_id) {
      setBidStatus('winning');
    } else if (lot.winner_id && lot.winner_id !== user.user_id && bids.some(b => b.amount > lot.start_price)) {
      // Check if user has bid in this history
      // Note: we can check if user was once in history
      setBidStatus('outbid');
    } else {
      setBidStatus('none');
    }
  }, [lot, bids, user]);

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lot) return;
    if (!token || !user) {
      setBidError('You must be logged in to bid.');
      return;
    }

    const bidVal = parseFloat(bidAmount);
    const minStep = 50.00;

    // Client-side validations
    if (isNaN(bidVal)) {
      setBidError('Please enter a valid number.');
      return;
    }

    if (bidVal < lot.current_price + minStep) {
      setBidError(`Bid must be at least $${(lot.current_price + minStep).toFixed(2)} (Min step is $${minStep})`);
      return;
    }

    if (user.balance < bidVal) {
      setBidError(`Insufficient funds. Your balance is $${user.balance.toFixed(2)}`);
      return;
    }

    if (lot.winner_id === user.user_id) {
      setBidError('You are already the leading bidder!');
      return;
    }

    if (lot.seller_id === user.user_id) {
      setBidError('Sellers cannot bid on their own lots.');
      return;
    }

    setSubmitting(true);
    setBidError(null);

    try {
      await api.post('/bids', {
        lot_id: lot.lot_id,
        amount: bidVal
      });
      addBiddedLot(lot.lot_id);
      setBidAmount('');
      // Trigger balance sync
      onRefreshBalance();
    } catch (err: any) {
      setBidError(err.response?.data?.error || 'Failed to place bid.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255,255,255,0.1)',
          borderTopColor: 'var(--md-sys-color-primary)',
          borderRadius: '50%',
          animation: 'spin-detail 1s linear infinite'
        }}></div>
      </div>
    );
  }

  if (error || !lot) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <h3 style={{ color: 'var(--md-sys-color-error)' }}>{error || 'Lot not found'}</h3>
        <button className="m3-btn m3-btn-secondary" onClick={onBack}>Back to Catalog</button>
      </div>
    );
  }

  // --- SVG Chart Computations ---
  // We plot bidsHistory. If empty, we plot a flat line at start_price.
  const chartData = bids.length > 0 
    ? bids 
    : [{ amount: lot.start_price, created_at: 'Start' }];

  const width = 600;
  const height = 240;
  const paddingX = 60;
  const paddingY = 40;

  const prices = chartData.map(d => d.amount);
  const minPrice = Math.min(...prices, lot.start_price) * 0.95;
  const maxPrice = Math.max(...prices) * 1.05;
  const priceRange = maxPrice - minPrice || 100;

  const points = chartData.map((d, index) => {
    const x = paddingX + (index / (chartData.length - 1 || 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((d.amount - minPrice) / priceRange) * (height - paddingY * 2);
    return { x, y, amount: d.amount, time: d.created_at };
  });

  const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <div style={{ animation: 'fadeInDetail 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
      {/* Back Button */}
      <button 
        onClick={onBack}
        className="m3-btn m3-btn-secondary"
        style={{
          marginBottom: '24px',
          padding: '8px 16px',
          fontSize: '14px',
          borderRadius: 'var(--md-sys-shape-corner-md)'
        }}
      >
        ← Back to Catalog
      </button>

      {/* Main Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '40px',
        alignItems: 'start'
      }}>
        {/* Left Column: Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="m3-card" style={{ backgroundColor: 'var(--md-sys-color-surface)' }}>
            {/* Status indicators */}
            <div style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '20px'
            }}>
              <span style={{
                backgroundColor: 'rgba(255,255,255,0.04)',
                color: 'var(--md-sys-color-primary)',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600,
                border: '1px solid var(--md-sys-color-outline)'
              }}>
                Lot ID: {lot.lot_id}
              </span>
              <span style={{
                backgroundColor: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                {lot.status.toUpperCase()}
              </span>
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: 600, margin: '0 0 12px 0' }}>Description</h2>
            <p style={{ fontSize: '16px', opacity: 0.8, lineHeight: 1.6, margin: 0 }}>
              {lot.description}
            </p>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '16px', 
              marginTop: '24px',
              paddingTop: '20px',
              borderTop: '1px solid var(--md-sys-color-outline)'
            }}>
              <div>
                <span style={{ fontSize: '13px', opacity: 0.5 }}>Start Price</span>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--md-sys-color-on-background)' }}>
                  ${lot.start_price?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '0.00'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '13px', opacity: 0.5 }}>Reserve Price</span>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--md-sys-color-on-background)' }}>
                  ${lot.reserve_price?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '0.00'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Chart & Bid Console */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Header Title */}
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: 700, margin: '0 0 8px 0', lineHeight: 1.2 }}>
              {lot.title}
            </h1>
            <span style={{ fontSize: '14px', opacity: 0.6 }}>
              Auction Session ID: <strong style={{ color: 'var(--md-sys-color-primary)' }}>{lot.auction_id}</strong>
            </span>
          </div>

          {/* Interactive Live Bid Chart */}
          <div className="m3-card" style={{ 
            backgroundColor: 'var(--md-sys-color-surface)',
            padding: '20px',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, opacity: 0.8 }}>Live Price History</h3>
              <span style={{ 
                fontSize: '12px', 
                color: 'var(--md-sys-color-primary)', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px' 
              }}>
                <span style={{
                  width: '8px', 
                  height: '8px', 
                  backgroundColor: 'var(--md-sys-color-primary)', 
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'pulse-dot 1.5s infinite'
                }}></span>
                Real-time WebSocket Sync
              </span>
            </div>

            {/* SVG Interactive Chart */}
            <div style={{ position: 'relative', width: '100%', height: `${height}px` }}>
              <svg 
                viewBox={`0 0 ${width} ${height}`} 
                style={{ width: '100%', height: '100%', overflow: 'visible' }}
              >
                {/* Defs for chart gradients */}
                <defs>
                  <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--md-sys-color-primary)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--md-sys-color-primary)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                  const yVal = paddingY + ratio * (height - paddingY * 2);
                  const priceLabel = maxPrice - ratio * priceRange;
                  return (
                    <g key={idx}>
                      <line 
                        x1={paddingX} 
                        y1={yVal} 
                        x2={width - paddingX} 
                        y2={yVal} 
                        stroke="rgba(255, 255, 255, 0.05)" 
                        strokeWidth="1"
                      />
                      <text 
                        x={paddingX - 10} 
                        y={yVal + 4} 
                        fill="rgba(255, 255, 255, 0.4)" 
                        fontSize="10" 
                        textAnchor="end"
                      >
                        ${Math.round(priceLabel)}
                      </text>
                    </g>
                  );
                })}

                {/* Line shadow path area */}
                {points.length > 1 && (
                  <path
                    d={`M ${points[0].x} ${height - paddingY} L ${polylinePoints} L ${points[points.length - 1].x} ${height - paddingY} Z`}
                    fill="url(#chartGlow)"
                  />
                )}

                {/* Main line path */}
                {points.length > 1 ? (
                  <polyline
                    fill="none"
                    stroke="var(--md-sys-color-primary)"
                    strokeWidth="3"
                    points={polylinePoints}
                    style={{ transition: 'all 0.3s ease' }}
                  />
                ) : (
                  <line
                    x1={paddingX}
                    y1={points[0].y}
                    x2={width - paddingX}
                    y2={points[0].y}
                    stroke="var(--md-sys-color-primary)"
                    strokeWidth="3"
                  />
                )}

                {/* Dots / Interactive Points */}
                {points.map((p, idx) => {
                  const isLast = idx === points.length - 1;
                  return (
                    <circle
                      key={idx}
                      cx={p.x}
                      cy={p.y}
                      r={isLast ? 6 : 4}
                      fill={isLast ? (bidStatus === 'winning' ? 'var(--md-sys-color-success)' : bidStatus === 'outbid' ? 'var(--md-sys-color-accent-pink)' : 'var(--md-sys-color-primary)') : 'var(--md-sys-color-surface-container-high)'}
                      stroke="var(--md-sys-color-primary)"
                      strokeWidth="2"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setActiveTooltip({ x: p.x, y: p.y - 12, amount: p.amount, time: p.time })}
                      onMouseLeave={() => setActiveTooltip(null)}
                    />
                  );
                })}

                {/* Live End Indicator Pulse */}
                {points.length > 0 && (
                  <circle
                    cx={points[points.length - 1].x}
                    cy={points[points.length - 1].y}
                    r="12"
                    fill="none"
                    stroke={bidStatus === 'winning' ? 'var(--md-sys-color-success)' : bidStatus === 'outbid' ? 'var(--md-sys-color-accent-pink)' : 'var(--md-sys-color-primary)'}
                    strokeWidth="2"
                    className={bidStatus === 'outbid' ? 'animate-pulse-pink' : bidStatus === 'winning' ? 'animate-glow-green' : ''}
                    style={{
                      transformOrigin: `${points[points.length - 1].x}px ${points[points.length - 1].y}px`,
                      opacity: bidStatus !== 'none' ? 1 : 0.4
                    }}
                  />
                )}
              </svg>

              {/* Tooltip Overlay */}
              {activeTooltip && (
                <div style={{
                  position: 'absolute',
                  left: `${(activeTooltip.x / width) * 100}%`,
                  top: `${(activeTooltip.y / height) * 100}%`,
                  transform: 'translate(-50%, -105%)',
                  backgroundColor: 'var(--md-sys-color-surface-container-high)',
                  border: '1px solid var(--md-sys-color-primary)',
                  padding: '8px 12px',
                  borderRadius: 'var(--md-sys-shape-corner-sm)',
                  fontSize: '12px',
                  color: '#fff',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                  pointerEvents: 'none',
                  zIndex: 20,
                  whiteSpace: 'nowrap'
                }}>
                  <div style={{ fontWeight: 700 }}>${activeTooltip.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div style={{ fontSize: '10px', opacity: 0.6 }}>Time: {activeTooltip.time}</div>
                </div>
              )}
            </div>
          </div>

          {/* Real-time Bid Console */}
          <div 
            className={`m3-card ${
              bidStatus === 'winning' ? 'animate-glow-green' : bidStatus === 'outbid' ? 'animate-pulse-pink' : ''
            }`}
            style={{
              backgroundColor: 'var(--md-sys-color-surface)',
              borderWidth: '2px',
              transition: 'var(--md-sys-transition-elastic)',
              borderColor: bidStatus === 'winning' ? 'var(--md-sys-color-success)' : bidStatus === 'outbid' ? 'var(--md-sys-color-accent-pink)' : 'var(--md-sys-color-outline)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <div style={{ fontSize: '13px', opacity: 0.5, textTransform: 'uppercase' }}>Current Price</div>
                <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--md-sys-color-on-background)' }}>
                  ${lot.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                {auction && (
                  <div style={{ fontSize: '12px', opacity: 0.6, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span className="material-symbols-rounded" style={{ fontSize: '14px' }}>schedule</span>
                    <span>Ends: {auction.end_time}</span>
                  </div>
                )}
              </div>

              {/* Glowing Console State Banner */}
              {bidStatus !== 'none' && (
                <div style={{
                  backgroundColor: bidStatus === 'winning' ? 'rgba(0, 230, 118, 0.15)' : 'rgba(255, 46, 147, 0.15)',
                  color: bidStatus === 'winning' ? 'var(--md-sys-color-success)' : 'var(--md-sys-color-accent-pink)',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: 700,
                  border: `1px solid ${bidStatus === 'winning' ? 'var(--md-sys-color-success)' : 'var(--md-sys-color-accent-pink)'}`,
                  letterSpacing: '0.5px'
                }}>
                  {bidStatus === 'winning' ? '🟢 YOU LEADING' : '🚨 OUTBID!'}
                </div>
              )}
            </div>

            {/* Bidding Form or Offline auction details */}
            {auction?.type === 'offline' ? (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                padding: '16px',
                borderRadius: 'var(--md-sys-shape-corner-md)',
                backgroundColor: 'rgba(229, 193, 88, 0.05)',
                border: '1px solid rgba(229, 193, 88, 0.2)'
              }}>
                <div style={{ fontWeight: 700, color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>gavel</span>
                  ОФФЛАЙН-ТЕНДЕР
                </div>
                <p style={{ margin: 0, fontSize: '13px', opacity: 0.7, lineHeight: 1.5 }}>
                  Прием ставок по данному лоту производится очно или через закрытые письменные заявки.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px', marginTop: '4px' }}>
                  <div>
                    <span style={{ opacity: 0.5, display: 'block', marginBottom: '2px' }}>Начало приема:</span>
                    <strong style={{ color: 'var(--md-sys-color-on-background)' }}>{auction.start_time}</strong>
                  </div>
                  <div>
                    <span style={{ opacity: 0.5, display: 'block', marginBottom: '2px' }}>Окончание приема:</span>
                    <strong style={{ color: 'var(--md-sys-color-on-background)' }}>{auction.end_time}</strong>
                  </div>
                </div>
              </div>
            ) : token ? (
              <form onSubmit={handlePlaceBid} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <span style={{
                      position: 'absolute',
                      left: '16px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '18px',
                      fontWeight: 600,
                      opacity: 0.5
                    }}>$</span>
                    <input
                      type="number"
                      className="m3-input"
                      placeholder={`Min: ${(lot.current_price + 50).toFixed(2)}`}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      style={{
                        width: '100%',
                        paddingLeft: '32px',
                        boxSizing: 'border-box'
                      }}
                      disabled={submitting}
                      required
                      min={lot.current_price + 50}
                      step="any"
                    />
                  </div>
                  
                  <button
                    type="submit"
                    className="m3-btn m3-btn-pink"
                    style={{ minWidth: '130px' }}
                    disabled={submitting}
                  >
                    {submitting ? 'Placing...' : 'Place Bid'}
                  </button>
                </div>

                <div style={{ fontSize: '12px', opacity: 0.5 }}>
                  * Minimum bid step is <strong style={{ color: 'var(--md-sys-color-primary)' }}>$50.00</strong>. Your balance will be temporarily locked during high-frequency server-side RAII processing.
                </div>

                {bidError && (
                  <div style={{
                    color: 'var(--md-sys-color-error)',
                    backgroundColor: 'rgba(255, 82, 82, 0.1)',
                    padding: '12px 16px',
                    borderRadius: 'var(--md-sys-shape-corner-sm)',
                    fontSize: '14px',
                    borderLeft: '4px solid var(--md-sys-color-error)'
                  }}>
                    ⚠️ {bidError}
                  </div>
                )}
              </form>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '24px',
                background: 'var(--md-sys-color-surface-container)',
                borderRadius: 'var(--md-sys-shape-corner-md)',
                border: '1px dashed var(--md-sys-color-outline)'
              }}>
                <span style={{ display: 'block', marginBottom: '12px', opacity: 0.7 }}>Log in to participate in this auction.</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes fadeInDetail {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
