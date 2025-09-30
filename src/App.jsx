import React, { useState, useEffect } from 'react';
import { Tabs, Card, Upload, Button, Table, message, Form, Input, Modal, Typography } from 'antd';
import { UploadOutlined, RobotOutlined, UserOutlined, DashboardOutlined } from '@ant-design/icons';
import { parseResume } from './services/resumeParser';
import ChatInterface from './components/IntervieweeTab/ChatInterface';
import { storageService } from './services/storageService';
import './App.css';

const { TabPane } = Tabs;
const { Title, Text } = Typography;

function App() {
  const [candidates, setCandidates] = useState([]);
  const [parsedData, setParsedData] = useState(null);
  const [showMissingFields, setShowMissingFields] = useState(false);
  const [activeCandidate, setActiveCandidate] = useState(null);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [showCandidateDetails, setShowCandidateDetails] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [form] = Form.useForm();

  console.log('🔍 DEBUG - Active Candidate:', activeCandidate);
  console.log('🔍 DEBUG - Candidates count:', candidates.length);

  // Load data from localStorage on component mount
  useEffect(() => {
    console.log('🔍 DEBUG - Loading from localStorage...');
    const savedCandidates = storageService.loadCandidates();
    const savedInterview = storageService.loadValidCurrentInterview(); // Changed to loadValidCurrentInterview
    
    console.log('🔍 DEBUG - Saved candidates:', savedCandidates);
    console.log('🔍 DEBUG - Saved interview:', savedInterview);

    if (savedCandidates.length > 0) {
      setCandidates(savedCandidates);
    }

    // FIXED: Improved Welcome Back modal logic
    if (savedInterview && savedInterview.candidateId) {
      const candidate = savedCandidates.find(c => c.id === savedInterview.candidateId);
      console.log('🔍 DEBUG - Found candidate for resume:', candidate);
      
      // Show Welcome Back modal only for valid unfinished sessions
      if (candidate && 
          !savedInterview.completed && 
          savedInterview.currentQuestionIndex < savedInterview.totalQuestions) {
        
        console.log('🔍 DEBUG - Showing Welcome Back modal for unfinished interview');
        setShowWelcomeBack(true);
        
        // Pre-load the candidate data but don't set as active until user chooses to resume
        setActiveCandidate({
          ...candidate,
          chatHistory: savedInterview.chatHistory || [],
          currentQuestionIndex: savedInterview.currentQuestionIndex,
          totalQuestions: savedInterview.totalQuestions
        });
      } else {
        console.log('🔍 DEBUG - No valid unfinished session found');
        // Clear invalid interview session
        if (savedInterview.completed || savedInterview.currentQuestionIndex >= savedInterview.totalQuestions) {
          storageService.clearCurrentInterview();
        }
      }
    }
  }, []);

  // Save candidates to localStorage whenever they change
  useEffect(() => {
    storageService.saveCandidates(candidates);
  }, [candidates]);

  const handleFileUpload = async (file) => {
    console.log('🔍 UPLOAD - File selected:', file.name, file.type);
    try {
      console.log('🔍 UPLOAD - Calling parseResume...');
      const result = await parseResume(file);
      console.log('🔍 UPLOAD - Parse result:', result);
      setParsedData(result);
      
      if (result.missingFields.length > 0) {
        console.log('🔍 UPLOAD - Showing missing fields modal');
        form.setFieldsValue({
          name: result.name,
          email: result.email,
          phone: result.phone,
        });
        setShowMissingFields(true);
      } else {
        console.log('🔍 UPLOAD - Creating candidate directly');
        createCandidate(result);
      }
      
      return false;
    } catch (error) {
      console.error('🔍 UPLOAD - ERROR:', error);
      message.error('Failed to parse resume: ' + error.message);
      return false;
    }
  };

  const createCandidate = (data) => {
    console.log('🔍 CREATE - Creating candidate with:', data.name);
    const newCandidate = {
      id: Date.now(),
      name: data.name,
      email: data.email,
      phone: data.phone,
      resumeText: data.text,
      score: 0,
      summary: 'Interview not started',
      chatHistory: [],
      status: 'pending',
      createdAt: new Date(),
    };
    
    console.log('🔍 CREATE - Setting active candidate');
    setCandidates([...candidates, newCandidate]);
    setActiveCandidate(newCandidate);
    message.success(`Resume uploaded for ${newCandidate.name}! Ready for interview.`);
    setShowMissingFields(false);
    setParsedData(null);
    console.log('🔍 CREATE - Active candidate set, interview should show');
  };

  const handleMissingFieldsSubmit = (values) => {
    console.log('🔍 MISSING FIELDS - Submitted:', values);
    const updatedData = {
      ...parsedData,
      name: values.name,
      email: values.email,
      phone: values.phone,
      missingFields: [],
    };
    createCandidate(updatedData);
  };

  // INTERVIEW COMPLETION HANDLER
  const handleInterviewComplete = (result) => {
    console.log('🔍 INTERVIEW COMPLETE:', result);
    const updatedCandidates = candidates.map(candidate => 
      candidate.id === result.candidateId 
        ? { 
            ...candidate, 
            score: result.finalScore, 
            summary: result.summary, 
            chatHistory: result.chatHistory,
            status: 'completed'
          }
        : candidate
    );
    
    setCandidates(updatedCandidates);
    setActiveCandidate(null);
    storageService.clearCurrentInterview();
    message.success(`Interview completed for ${result.candidateName || 'candidate'}! Final score: ${result.finalScore}/10`);
  };

  const handleInterviewProgress = (interviewState) => {
    if (activeCandidate) {
      storageService.saveCurrentInterview({
        candidateId: activeCandidate.id,
        ...interviewState
      });
    }
  };

  // FIXED: Resume Interview function
  const handleResumeInterview = () => {
    console.log('🔍 RESUMING interview');
    setShowWelcomeBack(false);
    // The active candidate is already set from the useEffect
    // The ChatInterface will automatically resume based on the localStorage data
  };

  // FIXED: New Interview function
  const handleNewInterview = () => {
    console.log('🔍 STARTING NEW interview');
    storageService.clearCurrentInterview();
    setShowWelcomeBack(false);
    setActiveCandidate(null);
    setParsedData(null);
    // Also clear any interview progress for this candidate
    const currentInterview = localStorage.getItem('currentInterviewSession');
    if (currentInterview) {
      localStorage.removeItem('currentInterviewSession');
    }
  };

  // FIXED: View Details Handler
  const handleViewDetails = (candidate) => {
    console.log('🔍 VIEW DETAILS - Button clicked for:', candidate.name);
    console.log('🔍 VIEW DETAILS - Candidate data:', candidate);
    console.log('🔍 VIEW DETAILS - Chat history:', candidate.chatHistory);
    
    setSelectedCandidate(candidate);
    setShowCandidateDetails(true);
  };

  const handleCloseDetails = () => {
    setShowCandidateDetails(false);
    setSelectedCandidate(null);
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      responsive: ['md'],
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      responsive: ['md'],
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      responsive: ['lg'],
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
      render: (score) => score > 0 ? `${score}/10` : '-',
      sorter: (a, b) => a.score - b.score,
      defaultSortOrder: 'descend',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <span className={`status-${status}`}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button 
          type="link" 
          onClick={() => handleViewDetails(record)}
          className="view-details-btn"
          style={{ fontWeight: 'bold' }}
        >
          View Details
        </Button>
      ),
    },
  ];

  return (
    <div className="app-container">
      {/* Animated Background Elements */}
      <div className="bg-animation">
        <div className="floating-robot">🤖</div>
        <div className="floating-code">{"</>"}</div>
        <div className="floating-chat">💬</div>
        <div className="floating-star">⭐</div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Header */}
        <div className="app-header">
          <div className="header-content">
            <RobotOutlined className="header-icon" spin />
            <Title level={1} className="app-title">
              AI-Powered Interview Assistant
            </Title>
            <Text className="app-subtitle">
              Smart Interviews • Real-time Evaluation • Professional Insights
            </Text>
          </div>
        </div>

        {/* Tabs Section - Made Full Width */}
        <div className="tabs-container">
          <Tabs 
            defaultActiveKey="interviewee" 
            size="large" 
            className="custom-tabs"
            animated={{ inkBar: true, tabPane: true }}
            tabPosition="top"
          >
            <TabPane 
              tab={
                <span className="tab-label">
                  <UserOutlined />
                  <span className="tab-text">Interviewee</span>
                </span>
              } 
              key="interviewee"
            >
              {activeCandidate ? (
                <div className="interview-active">
              
                  <ChatInterface 
                    candidate={activeCandidate}
                    onInterviewComplete={handleInterviewComplete}
                    onInterviewProgress={handleInterviewProgress}
                  />
                </div>
              ) : (
                <Card className="upload-card animated-card full-width-card">
                  <div className="upload-content">
                    <div className="upload-icon">
                      <UploadOutlined />
                    </div>
                    <Title level={3} className="upload-title">Start Your AI Interview</Title>
                    <Text className="upload-description">
                      Upload your resume to begin the smart interview process with our AI assistant
                    </Text>
                    
                    
                    
                    <Upload
                      beforeUpload={handleFileUpload}
                      accept=".pdf,.docx"
                      showUploadList={false}
                      className="upload-area"
                    >
                      <Button 
                        icon={<UploadOutlined />} 
                        size="large"
                        className="upload-btn"
                      >
                        Click to Upload Resume (PDF/DOCX)
                      </Button>
                    </Upload>
                    <Text className="upload-note">
                      Upload your PDF or DOCX resume to start the interview process
                    </Text>
                    
                    <div className="upload-features">
                      <div className="feature-item">
                        <span className="feature-icon">⚡</span>
                        <span className="feature-text">Instant Analysis</span>
                      </div>
                      <div className="feature-item">
                        <span className="feature-icon">🤖</span>
                        <span className="feature-text">AI-Powered Questions</span>
                      </div>
                      <div className="feature-item">
                        <span className="feature-icon">📊</span>
                        <span className="feature-text">Real-time Evaluation</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
            </TabPane>
            
            <TabPane 
              tab={
                <span className="tab-label">
                  <DashboardOutlined />
                  <span className="tab-text">Interviewer</span>
                </span>
              } 
              key="interviewer"
            >
              <Card className="dashboard-card animated-card full-width-card">
                <div className="dashboard-header">
                  <Title level={3} className="dashboard-title">Interview Dashboard</Title>
                  <Text className="candidate-count">
                    {candidates.length} Candidate{candidates.length !== 1 ? 's' : ''}
                  </Text>
                </div>
                
                {/* Debug Info */}
                <div className="debug-info">
                  Status : {candidates.length} candidates in dashboard
                </div>
                
                <Table 
                  dataSource={candidates} 
                  columns={columns} 
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                  className="candidates-table responsive-table"
                  scroll={{ x: true }}
                  locale={{ emptyText: (
                    <div className="empty-dashboard">
                      <RobotOutlined className="empty-icon" />
                      <Title level={4}>No Candidates Yet</Title>
                      <Text>Upload resumes from the Interviewee tab to get started</Text>
                    </div>
                  )}}
                />
              </Card>
            </TabPane>
          </Tabs>
        </div>
      </div>

      {/* Missing Fields Modal */}
      <Modal
        title="Complete Your Information"
        open={showMissingFields}
        onCancel={() => setShowMissingFields(false)}
        footer={null}
        centered
        className="custom-modal responsive-modal"
        width="90%"
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-content">
          <Text>We found some missing information in your resume. Please complete the details below:</Text>
          <Form form={form} onFinish={handleMissingFieldsSubmit} layout="vertical" className="info-form">
            <Form.Item
              label="Full Name"
              name="name"
              rules={[{ required: true, message: 'Please enter your name' }]}
            >
              <Input placeholder="Enter your full name" size="large" />
            </Form.Item>
            <Form.Item
              label="Email"
              name="email"
              rules={[{ required: true, type: 'email', message: 'Please enter a valid email' }]}
            >
              <Input placeholder="Enter your email" size="large" />
            </Form.Item>
            <Form.Item
              label="Phone Number"
              name="phone"
              rules={[{ required: true, message: 'Please enter your phone number' }]}
            >
              <Input placeholder="Enter your phone number" size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" className="submit-btn" block>
              Start Interview
            </Button>
          </Form>
        </div>
      </Modal>

      {/* Welcome Back Modal */}
      <Modal
        title="Welcome Back! 👋"
        open={showWelcomeBack}
        onCancel={handleNewInterview}
        footer={[
          <Button key="new" onClick={handleNewInterview} className="modal-btn">
            Start New Interview
          </Button>,
          <Button key="resume" type="primary" onClick={handleResumeInterview} className="modal-btn primary">
            Resume Previous Interview
          </Button>,
        ]}
        centered
        className="custom-modal responsive-modal"
        width="90%"
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-content">
          <Text>We found an interview in progress. Would you like to resume where you left off or start a new interview?</Text>
        </div>
      </Modal>

      {/* Candidate Details Modal */}
      <Modal
        title={selectedCandidate ? `Candidate Details - ${selectedCandidate.name}` : 'Candidate Details'}
        open={showCandidateDetails}
        onCancel={handleCloseDetails}
        footer={[
          <Button key="close" type="primary" onClick={handleCloseDetails} className="modal-btn primary">
            Close
          </Button>,
        ]}
        width="90%"
        style={{ maxWidth: '900px' }}
        centered
        className="custom-modal details-modal responsive-modal"
      >
        {selectedCandidate && (
          <CandidateDetailsContent candidate={selectedCandidate} />
        )}
      </Modal>
    </div>
  );
}

// Candidate Details Component
const CandidateDetailsContent = ({ candidate }) => {
  const meaningfulMessages = candidate.chatHistory?.filter(msg => 
    msg.type === 'question' || msg.type === 'answer' || msg.type === 'evaluation'
  ) || [];

  console.log('🔍 DETAILS - Rendering for:', candidate.name);
  console.log('🔍 DETAILS - Meaningful messages:', meaningfulMessages.length);

  return (
    <div className="candidate-details">
      <div className="candidate-details-grid">
        <div className="detail-item">
          <strong>📧 Email:</strong> 
          <div>{candidate.email || 'Not provided'}</div>
        </div>
        <div className="detail-item">
          <strong>📞 Phone:</strong> 
          <div>{candidate.phone || 'Not provided'}</div>
        </div>
        <div className="detail-item">
          <strong>📊 Score:</strong> 
          <div className={`score-display score-${Math.floor(candidate.score / 3)}`}>
            {candidate.score || 0}/10
          </div>
        </div>
      </div>
      
      <div className="details-section">
        <div className="status-display">
          <strong>Status:</strong> 
          <span className={`status-badge status-${candidate.status}`}>
            {candidate.status ? candidate.status.charAt(0).toUpperCase() + candidate.status.slice(1).replace('-', ' ') : 'Pending'}
          </span>
        </div>
        
        <div className="summary-section">
          <strong>📝 AI Summary:</strong>
          <div className="summary-content">
            {candidate.summary || 'Interview not completed or no summary available.'}
          </div>
        </div>
      </div>

      <div className="interview-history">
        <div className="history-header">
          <strong>🎯 Interview Q&A ({meaningfulMessages.length} items)</strong>
          {meaningfulMessages.length > 0 && (
            <span className="history-subtitle">Questions, answers, and AI evaluations</span>
          )}
        </div>
        
        {meaningfulMessages.length > 0 ? (
          <div className="interview-history-container">
            {meaningfulMessages.map((message, index) => (
              <div key={index} className={`message-item ${message.type}`}>
                <div className="message-header">
                  <div className="message-meta">
                    <span className={`message-type ${message.type}`}>
                      {message.type === 'question' ? '🤖 Question' : 
                       message.type === 'answer' ? '👤 Answer' : 
                       message.type === 'evaluation' ? '📊 Evaluation' : 'ℹ️ System'}
                    </span>
                    {message.difficulty && (
                      <span className={`difficulty-badge ${message.difficulty}`}>
                        {message.difficulty.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <small className="message-time">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </small>
                </div>
                
                <div className="message-content">
                  {message.content}
                </div>
                
                {message.evaluation && (
                  <div className="evaluation-details">
                    <div className="evaluation-header">
                      <strong>AI Score:</strong>
                      <span className={`evaluation-score score-${Math.floor(message.evaluation.score)}`}>
                        {message.evaluation.score}/10
                      </span>
                    </div>
                    <div className="evaluation-feedback">
                      <strong>Feedback:</strong> 
                      <div>{message.evaluation.feedback}</div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="no-data-placeholder">
            <RobotOutlined className="placeholder-icon" />
            <p>No interview history available</p>
            <p className="placeholder-subtext">
              {candidate.status === 'pending' 
                ? 'This candidate has not started the interview process.' 
                : 'Interview in progress or no questions answered yet.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;