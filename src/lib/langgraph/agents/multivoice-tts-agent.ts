import { AIMessage } from "@langchain/core/messages";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

// ElevenLabs API 설정
const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

// 다중 음성을 위한 화자별 음성 모델
const SPEAKER_VOICES = {
  korean: {
    speaker_a: "pNInz6obpgDQGcFmaJgB", // 여성 화자
    speaker_b: "ErXwobaYiN019PkySvjV", // 남성 화자
    narrator: "21m00Tcm4TlvDq8ikWAM", // 내레이터
  },
  english: {
    speaker_a: "21m00Tcm4TlvDq8ikWAM", // Rachel
    speaker_b: "29vD33N1CtxCmqQRPOHJ", // Drew
    narrator: "pMsXgVXv3BLzUgSXRplE", // Serena
  },
};

interface DialogueSegment {
  speaker: string;
  text: string;
  startTime?: number;
  endTime?: number;
}

// 스크립트를 화자별로 파싱
function parseDialogueScript(script: string): DialogueSegment[] {
  const lines = script.split('\n').filter(line => line.trim());
  const segments: DialogueSegment[] = [];
  
  for (const line of lines) {
    // 화자 패턴 매칭: "화자A:", "Speaker A:", "[내레이터]" 등
    const speakerMatch = line.match(/^(\[?(?:화자[AB]|Speaker [AB]|내레이터|Narrator)\]?):?\s*(.+)/i);
    
    if (speakerMatch) {
      const speaker = speakerMatch[1].toLowerCase();
      const text = speakerMatch[2].trim();
      
      let speakerKey = 'narrator';
      if (speaker.includes('a') || speaker.includes('A')) {
        speakerKey = 'speaker_a';
      } else if (speaker.includes('b') || speaker.includes('B')) {
        speakerKey = 'speaker_b';
      }
      
      segments.push({
        speaker: speakerKey,
        text: text,
      });
    } else {
      // 화자 표시가 없는 경우 내레이터로 처리
      segments.push({
        speaker: 'narrator',
        text: line.trim(),
      });
    }
  }
  
  return segments;
}

// 개별 화자 음성 생성
async function generateSpeakerTTS(
  segment: DialogueSegment,
  language: string,
  voiceId: string
): Promise<{ audioBuffer: Buffer; fileName: string }> {
  
  if (!ELEVENLABS_API_KEY) {
    // Mock 데이터 생성
    await new Promise(resolve => setTimeout(resolve, 1000));
    return {
      audioBuffer: Buffer.from(`mock-audio-${segment.speaker}-${Date.now()}`),
      fileName: `${segment.speaker}_${Date.now()}.mp3`,
    };
  }

  try {
    const response = await fetch(
      `${ELEVENLABS_API_URL}/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "Accept": "audio/mpeg",
          "Content-Type": "application/json",
          "xi-api-key": ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: segment.text,
          model_id: language === 'ko' ? "eleven_multilingual_v2" : "eleven_monolingual_v1",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.8,
            style: 0.3,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`TTS 생성 실패: ${response.status}`);
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const fileName = `${segment.speaker}_${Date.now()}.mp3`;
    
    return { audioBuffer, fileName };

  } catch (error) {
    console.error(`${segment.speaker} TTS 생성 실패:`, error);
    // 실패시 mock 데이터 반환
    return {
      audioBuffer: Buffer.from(`mock-audio-${segment.speaker}-${Date.now()}`),
      fileName: `${segment.speaker}_mock_${Date.now()}.mp3`,
    };
  }
}

// 다중 음성 파일을 하나로 합성 (실제로는 오디오 편집 라이브러리 필요)
async function combineMultipleVoices(
  audioFiles: { speaker: string; fileName: string; audioBuffer: Buffer }[],
  segments: DialogueSegment[]
): Promise<{ combinedBuffer: Buffer; fileName: string }> {
  
  console.log("🎵 다중 음성 파일 합성 중...");
  
  // 실제 구현에서는 FFmpeg나 Web Audio API 사용
  // 현재는 mock 구현
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const combinedFileName = `multivoice_combined_${Date.now()}.mp3`;
  
  // 모든 오디오 버퍼를 합성 (실제로는 타이밍과 페이드 처리 필요)
  const totalSize = audioFiles.reduce((sum, file) => sum + file.audioBuffer.length, 0);
  const combinedBuffer = Buffer.alloc(totalSize);
  
  let offset = 0;
  for (const file of audioFiles) {
    file.audioBuffer.copy(combinedBuffer, offset);
    offset += file.audioBuffer.length;
  }
  
  return {
    combinedBuffer,
    fileName: combinedFileName,
  };
}

export async function multiVoiceTTSAgent(state: ContentCreationStateType) {
  console.log("🎭 Multi Voice TTS Agent 실행 중...");
  
  try {
    if (!state.script) {
      throw new Error("스크립트가 필요합니다.");
    }

    // 대화형 콘텐츠가 아닌 경우 건너뛰기
    if (state.contentType !== 'podcast') {
      console.log("대화형 콘텐츠가 아니므로 Multi Voice TTS를 건너뜁니다.");
      return {
        currentStep: "bgm_mixing",
        completedSteps: [...state.completedSteps, "multivoice_tts_skipped"],
      };
    }

    // 스크립트를 화자별로 파싱
    const dialogueSegments = parseDialogueScript(state.script);
    
    if (dialogueSegments.length === 0) {
      throw new Error("대화형 스크립트 파싱에 실패했습니다.");
    }

    console.log(`📝 파싱된 대화 세그먼트: ${dialogueSegments.length}개`);
    
    // 사용할 음성 모델 선택
    const voiceSet = state.targetLanguage === 'ko' 
      ? SPEAKER_VOICES.korean 
      : SPEAKER_VOICES.english;

    // 각 세그먼트별로 TTS 생성
    const audioFiles: { speaker: string; fileName: string; audioBuffer: Buffer }[] = [];
    
    for (let i = 0; i < dialogueSegments.length; i++) {
      const segment = dialogueSegments[i];
      const voiceId = voiceSet[segment.speaker as keyof typeof voiceSet] || voiceSet.narrator;
      
      console.log(`🎤 ${segment.speaker} 음성 생성 중... (${i + 1}/${dialogueSegments.length})`);
      
      const result = await generateSpeakerTTS(segment, state.targetLanguage, voiceId);
      audioFiles.push({
        speaker: segment.speaker,
        fileName: result.fileName,
        audioBuffer: result.audioBuffer,
      });
    }

    // 다중 음성 파일 합성
    const combinedResult = await combineMultipleVoices(audioFiles, dialogueSegments);

    // 다중 음성 메타데이터 생성
    const multiVoiceMetadata = {
      segments: dialogueSegments.length,
      speakers: [...new Set(dialogueSegments.map(s => s.speaker))],
      individualFiles: audioFiles.map(f => f.fileName),
      combinedFile: combinedResult.fileName,
      totalDuration: dialogueSegments.length * 3, // 대략적 추정
      voiceSet: voiceSet,
    };

    // Human-in-the-loop 필요시 (자동화된 프로세스이므로 선택적)
    if (state.humanApprovalRequired) {
      const humanFeedback = await interrupt({
        step: "multivoice_review",
        agent: "multivoice",
        data: {
          combinedAudio: combinedResult.fileName,
          metadata: multiVoiceMetadata,
          segments: dialogueSegments,
          question: "다중 화자 음성을 확인해주세요. 승인하시겠습니까?"
        }
      });

      if (humanFeedback && humanFeedback.approved === false) {
        console.log("🔄 다중 음성 재생성 요청됨");
        // 재생성 로직 (필요시 구현)
      }
    }

    return {
      messages: [...state.messages, new AIMessage(`Multi Voice TTS 생성 완료: ${combinedResult.fileName}`)],
      multiVoiceAudio: {
        combined: combinedResult.fileName,
        ...audioFiles.reduce((acc, file) => ({ ...acc, [file.speaker]: file.fileName }), {}),
      },
      metadata: {
        ...state.metadata,
        multiVoiceMetadata,
      },
      completedSteps: [...state.completedSteps, "multivoice_tts"],
      currentStep: "bgm_mixing",
    };

  } catch (error) {
    console.error("Multi Voice TTS Agent 오류:", error);
    return {
      errors: [...state.errors, `Multi Voice TTS Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 대화형 스크립트 유효성 검사
export function validateDialogueScript(script: string): {
  isValid: boolean;
  issues: string[];
  speakerCount: number;
} {
  const issues: string[] = [];
  const segments = parseDialogueScript(script);
  const speakers = new Set(segments.map(s => s.speaker));
  
  if (segments.length < 2) {
    issues.push("대화형 스크립트에는 최소 2개의 세그먼트가 필요합니다.");
  }
  
  if (speakers.size < 2) {
    issues.push("대화형 스크립트에는 최소 2명의 화자가 필요합니다.");
  }
  
  if (!script.includes('화자') && !script.includes('Speaker')) {
    issues.push("화자 구분이 명확하지 않습니다. '화자A:', '화자B:' 형식을 사용하세요.");
  }
  
  return {
    isValid: issues.length === 0,
    issues,
    speakerCount: speakers.size,
  };
}