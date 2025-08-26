import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ContentCreationStateType, AGENT_CONFIGS } from "../types";
import { interrupt } from "@langchain/langgraph";

const llm = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0.7,
});

export async function scriptAgent(state: ContentCreationStateType) {
  console.log("🎬 Script Agent 실행 중...");
  
  try {
    const contentTypePrompts = {
      short_form: "1-3분 길이의 숏폼 콘텐츠용 스크립트",
      podcast: "10-30분 길이의 팟캐스트용 대화형 스크립트",
      audiobook: "교육적이고 체계적인 오디오북 챕터용 스크립트"
    };

    const contentPrompt = contentTypePrompts[state.contentType as keyof typeof contentTypePrompts] || contentTypePrompts.short_form;

    const prompt = `다음 조건에 맞는 매력적이고 구조화된 스크립트를 작성해주세요:

주제: ${state.userInput}
콘텐츠 타입: ${contentPrompt}
대상 언어: ${state.targetLanguage === 'ko' ? '한국어' : state.targetLanguage}

요구사항:
1. ${contentPrompt}
2. 명확한 도입-본론-결론 구조
3. 대상 청중의 관심을 끌 수 있는 훅(Hook)
4. 자연스러운 음성 변환을 고려한 구어체 문체
5. 적절한 pause와 emphasis 포인트 표시 ([pause], [emphasis])
6. SEO를 고려한 키워드 자연스럽게 포함

${state.contentType === 'podcast' ? `
추가 요구사항 (팟캐스트):
- 대화형 구조 (화자A, 화자B로 구분)
- 자연스러운 대화 흐름
- 청취자 참여 유도 요소 포함
` : ''}

스크립트만 반환해주세요.`;

    const messages = [
      new HumanMessage("당신은 전문 콘텐츠 스크립트 작가입니다. 매력적이고 효과적인 스크립트를 작성해주세요."),
      new HumanMessage(prompt)
    ];

    const response = await llm.invoke(messages);
    const script = response.content as string;

    // 스크립트 품질 검증
    const qualityCheck = await validateScript(script, state.contentType);
    if (!qualityCheck.isValid) {
      console.warn("스크립트 품질 검증 실패:", qualityCheck.issues);
    }

    // Human-in-the-loop: 스크립트 승인 요청
    const humanFeedback = await interrupt({
      step: "script_review",
      agent: "script",
      data: {
        script: script,
        contentType: state.contentType,
        qualityScore: qualityCheck.score,
        issues: qualityCheck.issues,
        question: "생성된 스크립트를 검토해주세요. 승인하시겠습니까?"
      }
    });

    let finalScript = script;
    let attempts = 0;
    const maxAttempts = 3;

    while (humanFeedback && humanFeedback.approved === false && attempts < maxAttempts) {
      attempts++;
      console.log(`🔄 스크립트 수정 ${attempts}번째 시도...`);

      const revisionPrompt = `다음 스크립트를 피드백에 따라 수정해주세요:

원본 스크립트:
${finalScript}

피드백:
${humanFeedback.feedback}

수정 요청사항:
${humanFeedback.revisionRequests ? humanFeedback.revisionRequests.join(', ') : ''}

개선된 스크립트만 반환해주세요.`;

      const revisionResponse = await llm.invoke([new HumanMessage(revisionPrompt)]);
      finalScript = revisionResponse.content as string;

      // 추가 피드백 요청
      if (attempts < maxAttempts) {
        const additionalFeedback = await interrupt({
          step: "script_revision_review",
          agent: "script",
          data: {
            script: finalScript,
            attempt: attempts,
            question: "수정된 스크립트를 확인해주세요. 승인하시겠습니까?"
          }
        });

        if (additionalFeedback && additionalFeedback.approved === true) {
          break;
        }
      }
    }

    // 최종 스크립트 메타데이터 생성
    const scriptMetadata = await generateScriptMetadata(finalScript, state.contentType);

    return {
      messages: [...state.messages, new AIMessage(`스크립트 생성 완료: ${finalScript.substring(0, 100)}...`)],
      script: finalScript,
      metadata: {
        ...state.metadata,
        scriptMetadata,
        scriptWordCount: finalScript.split(' ').length,
        estimatedDuration: calculateEstimatedDuration(finalScript),
      },
      completedSteps: [...state.completedSteps, "script"],
      currentStep: state.contentType === 'podcast' ? "multivoice_tts" : "tts_generation",
    };

  } catch (error) {
    console.error("Script Agent 오류:", error);
    return {
      errors: [...state.errors, `Script Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 스크립트 품질 검증 함수
async function validateScript(script: string, contentType: string): Promise<{
  isValid: boolean;
  score: number;
  issues: string[];
}> {
  const issues: string[] = [];
  let score = 100;

  // 기본 길이 검증
  const wordCount = script.split(' ').length;
  const minWords = contentType === 'short_form' ? 100 : contentType === 'podcast' ? 1000 : 500;
  const maxWords = contentType === 'short_form' ? 500 : contentType === 'podcast' ? 5000 : 2000;

  if (wordCount < minWords) {
    issues.push(`스크립트가 너무 짧습니다. (${wordCount}/${minWords} 단어)`);
    score -= 20;
  }
  if (wordCount > maxWords) {
    issues.push(`스크립트가 너무 깁니다. (${wordCount}/${maxWords} 단어)`);
    score -= 10;
  }

  // 구조 검증
  if (!script.includes('도입') && !script.match(/(안녕|여러분|오늘)/)) {
    issues.push("도입부가 명확하지 않습니다.");
    score -= 15;
  }

  // 팟캐스트 대화형 검증
  if (contentType === 'podcast') {
    if (!script.includes('화자A') && !script.includes('화자B')) {
      issues.push("팟캐스트용 대화형 구조가 없습니다.");
      score -= 25;
    }
  }

  return {
    isValid: score >= 70,
    score: Math.max(0, score),
    issues
  };
}

// 스크립트 메타데이터 생성
async function generateScriptMetadata(script: string, contentType: string) {
  return {
    wordCount: script.split(' ').length,
    characterCount: script.length,
    estimatedReadingTime: Math.ceil(script.split(' ').length / 200), // 분
    contentType,
    hasPauseMarkers: script.includes('[pause]'),
    hasEmphasisMarkers: script.includes('[emphasis]'),
    keyPhrases: extractKeyPhrases(script),
  };
}

// 예상 재생 시간 계산 (분)
function calculateEstimatedDuration(script: string): number {
  const wordsPerMinute = 150; // 평균 음성 속도
  const wordCount = script.split(' ').length;
  return Math.ceil(wordCount / wordsPerMinute);
}

// 키 구문 추출
function extractKeyPhrases(script: string): string[] {
  // 간단한 키워드 추출 (실제로는 더 정교한 NLP 처리 필요)
  const sentences = script.split(/[.!?]/).filter(s => s.trim().length > 0);
  const keyPhrases = sentences
    .map(s => s.trim())
    .filter(s => s.length > 10 && s.length < 50)
    .slice(0, 5);
  
  return keyPhrases;
}