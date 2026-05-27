import React, { useState, useEffect, useRef } from 'react';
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
}

interface MainSearchPageProps {
  onSelectLot: (lotId: string) => void;
}

export const MainSearchPage: React.FC<MainSearchPageProps> = ({ onSelectLot }) => {
  const [query, setQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [results, setResults] = useState<Lot[]>([]);
  const [searched, setSearched] = useState<boolean>(false);
  const debounceTimer = useRef<any>(null);

  // Debounced API query execution
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (query.trim() === '') {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    debounceTimer.current = setTimeout(async () => {
      try {
        const response = await api.get('/lots');
        const allLots: Lot[] = response.data;
        // Filter lots matching the query
        const filtered = allLots.filter(
          lot => 
            lot.title.toLowerCase().includes(query.toLowerCase()) || 
            lot.description.toLowerCase().includes(query.toLowerCase())
        );
        setResults(filtered);
        setSearched(true);
      } catch (err) {
        console.error('Error fetching search results:', err);
      } finally {
        setLoading(false);
      }
    }, 300); // 300ms debounce

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [query]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      width: '100%',
      padding: '24px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        textAlign: 'center',
        marginBottom: '40px',
        maxWidth: '600px'
      }}>
        <h1 style={{
          fontSize: '48px',
          fontWeight: 700,
          margin: '0 0 16px 0',
          background: 'linear-gradient(135deg, var(--md-sys-color-primary), var(--md-sys-color-secondary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-1px'
        }}>
          Find Rare Treasures
        </h1>
        <p style={{
          fontSize: '18px',
          opacity: 0.7,
          margin: 0,
          lineHeight: 1.6
        }}>
          Real-time hybrid bidding and offline tender platform. Type below to search across approved lots.
        </p>
      </div>

      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: '680px',
        marginBottom: '32px'
      }}>
        <input
          type="text"
          className="m3-input"
          placeholder="Search by title, description or keywords..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: '100%',
            fontSize: '20px',
            padding: '22px 28px 22px 64px',
            borderRadius: 'var(--md-sys-shape-corner-xl)',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
            border: '2px solid rgba(255, 255, 255, 0.05)',
            boxSizing: 'border-box'
          }}
        />
        <svg 
          style={{
            position: 'absolute',
            left: '24px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '28px',
            height: '28px',
            fill: 'none',
            stroke: 'var(--md-sys-color-outline)',
            strokeWidth: 2,
            strokeLinecap: 'round',
            strokeLinejoin: 'round'
          }}
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>

        {loading && (
          <div style={{
            position: 'absolute',
            right: '24px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            border: '3px solid rgba(255,255,255,0.1)',
            borderTopColor: 'var(--md-sys-color-primary)',
            animation: 'spin 1s linear infinite'
          }}></div>
        )}
      </div>

      {/* Styled animation for loader */}
      <style>{`
        @keyframes spin {
          to { transform: translateY(-50%) rotate(360deg); }
        }
      `}</style>

      {/* Search Previews / Results */}
      {searched && (
        <div style={{
          width: '100%',
          maxWidth: '680px',
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-sys-shape-corner-xl)',
          border: '1px solid var(--md-sys-color-outline)',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.2)',
          overflow: 'hidden',
          animation: 'fadeIn 0.3s ease-out'
        }}>
          {results.length > 0 ? (
            <div>
              {results.map((lot, idx) => (
                <div
                  key={lot.lot_id}
                  onClick={() => onSelectLot(lot.lot_id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '20px',
                    padding: '20px 24px',
                    cursor: 'pointer',
                    transition: 'var(--md-sys-transition-elastic)',
                    borderBottom: idx < results.length - 1 ? '1px solid var(--md-sys-color-outline)' : 'none'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '16px', marginBottom: '4px' }}>{lot.title}</div>
                    <div style={{ fontSize: '13px', opacity: 0.6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '380px' }}>
                      {lot.description}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', opacity: 0.5, marginBottom: '2px' }}>Current Price</div>
                    <div style={{ fontWeight: 700, color: 'var(--md-sys-color-primary)' }}>
                      ${lot.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '32px', textAlign: 'center', opacity: 0.6 }}>
              No lots found matching "{query}"
            </div>
          )}
        </div>
      )}
    </div>
  );
};
