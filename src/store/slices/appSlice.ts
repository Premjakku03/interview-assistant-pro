import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  activeTab: 'interviewee' | 'interviewer';
  showWelcomeBack: boolean;
}

const initialState: AppState = {
  activeTab: 'interviewee',
  showWelcomeBack: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<'interviewee' | 'interviewer'>) => {
      state.activeTab = action.payload;
    },
    setShowWelcomeBack: (state, action: PayloadAction<boolean>) => {
      state.showWelcomeBack = action.payload;
    },
  },
});

export const { setActiveTab, setShowWelcomeBack } = appSlice.actions;
export default appSlice.reducer;