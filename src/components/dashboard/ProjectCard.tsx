'use client';

import { useState } from 'react';
import { Play, Pause, Clock, CheckCircle, AlertCircle } from 'lucide-react';

interface Project {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'waiting_approval';
  createdAt: string;
  currentStep?: string;
}

interface ProjectCardProps {
  project: Project;
  onStart: (projectId: string) => void;
  onViewDetails: (projectId: string) => void;
}

const statusConfig = {
  pending: { icon: Clock, color: 'text-gray-500', bg: 'bg-gray-100' },
  processing: { icon: Play, color: 'text-blue-500', bg: 'bg-blue-100' },
  waiting_approval: { icon: Pause, color: 'text-yellow-500', bg: 'bg-yellow-100' },
  completed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100' },
  failed: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-100' },
};

export default function ProjectCard({ project, onStart, onViewDetails }: ProjectCardProps) {
  const [isStarting, setIsStarting] = useState(false);
  
  const StatusIcon = statusConfig[project.status].icon;

  const handleStart = async () => {
    setIsStarting(true);
    try {
      await onStart(project.id);
    } finally {
      setIsStarting(false);
    }
  };

  const getStatusText = (status: string) => {
    const statusMap = {
      pending: '대기 중',
      processing: '처리 중',
      waiting_approval: '승인 대기',
      completed: '완료',
      failed: '실패'
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {project.title}
          </h3>
          <p className="text-gray-600 text-sm mb-3">
            {project.description}
          </p>
          {project.currentStep && (
            <p className="text-xs text-gray-500 mb-2">
              현재 단계: {project.currentStep}
            </p>
          )}
        </div>
        
        <div className={`flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusConfig[project.status].bg} ${statusConfig[project.status].color}`}>
          <StatusIcon className="w-3 h-3 mr-1" />
          {getStatusText(project.status)}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {new Date(project.createdAt).toLocaleDateString('ko-KR')}
        </span>
        
        <div className="flex space-x-2">
          <button
            onClick={() => onViewDetails(project.id)}
            className="px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
          >
            상세보기
          </button>
          
          {project.status === 'pending' && (
            <button
              onClick={handleStart}
              disabled={isStarting}
              className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isStarting ? '시작 중...' : '시작'}
            </button>
          )}
          
          {project.status === 'waiting_approval' && (
            <button
              onClick={() => onViewDetails(project.id)}
              className="px-3 py-1 text-xs font-medium text-white bg-yellow-600 rounded hover:bg-yellow-700 transition-colors"
            >
              승인하기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}