export interface Candidate { 
  id: string; 
  name: string; 
  email: string; 
  phone: string; 
  resumeText: string; 
  score: number; 
  summary: string; 
  chatHistory: ChatMessage[]; 
  status: 'pending' | 'in-progress' | 'completed'; 
  createdAt: Date; 
} 
 
export interface ChatMessage { 
  id: string; 
  type: 'question' | 'answer' | 'system'; 
  content: string; 
  timestamp: Date; 
  questionId?: string; 
  evaluation?: { 
    score: number; 
    feedback: string; 
  }; 
} 
 
export interface Question { 
  id: string; 
  content: string; 
  difficulty: 'easy' | 'medium' | 'hard'; 
  timeAllowed: number; 
  answer?: string; 
  evaluation?: { 
    score: number; 
    feedback: string; 
  }; 
} 
 
export interface InterviewState { 
  currentCandidateId: string | null; 
  currentStep: 'resume_upload' | 'collecting_info' | 'interview' | 'completed'; 
  currentQuestionIndex: number; 
  questions: Question[]; 
  timer: number; 
  isPaused: boolean; 
  missingFields: string[]; 
} 
