import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api, getApiErrorMessage } from '../../api/axios.js';

export const bootstrapAuth = createAsyncThunk('auth/bootstrap', async (_, { dispatch, rejectWithValue }) => {
  try {
    const res = await api.post('/auth/refresh');
    const data = res.data?.data;
    if (data?.modules) {
      dispatch({ type: 'modules/setActiveModules', payload: data.modules });
    }
    return data;
  } catch {
    return rejectWithValue(null);
  }
});

export const loginUser = createAsyncThunk('auth/login', async (credentials, { dispatch, rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials);
    const data = res.data?.data;
    if (data?.modules) {
      dispatch({ type: 'modules/setActiveModules', payload: data.modules });
    }
    return data;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err, 'Invalid email or password'));
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async (_, { dispatch }) => {
  try {
    await api.post('/auth/logout');
  } catch {
    // Clear client session regardless of network error
  } finally {
    dispatch({ type: 'modules/clearModules' });
  }
});

const initialState = {
  user: null,
  accessToken: null,
  permissions: [],
  isAuthenticated: false,
  isBootstrapped: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action) {
      const { user, accessToken, permissions } = action.payload;
      if (user) state.user = user;
      if (accessToken) state.accessToken = accessToken;
      if (permissions) state.permissions = permissions;
      state.isAuthenticated = Boolean(state.user && state.accessToken);
      state.error = null;
    },
    clearSession(state) {
      state.user = null;
      state.accessToken = null;
      state.permissions = [];
      state.isAuthenticated = false;
      state.error = null;
    },
    markPasswordChanged(state, action) {
      if (state.user) state.user.mustChangePassword = false;
      if (action.payload?.accessToken) state.accessToken = action.payload.accessToken;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        if (action.payload?.user && action.payload?.accessToken) {
          state.user = action.payload.user;
          state.accessToken = action.payload.accessToken;
          state.permissions = action.payload.permissions || [];
          state.isAuthenticated = true;
        }
        state.isBootstrapped = true;
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.isAuthenticated = false;
        state.isBootstrapped = true;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.permissions = action.payload.permissions || [];
        state.isAuthenticated = true;
        state.isBootstrapped = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.permissions = [];
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const { setSession, clearSession, markPasswordChanged, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
