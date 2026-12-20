import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice.js';
import modulesReducer from '../features/modules/modulesSlice.js';
import uiReducer from '../features/ui/uiSlice.js';
import { setStoreReference } from '../api/axios.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    modules: modulesReducer,
    ui: uiReducer,
  },
  devTools: import.meta.env.DEV,
});

setStoreReference(store);
