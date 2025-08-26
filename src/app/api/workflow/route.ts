import { NextRequest, NextResponse } from 'next/server';
import { executeContentCreation, getWorkflowState } from '@/lib/langgraph/workflow';

// 실행 중인 워크플로우 추적
const runningWorkflows = new Map<string, {
  status: 'running' | 'completed' | 'error' | 'waiting_approval';
  currentStep: string;
  progress: number;
  startTime: Date;
  logs: string[];
}>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userInput, projectId, contentType = 'short_form', targetLanguage = 'ko', autoApprove = false } = body;

    if (!userInput || !projectId) {
      return NextResponse.json(
        { error: 'userInput과 projectId가 필요합니다.' },
        { status: 400 }
      );
    }

    const threadId = `project_${projectId}_${Date.now()}`;
    
    console.log('🚀 워크플로우 시작:', { userInput, projectId, threadId });

    // 워크플로우 상태 초기화
    runningWorkflows.set(threadId, {
      status: 'running',
      currentStep: 'script_generation',
      progress: 0,
      startTime: new Date(),
      logs: [`🚀 워크플로우 시작: ${userInput}`],
    });

    // 워크플로우 백그라운드 실행
    executeContentCreation(userInput, projectId, {
      contentType,
      targetLanguage,
      autoApprove,
      threadId,
    }).then((result) => {
      const workflow = runningWorkflows.get(threadId);
      if (workflow) {
        workflow.status = result.success ? 'completed' : 'error';
        workflow.currentStep = result.currentStep || 'completed';
        workflow.progress = 100;
        workflow.logs.push(result.success ? '✅ 워크플로우 완료!' : `❌ 오류: ${result.error}`);
      }
      console.log('✅ 워크플로우 완료:', threadId, result.success);
    }).catch((error) => {
      const workflow = runningWorkflows.get(threadId);
      if (workflow) {
        workflow.status = 'error';
        workflow.progress = 0;
        workflow.logs.push(`❌ 실행 오류: ${error.message}`);
      }
      console.error('❌ 워크플로우 실행 오류:', threadId, error);
    });

    return NextResponse.json({
      success: true,
      threadId,
      message: '워크플로우가 시작되었습니다.',
      status: 'running'
    });

  } catch (error) {
    console.error('워크플로우 API 오류:', error);
    
    return NextResponse.json(
      { 
        error: '워크플로우 실행 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const threadId = searchParams.get('threadId');

  if (!threadId) {
    return NextResponse.json(
      { error: 'threadId가 필요합니다.' },
      { status: 400 }
    );
  }

  try {
    // 실행 중인 워크플로우 상태 조회
    const runningWorkflow = runningWorkflows.get(threadId);
    
    if (!runningWorkflow) {
      return NextResponse.json({
        success: false,
        error: '워크플로우를 찾을 수 없습니다.'
      }, { status: 404 });
    }

    // LangGraph 상태 조회 (실제 상태)
    let actualState = null;
    try {
      actualState = await getWorkflowState(threadId);
    } catch (error) {
      console.log('LangGraph 상태 조회 실패 (정상):', error);
    }

    return NextResponse.json({
      success: true,
      threadId,
      status: runningWorkflow.status,
      currentStep: runningWorkflow.currentStep,
      progress: runningWorkflow.progress,
      startTime: runningWorkflow.startTime,
      logs: runningWorkflow.logs,
      actualState: actualState ? {
        completedSteps: actualState.completedSteps || [],
        errors: actualState.errors || [],
        script: actualState.script ? actualState.script.substring(0, 100) + '...' : null,
        audioFiles: actualState.audioFiles || [],
        thumbnails: actualState.thumbnails || [],
      } : null,
    });

  } catch (error) {
    console.error('워크플로우 상태 조회 오류:', error);
    
    return NextResponse.json(
      { 
        error: '워크플로우 상태 조회 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}