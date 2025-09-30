import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import candidateReducer from './slices/candidateSlice';
import interviewReducer from './slices/interviewSlice';
import appReducer from './slices/appSlice';

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['candidates', 'interview', 'app']
};

const store = configureStore({
  reducer: {
    candidates: candidateReducer,
    interview: interviewReducer,
    app: appReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;