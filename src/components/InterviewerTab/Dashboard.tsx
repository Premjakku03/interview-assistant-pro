import React from 'react';
import { Table, Card } from 'antd';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { Candidate } from '../../types';

const Dashboard: React.FC = () => {
  const candidates = useSelector((state: RootState) => state.candidates.candidates);

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
      render: (score: number) => `${score}/10`,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => status.charAt(0).toUpperCase() + status.slice(1),
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date) => new Date(date).toLocaleDateString(),
    },
  ];

  return (
    <Card title="Candidates">
      <Table 
        dataSource={candidates} 
        columns={columns} 
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />
    </Card>
  );
};

export default Dashboard;