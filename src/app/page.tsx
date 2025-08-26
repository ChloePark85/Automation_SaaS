'use client';

import { useRouter } from 'next/navigation';
import { Play, Bot, Zap, Users } from 'lucide-react';

export default function Home() {
  const router = useRouter();

  const features = [
    {
      icon: Bot,
      title: 'AI 에이전트 파이프라인',
      description: 'LangGraph 기반 멀티 에이전트가 스크립트부터 배포까지 자동화'
    },
    {
      icon: Zap,
      title: 'Human-in-the-loop',
      description: '각 단계마다 사용자 승인을 통한 품질 제어'
    },
    {
      icon: Users,
      title: '통합 배포',
      description: 'YouTube, TikTok, Instagram 등 주요 플랫폼 자동 배포'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 헤더 */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Bot className="w-8 h-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-bold text-gray-900">
                Content Automation SaaS
              </h1>
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              대시보드로 이동
            </button>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* 히어로 섹션 */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            AI로 콘텐츠 제작을
            <br />
            <span className="text-blue-600">자동화하세요</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            LangGraph 기반 멀티 에이전트 시스템으로 스크립트부터 배포까지
            <br />
            1시간이 걸리던 작업을 1분으로 단축시키세요
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="inline-flex items-center px-8 py-4 text-lg font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Play className="w-5 h-5 mr-2" />
              지금 시작하기
            </button>
            <button className="px-8 py-4 text-lg font-medium text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors">
              데모 보기
            </button>
          </div>
        </div>

        {/* 성능 지표 */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-16">
          <h2 className="text-2xl font-bold text-center text-gray-900 mb-8">
            놀라운 성능 개선
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">1분</div>
              <div className="text-gray-600">제작 시간</div>
              <div className="text-sm text-gray-500 mt-1">(기존 1시간 → 1분)</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-600 mb-2">1천원</div>
              <div className="text-gray-600">제작 비용</div>
              <div className="text-sm text-gray-500 mt-1">(기존 10만원 → 1천원)</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600 mb-2">95%</div>
              <div className="text-gray-600">자동화 성공률</div>
              <div className="text-sm text-gray-500 mt-1">높은 품질 보장</div>
            </div>
          </div>
        </div>

        {/* 핵심 기능 */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            핵심 기능
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-white rounded-xl shadow-md p-6 text-center">
                <feature.icon className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA 섹션 */}
        <div className="bg-blue-600 rounded-2xl text-white p-12 text-center">
          <h2 className="text-3xl font-bold mb-4">
            콘텐츠 제작 혁신을 지금 경험하세요
          </h2>
          <p className="text-xl mb-8 opacity-90">
            LangGraph 기반 AI 에이전트가 여러분의 콘텐츠를 제작합니다
          </p>
          <button
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center px-8 py-4 text-lg font-medium text-blue-600 bg-white rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Play className="w-5 h-5 mr-2" />
            무료로 시작하기
          </button>
        </div>
      </main>
    </div>
  );
}
