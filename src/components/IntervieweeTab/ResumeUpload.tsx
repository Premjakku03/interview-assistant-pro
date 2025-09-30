import React, { useState } from 'react';
import { Upload, Button, message, Form, Input, Card } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import { parseResume } from '../../services/resumeParser';
import { addCandidate } from '../../store/slices/candidateSlice';
import { setMissingFields, setCurrentStep } from '../../store/slices/interviewSlice';

const ResumeUpload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<any>(null);
  const [form] = Form.useForm();
  const dispatch = useDispatch();

  const handleFileUpload = async (file: File) => {
    try {
      const result = await parseResume(file);
      setParsedData(result);
      setFile(file);
      
      if (result.missingFields.length > 0) {
        form.setFieldsValue({
          name: result.name,
          email: result.email,
          phone: result.phone,
        });
        dispatch(setMissingFields(result.missingFields));
        dispatch(setCurrentStep('collecting_info'));
        message.info('Please fill in the missing information');
      } else {
        createCandidate(result);
      }
      
      return false; // Prevent automatic upload
    } catch (error) {
      message.error('Failed to parse resume');
      return false;
    }
  };

  const createCandidate = (data: any) => {
    const candidate = {
      id: Date.now().toString(),
      name: data.name,
      email: data.email,
      phone: data.phone,
      resumeText: data.text,
      score: 0,
      summary: '',
      chatHistory: [],
      status: 'pending' as const,
      createdAt: new Date(),
    };
    
    dispatch(addCandidate(candidate));
    dispatch(setCurrentStep('interview'));
    message.success('Resume uploaded successfully!');
  };

  const onFinish = (values: any) => {
    const updatedData = {
      ...parsedData,
      name: values.name,
      email: values.email,
      phone: values.phone,
      missingFields: [],
    };
    
    createCandidate(updatedData);
  };

  return (
    <Card title="Upload Your Resume" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Upload
        beforeUpload={handleFileUpload}
        accept=".pdf,.docx"
        showUploadList={false}
      >
        <Button icon={<UploadOutlined />} size="large">
          Click to Upload Resume (PDF/DOCX)
        </Button>
      </Upload>

      {parsedData?.missingFields.length > 0 && (
        <Form form={form} onFinish={onFinish} style={{ marginTop: 20 }}>
          <Form.Item
            label="Name"
            name="name"
            rules={[{ required: true, message: 'Please enter your name' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, type: 'email', message: 'Please enter valid email' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Phone"
            name="phone"
            rules={[{ required: true, message: 'Please enter your phone number' }]}
          >
            <Input />
          </Form.Item>

          <Button type="primary" htmlType="submit">
            Start Interview
          </Button>
        </Form>
      )}
    </Card>
  );
};

export default ResumeUpload;