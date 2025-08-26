import { NextRequest, NextResponse } from 'next/server';

// Human-in-the-loop 승인 처리 API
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

    // 실제 구현에서는 LangGraph의 Command를 사용하여 워크플로우 재개
    console.log('Human approval received:', {
      threadId,
      stepId,
      approved,
      feedback,
      selectedOption
    });

    // 승인 데이터를 워크플로우에 전달하고 재개
    // const workflow = createContentCreationWorkflow();
    // await workflow.resume(threadId, {
    //   approved,
    //   feedback,
    //   selectedOption
    // });

    return NextResponse.json({
      success: true,
      message: '승인이 처리되었습니다.',
      data: {
        threadId,
        stepId,
        approved,
        feedback,
        selectedOption
      }
    });

  } catch (error) {
    console.error('승인 처리 오류:', error);
    
    return NextResponse.json(
      { 
        error: '승인 처리 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// 승인 대기 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const threadId = searchParams.get('threadId');

    // 실제 구현에서는 데이터베이스에서 승인 대기 중인 항목들을 조회
    const pendingApprovals = [
      {
        id: 'script_review_001',
        threadId: threadId || 'project_001',
        step: 'script_review',
        timestamp: new Date().toISOString(),
        data: {
          script: '샘플 스크립트 내용입니다...',
          question: '생성된 스크립트를 검토해주세요. 승인하시겠습니까?'
        }
      }
    ];

    return NextResponse.json({
      success: true,
      pendingApprovals: threadId 
        ? pendingApprovals.filter(approval => approval.threadId === threadId)
        : pendingApprovals
    });

  } catch (error) {
    console.error('승인 대기 목록 조회 오류:', error);
    
    return NextResponse.json(
      { 
        error: '승인 대기 목록 조회 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}