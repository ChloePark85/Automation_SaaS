import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

export const ContentCreationState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
  projectId: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  userInput: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  targetLanguage: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "ko",
  }),
  contentType: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "short_form", // short_form, podcast, audiobook
  }),
  script: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  audioFiles: Annotation<string[]>({
    reducer: (x, y) => [...(x || []), ...(y || [])],
    default: () => [],
  }),
  multiVoiceAudio: Annotation<Record<string, string>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({}),
  }),
  backgroundMusic: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  finalMixedAudio: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  translations: Annotation<Record<string, string>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({}),
  }),
  dubbedAudio: Annotation<Record<string, string>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({}),
  }),
  thumbnails: Annotation<string[]>({
    reducer: (x, y) => [...(x || []), ...(y || [])],
    default: () => [],
  }),
  selectedThumbnail: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  metadata: Annotation<Record<string, any>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({}),
  }),
  distributionStatus: Annotation<Record<string, string>>({
    reducer: (x, y) => ({ ...x, ...y }),
    default: () => ({}),
  }),
  errors: Annotation<string[]>({
    reducer: (x, y) => [...(x || []), ...(y || [])],
    default: () => [],
  }),
  humanApprovalRequired: Annotation<boolean>({
    reducer: (x, y) => y ?? x,
    default: () => false,
  }),
  currentStep: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "script_generation",
  }),
  completedSteps: Annotation<string[]>({
    reducer: (x, y) => [...new Set([...(x || []), ...(y || [])])],
    default: () => [],
  }),
});

export type ContentCreationStateType = typeof ContentCreationState.State;

// 에이전트별 설정 타입
export interface AgentConfig {
  name: string;
  description: string;
  humanApprovalRequired: boolean;
  retryable: boolean;
}

// 각 에이전트 설정
export const AGENT_CONFIGS: Record<string, AgentConfig> = {
  script: {
    name: "Script Agent",
    description: "키워드/주제 기반 텍스트 스크립트 자동 작성",
    humanApprovalRequired: true,
    retryable: true,
  },
  tts: {
    name: "TTS Engine Agent", 
    description: "텍스트 → 음성 변환 (자사 TTS / ElevenLabs)",
    humanApprovalRequired: true,
    retryable: true,
  },
  multivoice: {
    name: "Multi Voice TTS Agent",
    description: "멀티 화자 합성 (대화형 콘텐츠)",
    humanApprovalRequired: false,
    retryable: true,
  },
  bgmix: {
    name: "Bgmix Agent",
    description: "배경음악 자동 추천 및 음성 믹싱",
    humanApprovalRequired: true,
    retryable: true,
  },
  translate: {
    name: "Translate & Dubbing Agent",
    description: "번역 + 외국어 더빙",
    humanApprovalRequired: true,
    retryable: true,
  },
  thumbnail: {
    name: "Thumbnail Agent",
    description: "썸네일 이미지 자동 생성",
    humanApprovalRequired: true,
    retryable: true,
  },
  metadata: {
    name: "Metadata Agent", 
    description: "유통을 위한 메타데이터 자동 생성",
    humanApprovalRequired: false,
    retryable: true,
  },
  distribution: {
    name: "Distribution Agent",
    description: "유튜브 숏폼, TikTok 등 채널 자동 배포",
    humanApprovalRequired: true,
    retryable: false,
  },
};