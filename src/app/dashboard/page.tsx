'use client';

import { useState, useEffect } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import ProjectCard from '@/components/dashboard/ProjectCard';
import ApprovalModal from '@/components/dashboard/ApprovalModal';
import WorkflowVisualization from '@/components/dashboard/WorkflowVisualization';

// Mock 데이터 - 실제 구현에서는 API에서 가져옴
const mockProjects = [
  {
    id: '1',
    title: 'AI 기술 소개 영상',
    description: 'ChatGPT와 LangChain의 차이점에 대한 교육 콘텐츠',
    status: 'pending' as const,
    createdAt: '2024-03-15T10:30:00Z',
  },
  {
    id: '2',
    title: '마케팅 숏폼 영상',
    description: '신제품 런칭을 위한 1분 홍보 영상',
    status: 'processing' as const,
    createdAt: '2024-03-14T14:20:00Z',
    currentStep: 'TTS 생성 중',
  },
  {
    id: '3',
    title: '교육용 팟캐스트',
    description: 'JavaScript 기초 개념 설명',
    status: 'waiting_approval' as const,
    createdAt: '2024-03-13T09:15:00Z',
    currentStep: '스크립트 검토 대기',
  },
  {
    id: '4',
    title: '브랜드 스토리 영상',
    description: '회사 창립 스토리를 담은 감성 콘텐츠',
    status: 'completed' as const,
    createdAt: '2024-03-12T16:45:00Z',
  },
];

const mockApproval = {
  id: 'script_review_001',
  step: 'script_review',
  timestamp: '2024-03-15T12:00:00Z',
  data: {
    script: `안녕하세요! 오늘은 ChatGPT와 LangChain의 차이점에 대해 알아보겠습니다.

ChatGPT는 대화형 AI 모델로, 사용자와 자연스러운 대화를 나눌 수 있습니다. 반면 LangChain은 LLM 애플리케이션 개발을 위한 프레임워크입니다.

ChatGPT는 단순히 질문에 답하는 형태라면, LangChain은 복잡한 워크플로우를 구성할 수 있어 더욱 정교한 AI 시스템을 만들 수 있습니다.

이 차이점을 이해하면 각각을 언제 어떻게 활용해야 할지 명확해집니다. 감사합니다!`,
    question: '생성된 스크립트를 검토해주세요. 승인하시겠습니까?'
  }
};

export default function DashboardPage() {
  const [projects, setProjects] = useState(mockProjects);
  const [isLoading, setIsLoading] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [currentApproval, setCurrentApproval] = useState(null);
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [runningWorkflows, setRunningWorkflows] = useState<Record<string, any>>({});
  const [showWorkflowVisualization, setShowWorkflowVisualization] = useState(false);

  const handleStartProject = async (projectId: string) => {
    try {
      const project = projects.find(p => p.id === projectId);
      if (!project) return;

      setProjects(prevProjects =>
        prevProjects.map(p =>
          p.id === projectId
            ? { ...p, status: 'processing' as const, currentStep: 'LangGraph 워크플로우 시작 중...' }
            : p
        )
      );

      // 실제 LangGraph 워크플로우 실행
      const response = await fetch('/api/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userInput: project.title,
          projectId,
          contentType: 'short_form',
          targetLanguage: 'ko',
          autoApprove: false, // Human-in-the-loop 활성화
        }),
      });

      if (!response.ok) {
        throw new Error('워크플로우 시작 실패');
      }

      const result = await response.json();
      console.log('🚀 LangGraph 워크플로우 시작:', result);

      // 워크플로우 추적 시작
      if (result.threadId) {
        setRunningWorkflows(prev => ({
          ...prev,
          [projectId]: { threadId: result.threadId, isRunning: true }
        }));
        
        setShowWorkflowVisualization(true);
        
        // 워크플로우 상태 폴링
        pollWorkflowStatus(result.threadId, projectId);
      }

    } catch (error) {
      console.error('프로젝트 시작 오류:', error);
      setProjects(prevProjects =>
        prevProjects.map(project =>
          project.id === projectId
            ? { ...project, status: 'failed' as const, currentStep: '시작 실패' }
            : project
        )
      );
    }
  };

  // 워크플로우 상태 실시간 폴링
  const pollWorkflowStatus = async (threadId: string, projectId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/workflow?threadId=${threadId}`);
        if (!response.ok) {
          clearInterval(pollInterval);
          return;
        }
        
        const status = await response.json();
        console.log('📊 워크플로우 상태:', status);
        
        // 프로젝트 상태 업데이트
        setProjects(prevProjects =>
          prevProjects.map(project =>
            project.id === projectId
              ? { 
                  ...project, 
                  status: status.status === 'completed' ? 'completed' as const : 
                         status.status === 'error' ? 'failed' as const :
                         status.status === 'waiting_approval' ? 'waiting_approval' as const :
                         'processing' as const,
                  currentStep: status.currentStep || '처리 중...'
                }
              : project
          )
        );
        
        // 완료되거나 에러시 폴링 중지
        if (status.status === 'completed' || status.status === 'error') {
          clearInterval(pollInterval);
          setRunningWorkflows(prev => ({
            ...prev,
            [projectId]: { ...prev[projectId], isRunning: false }
          }));
        }
        
      } catch (error) {
        console.error('워크플로우 상태 폴링 오류:', error);
        clearInterval(pollInterval);
      }
    }, 3000); // 3초마다 폴링

    // 5분 후 자동 중지
    setTimeout(() => {
      clearInterval(pollInterval);
    }, 300000);
  };

  const handleViewDetails = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project?.status === 'waiting_approval') {
      setCurrentApproval(mockApproval as any);
      setShowApprovalModal(true);
    } else {
      console.log('프로젝트 상세보기:', projectId);
    }
  };

  const handleApproval = async (approved: boolean, feedback?: string, selectedOption?: string) => {
    try {
      // 실제 구현에서는 승인 API 호출
      const response = await fetch('/api/approval', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          threadId: 'project_3',
          stepId: currentApproval?.id,
          approved,
          feedback,
          selectedOption,
        }),
      });

      if (!response.ok) {
        throw new Error('승인 처리 실패');
      }

      // UI 업데이트
      setProjects(prevProjects =>
        prevProjects.map(project =>
          project.id === '3'
            ? { 
                ...project, 
                status: approved ? 'processing' as const : 'pending' as const,
                currentStep: approved ? 'TTS 생성 중' : undefined
              }
            : project
        )
      );

      console.log('승인 처리됨:', { approved, feedback, selectedOption });
    } catch (error) {
      console.error('승인 처리 오류:', error);
    }
  };

  const handleCreateProject = () => {
    if (!newProjectTitle.trim()) return;

    const newProject = {
      id: Date.now().toString(),
      title: newProjectTitle,
      description: newProjectDescription,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    setProjects(prev => [newProject, ...prev]);
    setNewProjectTitle('');
    setNewProjectDescription('');
    setShowNewProjectForm(false);
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    // 실제 구현에서는 API에서 프로젝트 목록 다시 로드
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              콘텐츠 제작 대시보드
            </h1>
            <p className="mt-2 text-gray-600">
              LangGraph 기반 자동 콘텐츠 제작 프로젝트 관리
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              새로고침
            </button>
            <button
              onClick={() => setShowNewProjectForm(true)}
              className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              새 프로젝트
            </button>
          </div>
        </div>

        {/* 새 프로젝트 생성 폼 */}
        {showNewProjectForm && (
          <div className="bg-white p-6 rounded-lg shadow-md mb-8">
            <h2 className="text-lg font-semibold mb-4">새 프로젝트 생성</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  프로젝트 제목
                </label>
                <input
                  type="text"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: AI 기술 소개 영상"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  프로젝트 설명
                </label>
                <input
                  type="text"
                  value={newProjectDescription}
                  onChange={(e) => setNewProjectDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: ChatGPT 사용법에 대한 교육 콘텐츠"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowNewProjectForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                취소
              </button>
              <button
                onClick={handleCreateProject}
                disabled={!newProjectTitle.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                생성
              </button>
            </div>
          </div>
        )}

        {/* 워크플로우 시각화 */}
        {showWorkflowVisualization && Object.keys(runningWorkflows).length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                🤖 실행 중인 LangGraph 에이전트 워크플로우
              </h2>
              <button
                onClick={() => setShowWorkflowVisualization(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                최소화
              </button>
            </div>
            {Object.entries(runningWorkflows).map(([projectId, workflow]) => (
              <div key={projectId} className="mb-6">
                <div className="mb-2 text-sm text-gray-600">
                  프로젝트 ID: {projectId} | Thread ID: {workflow.threadId}
                </div>
                <WorkflowVisualization
                  projectId={projectId}
                  threadId={workflow.threadId}
                  isRunning={workflow.isRunning}
                  onAgentClick={(agentId) => console.log('에이전트 클릭:', agentId)}
                />
              </div>
            ))}
          </div>
        )}

        {/* 프로젝트 그리드 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onStart={handleStartProject}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>

        {projects.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Plus className="w-12 h-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              프로젝트가 없습니다
            </h3>
            <p className="text-gray-500 mb-6">
              첫 번째 콘텐츠 제작 프로젝트를 시작해보세요.
            </p>
            <button
              onClick={() => setShowNewProjectForm(true)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              새 프로젝트 만들기
            </button>
          </div>
        )}
      </div>

      {/* 승인 모달 */}
      <ApprovalModal
        approval={currentApproval}
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        onApprove={handleApproval}
      />
    </div>
  );
}