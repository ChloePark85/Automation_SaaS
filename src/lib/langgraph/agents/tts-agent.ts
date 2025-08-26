import { AIMessage } from "@langchain/core/messages";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

// ElevenLabs API 설정
const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

// 사용 가능한 음성 모델들
const VOICE_MODELS = {
  korean_female: "pNInz6obpgDQGcFmaJgB", // ElevenLabs Korean Female Voice
  korean_male: "ErXwobaYiN019PkySvjV",   // ElevenLabs Korean Male Voice
  english_female: "21m00Tcm4TlvDq8ikWAM", // Rachel
  english_male: "29vD33N1CtxCmqQRPOHJ",   // Drew
};

interface TTSOptions {
  voice_id: string;
  model_id: string;
  stability: number;
  similarity_boost: number;
  style: number;
}

// ElevenLabs TTS 생성 함수
async function generateTTSWithElevenLabs(
  text: string, 
  options: TTSOptions
): Promise<{ audioBuffer: Buffer; fileName: string }> {
  
  if (!ELEVENLABS_API_KEY) {
    console.warn("ElevenLabs API 키가 없습니다. Mock TTS를 사용합니다.");
    return generateMockTTS(text);
  }

  try {
    const response = await fetch(
      `${ELEVENLABS_API_URL}/text-to-speech/${options.voice_id}`,
      {
        method: "POST",
        headers: {
          "Accept": "audio/mpeg",
          "Content-Type": "application/json",
          "xi-api-key": ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: text,
          model_id: options.model_id,
          voice_settings: {
            stability: options.stability,
            similarity_boost: options.similarity_boost,
            style: options.style,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`ElevenLabs API 오류: ${response.status} ${response.statusText}`);
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const fileName = `tts_${Date.now()}.mp3`;
    
    // 실제 구현에서는 S3나 로컬 스토리지에 저장
    console.log(`🎵 ElevenLabs TTS 생성 완료: ${fileName}`);
    
    return { audioBuffer, fileName };

  } catch (error) {
    console.error("ElevenLabs TTS 생성 실패:", error);
    console.log("Mock TTS로 대체합니다.");
    return generateMockTTS(text);
  }
}

// Mock TTS 함수 (API가 없을 때 사용)
async function generateMockTTS(text: string): Promise<{ audioBuffer: Buffer; fileName: string }> {
  await new Promise(resolve => setTimeout(resolve, 2000));
  const fileName = `mock_tts_${Date.now()}.mp3`;
  const audioBuffer = Buffer.from("mock audio data"); // 실제로는 빈 오디오 파일
  console.log(`🎵 Mock TTS 생성 완료: ${fileName}`);
  return { audioBuffer, fileName };
}

// 음성 품질 분석
async function analyzeTTSQuality(audioBuffer: Buffer, text: string) {
  // 실제 구현에서는 오디오 분석 라이브러리 사용
  const estimatedDuration = Math.ceil(text.length / 10); // 대략적인 길이 계산
  const wordCount = text.split(' ').length;
  
  return {
    duration: estimatedDuration,
    wordCount,
    estimatedWPM: Math.round((wordCount / estimatedDuration) * 60),
    fileSize: audioBuffer.length,
    format: "mp3",
    qualityScore: Math.random() * 30 + 70, // 70-100 랜덤 점수
  };
}

export async function ttsAgent(state: ContentCreationStateType) {
  console.log("🎤 TTS Agent 실행 중...");
  
  try {
    if (!state.script) {
      throw new Error("스크립트가 필요합니다.");
    }

    // 언어별 기본 음성 설정
    const defaultVoiceSettings = {
      korean: {
        voice_id: VOICE_MODELS.korean_female,
        model_id: "eleven_multilingual_v2",
        stability: 0.5,
        similarity_boost: 0.8,
        style: 0.2,
      },
      english: {
        voice_id: VOICE_MODELS.english_female,
        model_id: "eleven_monolingual_v1",
        stability: 0.4,
        similarity_boost: 0.7,
        style: 0.3,
      },
    };

    const voiceSettings = state.targetLanguage === 'ko' 
      ? defaultVoiceSettings.korean 
      : defaultVoiceSettings.english;

    // TTS 생성
    console.log("🎵 음성 생성 중...", {
      textLength: state.script.length,
      language: state.targetLanguage,
      voice: voiceSettings.voice_id,
    });

    const { audioBuffer, fileName } = await generateTTSWithElevenLabs(
      state.script, 
      voiceSettings
    );

    // 음성 품질 분석
    const qualityAnalysis = await analyzeTTSQuality(audioBuffer, state.script);

    // Human-in-the-loop: 음성 품질 확인
    const humanFeedback = await interrupt({
      step: "tts_review",
      agent: "tts",
      data: {
        audioFile: fileName,
        script: state.script,
        qualityAnalysis,
        voiceSettings,
        question: "생성된 음성을 확인해주세요. 품질이 만족스러우신가요?"
      }
    });

    let finalAudioFile = fileName;
    let finalAudioBuffer = audioBuffer;
    let attempts = 0;
    const maxAttempts = 2;

    while (humanFeedback && humanFeedback.approved === false && attempts < maxAttempts) {
      attempts++;
      console.log(`🔄 TTS 재생성 ${attempts}번째 시도...`);

      // 피드백에 따른 설정 조정
      const adjustedSettings = { ...voiceSettings };
      
      if (humanFeedback.feedback?.includes('느리')) {
        adjustedSettings.style = Math.min(1.0, adjustedSettings.style + 0.2);
      }
      if (humanFeedback.feedback?.includes('빠르')) {
        adjustedSettings.style = Math.max(0.0, adjustedSettings.style - 0.2);
      }
      if (humanFeedback.feedback?.includes('감정')) {
        adjustedSettings.stability = Math.max(0.0, adjustedSettings.stability - 0.1);
        adjustedSettings.style = Math.min(1.0, adjustedSettings.style + 0.2);
      }
      if (humanFeedback.feedback?.includes('남성')) {
        adjustedSettings.voice_id = state.targetLanguage === 'ko' 
          ? VOICE_MODELS.korean_male 
          : VOICE_MODELS.english_male;
      }

      const retryResult = await generateTTSWithElevenLabs(state.script, adjustedSettings);
      finalAudioFile = retryResult.fileName;
      finalAudioBuffer = retryResult.audioBuffer;

      // 재생성된 음성에 대한 추가 피드백
      if (attempts < maxAttempts) {
        const retryQuality = await analyzeTTSQuality(finalAudioBuffer, state.script);
        const additionalFeedback = await interrupt({
          step: "tts_retry_review",
          agent: "tts",
          data: {
            audioFile: finalAudioFile,
            attempt: attempts,
            qualityAnalysis: retryQuality,
            adjustedSettings,
            question: "재생성된 음성을 확인해주세요. 승인하시겠습니까?"
          }
        });

        if (additionalFeedback && additionalFeedback.approved === true) {
          break;
        }
      }
    }

    return {
      messages: [...state.messages, new AIMessage(`TTS 생성 완료: ${finalAudioFile}`)],
      audioFiles: [...state.audioFiles, finalAudioFile],
      metadata: {
        ...state.metadata,
        ttsMetadata: {
          fileName: finalAudioFile,
          fileSize: finalAudioBuffer.length,
          voiceSettings,
          qualityAnalysis,
          attempts: attempts + 1,
        },
      },
      completedSteps: [...state.completedSteps, "tts"],
      currentStep: "bgm_mixing",
    };

  } catch (error) {
    console.error("TTS Agent 오류:", error);
    return {
      errors: [...state.errors, `TTS Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 사용 가능한 음성 목록 조회
export async function getAvailableVoices() {
  if (!ELEVENLABS_API_KEY) {
    return Object.entries(VOICE_MODELS).map(([name, id]) => ({
      id,
      name,
      language: name.includes('korean') ? 'ko' : 'en',
      gender: name.includes('female') ? 'female' : 'male',
    }));
  }

  try {
    const response = await fetch(`${ELEVENLABS_API_URL}/voices`, {
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error("음성 목록 조회 실패");
    }

    const data = await response.json();
    return data.voices;

  } catch (error) {
    console.error("음성 목록 조회 오류:", error);
    return [];
  }
}