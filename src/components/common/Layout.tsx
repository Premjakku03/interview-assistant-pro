import React from 'react';
import { Tabs } from 'antd';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { setActiveTab } from '../../store/slices/appSlice';
import ResumeUpload from '../IntervieweeTab/ResumeUpload';
import Dashboard from '../InterviewerTab/Dashboard';

const { TabPane } = Tabs;

const Layout: React.FC = () => {
  const dispatch = useDispatch();
  const activeTab = useSelector((state: RootState) => state.app.activeTab);

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>AI-Powered Interview Assistant</h1>
      
      <Tabs
        activeKey={activeTab}
        onChange={(key) => dispatch(setActiveTab(key as any))}
        size="large"
      >
        <TabPane tab="Interviewee" key="interviewee">
          <ResumeUpload />
        </TabPane>
        <TabPane tab="Interviewer" key="interviewer">
          <Dashboard />
        </TabPane>
      </Tabs>
    </div>
  );
};

export default Layout;