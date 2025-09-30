import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { InterviewState } from '../../types';

const initialState: InterviewState = {
  currentCandidateId: null,
  currentStep: 'resume_upload',
  currentQuestionIndex: 0,
  questions: [],
  timer: 0,
  isPaused: false,
  missingFields: [],
};

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    setCurrentStep: (state, action: PayloadAction<InterviewState['currentStep']>) => {
      state.currentStep = action.payload;
    },
    setQuestions: (state, action: PayloadAction<any[]>) => {
      state.questions = action.payload;
    },
    setCurrentQuestionIndex: (state, action: PayloadAction<number>) => {
      state.currentQuestionIndex = action.payload;
    },
    setTimer: (state, action: PayloadAction<number>) => {
      state.timer = action.payload;
    },
    setMissingFields: (state, action: PayloadAction<string[]>) => {
      state.missingFields = action.payload;
    },
    pauseInterview: (state) => {
      state.isPaused = true;
    },
    resumeInterview: (state) => {
      state.isPaused = false;
    },
  },
});

export const {
  setCurrentStep,
  setQuestions,
  setCurrentQuestionIndex,
  setTimer,
  setMissingFields,
  pauseInterview,
  resumeInterview,
} = interviewSlice.actions;
export default interviewSlice.reducer;