import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../api/axios.js';

export const fetchPublicBranding = createAsyncThunk('ui/fetchBranding', async () => {
  try {
    const res = await api.get('/hospital/public-branding');
    return res.data?.data;
  } catch {
    return null;
  }
});

let toastIdCounter = 1;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    sidebarOpen: true,
    mobileSidebarOpen: false,
    branding: {
      hospitalName: 'Dysonway HMS',
      tagline: 'Enterprise Healthcare Operations',
      logoDataUrl: '',
      logoUrl: '',
      primaryColor: '#0f766e',
      accentColor: '#0891b2',
      hasCustomLogo: false,
    },
    toasts: [],
  },
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setMobileSidebarOpen(state, action) {
      state.mobileSidebarOpen = Boolean(action.payload);
    },
    setBranding(state, action) {
      state.branding = { ...state.branding, ...action.payload };
    },
    addToast(state, action) {
      const { type = 'info', title = '', message = '' } = action.payload;
      state.toasts.push({
        id: toastIdCounter++,
        type,
        title,
        message,
      });
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchPublicBranding.fulfilled, (state, action) => {
      if (action.payload) {
        state.branding = { ...state.branding, ...action.payload };
      }
    });
  },
});

export const { toggleSidebar, setMobileSidebarOpen, setBranding, addToast, removeToast } = uiSlice.actions;
export default uiSlice.reducer;
