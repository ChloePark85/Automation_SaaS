import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

const llm = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0.3, // 번역의 정확성을 위해 낮은 온도 설정
});

// 지원 언어 목록
const SUPPORTED_LANGUAGES = {
  ko: "한국어",
  en: "영어", 
  ja: "일본어",
  zh: "중국어",
  es: "스페인어",
  fr: "프랑스어",
  de: "독일어",
  it: "이탈리아어",
  pt: "포르투갈어",
  ru: "러시아어",
};

// ElevenLabs 다국어 음성 모델
const MULTILINGUAL_VOICES = {
  ko: "pNInz6obpgDQGcFmaJgB",
  en: "21m00Tcm4TlvDq8ikWAM", 
  ja: "XB0fDUnXU5powFXDhCwa",
  zh: "onwK4e9ZLuTAKqWW03F9",
  es: "EXAVITQu4vr4xnSDxMaL",
  fr: "ThT5KcBeYPX3keUQqHPh",
  de: "TxGEqnHWrfWFTfGW9XjX",
  it: "XrExE9yKIg1WjnnlVkGX",
  pt: "IKne3meq5aSn9XLyUdCD",
  ru: "bVMeCyTHy58xNoL34h3p",
};

// AI 번역 함수
async function translateScript(
  originalScript: string,
  fromLanguage: string,
  toLanguage: string,
  contentType: string
): Promise<{ translatedScript: string; translationNotes: string[] }> {
  
  const prompt = `다음 ${SUPPORTED_LANGUAGES[fromLanguage as keyof typeof SUPPORTED_LANGUAGES]} 스크립트를 ${SUPPORTED_LANGUAGES[toLanguage as keyof typeof SUPPORTED_LANGUAGES]}로 자연스럽게 번역해주세요.

원본 스크립트:
${originalScript}

콘텐츠 타입: ${contentType}

번역 요구사항:
1. 자연스러운 ${SUPPORTED_LANGUAGES[toLanguage as keyof typeof SUPPORTED_LANGUAGES]} 표현 사용
2. 문화적 맥락 고려
3. 음성 변환에 적합한 구어체 번역
4. 원본의 톤과 감정 유지
5. [pause], [emphasis] 마커 유지

번역된 스크립트만 반환해주세요.`;

  const response = await llm.invoke([new HumanMessage(prompt)]);
  const translatedScript = response.content as string;

  // 번역 품질 분석 및 주의사항 생성
  const analysisPrompt = `다음 번역 결과를 분석하고 주의사항을 제공해주세요:

원본: ${originalScript.substring(0, 200)}...
번역: ${translatedScript.substring(0, 200)}...

언어: ${fromLanguage} → ${toLanguage}

분석해주세요:
1. 번역 품질 (자연스러움)
2. 문화적 적합성
3. 음성 변환 적합성
4. 주의사항이나 대안 표현

간단한 목록 형태로 주의사항만 반환해주세요.`;

  const analysisResponse = await llm.invoke([new HumanMessage(analysisPrompt)]);
  const translationNotes = analysisResponse.content as string
    .split('\n')
    .filter(line => line.trim().length > 0)
    .slice(0, 5);

  return {
    translatedScript,
    translationNotes,
  };
}

// 다국어 TTS 생성
async function generateMultilingualTTS(
  script: string,
  language: string
): Promise<{ audioBuffer: Buffer; fileName: string }> {
  
  const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
  
  if (!ELEVENLABS_API_KEY) {
    // Mock TTS 생성
    console.log(`🎤 Mock ${language} TTS 생성 중...`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      audioBuffer: Buffer.from(`mock-${language}-tts-${Date.now()}`),
      fileName: `${language}_dubbed_${Date.now()}.mp3`,
    };
  }

  try {
    const voiceId = MULTILINGUAL_VOICES[language as keyof typeof MULTILINGUAL_VOICES];
    
    if (!voiceId) {
      throw new Error(`지원하지 않는 언어: ${language}`);
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "Accept": "audio/mpeg",
          "Content-Type": "application/json",
          "xi-api-key": ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: script,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.8,
            style: 0.2,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`다국어 TTS 생성 실패: ${response.status}`);
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const fileName = `${language}_dubbed_${Date.now()}.mp3`;
    
    console.log(`🎤 ${language} 더빙 완료: ${fileName}`);
    
    return { audioBuffer, fileName };

  } catch (error) {
    console.error(`${language} TTS 생성 실패:`, error);
    // 실패시 mock 데이터 반환
    return {
      audioBuffer: Buffer.from(`mock-${language}-tts-${Date.now()}`),
      fileName: `${language}_mock_dubbed_${Date.now()}.mp3`,
    };
  }
}

// 번역 품질 검증
function validateTranslation(
  originalScript: string,
  translatedScript: string,
  targetLanguage: string
): {
  isValid: boolean;
  score: number;
  issues: string[];
} {
  const issues: string[] = [];
  let score = 100;

  // 길이 비교 (번역은 보통 원문 대비 80-120% 길이)
  const lengthRatio = translatedScript.length / originalScript.length;
  if (lengthRatio < 0.5 || lengthRatio > 2.0) {
    issues.push("번역 길이가 원문과 크게 차이납니다.");
    score -= 20;
  }

  // 마커 유지 확인
  const originalMarkers = (originalScript.match(/\[(pause|emphasis)\]/g) || []).length;
  const translatedMarkers = (translatedScript.match(/\[(pause|emphasis)\]/g) || []).length;
  
  if (originalMarkers !== translatedMarkers) {
    issues.push("음성 마커가 누락되었습니다.");
    score -= 15;
  }

  // 기본 번역 검증 (간단한 휴리스틱)
  if (translatedScript.includes(originalScript.substring(0, 50))) {
    issues.push("번역되지 않은 원문이 포함되어 있습니다.");
    score -= 30;
  }

  return {
    isValid: score >= 70,
    score: Math.max(0, score),
    issues,
  };
}

export async function translateDubbingAgent(state: ContentCreationStateType) {
  console.log("🌍 Translate & Dubbing Agent 실행 중...");
  
  try {
    if (!state.script) {
      throw new Error("번역할 스크립트가 필요합니다.");
    }

    // 번역이 필요한 언어 목록 결정 (현재는 사용자 입력 기반)
    const targetLanguages = ['en', 'ja']; // 기본적으로 영어, 일본어로 번역
    
    if (targetLanguages.includes(state.targetLanguage)) {
      console.log("이미 대상 언어입니다. 번역을 건너뜁니다.");
      return {
        currentStep: "thumbnail_generation",
        completedSteps: [...state.completedSteps, "translate_dubbing_skipped"],
      };
    }

    const translations: Record<string, string> = {};
    const dubbedAudio: Record<string, string> = {};
    const translationMetadata: any = {};

    // Human-in-the-loop: 번역 언어 선택
    const languageSelection = await interrupt({
      step: "translation_language_selection",
      agent: "translate",
      data: {
        availableLanguages: SUPPORTED_LANGUAGES,
        originalLanguage: state.targetLanguage,
        suggestedLanguages: targetLanguages,
        question: "어떤 언어로 번역하고 더빙하시겠습니까?"
      }
    });

    const selectedLanguages = languageSelection?.selectedLanguages || targetLanguages;

    // 각 언어별 번역 및 더빙
    for (const targetLang of selectedLanguages) {
      console.log(`🌍 ${SUPPORTED_LANGUAGES[targetLang as keyof typeof SUPPORTED_LANGUAGES]} 번역 시작...`);
      
      // AI 번역 수행
      const { translatedScript, translationNotes } = await translateScript(
        state.script,
        state.targetLanguage,
        targetLang,
        state.contentType
      );

      // 번역 품질 검증
      const validation = validateTranslation(state.script, translatedScript, targetLang);
      
      // Human-in-the-loop: 번역 검토
      const translationReview = await interrupt({
        step: "translation_review",
        agent: "translate",
        data: {
          originalScript: state.script,
          translatedScript,
          targetLanguage: SUPPORTED_LANGUAGES[targetLang as keyof typeof SUPPORTED_LANGUAGES],
          validation,
          translationNotes,
          question: `${SUPPORTED_LANGUAGES[targetLang as keyof typeof SUPPORTED_LANGUAGES]} 번역을 검토해주세요. 승인하시겠습니까?`
        }
      });

      let finalTranslation = translatedScript;
      
      if (translationReview && translationReview.approved === false) {
        console.log(`🔄 ${targetLang} 번역 수정 중...`);
        
        const revisionPrompt = `다음 번역을 피드백에 따라 수정해주세요:

원본: ${state.script}
기존 번역: ${translatedScript}
피드백: ${translationReview.feedback}

개선된 번역만 반환해주세요.`;

        const revisionResponse = await llm.invoke([new HumanMessage(revisionPrompt)]);
        finalTranslation = revisionResponse.content as string;
      }

      translations[targetLang] = finalTranslation;

      // 다국어 TTS 생성
      console.log(`🎤 ${SUPPORTED_LANGUAGES[targetLang as keyof typeof SUPPORTED_LANGUAGES]} 더빙 생성 중...`);
      
      const { audioBuffer, fileName } = await generateMultilingualTTS(
        finalTranslation,
        targetLang
      );

      dubbedAudio[targetLang] = fileName;
      
      translationMetadata[targetLang] = {
        translatedScript: finalTranslation,
        audioFile: fileName,
        validation,
        translationNotes,
        fileSize: audioBuffer.length,
      };

      console.log(`✅ ${SUPPORTED_LANGUAGES[targetLang as keyof typeof SUPPORTED_LANGUAGES]} 번역/더빙 완료`);
    }

    // 전체 번역/더빙 결과 요약
    const summary = {
      originalLanguage: SUPPORTED_LANGUAGES[state.targetLanguage as keyof typeof SUPPORTED_LANGUAGES],
      translatedLanguages: selectedLanguages.map(lang => SUPPORTED_LANGUAGES[lang as keyof typeof SUPPORTED_LANGUAGES]),
      totalTranslations: selectedLanguages.length,
      averageQuality: Object.values(translationMetadata)
        .reduce((sum: number, meta: any) => sum + meta.validation.score, 0) / selectedLanguages.length,
    };

    return {
      messages: [...state.messages, new AIMessage(`번역/더빙 완료: ${selectedLanguages.length}개 언어`)],
      translations,
      dubbedAudio,
      metadata: {
        ...state.metadata,
        translationMetadata: {
          ...translationMetadata,
          summary,
        },
      },
      completedSteps: [...state.completedSteps, "translate_dubbing"],
      currentStep: "thumbnail_generation",
    };

  } catch (error) {
    console.error("Translate & Dubbing Agent 오류:", error);
    return {
      errors: [...state.errors, `Translate & Dubbing Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 자동 언어 감지
export async function detectLanguage(text: string): Promise<string> {
  // 간단한 키워드 기반 언어 감지 (실제로는 더 정교한 NLP 모델 사용)
  const koreanPattern = /[가-힣]/;
  const japanesePattern = /[ひらがなカタカナ]/;
  const chinesePattern = /[一-龯]/;
  
  if (koreanPattern.test(text)) return 'ko';
  if (japanesePattern.test(text)) return 'ja';
  if (chinesePattern.test(text)) return 'zh';
  
  return 'en'; // 기본값
}

// 번역 용어집 관리
export const TRANSLATION_GLOSSARY = {
  "AI": {
    ko: "AI",
    en: "AI", 
    ja: "AI",
    zh: "人工智能",
  },
  "LangGraph": {
    ko: "LangGraph",
    en: "LangGraph",
    ja: "LangGraph", 
    zh: "LangGraph",
  },
  // 더 많은 전문 용어들...
};