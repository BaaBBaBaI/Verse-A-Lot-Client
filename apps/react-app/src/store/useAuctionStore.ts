import { create } from 'zustand';

export const THEME_PRESETS = {
  oliveGold: {
    name: 'Премиум Олива и Золото',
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
    name: 'Киберпанк Неон',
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
    name: 'Глубокий Океан',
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
};

export const applyThemeVariables = (themeName: keyof typeof THEME_PRESETS) => {
  const colors = THEME_PRESETS[themeName];
  if (!colors) return;
  const root = document.documentElement;
  root.style.setProperty('--color-bg-primary', colors.bgPrimary);
  root.style.setProperty('--color-bg-sidebar', colors.bgSidebar);
  root.style.setProperty('--color-bg-card', colors.bgCard);
  root.style.setProperty('--color-bg-card-warning', colors.bgCardWarning);
  root.style.setProperty('--color-text-primary', colors.textPrimary);
  root.style.setProperty('--color-text-muted', colors.textMuted);
  root.style.setProperty('--color-primary', colors.primary);
  root.style.setProperty('--color-primary-hover', colors.primaryHover);
  root.style.setProperty('--color-primary-dark', colors.primaryDark);
  root.style.setProperty('--color-primary-dark-hover', colors.primaryDarkHover);
  root.style.setProperty('--color-success', colors.success);
  root.style.setProperty('--color-danger', colors.danger);
  root.style.setProperty('--color-warning', colors.warning);
  root.style.setProperty('--color-border', colors.border);
};

interface User {
  user_id: string;
  username: string;
  email: string;
  role: string;
  balance: number;
}

interface AuctionState {
  token: string | null;
  user: User | null;
  activeThemePreset: keyof typeof THEME_PRESETS;
  favorites: string[];
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  updateBalance: (newBalance: number) => void;
  setThemePreset: (preset: keyof typeof THEME_PRESETS) => void;
  toggleFavorite: (lotId: string) => void;
  logout: () => void;
  addBiddedLot: (lotId: string) => void;
}

const savedPreset = (localStorage.getItem('val_theme_preset') as keyof typeof THEME_PRESETS) || 'oliveGold';
applyThemeVariables(savedPreset);

export const useAuctionStore = create<AuctionState>((set) => ({
  token: localStorage.getItem('val_token'),
  user: localStorage.getItem('val_user') ? JSON.parse(localStorage.getItem('val_user')!) : null,
  activeThemePreset: savedPreset,
  favorites: localStorage.getItem('val_favorites') ? JSON.parse(localStorage.getItem('val_favorites')!) : [],
  setToken: (token) => {
    if (token) {
      localStorage.setItem('val_token', token);
      localStorage.removeItem('val_logged_out');
    } else {
      localStorage.removeItem('val_token');
    }
    set({ token });
  },
  setUser: (user) => {
    if (user) {
      localStorage.setItem('val_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('val_user');
    }
    set({ user });
  },
  updateBalance: (newBalance) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser = { ...state.user, balance: newBalance };
      localStorage.setItem('val_user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  },
  setThemePreset: (preset) => {
    localStorage.setItem('val_theme_preset', preset);
    applyThemeVariables(preset);
    set({ activeThemePreset: preset });
  },
  toggleFavorite: (lotId) => {
    set((state) => {
      const isFav = state.favorites.includes(lotId);
      const updated = isFav 
        ? state.favorites.filter(id => id !== lotId)
        : [...state.favorites, lotId];
      localStorage.setItem('val_favorites', JSON.stringify(updated));
      return { favorites: updated };
    });
  },
  logout: () => {
    localStorage.removeItem('val_token');
    localStorage.removeItem('val_user');
    localStorage.setItem('val_logged_out', 'true');
    set({ token: null, user: null });
  },
  addBiddedLot: (lotId) => {
    set((state) => {
      if (!state.user) return state;
      const key = `val_bidded_lots_${state.user.user_id}`;
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      const updated = Array.from(new Set([...existing, lotId]));
      localStorage.setItem(key, JSON.stringify(updated));
      return state;
    });
  }
}));
