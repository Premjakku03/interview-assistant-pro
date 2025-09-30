import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Candidate } from '../../types';

interface CandidatesState {
  candidates: Candidate[];
  selectedCandidate: Candidate | null;
}

const initialState: CandidatesState = {
  candidates: [],
  selectedCandidate: null,
};

const candidateSlice = createSlice({
  name: 'candidates',
  initialState,
  reducers: {
    addCandidate: (state, action: PayloadAction<Candidate>) => {
      state.candidates.push(action.payload);
    },
    updateCandidate: (state, action: PayloadAction<Candidate>) => {
      const index = state.candidates.findIndex(c => c.id === action.payload.id);
      if (index !== -1) {
        state.candidates[index] = action.payload;
      }
    },
    setSelectedCandidate: (state, action: PayloadAction<string>) => {
      state.selectedCandidate = state.candidates.find(c => c.id === action.payload) || null;
    },
  },
});

export const { addCandidate, updateCandidate, setSelectedCandidate } = candidateSlice.actions;
export default candidateSlice.reducer;