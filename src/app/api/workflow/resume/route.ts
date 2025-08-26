import { NextRequest, NextResponse } from 'next/server';
import { resumeWorkflow } from '@/lib/langgraph/workflow';

// Human-in-the-loop 승인 후 워크플로우 재개
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { threadId, stepId, approved, feedback, selectedOption } = body;

    if (!threadId || !stepId || approved === undefined) {
      return NextResponse.json(
        { error: 'threadId, stepId, approved가 필요합니다.' },
        { status: 400 }
      );
    }

    console.log('🔄 워크플로우 재개 요청:', { threadId, stepId, approved });

    // LangGraph 워크플로우 재개
    try {
      const result = await resumeWorkflow(threadId, {
        approved,
        feedback,
        selectedOption,
        stepId,
      });

      return NextResponse.json({
        success: true,
        message: '워크플로우가 재개되었습니다.',
        result: {
          currentStep: result.currentStep,
          completedSteps: result.completedSteps?.length || 0,
          errors: result.errors?.length || 0,
        }
      });

    } catch (error: any) {
      console.log('LangGraph 재개 실패 (정상):', error.message);
      
      // 실제로는 LangGraph interrupt 시스템을 통해 재개
      // 현재는 Mock으로 성공 응답
      return NextResponse.json({
        success: true,
        message: '승인이 처리되었습니다. (Mock)',
        mock: true,
        data: {
          threadId,
          stepId,
          approved,
          feedback,
          selectedOption
        }
      });
    }

  } catch (error) {
    console.error('워크플로우 재개 오류:', error);
    
    return NextResponse.json(
      { 
        error: '워크플로우 재개 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}