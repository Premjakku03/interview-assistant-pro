// services/storageService.js
export const storageService = {
  // Save candidates with proper structure
  saveCandidates: (candidates) => {
    try {
      localStorage.setItem('interviewCandidates', JSON.stringify(candidates));
      console.log('💾 SAVED candidates:', candidates.length);
    } catch (error) {
      console.error('💾 ERROR saving candidates:', error);
    }
  },

  // Load candidates with proper fallback
  loadCandidates: () => {
    try {
      const saved = localStorage.getItem('interviewCandidates');
      const candidates = saved ? JSON.parse(saved) : [];
      console.log('💾 LOADED candidates:', candidates.length);
      return candidates;
    } catch (error) {
      console.error('💾 ERROR loading candidates:', error);
      return [];
    }
  },

  // Save current interview with proper structure
  saveCurrentInterview: (interviewState) => {
    try {
      localStorage.setItem('currentInterviewSession', JSON.stringify(interviewState));
      console.log('💾 SAVED interview session:', interviewState);
    } catch (error) {
      console.error('💾 ERROR saving interview session:', error);
    }
  },

  // Load current interview with proper validation
  loadCurrentInterview: () => {
    try {
      const saved = localStorage.getItem('currentInterviewSession');
      if (!saved) return null;
      
      const interview = JSON.parse(saved);
      console.log('💾 LOADED interview session:', interview);
      
      // Validate if it's actually an unfinished session
      if (interview.currentQuestionIndex >= 0 && interview.currentQuestionIndex < interview.totalQuestions) {
        return interview;
      }
      return null;
    } catch (error) {
      console.error('💾 ERROR loading interview session:', error);
      return null;
    }
  },

  // ENHANCED: Function to validate and load current interview
  loadValidCurrentInterview: () => {
    try {
      const saved = localStorage.getItem('currentInterviewSession');
      if (!saved) return null;
      
      const interview = JSON.parse(saved);
      console.log('💾 LOADED interview session:', interview);
      
      // Validate if it's actually an unfinished session
      if (interview.candidateId && 
          interview.currentQuestionIndex >= 0 && 
          interview.currentQuestionIndex < interview.totalQuestions &&
          !interview.completed) {
        return interview;
      }
      
      // Clear invalid session
      console.log('💾 Clearing invalid interview session');
      localStorage.removeItem('currentInterviewSession');
      return null;
    } catch (error) {
      console.error('💾 ERROR loading interview session:', error);
      return null;
    }
  },

  clearCurrentInterview: () => {
    localStorage.removeItem('currentInterviewSession');
    console.log('💾 CLEARED interview session');
  }
};