import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Progress, Alert, Input, List, Typography } from 'antd';
import { SendOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { generateQuestion, evaluateAnswer, generateSummary } from '../../services/openaiService';

const { TextArea } = Input;
const { Text, Title } = Typography;

const ChatInterface = ({ candidate, onInterviewComplete, onInterviewProgress }) => {
  const [messages, setMessages] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timer, setTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [interviewProgress, setInterviewProgress] = useState({
    currentQuestionIndex: 0,
    totalQuestions: 6,
    difficulty: 'easy',
    completed: false
  });
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Save progress whenever important state changes
  useEffect(() => {
    handleInterviewProgress({
      chatHistory: messages,
      currentQuestionIndex: interviewProgress.currentQuestionIndex,
      totalQuestions: interviewProgress.totalQuestions,
      completed: interviewProgress.completed,
      currentQuestion: currentQuestion,
      timer: timer
    });
  }, [messages, interviewProgress.currentQuestionIndex, interviewProgress.completed, timer]);

  useEffect(() => {
    let interval;
    if (timer > 0 && !interviewProgress.completed) {
      interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer, interviewProgress.completed]);

  // Check for existing interview progress on component mount
  useEffect(() => {
    const savedInterview = localStorage.getItem('currentInterviewSession');
    if (savedInterview) {
      const interviewData = JSON.parse(savedInterview);
      if (interviewData.candidateId === candidate.id && !interviewData.completed) {
        // Restore interview state
        setMessages(interviewData.chatHistory || []);
        setInterviewProgress({
          currentQuestionIndex: interviewData.currentQuestionIndex || 0,
          totalQuestions: interviewData.totalQuestions || 6,
          difficulty: interviewData.difficulty || 'easy',
          completed: interviewData.completed || false
        });
        
        // If there was a current question, restore it
        if (interviewData.currentQuestion) {
          setCurrentQuestion(interviewData.currentQuestion);
          const timerDurations = { easy: 20, medium: 60, hard: 120 };
          setTimer(interviewData.timer || timerDurations[interviewData.difficulty] || 20);
        } else if (interviewData.currentQuestionIndex > 0) {
          // If no current question but interview was in progress, generate next question
          generateNextQuestion();
        }
      }
    }
  }, [candidate.id]);

  const startInterview = async () => {
    setIsLoading(true);
    setMessages([{
      type: 'system',
      content: `Interview started for ${candidate.name}. The interview will consist of 6 questions: 2 Easy, 2 Medium, 2 Hard.`,
      timestamp: new Date()
    }]);
    
    await generateNextQuestion();
    setIsLoading(false);
  };

  const generateNextQuestion = async () => {
    setIsLoading(true);
    
    const difficulties = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard'];
    const nextDifficulty = difficulties[interviewProgress.currentQuestionIndex];
    
    const question = await generateQuestion(nextDifficulty, candidate.resumeText);
    const newQuestion = {
      id: Date.now(),
      type: 'question',
      content: question,
      difficulty: nextDifficulty,
      timestamp: new Date()
    };
    
    setCurrentQuestion(newQuestion);
    setMessages(prev => [...prev, newQuestion]);
    
    // Set timer based on difficulty
    const timerDurations = { easy: 20, medium: 60, hard: 120 };
    setTimer(timerDurations[nextDifficulty]);
    
    setInterviewProgress(prev => ({
      ...prev,
      difficulty: nextDifficulty
    }));
    
    setIsLoading(false);
  };

  const handleTimeUp = async () => {
    if (currentQuestion && currentAnswer.trim()) {
      await submitAnswer();
    } else if (currentQuestion) {
      // Auto-submit empty answer when time's up
      setMessages(prev => [...prev, {
        type: 'answer',
        content: '[No answer provided - time expired]',
        timestamp: new Date()
      }]);
      
      const evaluation = await evaluateAnswer(currentQuestion.content, '[No answer provided]');
      
      setMessages(prev => [...prev, {
        type: 'evaluation',
        content: `Time's up! Score: ${evaluation.score}/10 - ${evaluation.feedback}`,
        evaluation: evaluation,
        timestamp: new Date()
      }]);
      
      moveToNextQuestion();
    }
  };

  const submitAnswer = async () => {
    if (!currentAnswer.trim() || !currentQuestion) return;
    
    setIsLoading(true);
    
    // Add user's answer to messages
    const answerMessage = {
      type: 'answer',
      content: currentAnswer,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, answerMessage]);
    setCurrentAnswer('');
    
    // Evaluate the answer
    const evaluation = await evaluateAnswer(currentQuestion.content, currentAnswer);
    
    // Add evaluation to messages
    const evaluationMessage = {
      type: 'evaluation',
      content: `Evaluation: ${evaluation.score}/10 - ${evaluation.feedback}`,
      evaluation: evaluation,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, evaluationMessage]);
    setCurrentQuestion(null);
    
    moveToNextQuestion();
    setIsLoading(false);
  };

  // FIXED: Final score calculation
  const moveToNextQuestion = async () => {
    const nextIndex = interviewProgress.currentQuestionIndex + 1;
    
    if (nextIndex >= interviewProgress.totalQuestions) {
      // Interview complete
      const summary = await generateSummary(messages);
      
      // Add completion message
      const completionMessage = {
        type: 'system',
        content: `Interview completed! Final Summary: ${summary}`,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, completionMessage]);
      setInterviewProgress(prev => ({ ...prev, completed: true }));
      
      // FIXED: Calculate final score properly from all evaluations
      const evaluations = messages
        .filter(m => m.evaluation && m.evaluation.score)
        .map(m => m.evaluation.score);
      
      console.log('🔍 FINAL SCORE - All evaluations:', evaluations);
      
      const finalScore = evaluations.length > 0 
        ? Math.round((evaluations.reduce((a, b) => a + b, 0) / evaluations.length) * 10) / 10 // Keep one decimal
        : 0;
      
      console.log('🔍 FINAL SCORE - Calculated:', finalScore);
      
      // Pass ALL required data including candidateName
      if (onInterviewComplete) {
        onInterviewComplete({
          candidateId: candidate.id,
          candidateName: candidate.name,
          chatHistory: [...messages, completionMessage],
          summary: summary,
          finalScore: finalScore
        });
      }
      
      // Clear the current interview session
      localStorage.removeItem('currentInterviewSession');
      
    } else {
      setInterviewProgress(prev => ({
        ...prev,
        currentQuestionIndex: nextIndex
      }));
      
      await generateNextQuestion();
    }
  };

  const handleInterviewProgress = (interviewState) => {
    if (candidate && onInterviewProgress) {
      const progressData = {
        candidateId: candidate.id,
        ...interviewState
      };
      
      onInterviewProgress(progressData);
    }
  };

  // Check if interview should auto-start (for resumed sessions)
  useEffect(() => {
    if (interviewProgress.currentQuestionIndex === 0 && messages.length === 0) {
      const savedInterview = localStorage.getItem('currentInterviewSession');
      if (savedInterview) {
        const interviewData = JSON.parse(savedInterview);
        if (interviewData.candidateId === candidate.id && interviewData.currentQuestionIndex > 0) {
          // Auto-start the interview if it was in progress
          startInterview();
        }
      }
    }
  }, [candidate.id, interviewProgress.currentQuestionIndex, messages.length]);

  if (!interviewProgress.currentQuestionIndex && messages.length === 0) {
    return (
      <Card style={{ maxWidth: 800, margin: '0 auto' }} className="start-interview-card">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Title level={3}>Ready to Start Interview</Title>
          <p><strong>Candidate:</strong> {candidate.name}</p>
          <p><strong>Email:</strong> {candidate.email}</p>
          <p><strong>Phone:</strong> {candidate.phone}</p>
          <br />
          <Text>This interview will test your full-stack development skills with 6 timed questions.</Text>
          <br />
          <Text strong style={{ color: '#1890ff', display: 'block', margin: '10px 0' }}>
            📝 2 Easy → 2 Medium → 2 Hard Questions
          </Text>
          <Button type="primary" size="large" onClick={startInterview} style={{ marginTop: 20 }}>
            Start Interview
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      title={`Interview ${interviewProgress.completed ? 'Completed' : 'in Progress'} - ${candidate.name}`}
      style={{ maxWidth: 800, margin: '0 auto' }}
      extra={
        !interviewProgress.completed && currentQuestion && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClockCircleOutlined />
            <Text strong style={{ color: timer < 10 ? '#ff4d4f' : '#1890ff' }}>
              {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
            </Text>
          </div>
        )
      }
    >
      {/* Progress Bar */}
      <Progress 
        percent={Math.round((interviewProgress.currentQuestionIndex / interviewProgress.totalQuestions) * 100)}
        status={interviewProgress.completed ? 'success' : 'active'}
        style={{ marginBottom: 20 }}
      />
      
      {/* Difficulty Indicator */}
      {!interviewProgress.completed && currentQuestion && (
        <Alert 
          message={`Current: ${interviewProgress.difficulty.toUpperCase()} Question (${interviewProgress.currentQuestionIndex + 1}/${interviewProgress.totalQuestions})`}
          type="info"
          style={{ marginBottom: 20 }}
        />
      )}
      
      {/* Chat Messages */}
      <div style={{ height: 300, overflowY: 'auto', marginBottom: 20, border: '1px solid #d9d9d9', borderRadius: 6, padding: 16 }}>
        <List
          dataSource={messages}
          renderItem={message => (
            <List.Item style={{ 
              border: 'none', 
              padding: '8px 0',
              justifyContent: message.type === 'question' ? 'flex-start' : 'flex-end'
            }}>
              <div style={{
                maxWidth: '80%',
                padding: '8px 12px',
                borderRadius: '12px',
                backgroundColor: message.type === 'question' ? '#f0f8ff' : 
                               message.type === 'answer' ? '#e6f7ff' : 
                               message.type === 'evaluation' ? '#f6ffed' : '#fff7e6'
              }}>
                <Text strong>
                  {message.type === 'question' ? '🤖 Interviewer' : 
                   message.type === 'answer' ? '👤 You' : 
                   message.type === 'evaluation' ? '📊 Evaluation' : 'ℹ️ System'}:
                </Text>
                <br />
                <Text>{message.content}</Text>
                <br />
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </Text>
                {message.evaluation && (
                  <div style={{ marginTop: 4 }}>
                    <Text strong>Score: {message.evaluation.score}/10</Text>
                  </div>
                )}
              </div>
            </List.Item>
          )}
        />
        <div ref={messagesEndRef} />
      </div>
      
      {/* Answer Input */}
      {!interviewProgress.completed && currentQuestion && (
        <div>
          <TextArea
            rows={3}
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            placeholder="Type your answer here..."
            disabled={isLoading}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={submitAnswer}
            loading={isLoading}
            style={{ marginTop: 12, width: '100%' }}
            size="large"
          >
            Submit Answer
          </Button>
        </div>
      )}
      
      {interviewProgress.completed && (
        <Alert
          message="Interview Completed!"
          description="Thank you for completing the interview. Your responses have been saved and evaluated."
          type="success"
          showIcon
        />
      )}
    </Card>
  );
};

export default ChatInterface;