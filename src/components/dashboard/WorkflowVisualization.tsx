'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, Clock, Play, AlertCircle, Users, ArrowRight } from 'lucide-react';
import WorkflowLogs from './WorkflowLogs';

interface Agent {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'waiting_approval' | 'error';
  progress: number;
  description: string;
  icon: string;
  startTime?: Date;
  endTime?: Date;
  output?: any;
}

interface WorkflowVisualizationProps {
  projectId: string;
  threadId?: string;
  isRunning: boolean;
  currentStep?: string;
  onAgentClick?: (agentId: string) => void;
}

const AGENT_CONFIGS = [
  {
    id: 'script_agent',
    name: 'Script Agent',
    description: '스크립트 자동 생성',
    icon: '🎬',
    estimatedTime: 30,
  },
  {
    id: 'tts_agent',
    name: 'TTS Engine Agent', 
    description: '음성 변환',
    icon: '🎤',
    estimatedTime: 45,
  },
  {
    id: 'multivoice_tts_agent',
    name: 'Multi Voice TTS Agent',
    description: '다중 화자 음성',
    icon: '🎭',
    estimatedTime: 60,
  },
  {
    id: 'bgmix_agent',
    name: 'BGM Mix Agent',
    description: '배경음악 믹싱',
    icon: '🎵',
    estimatedTime: 40,
  },
  {
    id: 'translate_dubbing_agent',
    name: 'Translation Agent',
    description: '번역 및 더빙',
    icon: '🌍',
    estimatedTime: 50,
  },
  {
    id: 'thumbnail_agent',
    name: 'Thumbnail Agent',
    description: '썸네일 생성',
    icon: '🖼️',
    estimatedTime: 35,
  },
  {
    id: 'metadata_agent',
    name: 'Metadata Agent',
    description: '메타데이터 생성',
    icon: '📝',
    estimatedTime: 25,
  },
  {
    id: 'distribution_agent',
    name: 'Distribution Agent',
    description: '플랫폼 배포',
    icon: '🚀',
    estimatedTime: 60,
  },
];

export default function WorkflowVisualization({ 
  projectId,
  threadId,
  isRunning, 
  currentStep,
  onAgentClick 
}: WorkflowVisualizationProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [totalProgress, setTotalProgress] = useState(0);

  // 에이전트 상태 초기화
  useEffect(() => {
    const initialAgents = AGENT_CONFIGS.map(config => ({
      id: config.id,
      name: config.name,
      status: 'pending' as const,
      progress: 0,
      description: config.description,
      icon: config.icon,
    }));
    setAgents(initialAgents);
  }, []);

  // 워크플로우 진행 상태 시뮬레이션
  useEffect(() => {
    if (!isRunning) return;

    let agentIndex = 0;
    const interval = setInterval(() => {
      if (agentIndex >= AGENT_CONFIGS.length) {
        clearInterval(interval);
        setLogs(prev => [...prev, '🎉 모든 에이전트 완료!']);
        return;
      }

      const currentAgent = AGENT_CONFIGS[agentIndex];
      
      // 현재 에이전트 실행 시뮬레이션
      setAgents(prev => prev.map(agent => {
        if (agent.id === currentAgent.id) {
          return {
            ...agent,
            status: 'running' as const,
            startTime: new Date(),
          };
        }
        return agent;
      }));

      setLogs(prev => [...prev, `${currentAgent.icon} ${currentAgent.name} 실행 중...`]);

      // 진행률 증가 시뮬레이션
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += Math.random() * 15 + 5;
        
        if (progress >= 100) {
          progress = 100;
          clearInterval(progressInterval);
          
          // Human-in-the-loop 단계
          setAgents(prev => prev.map(agent => {
            if (agent.id === currentAgent.id) {
              return {
                ...agent,
                status: 'waiting_approval' as const,
                progress: 100,
              };
            }
            return agent;
          }));

          setLogs(prev => [...prev, `⏳ ${currentAgent.name} 승인 대기 중...`]);

          // 자동 승인 시뮬레이션 (3초 후)
          setTimeout(() => {
            setAgents(prev => prev.map(agent => {
              if (agent.id === currentAgent.id) {
                return {
                  ...agent,
                  status: 'completed' as const,
                  endTime: new Date(),
                  output: `${currentAgent.name} 결과물`,
                };
              }
              return agent;
            }));

            setLogs(prev => [...prev, `✅ ${currentAgent.name} 완료!`]);
            agentIndex++;
          }, 3000);
        } else {
          setAgents(prev => prev.map(agent => {
            if (agent.id === currentAgent.id) {
              return { ...agent, progress };
            }
            return agent;
          }));
        }
      }, 500);

    }, 6000); // 6초마다 다음 에이전트

    return () => clearInterval(interval);
  }, [isRunning]);

  // 전체 진행률 계산
  useEffect(() => {
    const completedAgents = agents.filter(agent => agent.status === 'completed').length;
    const runningAgent = agents.find(agent => agent.status === 'running');
    
    let progress = (completedAgents / agents.length) * 100;
    if (runningAgent) {
      progress += (runningAgent.progress / agents.length);
    }
    
    setTotalProgress(Math.min(progress, 100));
  }, [agents]);

  const getStatusIcon = (status: Agent['status']) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4 text-gray-400" />;
      case 'running': return <Play className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'waiting_approval': return <Users className="w-4 h-4 text-yellow-500 animate-bounce" />;
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: Agent['status']) => {
    switch (status) {
      case 'pending': return 'bg-gray-100 border-gray-200';
      case 'running': return 'bg-blue-50 border-blue-200 animate-pulse';
      case 'waiting_approval': return 'bg-yellow-50 border-yellow-200';
      case 'completed': return 'bg-green-50 border-green-200';
      case 'error': return 'bg-red-50 border-red-200';
      default: return 'bg-gray-100 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          🤖 LangGraph 에이전트 워크플로우
        </h2>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-600">
            진행률: {totalProgress.toFixed(1)}%
          </div>
          {isRunning && (
            <div className="flex items-center text-blue-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
              실행 중
            </div>
          )}
        </div>
      </div>

      {/* 진행률 바 */}
      <div className="mb-6">
        <div className="bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${totalProgress}%` }}
          ></div>
        </div>
      </div>

      {/* 에이전트 그리드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {agents.map((agent, index) => (
          <div key={agent.id} className="relative">
            <div 
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-300 hover:shadow-md ${getStatusColor(agent.status)}`}
              onClick={() => onAgentClick?.(agent.id)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{agent.icon}</span>
                {getStatusIcon(agent.status)}
              </div>
              
              <h3 className="font-semibold text-sm text-gray-900 mb-1">
                {agent.name}
              </h3>
              
              <p className="text-xs text-gray-600 mb-2">
                {agent.description}
              </p>
              
              {(agent.status === 'running' || agent.status === 'waiting_approval') && (
                <div className="mt-2">
                  <div className="bg-gray-200 rounded-full h-1">
                    <div 
                      className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                      style={{ width: `${agent.progress}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-500 mt-1">
                    {agent.progress.toFixed(0)}%
                  </span>
                </div>
              )}

              {agent.status === 'completed' && agent.startTime && agent.endTime && (
                <div className="text-xs text-gray-500 mt-1">
                  {((agent.endTime.getTime() - agent.startTime.getTime()) / 1000).toFixed(1)}초
                </div>
              )}
            </div>

            {/* 연결 화살표 */}
            {index < agents.length - 1 && (
              <div className="hidden lg:block absolute -right-2 top-1/2 transform -translate-y-1/2 text-gray-400">
                <ArrowRight className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* WorkflowLogs 컴포넌트 */}
      <WorkflowLogs threadId={threadId} isRunning={isRunning} />

      {/* 에이전트 협업 통계 */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">
            {agents.filter(a => a.status === 'completed').length}
          </div>
          <div className="text-sm text-gray-600">완료된 에이전트</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-yellow-600">
            {agents.filter(a => a.status === 'waiting_approval').length}
          </div>
          <div className="text-sm text-gray-600">승인 대기</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">
            {Math.round(totalProgress)}%
          </div>
          <div className="text-sm text-gray-600">전체 진행률</div>
        </div>
      </div>
    </div>
  );
}