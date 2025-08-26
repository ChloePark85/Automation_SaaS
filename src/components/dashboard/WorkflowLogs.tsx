'use client';

import { useState, useEffect, useRef } from 'react';
import { Terminal, Download, Trash2 } from 'lucide-react';

interface LogEntry {
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
  agent?: string;
  message: string;
}

interface WorkflowLogsProps {
  threadId?: string;
  isRunning: boolean;
}

export default function WorkflowLogs({ threadId, isRunning }: WorkflowLogsProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isAutoScroll, setIsAutoScroll] = useState(true);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // 실시간 로그 시뮬레이션
  useEffect(() => {
    if (!isRunning) return;

    const mockLogs = [
      { level: 'info' as const, agent: 'System', message: '🚀 LangGraph 워크플로우 시작' },
      { level: 'info' as const, agent: 'Script Agent', message: '🎬 스크립트 생성 시작...' },
      { level: 'info' as const, agent: 'Script Agent', message: '📝 GPT-4를 사용하여 스크립트 생성 중...' },
      { level: 'success' as const, agent: 'Script Agent', message: '✅ 스크립트 생성 완료 (품질점수: 95/100)' },
      { level: 'warning' as const, agent: 'Script Agent', message: '⏳ Human-in-the-loop: 스크립트 승인 대기 중...' },
      { level: 'success' as const, agent: 'Script Agent', message: '👍 스크립트 승인됨' },
      { level: 'info' as const, agent: 'TTS Agent', message: '🎤 음성 변환 시작...' },
      { level: 'info' as const, agent: 'TTS Agent', message: '🔊 ElevenLabs API 호출 중...' },
      { level: 'success' as const, agent: 'TTS Agent', message: '🎵 TTS 생성 완료 (음질점수: 87/100)' },
      { level: 'info' as const, agent: 'BGM Agent', message: '🎵 배경음악 분석 및 선택 중...' },
      { level: 'info' as const, agent: 'BGM Agent', message: '🎼 AI 기반 BGM 추천: "Uplifting Corporate"' },
      { level: 'success' as const, agent: 'BGM Agent', message: '✅ 오디오 믹싱 완료' },
      { level: 'info' as const, agent: 'Thumbnail Agent', message: '🖼️ DALL-E로 썸네일 생성 중...' },
      { level: 'success' as const, agent: 'Thumbnail Agent', message: '🎨 썸네일 3개 생성 완료' },
      { level: 'info' as const, agent: 'Metadata Agent', message: '📝 SEO 키워드 추출 중...' },
      { level: 'info' as const, agent: 'Metadata Agent', message: '🏷️ 플랫폼별 메타데이터 생성 중...' },
      { level: 'success' as const, agent: 'Metadata Agent', message: '📊 메타데이터 생성 완료 (품질점수: 92/100)' },
      { level: 'info' as const, agent: 'Distribution Agent', message: '🚀 YouTube 업로드 시작...' },
      { level: 'info' as const, agent: 'Distribution Agent', message: '📺 YouTube Data API 호출 중...' },
      { level: 'success' as const, agent: 'Distribution Agent', message: '✅ YouTube 업로드 완료!' },
      { level: 'success' as const, agent: 'System', message: '🎉 전체 워크플로우 완료!' },
    ];

    let currentLogIndex = 0;
    const logInterval = setInterval(() => {
      if (currentLogIndex < mockLogs.length) {
        const logEntry: LogEntry = {
          timestamp: new Date().toLocaleTimeString(),
          ...mockLogs[currentLogIndex]
        };
        
        setLogs(prev => [...prev, logEntry]);
        currentLogIndex++;
      } else {
        clearInterval(logInterval);
      }
    }, 2000); // 2초마다 로그 추가

    return () => clearInterval(logInterval);
  }, [isRunning]);

  // 자동 스크롤
  useEffect(() => {
    if (isAutoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isAutoScroll]);

  const getLevelColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'info': return 'text-blue-400';
      case 'success': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'error': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getLevelIcon = (level: LogEntry['level']) => {
    switch (level) {
      case 'info': return 'ℹ️';
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      default: return '•';
    }
  };

  const exportLogs = () => {
    const logText = logs.map(log => 
      `[${log.timestamp}] [${log.level.toUpperCase()}] ${log.agent ? `[${log.agent}] ` : ''}${log.message}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-logs-${threadId || Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-green-400" />
          <span className="text-white font-medium">실시간 워크플로우 로그</span>
          {threadId && (
            <span className="text-gray-400 text-xs">Thread: {threadId.substring(0, 8)}...</span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <label className="flex items-center text-xs text-gray-300">
            <input
              type="checkbox"
              checked={isAutoScroll}
              onChange={(e) => setIsAutoScroll(e.target.checked)}
              className="mr-1"
            />
            자동스크롤
          </label>
          <button
            onClick={exportLogs}
            className="p-1 text-gray-400 hover:text-white"
            title="로그 내보내기"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={clearLogs}
            className="p-1 text-gray-400 hover:text-white"
            title="로그 지우기"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 로그 내용 */}
      <div className="h-64 overflow-y-auto p-4 font-mono text-sm">
        {logs.length === 0 ? (
          <div className="text-gray-500 text-center py-8">
            {isRunning ? '로그를 기다리는 중...' : '워크플로우를 시작하면 로그가 표시됩니다.'}
          </div>
        ) : (
          <div className="space-y-1">
            {logs.map((log, index) => (
              <div key={index} className="flex items-start space-x-2">
                <span className="text-gray-500 text-xs mt-0.5 flex-shrink-0">
                  {log.timestamp}
                </span>
                <span className="flex-shrink-0 mt-0.5">
                  {getLevelIcon(log.level)}
                </span>
                {log.agent && (
                  <span className="text-purple-400 font-semibold flex-shrink-0">
                    [{log.agent}]
                  </span>
                )}
                <span className={`${getLevelColor(log.level)} break-words`}>
                  {log.message}
                </span>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        )}
      </div>

      {/* 상태바 */}
      <div className="px-4 py-2 bg-gray-800 border-t border-gray-700">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <div>
            {isRunning && (
              <div className="flex items-center space-x-2">
                <div className="animate-pulse w-2 h-2 bg-green-400 rounded-full"></div>
                <span>워크플로우 실행 중...</span>
              </div>
            )}
          </div>
          <div>
            {logs.length} 개의 로그 항목
          </div>
        </div>
      </div>
    </div>
  );
}