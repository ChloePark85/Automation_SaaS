import { StateGraph, START, END } from "@langchain/langgraph";
import { MemorySaver } from "@langchain/langgraph";
import { ContentCreationState, ContentCreationStateType, AGENT_CONFIGS } from "./types";
import { scriptAgent } from "./agents/script-agent";
import { ttsAgent } from "./agents/tts-agent";
import { multiVoiceTTSAgent } from "./agents/multivoice-tts-agent";
import { bgmixAgent } from "./agents/bgmix-agent";
import { translateDubbingAgent } from "./agents/translate-dubbing-agent";
import { thumbnailAgent } from "./agents/thumbnail-agent";
import { metadataAgent } from "./agents/metadata-agent";
import { distributionAgent } from "./agents/distribution-agent";

// 워크플로우 라우팅 함수 (에이전트 간 협업 로직)
function routeWorkflow(state: ContentCreationStateType): string {
  console.log(`🔄 워크플로우 라우팅: 현재 단계 = ${state.currentStep}`);
  
  // 에러 발생시 종료
  if (state.currentStep === "error") {
    console.error("❌ 에러로 인한 워크플로우 종료:", state.errors);
    return END;
  }
  
  // 완료 상태 확인
  if (state.currentStep === "completed") {
    console.log("✅ 워크플로우 완료");
    return END;
  }

  // 단계별 라우팅
  switch (state.currentStep) {
    case "script_generation":
      return "script_agent";
      
    case "tts_generation":
      return "tts_agent";
      
    case "multivoice_tts":
      // 팟캐스트만 멀티보이스 TTS 사용
      return state.contentType === "podcast" ? "multivoice_tts_agent" : "tts_agent";
      
    case "bgm_mixing":
      return "bgmix_agent";
      
    case "translate_dubbing":
      return "translate_dubbing_agent";
      
    case "thumbnail_generation":
      return "thumbnail_agent";
      
    case "metadata_generation":
      return "metadata_agent";
      
    case "distribution":
      return "distribution_agent";
      
    default:
      console.warn(`⚠️ 알 수 없는 단계: ${state.currentStep}`);
      return END;
  }
}

// 에러 처리 라우팅
function handleError(state: ContentCreationStateType): string {
  if (state.errors && state.errors.length > 0) {
    console.error("❌ 에러 발생:", state.errors);
    return "error_handler";
  }
  return routeWorkflow(state);
}

// 조건부 라우팅 (특정 조건에 따른 분기)
function conditionalRoute(state: ContentCreationStateType): string {
  // 에러가 있으면 에러 처리
  if (state.errors && state.errors.length > 0) {
    return END; // 에러시 종료
  }
  
  // 완료 조건 확인
  if (state.currentStep === "completed" || state.completedSteps.includes("distribution")) {
    return END;
  }
  
  // 정상 흐름
  return routeWorkflow(state);
}

// 병렬 처리 가능한 에이전트 확인
function canRunInParallel(step1: string, step2: string): boolean {
  const parallelCombinations = [
    ["thumbnail_generation", "translate_dubbing"], // 썸네일과 번역은 병렬 가능
    ["metadata_generation", "thumbnail_generation"], // 메타데이터와 썸네일 병렬 가능
  ];
  
  return parallelCombinations.some(([a, b]) => 
    (step1 === a && step2 === b) || (step1 === b && step2 === a)
  );
}

// LangGraph 워크플로우 생성 (전체 9개 에이전트 통합)
export function createContentCreationWorkflow() {
  console.log("🏗️ LangGraph 워크플로우 생성 중...");
  
  const workflow = new StateGraph(ContentCreationState)
    // 🎬 모든 에이전트 노드들 추가
    .addNode("script_agent", scriptAgent)
    .addNode("tts_agent", ttsAgent)
    .addNode("multivoice_tts_agent", multiVoiceTTSAgent)
    .addNode("bgmix_agent", bgmixAgent)
    .addNode("translate_dubbing_agent", translateDubbingAgent)
    .addNode("thumbnail_agent", thumbnailAgent)
    .addNode("metadata_agent", metadataAgent)
    .addNode("distribution_agent", distributionAgent)
    
    // 🚀 시작점 설정 - 항상 스크립트 에이전트부터
    .addEdge(START, "script_agent")
    
    // 📊 순차적 워크플로우 엣지 (Human-in-the-loop 고려)
    .addConditionalEdges("script_agent", conditionalRoute, {
      "tts_agent": "tts_agent",
      "multivoice_tts_agent": "multivoice_tts_agent",
      [END]: END,
    })
    
    .addConditionalEdges("tts_agent", conditionalRoute, {
      "bgmix_agent": "bgmix_agent",
      [END]: END,
    })
    
    .addConditionalEdges("multivoice_tts_agent", conditionalRoute, {
      "bgmix_agent": "bgmix_agent", 
      [END]: END,
    })
    
    .addConditionalEdges("bgmix_agent", conditionalRoute, {
      "translate_dubbing_agent": "translate_dubbing_agent",
      "thumbnail_agent": "thumbnail_agent", // 번역 건너뛰고 썸네일로
      [END]: END,
    })
    
    .addConditionalEdges("translate_dubbing_agent", conditionalRoute, {
      "thumbnail_agent": "thumbnail_agent",
      [END]: END,
    })
    
    .addConditionalEdges("thumbnail_agent", conditionalRoute, {
      "metadata_agent": "metadata_agent",
      [END]: END,
    })
    
    .addConditionalEdges("metadata_agent", conditionalRoute, {
      "distribution_agent": "distribution_agent",
      [END]: END,
    })
    
    .addConditionalEdges("distribution_agent", conditionalRoute, {
      [END]: END,
    });

  // 🧠 메모리 저장소 설정 (상태 체크포인팅)
  const memory = new MemorySaver();
  
  // 🔧 컴파일 설정
  return workflow.compile({
    checkpointer: memory,
    
    // ⏸️ Human-in-the-loop 중단점 (모든 에이전트 후 승인 대기)
    interruptBefore: [], // 실행 전 중단점 없음
    interruptAfter: [
      "script_agent",           // 스크립트 생성 후 승인
      "tts_agent",             // TTS 생성 후 승인  
      "bgmix_agent",           // BGM 믹싱 후 승인
      "translate_dubbing_agent", // 번역/더빙 후 승인
      "thumbnail_agent",       // 썸네일 생성 후 승인
      "distribution_agent",    // 배포 후 최종 확인
    ],
  });
}

// 🚀 워크플로우 실행 함수 (고급 설정 지원)
export async function executeContentCreation(
  userInput: string,
  projectId: string,
  options?: {
    contentType?: string;
    targetLanguage?: string;
    skipTranslation?: boolean;
    autoApprove?: boolean;
    threadId?: string;
  }
) {
  console.log("🚀 콘텐츠 제작 워크플로우 실행 시작");
  console.log("📝 설정:", { userInput, projectId, ...options });
  
  const workflow = createContentCreationWorkflow();
  
  // 초기 상태 설정
  const initialState: Partial<ContentCreationStateType> = {
    userInput,
    projectId,
    contentType: options?.contentType || "short_form",
    targetLanguage: options?.targetLanguage || "ko", 
    currentStep: "script_generation",
    completedSteps: [],
    errors: [],
    humanApprovalRequired: !options?.autoApprove,
  };

  // 설정 구성
  const config = {
    configurable: {
      thread_id: options?.threadId || `project_${projectId}`,
    },
  };

  try {
    console.log("⚡ 워크플로우 실행 중...");
    
    const startTime = Date.now();
    const result = await workflow.invoke(initialState, config);
    const endTime = Date.now();
    
    console.log(`✅ 워크플로우 완료! 소요시간: ${((endTime - startTime) / 1000).toFixed(1)}초`);
    console.log("📊 최종 결과:", {
      completedSteps: result.completedSteps?.length || 0,
      errors: result.errors?.length || 0,
      finalStep: result.currentStep,
    });
    
    return {
      ...result,
      executionTime: endTime - startTime,
      success: result.currentStep === "completed",
    };
    
  } catch (error) {
    console.error("❌ 워크플로우 실행 중 오류:", error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
      currentStep: "error",
      errors: [String(error)],
    };
  }
}

// 📊 워크플로우 상태 조회
export async function getWorkflowState(
  threadId: string
): Promise<ContentCreationStateType | null> {
  try {
    const workflow = createContentCreationWorkflow();
    const config = { configurable: { thread_id: threadId } };
    
    // 체크포인터에서 상태 조회
    const state = await workflow.getState(config);
    return state?.values || null;
    
  } catch (error) {
    console.error("워크플로우 상태 조회 실패:", error);
    return null;
  }
}

// 🔄 워크플로우 재개 (Human-in-the-loop 응답 처리)
export async function resumeWorkflow(
  threadId: string,
  humanInput: any,
  stepId?: string
): Promise<ContentCreationStateType> {
  console.log("🔄 워크플로우 재개:", { threadId, stepId });
  
  const workflow = createContentCreationWorkflow();
  const config = { configurable: { thread_id: threadId } };
  
  try {
    // Human input을 사용하여 워크플로우 재개
    const result = await workflow.invoke(humanInput, config);
    console.log("✅ 워크플로우 재개 완료");
    
    return result;
    
  } catch (error) {
    console.error("❌ 워크플로우 재개 실패:", error);
    throw error;
  }
}

// 📈 워크플로우 성능 모니터링
export function getWorkflowMetrics(): {
  totalExecutions: number;
  averageExecutionTime: number;
  successRate: number;
  commonFailurePoints: string[];
} {
  // Mock 메트릭스 (실제로는 데이터베이스에서 조회)
  return {
    totalExecutions: 147,
    averageExecutionTime: 180, // 초
    successRate: 94.2, // %
    commonFailurePoints: ["tts_agent", "distribution_agent"],
  };
}