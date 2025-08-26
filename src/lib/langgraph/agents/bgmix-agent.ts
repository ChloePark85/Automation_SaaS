import { AIMessage } from "@langchain/core/messages";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

// 콘텐츠 타입별 추천 배경음악 카테고리
const BGM_CATEGORIES = {
  short_form: {
    upbeat: ["Electronic", "Pop", "Energetic"],
    calm: ["Ambient", "Soft Piano", "Chill"],
    dramatic: ["Orchestral", "Epic", "Suspense"],
    corporate: ["Business", "Professional", "Motivational"],
  },
  podcast: {
    intro: ["Podcast Intro", "Brand Jingle", "Upbeat Short"],
    background: ["Ambient", "Soft Electronic", "Minimal"],
    transition: ["Transition Sound", "Bridge Music"],
  },
  audiobook: {
    background: ["Reading Music", "Soft Ambient", "Focus"],
    chapter: ["Chapter Intro", "Educational"],
  },
};

// 무료 배경음악 라이브러리 (실제로는 외부 API 연동)
const FREE_BGM_LIBRARY = [
  {
    id: "bg001",
    name: "Uplifting Corporate",
    category: "corporate",
    duration: 120,
    mood: "upbeat",
    genre: "corporate",
    url: "https://example.com/bgm/uplifting-corporate.mp3",
  },
  {
    id: "bg002", 
    name: "Soft Piano Ambient",
    category: "ambient",
    duration: 180,
    mood: "calm",
    genre: "piano",
    url: "https://example.com/bgm/soft-piano.mp3",
  },
  {
    id: "bg003",
    name: "Electronic Energy",
    category: "electronic",
    duration: 90,
    mood: "energetic",
    genre: "electronic",
    url: "https://example.com/bgm/electronic-energy.mp3",
  },
  {
    id: "bg004",
    name: "Podcast Intro Theme",
    category: "intro",
    duration: 15,
    mood: "professional",
    genre: "jingle",
    url: "https://example.com/bgm/podcast-intro.mp3",
  },
];

interface BGMRecommendation {
  track: typeof FREE_BGM_LIBRARY[0];
  score: number;
  reason: string;
}

// AI 기반 배경음악 추천
async function recommendBGM(
  contentType: string,
  script: string,
  audioDuration: number
): Promise<BGMRecommendation[]> {
  
  console.log("🎵 AI 배경음악 추천 분석 중...");
  
  // 스크립트 감정 분석 (간단한 키워드 기반)
  const moodKeywords = {
    energetic: ["에너지", "활기", "역동", "빠른", "신나는", "exciting", "energy", "dynamic"],
    calm: ["차분", "평온", "안정", "편안", "relaxing", "calm", "peaceful", "soft"],
    dramatic: ["극적", "감동", "웅장", "긴장", "dramatic", "epic", "intense", "powerful"],
    professional: ["비즈니스", "전문", "기업", "공식", "business", "professional", "corporate"],
  };

  let detectedMood = "calm"; // 기본값
  let maxScore = 0;

  for (const [mood, keywords] of Object.entries(moodKeywords)) {
    const score = keywords.reduce((count, keyword) => {
      return count + (script.toLowerCase().includes(keyword) ? 1 : 0);
    }, 0);
    
    if (score > maxScore) {
      maxScore = score;
      detectedMood = mood;
    }
  }

  // 콘텐츠 타입과 감정에 맞는 음악 필터링
  const recommendations = FREE_BGM_LIBRARY
    .map(track => {
      let score = 0;
      let reason = "";

      // 콘텐츠 타입 매칭
      if (contentType === track.category) {
        score += 30;
        reason += "콘텐츠 타입 일치, ";
      }

      // 감정 매칭
      if (track.mood === detectedMood) {
        score += 25;
        reason += `감정 톤 일치(${detectedMood}), `;
      }

      // 길이 매칭 (±30초 범위)
      const durationDiff = Math.abs(track.duration - audioDuration);
      if (durationDiff <= 30) {
        score += 20;
        reason += "길이 적합, ";
      } else if (durationDiff <= 60) {
        score += 10;
        reason += "길이 유사, ";
      }

      // 인기도/품질 점수 (랜덤으로 시뮬레이션)
      const qualityScore = Math.random() * 15 + 5;
      score += qualityScore;
      reason += `품질점수 ${qualityScore.toFixed(1)}`;

      return {
        track,
        score,
        reason: reason.replace(/, $/, ""),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3); // 상위 3개 추천

  return recommendations;
}

// 오디오 믹싱 (실제로는 FFmpeg나 Web Audio API 사용)
async function mixAudioWithBGM(
  mainAudio: { fileName: string; buffer: Buffer },
  bgmTrack: typeof FREE_BGM_LIBRARY[0],
  mixingOptions: {
    bgmVolume: number; // 0-1
    fadeIn: number; // seconds
    fadeOut: number; // seconds
    loop: boolean;
  }
): Promise<{ fileName: string; buffer: Buffer }> {
  
  console.log("🎵 오디오 믹싱 진행 중...");
  
  // Mock 믹싱 프로세스 (실제로는 FFmpeg 명령어 실행)
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  const mixedFileName = `mixed_${Date.now()}.mp3`;
  
  // 실제 구현에서는 다음과 같은 FFmpeg 명령어 사용:
  // ffmpeg -i main_audio.mp3 -i bgm.mp3 -filter_complex 
  // "[1:a]volume=0.3,aloop=loop=-1:size=2e+09[bg];[0:a][bg]amix=inputs=2:duration=first" 
  // output.mp3
  
  // Mock 데이터 생성
  const mixedBuffer = Buffer.concat([
    mainAudio.buffer,
    Buffer.from(`-BGM-${bgmTrack.name}-mixed`),
  ]);
  
  console.log(`🎵 믹싱 완료: ${mixedFileName}`);
  
  return {
    fileName: mixedFileName,
    buffer: mixedBuffer,
  };
}

export async function bgmixAgent(state: ContentCreationStateType) {
  console.log("🎵 Bgmix Agent 실행 중...");
  
  try {
    // 메인 오디오 파일 확인
    const mainAudioFile = state.audioFiles[state.audioFiles.length - 1] || 
                         state.multiVoiceAudio?.combined;
    
    if (!mainAudioFile) {
      throw new Error("믹싱할 메인 오디오 파일이 없습니다.");
    }

    // 예상 오디오 길이 계산
    const estimatedDuration = state.metadata?.estimatedDuration || 
                             Math.ceil(state.script.length / 10); // 대략적 추정

    // AI 기반 배경음악 추천
    const bgmRecommendations = await recommendBGM(
      state.contentType, 
      state.script, 
      estimatedDuration
    );

    console.log(`🎵 추천된 배경음악: ${bgmRecommendations.length}개`);

    // Human-in-the-loop: 배경음악 선택
    const humanFeedback = await interrupt({
      step: "bgm_selection",
      agent: "bgmix",
      data: {
        recommendations: bgmRecommendations,
        mainAudio: mainAudioFile,
        estimatedDuration,
        question: "추천된 배경음악 중에서 선택하거나 옵션을 설정해주세요."
      }
    });

    // 선택된 배경음악과 믹싱 옵션
    const selectedBGM = humanFeedback?.selectedBGM || bgmRecommendations[0].track;
    const mixingOptions = {
      bgmVolume: humanFeedback?.bgmVolume || 0.3,
      fadeIn: humanFeedback?.fadeIn || 2,
      fadeOut: humanFeedback?.fadeOut || 2,
      loop: humanFeedback?.loop !== false, // 기본값 true
    };

    console.log(`🎵 선택된 배경음악: ${selectedBGM.name}`);

    // Mock 메인 오디오 버퍼 (실제로는 파일에서 읽기)
    const mainAudioBuffer = {
      fileName: mainAudioFile,
      buffer: Buffer.from(`main-audio-data-${Date.now()}`),
    };

    // 오디오 믹싱 실행
    const mixedResult = await mixAudioWithBGM(
      mainAudioBuffer,
      selectedBGM,
      mixingOptions
    );

    // 믹싱 품질 분석
    const mixingAnalysis = {
      selectedBGM: selectedBGM.name,
      bgmCategory: selectedBGM.category,
      mixingOptions,
      finalDuration: estimatedDuration,
      fileSize: mixedResult.buffer.length,
      qualityScore: Math.random() * 20 + 80, // 80-100 점수
    };

    // Human-in-the-loop: 최종 믹싱 결과 승인
    const finalApproval = await interrupt({
      step: "bgm_mix_review",
      agent: "bgmix", 
      data: {
        mixedAudio: mixedResult.fileName,
        analysis: mixingAnalysis,
        question: "배경음악이 믹싱된 최종 오디오를 확인해주세요. 승인하시겠습니까?"
      }
    });

    let finalMixedAudio = mixedResult;

    // 재믹싱 요청 처리
    if (finalApproval && finalApproval.approved === false) {
      console.log("🔄 배경음악 재믹싱 요청됨");
      
      const adjustedOptions = { ...mixingOptions };
      
      // 피드백에 따른 조정
      if (finalApproval.feedback?.includes('음악이 큼')) {
        adjustedOptions.bgmVolume = Math.max(0.1, adjustedOptions.bgmVolume - 0.1);
      }
      if (finalApproval.feedback?.includes('음악이 작음')) {
        adjustedOptions.bgmVolume = Math.min(0.8, adjustedOptions.bgmVolume + 0.1);
      }
      
      finalMixedAudio = await mixAudioWithBGM(
        mainAudioBuffer,
        selectedBGM,
        adjustedOptions
      );
    }

    return {
      messages: [...state.messages, new AIMessage(`배경음악 믹싱 완료: ${finalMixedAudio.fileName}`)],
      backgroundMusic: selectedBGM.name,
      finalMixedAudio: finalMixedAudio.fileName,
      metadata: {
        ...state.metadata,
        bgmixMetadata: {
          selectedBGM,
          mixingOptions,
          mixingAnalysis,
          recommendations: bgmRecommendations,
        },
      },
      completedSteps: [...state.completedSteps, "bgmix"],
      currentStep: "thumbnail_generation",
    };

  } catch (error) {
    console.error("Bgmix Agent 오류:", error);
    return {
      errors: [...state.errors, `Bgmix Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 외부 음악 라이브러리 API 연동 (예: Freesound, YouTube Audio Library)
export async function searchExternalBGM(
  query: string,
  duration: number,
  mood: string
): Promise<any[]> {
  // 실제 구현에서는 외부 API 호출
  console.log(`🔍 외부 BGM 검색: ${query}, ${duration}초, ${mood}`);
  
  // Mock 검색 결과
  return [
    {
      id: "ext001",
      name: `${query} Background Music`,
      duration: duration + Math.random() * 20 - 10,
      mood: mood,
      source: "Freesound",
      license: "CC0",
      url: `https://example.com/external/${query}.mp3`,
    }
  ];
}

// 음악 자동 루핑 최적화
export function optimizeAudioLoop(
  audioDuration: number,
  bgmDuration: number
): {
  shouldLoop: boolean;
  loopCount: number;
  crossfadePoints: number[];
} {
  const shouldLoop = audioDuration > bgmDuration;
  const loopCount = shouldLoop ? Math.ceil(audioDuration / bgmDuration) : 1;
  
  // 크로스페이드 포인트 계산 (자연스러운 루핑을 위해)
  const crossfadePoints: number[] = [];
  if (shouldLoop && loopCount > 1) {
    for (let i = 1; i < loopCount; i++) {
      crossfadePoints.push(i * bgmDuration);
    }
  }
  
  return {
    shouldLoop,
    loopCount,
    crossfadePoints,
  };
}