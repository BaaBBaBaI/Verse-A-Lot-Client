import React, { useState, useEffect } from 'react';
import { useAuctionStore, THEME_PRESETS } from './store/useAuctionStore';
import { api } from './api';
import { LotGrid } from './components/LotGrid';
import { LotDetailPage } from './components/LotDetailPage';
import { DepositForm } from './components/DepositForm';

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

export default function App() {
  const { 
    token, 
    user, 
    setToken, 
    setUser, 
    logout, 
    activeThemePreset, 
    favorites, 
    toggleFavorite 
  } = useAuctionStore();

  const colors = THEME_PRESETS[activeThemePreset];

  // UI layout states
  const [expanded, setExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<'hub' | 'newspaper' | 'favorites' | 'my_bets' | 'management' | 'account' | 'lot_detail'>('hub');
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showFavoritesDropdown, setShowFavoritesDropdown] = useState(true);
  const [notification, setNotification] = useState<{ text: string; type: string } | null>(null);

  // Search input
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // CRUD Lot Modal states
  const [showLotModal, setShowLotModal] = useState(false);
  const [editingLot, setEditingLot] = useState<Lot | null>(null);
  const [lotForm, setLotForm] = useState({
    title: '',
    description: '',
    start_price: '',
    reserve_price: ''
  });
  const [lotFormError, setLotFormError] = useState<string | null>(null);

  // Authentication states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ username: '', password: '', nickname: '', phone: '' });
  const [authError, setAuthError] = useState('');

  // Deposit modal
  const [showDepositModal, setShowDepositModal] = useState(false);

  // Catalog lots
  const [lots, setLots] = useState<Lot[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [auctions, setAuctions] = useState<any[]>([]);

  // Dynamic sidebar active lots
  interface ActiveLotItem {
    id: string;
    title: string;
    currentBid: number;
    status: 'winning' | 'outbid' | 'won';
    progress: number;
  }
  const [activeLots, setActiveLots] = useState<ActiveLotItem[]>([]);

  const triggerNotification = (text: string, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Sync user profile
  const syncProfile = async () => {
    if (!token) return;
    try {
      const response = await api.get('/users/profile');
      setUser(response.data);
      fetchLots();
    } catch (err) {
      console.error('Error syncing profile:', err);
      logout();
    }
  };

  // Fetch approved lots
  const fetchLots = async () => {
    try {
      const response = await api.get('/lots');
      setLots(response.data);
    } catch (err) {
      console.error('Error loading lots:', err);
    }
  };

  // Moderation lot list for admin panel
  const [allLotsForModeration, setAllLotsForModeration] = useState<Lot[]>([]);
  const fetchAllLots = async () => {
    if (user?.role === 'admin') {
      try {
        const response = await api.get('/admin/lots');
        setAllLotsForModeration(response.data);
      } catch (err) {
        console.error('Error fetching admin lots:', err);
      }
    }
  };

  // Auto-login disabled so users start logged out

  const fetchAuctions = async () => {
    try {
      const response = await api.get('/auctions');
      setAuctions(response.data);
    } catch (err) {
      console.error('Error fetching auctions:', err);
    }
  };

  const syncBiddedLots = async () => {
    if (!token || !user) {
      setActiveLots([]);
      return;
    }
    try {
      const key = `val_bidded_lots_${user.user_id}`;
      const localBidded = JSON.parse(localStorage.getItem(key) || '[]');
      const biddedIds = new Set<string>(localBidded);

      try {
        const response = await api.get('/transactions/my');
        const txs = response.data;
        txs.forEach((t: any) => {
          if (t.type === 'bid' && t.lot_id) {
            biddedIds.add(t.lot_id);
          }
        });
      } catch (txError) {
        console.error('Error fetching transactions:', txError);
      }

      lots.forEach(l => {
        if (l.winner_id === user.user_id) {
          biddedIds.add(l.lot_id);
        }
      });

      if (biddedIds.size === 0) {
        setActiveLots([]);
        return;
      }

      const sidebarItems: ActiveLotItem[] = [];
      biddedIds.forEach(id => {
        const lotItem = lots.find(l => l.lot_id === id);
        if (lotItem) {
          const isWinning = lotItem.winner_id === user.user_id;
          const statusVal = isWinning ? 'winning' : 'outbid';
          const progressVal = isWinning ? 100 : 40;
          
          sidebarItems.push({
            id: lotItem.lot_id,
            title: lotItem.title,
            currentBid: lotItem.current_price,
            status: statusVal,
            progress: progressVal
          });
        }
      });
      setActiveLots(sidebarItems);
    } catch (err) {
      console.error('Error syncing bidded lots:', err);
    }
  };

  useEffect(() => {
    fetchLots();
    fetchAuctions();
    if (token) {
      syncProfile();
    }
  }, [token, refreshTrigger]);

  useEffect(() => {
    if (lots.length > 0 && token && user) {
      syncBiddedLots();
    } else {
      setActiveLots([]);
    }
  }, [lots, user, token, refreshTrigger]);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAllLots();
    }
  }, [user, refreshTrigger]);

  // Auth Submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'login') {
        const response = await api.post('/auth/login', {
          username: authForm.username,
          password: 'password123'
        });
        setToken(response.data.token);
        triggerNotification(`Welcome back!`);
      } else {
        await api.post('/auth/register', {
          username: authForm.username,
          email: `${authForm.username}@example.com`,
          password: 'password123',
          role: 'user'
        });
        const loginRes = await api.post('/auth/login', {
          username: authForm.username,
          password: 'password123'
        });
        setToken(loginRes.data.token);
        triggerNotification(`Successfully registered!`);
      }
      setShowAuthModal(false);
      clearAuthFields();
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      setAuthError(err.response?.data?.error || 'Authentication error.');
    }
  };

  const handleLogout = () => {
    logout();
    setShowAccountMenu(false);
    setActiveTab('hub');
    triggerNotification('Logged out successfully', 'info');
  };

  const clearAuthFields = () => {
    setAuthForm({ username: '', password: '', nickname: '', phone: '' });
    setAuthError('');
  };

  // Lot CRUD forms submit
  const handleLotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLotFormError(null);

    const startPrice = parseFloat(lotForm.start_price);
    const reservePrice = parseFloat(lotForm.reserve_price || lotForm.start_price);

    if (isNaN(startPrice) || startPrice <= 0) {
      setLotFormError('Start price must be a valid positive number');
      return;
    }

    try {
      if (editingLot) {
        await api.put(`/lots/${editingLot.lot_id}`, {
          title: lotForm.title,
          description: lotForm.description,
          start_price: startPrice,
          reserve_price: reservePrice
        });
        triggerNotification('Lot proposal updated!');
      } else {
        await api.post('/lots', {
          title: lotForm.title,
          description: lotForm.description,
          start_price: startPrice,
          reserve_price: reservePrice
        });
        triggerNotification('Lot proposal submitted for moderation!');
      }
      setShowLotModal(false);
      setEditingLot(null);
      setLotForm({ title: '', description: '', start_price: '', reserve_price: '' });
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      setLotFormError(err.response?.data?.error || 'Failed to submit lot details');
    }
  };

  const handleDeleteLot = async (lotId: string) => {
    if (!window.confirm('Delete this lot proposal?')) return;
    try {
      await api.delete(`/lots/${lotId}`);
      triggerNotification('Lot proposal removed!', 'info');
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete lot');
    }
  };

  const handleEditClick = (lot: Lot) => {
    setEditingLot(lot);
    setLotForm({
      title: lot.title,
      description: lot.description,
      start_price: lot.start_price.toString(),
      reserve_price: lot.reserve_price.toString()
    });
    setShowLotModal(true);
  };

  // Status simulation triggers removed as debug panels are no longer used

  const handleSelectLot = (lotId: string) => {
    setSelectedLotId(lotId);
    setActiveTab('lot_detail');
  };

  const filteredLots = lots.filter(l => 
    l.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    l.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div 
      className="flex h-screen overflow-hidden p-4 gap-4 transition-colors duration-500 font-sans"
      style={{
        backgroundColor: colors.bgPrimary,
        color: colors.textPrimary,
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
      } as React.CSSProperties}
    >
      {/* Wave displacement filter for outbid shivering indicator */}
      <svg className="absolute w-0 h-0" width="0" height="0">
        <defs>
          <filter id="wave-displace">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* ==================== SIDEBAR ==================== */}
      <nav 
        className="flex flex-col py-4 relative z-20 transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] rounded-28 border shrink-0"
        style={{
          width: expanded ? '310px' : '84px',
          backgroundColor: colors.bgSidebar,
          borderColor: colors.border
        }}
      >
        {/* Brand Header Logo */}
        <div className={`flex items-center mb-5 transition-all duration-300 px-3 ${expanded ? 'justify-between' : 'justify-center'}`}>
          {expanded ? (
            <div className="flex items-center gap-1.5 ml-2">
              <span className="font-['Cinzel'] text-xl font-bold tracking-widest" style={{ color: 'var(--color-primary)' }}>
                💫'A' 📦
              </span>
              <span className="font-sans text-xs font-semibold opacity-60 tracking-wider">
                Verse'A'Lot
              </span>
            </div>
          ) : (
            <span className="font-['Cinzel'] text-xl font-black" style={{ color: 'var(--color-primary)' }}>💫</span>
          )}
          <button 
            onClick={() => setExpanded(!expanded)} 
            className="w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-full transition-all border-none bg-transparent cursor-pointer"
            style={{ color: 'var(--color-primary)' }}
          >
            <span className="material-symbols-rounded text-[24px]">
              {expanded ? 'menu_open' : 'menu'}
            </span>
          </button>
        </div>

        {/* Главная Tab */}
        <div className={`mb-4 flex justify-center w-full ${expanded ? 'px-3' : 'px-2'}`}>
          <button 
            onClick={() => { setActiveTab('hub'); setSelectedLotId(null); }} 
            className={`flex items-center transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
              activeTab === 'hub' ? 'shadow-lg' : 'bg-white/5 text-textPrimary hover:bg-white/10'
            } ${expanded ? 'w-full rounded-2xl h-14' : 'w-12 h-12 rounded-xl'}`}
            style={{
              backgroundColor: activeTab === 'hub' ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.05)',
              color: activeTab === 'hub' ? 'var(--color-bg-primary)' : 'var(--color-text-primary)',
              boxShadow: activeTab === 'hub' ? '0 10px 20px rgba(0,0,0,0.15)' : 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <div className={`h-full flex items-center justify-center shrink-0 transition-all ${expanded ? 'w-[56px]' : 'w-12'}`}>
              <span className="material-symbols-rounded text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                home
              </span>
            </div>
            {expanded && (
              <span className="font-bold text-sm tracking-wide text-left">
                Главная
              </span>
            )}
          </button>
        </div>

        {/* Газета Tab */}
        <div className={`mb-4 flex justify-center w-full ${expanded ? 'px-3' : 'px-2'}`}>
          <button 
            onClick={() => { setActiveTab('newspaper'); setSelectedLotId(null); }} 
            className={`flex items-center transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
              activeTab === 'newspaper' ? 'shadow-lg' : 'bg-white/5 text-textPrimary hover:bg-white/10'
            } ${expanded ? 'w-full rounded-2xl h-14' : 'w-12 h-12 rounded-xl'}`}
            style={{
              backgroundColor: activeTab === 'newspaper' ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.05)',
              color: activeTab === 'newspaper' ? 'var(--color-bg-primary)' : 'var(--color-text-primary)',
              boxShadow: activeTab === 'newspaper' ? '0 10px 20px rgba(0,0,0,0.15)' : 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <div className={`h-full flex items-center justify-center shrink-0 transition-all ${expanded ? 'w-[56px]' : 'w-12'}`}>
              <span className="material-symbols-rounded text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                newspaper
              </span>
            </div>
            {expanded && (
              <span className="font-bold text-sm tracking-wide text-left">
                Газета
              </span>
            )}
          </button>
        </div>

        {/* Favorites list dropdown */}
        {favorites.length > 0 && (
          <div className={`mb-3 flex flex-col ${expanded ? 'px-3' : 'px-2'}`}>
            <button
              onClick={() => {
                if (!expanded) {
                  setExpanded(true);
                  setActiveTab('favorites');
                } else {
                  setShowFavoritesDropdown(!showFavoritesDropdown);
                }
              }}
              className="flex items-center justify-between w-full h-12 rounded-xl border-none bg-transparent cursor-pointer"
              style={{ color: activeTab === 'favorites' ? 'var(--color-primary)' : 'var(--color-text-primary)' }}
            >
              <div className="flex items-center">
                <div className="w-12 h-12 flex items-center justify-center shrink-0">
                  <span className="material-symbols-rounded text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    folder_special
                  </span>
                </div>
                {expanded && (
                  <span className="text-sm font-semibold tracking-wide text-left">
                    Избранное
                  </span>
                )}
              </div>
              {expanded && (
                <div className="flex items-center gap-1.5 pr-3">
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--color-primary)' }}>
                    {favorites.length}
                  </span>
                  <span className="material-symbols-rounded text-lg transition-transform duration-300" style={{ transform: showFavoritesDropdown ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    keyboard_arrow_down
                  </span>
                </div>
              )}
            </button>

            {expanded && showFavoritesDropdown && (
              <div className="flex flex-col gap-1 mt-1 pl-4 border-l border-white/5 ml-6 animate-in fade-in duration-200">
                {favorites.map(id => {
                  const item = lots.find(l => l.lot_id === id);
                  if (!item) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => handleSelectLot(id)}
                      className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-white/5 text-xs text-white/70 hover:text-white transition-all text-left border-none bg-transparent cursor-pointer truncate"
                    >
                      <span>🖼</span>
                      <span className="truncate flex-1">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active Bids circular SVGs */}
        {expanded && (
          <div className="mt-3 pt-4 border-t border-white/5 flex flex-col gap-2.5 px-3 overflow-hidden">
            <h3 className="text-[11px] font-bold uppercase tracking-wider px-1 text-textMuted">
              АКТИВНЫЕ ЛОТЫ
            </h3>
            <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1 no-scrollbar">
              {activeLots.length > 0 ? (
                activeLots.map(lItem => {
                  const isWinning = lItem.status === 'winning';
                  const isOutbid = lItem.status === 'outbid';
                  const isWon = lItem.status === 'won';

                  const radius = 15;
                  const circumference = 2 * Math.PI * radius;
                  const strokeOffset = circumference - (lItem.progress / 100) * circumference;

                  let statusColor = 'var(--color-primary)';
                  let borderColor = 'var(--color-border)';
                  let cardBg = 'var(--color-bg-card)';
                  
                  if (isWinning) {
                    statusColor = 'var(--color-primary)';
                    borderColor = 'rgba(229, 193, 88, 0.4)';
                  } else if (isOutbid) {
                    statusColor = 'var(--color-danger)';
                    borderColor = 'rgba(239, 68, 68, 0.4)';
                    cardBg = 'var(--color-bg-card-warning)';
                  } else if (isWon) {
                    statusColor = 'var(--color-success)';
                    borderColor = 'rgba(16, 185, 129, 0.4)';
                  }

                  return (
                    <div 
                      key={lItem.id} 
                      onClick={() => handleSelectLot(lItem.id)}
                      className="p-3 rounded-2xl border transition-all duration-300 flex items-center justify-between gap-3 cursor-pointer"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: borderColor
                      }}
                    >
                      <div className="flex items-center min-w-0 flex-1">
                        <span className="text-xs font-semibold text-white/90 truncate">
                          {lItem.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold" style={{ color: statusColor }}>
                          ${lItem.currentBid.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}
                        </span>
                        
                        {/* Circular Progress Ring */}
                        <div className="relative shrink-0 w-10 h-10 flex items-center justify-center">
                          <svg className="w-10 h-10 transform -rotate-90">
                            <circle 
                              cx="20" 
                              cy="20" 
                              r={radius} 
                              fill="transparent" 
                              stroke="rgba(255,255,255,0.06)" 
                              strokeWidth="3" 
                            />
                            <circle 
                              cx="20" 
                              cy="20" 
                              r={radius} 
                              fill="transparent" 
                              stroke={statusColor} 
                              strokeWidth="3" 
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeOffset}
                              strokeLinecap="round"
                            />
                          </svg>
                          <span className="absolute flex items-center justify-center" style={{ color: statusColor }}>
                            {isWinning && (
                              <span className="material-symbols-rounded text-xs select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                                star
                              </span>
                            )}
                            {isOutbid && (
                              <span className="material-symbols-rounded text-xs select-none" style={{ fontVariationSettings: "'wght' 700" }}>
                                arrow_upward
                              </span>
                            )}
                            {isWon && (
                              <span className="material-symbols-rounded text-sm select-none" style={{ fontVariationSettings: "'wght' 700" }}>
                                check
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <span className="text-[10px] text-textMuted/50 px-2 py-1 block italic text-left">
                  Нет активных ставок.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Profile menu widget at bottom */}
        <div className={`mt-auto pt-4 relative ${expanded ? 'px-3' : 'px-2'}`}>
          {token && user ? (
            <>
              <div className={`flex transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${showAccountMenu && expanded ? 'gap-2' : 'gap-[2px]'}`}>
                <button 
                  onClick={() => { setActiveTab('account'); setSelectedLotId(null); setShowAccountMenu(false); }} 
                  className={`relative flex items-center h-14 overflow-hidden transition-all duration-300 ${
                    expanded ? 'flex-1' : 'w-12'
                  } ${
                    expanded ? (showAccountMenu ? 'rounded-l-[20px] rounded-r-[16px]' : 'rounded-l-[20px] rounded-r-[6px]') : 'rounded-[16px]'
                  } ${activeTab === 'account' ? 'bg-white/10' : 'bg-white/5 hover:bg-white/10 text-white/80'} border-none cursor-pointer`}
                >
                  <div className="w-[48px] h-full flex items-center justify-center shrink-0">
                    <span className="material-symbols-rounded text-[26px]" style={{ color: 'var(--color-primary)' }}>
                      account_circle
                    </span>
                  </div>
                  {expanded && (
                    <div className="flex-1 flex flex-col items-start justify-center whitespace-nowrap min-w-0">
                      <span className="font-semibold text-xs truncate w-full pr-2 text-left text-white">
                        {user.username === 'AetherGavel' ? 'AetherGavel 👑' : user.username}
                      </span>
                      <span className="text-[10px] font-bold" style={{ color: 'var(--color-primary)' }}>
                        ${user.balance.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                  )}
                </button>
                
                {expanded && (
                  <button 
                    onClick={() => setShowAccountMenu(!showAccountMenu)} 
                    className={`w-[40px] flex items-center justify-center shrink-0 transition-all duration-300 text-white/70 bg-white/5 hover:bg-white/10 border-none cursor-pointer ${
                      showAccountMenu ? 'rounded-2xl bg-white/10' : 'rounded-r-2xl rounded-l-[6px]'
                    }`}
                  >
                    <span className={`material-symbols-rounded text-lg transition-transform duration-300 ${showAccountMenu ? '-rotate-180' : 'rotate-0'}`}>
                      keyboard_arrow_down
                    </span>
                  </button>
                )}
              </div>

              {expanded && showAccountMenu && (
                <div className="absolute bottom-full left-3 right-3 mb-2 bg-bgSidebar border border-border rounded-2xl shadow-2xl py-2 z-50 flex flex-col gap-0.5 animate-in fade-in duration-200">
                  <div className="px-2">
                    {/* New proposal */}
                    <button 
                      onClick={() => { setEditingLot(null); setLotForm({ title: '', description: '', start_price: '', reserve_price: '' }); setShowLotModal(true); setShowAccountMenu(false); }}
                      className="w-full flex items-center h-[40px] rounded-xl hover:bg-white/5 text-white/80 border-none bg-transparent cursor-pointer"
                    >
                      <div className="w-[40px] flex items-center justify-center shrink-0">
                        <span className="material-symbols-rounded text-[18px]">add_box</span>
                      </div>
                      <span className="text-xs font-semibold">New Lot Proposal</span>
                    </button>

                    {/* My Bids */}
                    <button 
                      onClick={() => { setActiveTab('my_bets'); setSelectedLotId(null); setShowAccountMenu(false); }}
                      className={`w-full flex items-center h-[40px] rounded-xl transition-all border-none bg-transparent cursor-pointer ${
                        activeTab === 'my_bets' ? 'bg-white/10' : 'hover:bg-white/5 text-white/80'
                      }`}
                    >
                      <div className="w-[40px] flex items-center justify-center shrink-0">
                        <span className="material-symbols-rounded text-[18px]">gavel</span>
                      </div>
                      <span className="text-xs font-semibold">My Bids</span>
                    </button>

                    {/* Admin Moderation */}
                    {user?.role === 'admin' && (
                      <button 
                        onClick={() => { setActiveTab('management'); setSelectedLotId(null); setShowAccountMenu(false); }}
                        className={`w-full flex items-center h-[40px] rounded-xl transition-all border-none bg-transparent cursor-pointer ${
                          activeTab === 'management' ? 'bg-white/10' : 'hover:bg-white/5 text-white/80'
                        }`}
                      >
                        <div className="w-[40px] flex items-center justify-center shrink-0">
                          <span className="material-symbols-rounded text-[18px]">admin_panel_settings</span>
                        </div>
                        <span className="text-xs font-semibold">Lot Moderation</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-white/5" style={{ margin: '6px 0' }} />

                    {/* Sign out */}
                    <button 
                      onClick={handleLogout} 
                      className="w-full flex items-center h-[40px] rounded-xl hover:bg-red-500/10 text-red-400 border-none bg-transparent cursor-pointer transition-colors"
                    >
                      <div className="w-[40px] flex items-center justify-center shrink-0">
                        <span className="material-symbols-rounded text-[18px]">logout</span>
                      </div>
                      <span className="text-xs font-semibold">Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <button 
              onClick={() => { setShowAuthModal(true); setAuthMode('login'); }} 
              className={`relative flex items-center h-12 rounded-xl overflow-hidden transition-all duration-300 border-none cursor-pointer ${expanded ? 'w-full' : 'w-12'}`}
              style={{
                backgroundColor: 'var(--color-primary)',
              }}
            >
              <div className="w-12 h-full flex items-center justify-center shrink-0">
                <span className="material-symbols-rounded text-xl font-bold" style={{ color: 'var(--color-bg-primary)' }}>login</span>
              </div>
              {expanded && (
                <span className="font-bold text-xs text-left" style={{ color: 'var(--color-bg-primary)' }}>Войти в систему</span>
              )}
            </button>
          )}
        </div>
      </nav>

      {/* ==================== MAIN CONTENT ==================== */}
      <main 
        className="flex-1 rounded-[28px] border overflow-y-auto relative p-6 sm:p-8 transition-colors duration-300"
        style={{ 
          backgroundColor: colors.bgCard,
          borderColor: colors.border
        }}
      >
        {/* Toast Toast Notifications */}
        {notification && (
          <div className="absolute top-4 right-4 z-50 max-w-sm animate-in fade-in duration-300">
            <div 
              className="p-4 rounded-xl flex items-center gap-3 shadow-2xl border"
              style={{
                backgroundColor: colors.bgSidebar,
                borderColor: 'rgba(255,255,255,0.1)',
                color: notification.type === 'error' ? 'var(--color-danger)' : 'var(--color-primary)'
              }}
            >
              <span className="material-symbols-rounded shrink-0">stars</span>
              <p className="text-xs font-medium" style={{ margin: 0 }}>{notification.text}</p>
            </div>
          </div>
        )}

        {/* HUB (Home with Search Bar & Selected Lot Focus Card) */}
        {activeTab === 'hub' && (
          <div className="flex flex-col gap-6 animate-tab h-full w-full max-w-4xl mx-auto py-4 text-left">
            
            {/* Centered Massive Search Console */}
            <div className="relative z-30 flex flex-col items-center justify-center w-full mt-16 mb-6">
              <h1 className="text-4xl md:text-5xl font-['Cinzel'] font-bold text-white mb-6 text-center">
                Найдите свой <span style={{ color: 'var(--color-primary)' }}>Лот</span>
              </h1>
              
              <div className="w-full relative max-w-2xl">
                <div className="absolute inset-y-0 left-0 flex items-center pl-6 pointer-events-none">
                  <span className="material-symbols-rounded text-2xl text-textMuted">search</span>
                </div>
                <input
                  type="text"
                  className="w-full bg-black/25 border border-primary text-textPrimary text-base rounded-[28px] focus:outline-none block pl-14 pr-6 py-4 transition-all shadow-2xl backdrop-blur-md"
                  style={{
                    boxSizing: 'border-box'
                  }}
                  placeholder="Поиск по квантовому каталогу..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  onFocus={() => setShowSearchDropdown(true)}
                  onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
                />

                {/* Dropdown preview match items */}
                {showSearchDropdown && searchQuery && (
                  <div 
                    className="absolute top-full left-0 right-0 mt-3 border border-border bg-bgSidebar rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-40 overflow-hidden animate-in fade-in duration-200"
                  >
                    {filteredLots.length > 0 ? (
                      filteredLots.map(l => (
                        <button
                          key={l.lot_id}
                          onClick={() => {
                            handleSelectLot(l.lot_id);
                            setSearchQuery('');
                            setShowSearchDropdown(false);
                          }}
                          className="w-full flex items-center gap-4 p-4 hover:bg-white/5 transition-all text-left border-none bg-transparent cursor-pointer"
                          style={{
                            borderBottom: '1px solid rgba(255,255,255,0.05)'
                          }}
                        >
                          <span className="text-3xl">🖼</span>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-sm text-white truncate" style={{ margin: 0 }}>{l.title}</h4>
                            <span className="text-xs text-textMuted">{l.status}</span>
                          </div>
                          <span className="font-bold shrink-0" style={{ color: 'var(--color-primary)' }}>${l.current_price.toLocaleString()}</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-6 text-center text-textMuted text-sm">Nothing found in the catalog.</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* NEWSPAPER (Газета) VIEW: Renders actual auction lots inside custom card layouts */}
        {activeTab === 'newspaper' && (
          <div className="flex flex-col gap-6 animate-tab max-w-5xl mx-auto w-full text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
              <div className="flex items-center gap-4">
                <div 
                  className="w-16 h-16 rounded-[20px] flex items-center justify-center border shrink-0"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    borderColor: 'var(--color-border)'
                  }}
                >
                  <span className="material-symbols-rounded text-4xl" style={{ color: 'var(--color-primary)' }}>newspaper</span>
                </div>
                <div>
                  <h2 className="text-3xl font-['Cinzel'] font-bold text-white" style={{ margin: 0 }}>Аукционный Вестник</h2>
                  <p className="text-sm text-textMuted mt-1" style={{ margin: 0 }}>Сводки активных лотов, доступных для моментального участия.</p>
                </div>
              </div>
              <div 
                className="px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 border border-border"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  color: 'var(--color-primary)'
                }}
              >
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                Live DB Sync
              </div>
            </div>

            {/* Newspaper Sections */}
            <div className="flex flex-col gap-8">
              
              {/* Online Section */}
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse"></span>
                  Онлайн-Аукционы (Активные торги)
                </h3>
                {lots.filter(lot => {
                  const auction = auctions.find(a => a.auction_id === lot.auction_id);
                  if (!auction) {
                    return lot.lot_id === 'lot-3' || lot.lot_id === 'lot-5' || lot.lot_id === 'lot-6' ? false : true;
                  }
                  return auction.type === 'online';
                }).length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {lots.filter(lot => {
                      const auction = auctions.find(a => a.auction_id === lot.auction_id);
                      if (!auction) {
                        return lot.lot_id === 'lot-3' || lot.lot_id === 'lot-5' || lot.lot_id === 'lot-6' ? false : true;
                      }
                      return auction.type === 'online';
                    }).map(lotItem => (
                      <div 
                        key={lotItem.lot_id} 
                        onClick={() => handleSelectLot(lotItem.lot_id)}
                        className="p-6 rounded-3xl bg-white/5 border border-border hover:border-primary/40 transition-all duration-300 group hover:-translate-y-1 flex flex-col h-[320px] relative overflow-hidden cursor-pointer"
                      >
                        <div className="absolute -right-6 -top-6 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity rotate-12 pointer-events-none text-9xl font-serif">
                          📰
                        </div>
                        
                        <div className="flex justify-between items-start mb-5 relative z-10">
                          <span 
                            className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md border border-border"
                            style={{
                              backgroundColor: 'rgba(255,255,255,0.03)',
                              color: 'var(--color-primary)'
                            }}
                          >
                            LOT-{lotItem.lot_id.substring(0,6).toUpperCase()}
                          </span>
                          <span className="text-[10px] text-textMuted flex items-center gap-1">
                            <span className="material-symbols-rounded text-[12px]">schedule</span>
                            ⏱ Live
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-white mb-6 relative z-10 leading-snug line-clamp-2" style={{ margin: 0 }}>
                          {lotItem.title}
                        </h3>
                        
                        <p className="text-xs text-textMuted line-clamp-3 mb-6">
                          {lotItem.description}
                        </p>
                        
                        <div className="mt-auto flex items-end justify-between relative z-10 pt-4 border-t border-white/5">
                          <div className="flex flex-col">
                            <span className="text-[11px] text-textMuted mb-1 uppercase tracking-wider">Текущая ставка</span>
                            <span className="text-xl font-black text-white">
                              ${lotItem.current_price.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors text-white/40">
                            <span className="material-symbols-rounded text-[20px]">gavel</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-white/40 border border-dashed rounded-3xl border-border">
                    Нет active онлайн-лотов.
                  </div>
                )}
              </div>

              {/* Offline Section */}
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
                  <span className="material-symbols-rounded text-xl text-primary">schedule</span>
                  Оффлайн-Аукционы и Закрытые Тендеры
                </h3>
                {lots.filter(lot => {
                  const auction = auctions.find(a => a.auction_id === lot.auction_id);
                  if (!auction) {
                    return lot.lot_id === 'lot-3' || lot.lot_id === 'lot-5' || lot.lot_id === 'lot-6' ? true : false;
                  }
                  return auction.type === 'offline';
                }).length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {lots.filter(lot => {
                      const auction = auctions.find(a => a.auction_id === lot.auction_id);
                      if (!auction) {
                        return lot.lot_id === 'lot-3' || lot.lot_id === 'lot-5' || lot.lot_id === 'lot-6' ? true : false;
                      }
                      return auction.type === 'offline';
                    }).map(lotItem => (
                      <div 
                        key={lotItem.lot_id} 
                        onClick={() => handleSelectLot(lotItem.lot_id)}
                        className="p-6 rounded-3xl bg-white/5 border border-border hover:border-primary/40 transition-all duration-300 group hover:-translate-y-1 flex flex-col h-[320px] relative overflow-hidden cursor-pointer"
                      >
                        <div className="absolute -right-6 -top-6 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity rotate-12 pointer-events-none text-9xl font-serif">
                          🔒
                        </div>
                        
                        <div className="flex justify-between items-start mb-5 relative z-10">
                          <span 
                            className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md border border-border"
                            style={{
                              backgroundColor: 'rgba(255,255,255,0.03)',
                              color: 'var(--color-primary)'
                            }}
                          >
                            LOT-{lotItem.lot_id.substring(0,6).toUpperCase()}
                          </span>
                          <span className="text-[10px] text-textMuted flex items-center gap-1">
                            <span className="material-symbols-rounded text-[12px]">lock</span>
                            ⏱ Offline Tender
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-white mb-6 relative z-10 leading-snug line-clamp-2" style={{ margin: 0 }}>
                          {lotItem.title}
                        </h3>
                        
                        <p className="text-xs text-textMuted line-clamp-3 mb-6">
                          {lotItem.description}
                        </p>
                        
                        <div className="mt-auto flex items-end justify-between relative z-10 pt-4 border-t border-white/5">
                          <div className="flex flex-col">
                            <span className="text-[11px] text-textMuted mb-1 uppercase tracking-wider">Начальная цена</span>
                            <span className="text-xl font-black text-white">
                              ${lotItem.start_price.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors text-white/40">
                            <span className="material-symbols-rounded text-[20px]">assignment</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-white/40 border border-dashed rounded-3xl border-border">
                    Нет активных оффлайн-тендеров.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ACTIVE DETAIL VIEW (Live SVG Chart + WebSocket Console) */}
        {activeTab === 'lot_detail' && selectedLotId && (
          <LotDetailPage 
            lotId={selectedLotId} 
            onBack={() => { setActiveTab('hub'); setSelectedLotId(null); }}
            onRefreshBalance={syncProfile}
          />
        )}

        {/* FAVORITES VIEW GRID */}
        {activeTab === 'favorites' && (
          <div className="flex flex-col gap-4 animate-tab text-left">
            <h2 className="text-xl font-bold text-white font-['Cinzel']">Favorites (Квантовые Сейфы)</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Your bookmarked lots.</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
              {favorites.map(id => {
                const item = lots.find(l => l.lot_id === id);
                if (!item) return null;
                return (
                  <div key={id} className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">🖼</span>
                      <div>
                        <h4 className="font-bold text-sm text-white" style={{ margin: 0 }}>{item.title}</h4>
                        <p className="text-xs text-[var(--color-text-muted)]" style={{ margin: '2px 0 0 0' }}>Current bid: ${item.current_price}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        onClick={() => handleSelectLot(id)}
                        className="m3-btn"
                        style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '8px' }}
                      >
                        View
                      </button>
                      <button 
                        onClick={() => toggleFavorite(id)}
                        className="text-red-400 p-2 hover:bg-white/10 rounded-full border-none bg-transparent cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-lg">delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MY ACTIVE BIDS BIDS */}
        {activeTab === 'my_bets' && (
          <div className="flex flex-col gap-4 animate-tab justify-center items-center h-full text-center py-12">
            <span className="material-symbols-rounded text-6xl" style={{ color: 'var(--color-primary)' }}>gavel</span>
            <h2 className="text-xl font-bold text-white mt-2">Your Active Bids Ledger</h2>
            <p className="text-xs text-[var(--color-text-muted)] max-w-sm leading-relaxed">
              Track ongoing bidding operations and payment transactions. Bidding blocks will be released automatically upon outbids.
            </p>
            <button onClick={() => setActiveTab('hub')} className="mt-4 m3-btn m3-btn-secondary">
              Back to Catalog
            </button>
          </div>
        )}

        {/* ADMIN MODERATION PANEL LIST */}
        {activeTab === 'management' && (
          <div className="flex flex-col gap-6 animate-tab text-left">
            <h2 className="text-xl font-bold text-white font-['Cinzel']">Admin Lot Moderation List</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Approve or reject newly registered proposals.</p>
            
            <div className="m3-card bg-white/[0.02]" style={{ padding: '20px' }}>
              <div className="m3-table-container">
                <table className="m3-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Starting Price</th>
                      <th>Seller ID</th>
                      <th>Status</th>
                      <th>Moderation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allLotsForModeration.map(lotItem => (
                      <tr key={lotItem.lot_id}>
                        <td style={{ fontWeight: 600 }}>{lotItem.title}</td>
                        <td>${lotItem.start_price.toLocaleString()}</td>
                        <td style={{ fontSize: '12px', opacity: 0.6 }}>{lotItem.seller_id.substring(0, 8)}...</td>
                        <td>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: lotItem.status === 'approved' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(164, 153, 255, 0.15)',
                            color: lotItem.status === 'approved' ? 'var(--color-success)' : 'var(--color-primary)'
                          }}>
                            {lotItem.status}
                          </span>
                        </td>
                        <td>
                          {lotItem.status === 'moderation' ? (
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button 
                                onClick={async () => {
                                  await api.put(`/admin/lots/${lotItem.lot_id}/moderate`, { status: 'approved' });
                                  setRefreshTrigger(prev => prev + 1);
                                }}
                                className="m3-btn m3-btn-primary"
                                style={{ padding: '4px 10px', fontSize: '11px' }}
                              >
                                Approve
                              </button>
                              <button 
                                onClick={async () => {
                                  await api.put(`/admin/lots/${lotItem.lot_id}/moderate`, { status: 'rejected' });
                                  setRefreshTrigger(prev => prev + 1);
                                }}
                                className="m3-btn m3-btn-danger"
                                style={{ padding: '4px 10px', fontSize: '11px' }}
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '12px', opacity: 0.5 }}>Processed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ACCOUNT PROFILE */}
        {activeTab === 'account' && (
          <div className="flex flex-col gap-6 animate-tab text-left">
            <h2 className="text-xl font-bold text-white font-['Cinzel']">Cosmo-Broker Profile Settings</h2>
            <div className="p-6 rounded-2xl bg-white/5 border border-border mt-2">
              <div className="flex items-center gap-4">
                <span className="material-symbols-rounded text-5xl text-primary">account_circle</span>
                <div>
                  <h3 className="font-bold text-white" style={{ margin: 0 }}>{user?.username === 'AetherGavel' ? 'AetherGavel 👑' : (user?.username || 'Guest')}</h3>
                  <span className="text-xs text-textMuted mt-1 block">Virtual Bidding Wallet: ${user?.balance?.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
            </div>

            {/* Seller Proposals list */}
            {user && (
              <div className="flex flex-col gap-4 mt-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">My Lot Proposals</h3>
                <LotGrid 
                  onSelectLot={handleSelectLot} 
                  refreshTrigger={refreshTrigger}
                  onRefresh={() => setRefreshTrigger(prev => prev + 1)}
                  onEditLot={handleEditClick}
                  onDeleteLot={handleDeleteLot}
                  onlyMyLots={true}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* ==================== CREATE/EDIT LOT MODAL (CRUD) ==================== */}
      {showLotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-[var(--color-bg-sidebar)] border rounded-[24px] p-8 max-w-sm w-full shadow-2xl relative text-white" style={{ borderColor: 'var(--color-primary)' }}>
            <button 
              onClick={() => { setShowLotModal(false); setEditingLot(null); }} 
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/5 text-[var(--color-primary)] border-none bg-transparent cursor-pointer"
            >
              <span className="material-symbols-rounded text-[24px]">close</span>
            </button>
            
            <h2 className="text-[20px] font-['Cinzel'] text-white mb-6" style={{ margin: 0, marginBottom: '24px' }}>
              {editingLot ? 'Edit Lot Details' : 'Register New Lot'}
            </h2>

            <form onSubmit={handleLotSubmit} className="flex flex-col gap-4 text-left">
              <div className="flex flex-col">
                <label className="text-xs font-semibold text-white/60 mb-1">Lot Title</label>
                <input 
                  type="text" 
                  required 
                  value={lotForm.title} 
                  onChange={(e) => setLotForm({ ...lotForm, title: e.target.value })} 
                  className="m3-input" 
                  placeholder="Vintage Diamond Ring" 
                />
              </div>

              <div className="flex flex-col">
                <label className="text-xs font-semibold text-white/60 mb-1">Description</label>
                <textarea 
                  required 
                  value={lotForm.description} 
                  onChange={(e) => setLotForm({ ...lotForm, description: e.target.value })} 
                  className="m3-input" 
                  style={{ minHeight: '80px', fontFamily: 'inherit' }}
                  placeholder="Provide physical condition details..."
                />
              </div>

              <div className="flex flex-col">
                <label className="text-xs font-semibold text-white/60 mb-1">Starting Price (USD)</label>
                <input 
                  type="number" 
                  required 
                  value={lotForm.start_price} 
                  onChange={(e) => setLotForm({ ...lotForm, start_price: e.target.value })} 
                  className="m3-input" 
                  placeholder="5000" 
                />
              </div>

              <div className="flex flex-col">
                <label className="text-xs font-semibold text-white/60 mb-1">Reserve Price (USD)</label>
                <input 
                  type="number" 
                  value={lotForm.reserve_price} 
                  onChange={(e) => setLotForm({ ...lotForm, reserve_price: e.target.value })} 
                  className="m3-input" 
                  placeholder="Optional threshold" 
                />
              </div>

              {lotFormError && (
                <div style={{ color: 'var(--color-danger)', fontSize: '12px' }}>
                  ⚠️ {lotFormError}
                </div>
              )}

              <div className="mt-4 flex items-center justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => { setShowLotModal(false); setEditingLot(null); }} 
                  className="m3-btn m3-btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="m3-btn"
                >
                  {editingLot ? 'Save Changes' : 'Submit Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== LOGIN/REGISTRATION MODAL ==================== */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-[var(--color-bg-sidebar)] border rounded-[24px] p-8 max-w-sm w-full shadow-2xl relative text-white" style={{ borderColor: 'var(--color-primary)' }}>
            <button 
              onClick={() => setShowAuthModal(false)} 
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/5 text-[var(--color-primary)] border-none bg-transparent cursor-pointer"
            >
              <span className="material-symbols-rounded text-[24px]">close</span>
            </button>
            
            <h2 className="text-[20px] font-['Cinzel'] text-white mb-6" style={{ margin: 0, marginBottom: '24px' }}>
              {authMode === 'login' ? 'Вход в Verse' : 'Регистрация'}
            </h2>

            <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4 text-left">
              <div className="flex flex-col">
                <label className="text-xs font-semibold text-white/60 mb-1">Username / Login</label>
                <input 
                  type="text" 
                  required 
                  value={authForm.username} 
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })} 
                  className="m3-input" 
                  placeholder="auction_winner" 
                />
              </div>

              {authError && (
                <div style={{ color: 'var(--color-danger)', fontSize: '12px' }}>
                  ⚠️ {authError}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-4">
                <button 
                  type="button" 
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} 
                  className="text-xs font-semibold hover:underline text-left border-none bg-transparent cursor-pointer"
                  style={{ color: 'var(--color-primary)' }}
                >
                  {authMode === 'login' ? 'Регистрация' : 'Уже есть аккаунт?'}
                </button>
                <button 
                  type="submit" 
                  className="m3-btn"
                >
                  Продолжить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DEPOSIT MODAL ==================== */}
      {showDepositModal && (
        <DepositForm 
          onClose={() => setShowDepositModal(false)}
          onSuccess={syncProfile}
        />
      )}
    </div>
  );
}
