 // Mock OpenAI service for now (we'll add real API later)
// This ensures the app works without API keys during development

export const generateQuestion = async (difficulty: 'easy' | 'medium' | 'hard', context: string): Promise<string> => {
  // Mock questions based on difficulty and context
  const questions = {
    easy: [
      "What is React and what problem does it solve?",
      "Explain the difference between let, const, and var in JavaScript.",
      "What are React components and why are they useful?",
      "How do you handle events in React?",
      "What is the virtual DOM and how does it help performance?"
    ],
    medium: [
      "Explain React hooks and when you would use useState vs useEffect.",
      "How would you optimize a slow React application?",
      "What are higher-order components in React?",
      "Explain the component lifecycle in React.",
      "How do you manage state in a large React application?"
    ],
    hard: [
      "Explain how React's reconciliation algorithm works.",
      "How would you implement a custom hook for API calls?",
      "Discuss different state management solutions (Redux, Context, Zustand) and their trade-offs.",
      "How do you handle authentication and authorization in a React/Node.js app?",
      "Explain server-side rendering with Next.js and its benefits."
    ]
  };

  const questionSet = questions[difficulty];
  const randomQuestion = questionSet[Math.floor(Math.random() * questionSet.length)];
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return randomQuestion;
};

export const evaluateAnswer = async (question: string, answer: string): Promise<{ score: number; feedback: string }> => {
  // Mock evaluation based on answer length and content
  let score = 5; // Base score
  
  // Score based on answer length and quality indicators
  if (answer.length > 100) score += 2;
  if (answer.length > 200) score += 1;
  if (answer.toLowerCase().includes('react')) score += 1;
  if (answer.toLowerCase().includes('javascript')) score += 1;
  if (answer.toLowerCase().includes('node')) score += 1;
  
  // Ensure score is between 1-10
  score = Math.max(1, Math.min(10, score));
  
  const feedbacks = [
    "Good understanding of the concept.",
    "Well explained with relevant examples.",
    "Could benefit from more specific examples.",
    "Clear explanation but somewhat brief.",
    "Demonstrates practical experience.",
    "Good theoretical knowledge shown."
  ];
  
  const randomFeedback = feedbacks[Math.floor(Math.random() * feedbacks.length)];
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  return {
    score,
    feedback: randomFeedback
  };
};

export const generateSummary = async (chatHistory: any[]): Promise<string> => {
  const totalScore = chatHistory.reduce((sum, item) => sum + (item.evaluation?.score || 0), 0);
  const averageScore = Math.round((totalScore / chatHistory.length) * 10) / 10;
  
  const summaries = [
    `Candidate demonstrated solid understanding of core concepts with an average score of ${averageScore}/10. Shows good potential for full-stack development roles.`,
    `Strong technical foundation with consistent performance (${averageScore}/10). Would benefit from more practical project experience.`,
    `Good theoretical knowledge with room for growth in practical application. Final score: ${averageScore}/10.`,
    `Excellent problem-solving skills and deep understanding of React/Node.js concepts. Average score: ${averageScore}/10.`
  ];
  
  return summaries[Math.floor(Math.random() * summaries.length)];
};