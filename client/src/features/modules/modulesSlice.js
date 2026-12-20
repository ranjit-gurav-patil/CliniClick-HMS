import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api, getApiErrorMessage } from '../../api/axios.js';

export const fetchActiveModules = createAsyncThunk('modules/fetchActive', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/modules/active');
    return res.data?.data?.modules || [];
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const fetchAllModules = createAsyncThunk('modules/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/modules');
    return res.data?.data;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

const modulesSlice = createSlice({
  name: 'modules',
  initialState: {
    activeModules: [],
    allModules: [],
    stats: { total: 0, enabled: 0, disabled: 0, critical: 0 },
    loading: false,
    error: null,
  },
  reducers: {
    setActiveModules(state, action) {
      state.activeModules = action.payload || [];
    },
    clearModules(state) {
      state.activeModules = [];
      state.allModules = [];
      state.stats = { total: 0, enabled: 0, disabled: 0, critical: 0 };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchActiveModules.fulfilled, (state, action) => {
        state.activeModules = action.payload;
      })
      .addCase(fetchAllModules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllModules.fulfilled, (state, action) => {
        state.loading = false;
        state.allModules = action.payload?.modules || [];
        state.stats = action.payload?.stats || state.stats;
      })
      .addCase(fetchAllModules.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setActiveModules, clearModules } = modulesSlice.actions;
export default modulesSlice.reducer;
