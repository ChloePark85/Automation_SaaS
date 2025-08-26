import { AIMessage } from "@langchain/core/messages";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

// 지원 플랫폼 및 API 설정
const SUPPORTED_PLATFORMS = {
  youtube: {
    name: "YouTube",
    api: "YouTube Data API v3",
    uploadEndpoint: "https://www.googleapis.com/upload/youtube/v3/videos",
    authRequired: true,
    maxFileSize: "128GB",
    supportedFormats: ["MP4", "MOV", "AVI", "WMV", "FLV", "WebM"],
  },
  tiktok: {
    name: "TikTok",
    api: "TikTok Content Posting API",
    uploadEndpoint: "https://open-api.tiktok.com/share/video/upload/",
    authRequired: true,
    maxFileSize: "4GB",
    supportedFormats: ["MP4", "WebM"],
  },
  instagram: {
    name: "Instagram",
    api: "Instagram Basic Display API",
    uploadEndpoint: "https://graph.facebook.com/v18.0/me/media",
    authRequired: true,
    maxFileSize: "4GB",
    supportedFormats: ["MP4", "MOV"],
  },
  spotify: {
    name: "Spotify",
    api: "Spotify for Podcasters",
    uploadEndpoint: "https://api.spotify.com/v1/episodes",
    authRequired: true,
    maxFileSize: "200MB",
    supportedFormats: ["MP3", "WAV"],
  },
  twitter: {
    name: "Twitter/X",
    api: "Twitter API v2",
    uploadEndpoint: "https://upload.twitter.com/1.1/media/upload.json",
    authRequired: true,
    maxFileSize: "512MB",
    supportedFormats: ["MP4", "MOV"],
  },
};

// 플랫폼별 업로드 함수
async function uploadToYouTube(
  videoFile: string,
  metadata: any,
  credentials: any
): Promise<{ success: boolean; url?: string; error?: string }> {
  console.log("📺 YouTube 업로드 중...");
  
  if (!credentials.youtube_access_token) {
    return { success: false, error: "YouTube 인증이 필요합니다." };
  }

  try {
    // 실제 구현에서는 Google API 클라이언트 사용
    // const youtube = google.youtube({ version: 'v3', auth: oAuth2Client });
    
    // Mock 업로드
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const mockVideoId = `yt_${Date.now()}`;
    const videoUrl = `https://www.youtube.com/watch?v=${mockVideoId}`;
    
    console.log(`✅ YouTube 업로드 완료: ${videoUrl}`);
    
    return {
      success: true,
      url: videoUrl,
    };
    
  } catch (error) {
    console.error("YouTube 업로드 실패:", error);
    return {
      success: false,
      error: `YouTube 업로드 실패: ${error}`,
    };
  }
}

async function uploadToTikTok(
  videoFile: string,
  metadata: any,
  credentials: any
): Promise<{ success: boolean; url?: string; error?: string }> {
  console.log("🎵 TikTok 업로드 중...");
  
  if (!credentials.tiktok_access_token) {
    return { success: false, error: "TikTok 인증이 필요합니다." };
  }

  try {
    // Mock TikTok 업로드
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const mockVideoId = `tt_${Date.now()}`;
    const videoUrl = `https://www.tiktok.com/@username/video/${mockVideoId}`;
    
    console.log(`✅ TikTok 업로드 완료: ${videoUrl}`);
    
    return {
      success: true,
      url: videoUrl,
    };
    
  } catch (error) {
    console.error("TikTok 업로드 실패:", error);
    return {
      success: false,
      error: `TikTok 업로드 실패: ${error}`,
    };
  }
}

async function uploadToInstagram(
  videoFile: string,
  metadata: any,
  credentials: any
): Promise<{ success: boolean; url?: string; error?: string }> {
  console.log("📸 Instagram 업로드 중...");
  
  if (!credentials.instagram_access_token) {
    return { success: false, error: "Instagram 인증이 필요합니다." };
  }

  try {
    // Mock Instagram 업로드
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const mockPostId = `ig_${Date.now()}`;
    const postUrl = `https://www.instagram.com/p/${mockPostId}/`;
    
    console.log(`✅ Instagram 업로드 완료: ${postUrl}`);
    
    return {
      success: true,
      url: postUrl,
    };
    
  } catch (error) {
    console.error("Instagram 업로드 실패:", error);
    return {
      success: false,
      error: `Instagram 업로드 실패: ${error}`,
    };
  }
}

async function uploadToSpotify(
  audioFile: string,
  metadata: any,
  credentials: any
): Promise<{ success: boolean; url?: string; error?: string }> {
  console.log("🎧 Spotify 업로드 중...");
  
  if (!credentials.spotify_access_token) {
    return { success: false, error: "Spotify 인증이 필요합니다." };
  }

  try {
    // Mock Spotify 업로드
    await new Promise(resolve => setTimeout(resolve, 3500));
    
    const mockEpisodeId = `sp_${Date.now()}`;
    const episodeUrl = `https://open.spotify.com/episode/${mockEpisodeId}`;
    
    console.log(`✅ Spotify 업로드 완료: ${episodeUrl}`);
    
    return {
      success: true,
      url: episodeUrl,
    };
    
  } catch (error) {
    console.error("Spotify 업로드 실패:", error);
    return {
      success: false,
      error: `Spotify 업로드 실패: ${error}`,
    };
  }
}

// 업로드 스케줄링
interface ScheduleConfig {
  platform: string;
  scheduledTime: string;
  timezone: string;
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    interval: number;
  };
}

function scheduleUpload(
  config: ScheduleConfig,
  uploadFunction: () => Promise<any>
): {
  scheduled: boolean;
  scheduledTime: string;
  jobId: string;
} {
  console.log(`⏰ ${config.platform} 업로드 스케줄링: ${config.scheduledTime}`);
  
  // 실제 구현에서는 node-cron이나 bull queue 사용
  const jobId = `schedule_${config.platform}_${Date.now()}`;
  
  // Mock 스케줄링
  return {
    scheduled: true,
    scheduledTime: config.scheduledTime,
    jobId,
  };
}

// 업로드 진행률 추적
interface UploadProgress {
  platform: string;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';
  progress: number; // 0-100
  estimatedTime?: number;
  errorMessage?: string;
}

function trackUploadProgress(platform: string): UploadProgress {
  // Mock 진행률 (실제로는 플랫폼 API의 진행률 콜백 사용)
  const progress = Math.floor(Math.random() * 100);
  const statuses: UploadProgress['status'][] = ['uploading', 'processing'];
  const status = progress === 100 ? 'completed' : statuses[Math.floor(Math.random() * statuses.length)];
  
  return {
    platform,
    status,
    progress,
    estimatedTime: progress < 100 ? Math.floor((100 - progress) / 10) : undefined,
  };
}

export async function distributionAgent(state: ContentCreationStateType) {
  console.log("🚀 Distribution Agent 실행 중...");
  
  try {
    // 필수 파일 확인
    const videoFile = state.finalMixedAudio || state.audioFiles[0];
    const thumbnailFile = state.selectedThumbnail;
    const metadata = state.metadata?.platformMetadata;
    
    if (!videoFile || !metadata) {
      throw new Error("배포에 필요한 파일이나 메타데이터가 없습니다.");
    }

    // Human-in-the-loop: 배포 플랫폼 및 설정 선택
    const distributionConfig = await interrupt({
      step: "distribution_config",
      agent: "distribution",
      data: {
        availablePlatforms: Object.keys(SUPPORTED_PLATFORMS),
        contentFiles: {
          video: videoFile,
          thumbnail: thumbnailFile,
          audio: state.audioFiles,
        },
        metadata,
        question: "어떤 플랫폼에 배포하시겠습니까? 스케줄링 옵션도 설정해주세요."
      }
    });

    const selectedPlatforms = distributionConfig?.platforms || ['youtube'];
    const scheduleConfig = distributionConfig?.schedule || {};
    const credentials = distributionConfig?.credentials || {};

    console.log(`📢 선택된 플랫폼: ${selectedPlatforms.join(', ')}`);

    const uploadResults: Record<string, any> = {};
    const uploadProgress: Record<string, UploadProgress> = {};

    // 플랫폼별 업로드 실행
    for (const platform of selectedPlatforms) {
      console.log(`🚀 ${platform} 업로드 시작...`);
      
      uploadProgress[platform] = { 
        platform, 
        status: 'pending', 
        progress: 0 
      };

      try {
        let uploadResult;
        
        switch (platform) {
          case 'youtube':
            uploadProgress[platform].status = 'uploading';
            uploadResult = await uploadToYouTube(
              videoFile, 
              metadata.titles?.youtube ? {
                title: metadata.titles.youtube[0],
                description: metadata.descriptions?.youtube,
                tags: metadata.keywords?.primary,
                categoryId: metadata.categories?.youtube,
                thumbnail: thumbnailFile,
              } : {},
              credentials
            );
            break;
            
          case 'tiktok':
            uploadProgress[platform].status = 'uploading';
            uploadResult = await uploadToTikTok(
              videoFile,
              metadata.titles?.tiktok ? {
                text: metadata.titles.tiktok[0],
                hashtags: metadata.hashtags?.tiktok,
              } : {},
              credentials
            );
            break;
            
          case 'instagram':
            uploadProgress[platform].status = 'uploading';
            uploadResult = await uploadToInstagram(
              videoFile,
              metadata.descriptions?.instagram ? {
                caption: metadata.descriptions.instagram,
                hashtags: metadata.hashtags?.instagram,
              } : {},
              credentials
            );
            break;
            
          case 'spotify':
            uploadProgress[platform].status = 'uploading';
            uploadResult = await uploadToSpotify(
              videoFile,
              metadata.titles?.spotify ? {
                name: metadata.titles.spotify[0],
                description: metadata.descriptions?.spotify,
              } : {},
              credentials
            );
            break;
            
          default:
            uploadResult = { 
              success: false, 
              error: `지원하지 않는 플랫폼: ${platform}` 
            };
        }

        uploadResults[platform] = uploadResult;
        uploadProgress[platform] = {
          platform,
          status: uploadResult.success ? 'completed' : 'failed',
          progress: uploadResult.success ? 100 : 0,
          errorMessage: uploadResult.error,
        };

        // 스케줄링이 설정된 경우
        if (scheduleConfig[platform]) {
          const scheduleResult = scheduleUpload(
            scheduleConfig[platform],
            () => Promise.resolve(uploadResult)
          );
          uploadResults[platform].scheduled = scheduleResult;
        }

      } catch (error) {
        console.error(`${platform} 업로드 오류:`, error);
        uploadResults[platform] = {
          success: false,
          error: `업로드 실패: ${error}`,
        };
        uploadProgress[platform].status = 'failed';
        uploadProgress[platform].errorMessage = String(error);
      }
    }

    // 업로드 결과 요약
    const successfulUploads = Object.values(uploadResults).filter((r: any) => r.success).length;
    const totalUploads = selectedPlatforms.length;
    const successRate = (successfulUploads / totalUploads) * 100;

    console.log(`📊 업로드 완료: ${successfulUploads}/${totalUploads} (${successRate.toFixed(1)}%)`);

    // Human-in-the-loop: 업로드 결과 확인
    await interrupt({
      step: "distribution_results",
      agent: "distribution",
      data: {
        uploadResults,
        uploadProgress,
        successRate,
        successfulPlatforms: Object.entries(uploadResults)
          .filter(([_, result]: [string, any]) => result.success)
          .map(([platform]) => platform),
        failedPlatforms: Object.entries(uploadResults)
          .filter(([_, result]: [string, any]) => !result.success)
          .map(([platform]) => platform),
        question: "배포 결과를 확인해주세요. 실패한 플랫폼에 재업로드를 시도하시겠습니까?"
      }
    });

    return {
      messages: [...state.messages, new AIMessage(`배포 완료: ${successfulUploads}/${totalUploads} 플랫폼 성공`)],
      distributionStatus: uploadResults,
      metadata: {
        ...state.metadata,
        distributionMetadata: {
          uploadResults,
          uploadProgress,
          successRate,
          distributedAt: new Date().toISOString(),
          platforms: selectedPlatforms,
        },
      },
      completedSteps: [...state.completedSteps, "distribution"],
      currentStep: "completed",
    };

  } catch (error) {
    console.error("Distribution Agent 오류:", error);
    return {
      errors: [...state.errors, `Distribution Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 배포 상태 실시간 모니터링
export function monitorDistributionStatus(
  projectId: string,
  platforms: string[]
): Promise<Record<string, UploadProgress>> {
  return new Promise((resolve) => {
    // Mock 실시간 상태 업데이트
    const progress: Record<string, UploadProgress> = {};
    
    platforms.forEach(platform => {
      progress[platform] = trackUploadProgress(platform);
    });
    
    setTimeout(() => resolve(progress), 1000);
  });
}

// 배포 분석 및 성과 추적
export async function analyzeDistributionPerformance(
  distributionResults: Record<string, any>,
  timeRange: string = '24h'
): Promise<{
  totalViews: number;
  totalEngagement: number;
  platformPerformance: Record<string, any>;
  recommendations: string[];
}> {
  console.log("📈 배포 성과 분석 중...");
  
  // Mock 분석 데이터
  const platformPerformance: Record<string, any> = {};
  
  for (const [platform, result] of Object.entries(distributionResults)) {
    if (result.success) {
      platformPerformance[platform] = {
        views: Math.floor(Math.random() * 10000),
        likes: Math.floor(Math.random() * 1000),
        shares: Math.floor(Math.random() * 100),
        comments: Math.floor(Math.random() * 50),
        reach: Math.floor(Math.random() * 50000),
        ctr: (Math.random() * 5 + 2).toFixed(2) + '%',
      };
    }
  }
  
  const totalViews = Object.values(platformPerformance)
    .reduce((sum: number, perf: any) => sum + (perf.views || 0), 0);
    
  const totalEngagement = Object.values(platformPerformance)
    .reduce((sum: number, perf: any) => sum + (perf.likes || 0) + (perf.shares || 0) + (perf.comments || 0), 0);

  const recommendations = [
    "YouTube 성과가 가장 좋습니다. 비슷한 콘텐츠를 더 제작해보세요.",
    "TikTok 해시태그를 더 트렌디하게 개선해보세요.",
    "Instagram 게시 시간을 오후 7-9시로 조정해보세요.",
  ];

  return {
    totalViews,
    totalEngagement,
    platformPerformance,
    recommendations,
  };
}

// 자동 재업로드 시스템
export async function retryFailedUploads(
  failedUploads: Record<string, any>,
  maxRetries: number = 3
): Promise<Record<string, any>> {
  const retryResults: Record<string, any> = {};
  
  for (const [platform, failedUpload] of Object.entries(failedUploads)) {
    console.log(`🔄 ${platform} 재업로드 시도 중...`);
    
    let retryCount = 0;
    let success = false;
    
    while (retryCount < maxRetries && !success) {
      retryCount++;
      
      // 재업로드 로직 (플랫폼별 함수 재호출)
      // Mock 재시도
      await new Promise(resolve => setTimeout(resolve, 1000));
      success = Math.random() > 0.5; // 50% 성공률
      
      if (success) {
        retryResults[platform] = {
          success: true,
          retryCount,
          url: `https://mock-${platform}.com/retry-${Date.now()}`,
        };
        console.log(`✅ ${platform} 재업로드 성공 (${retryCount}번째 시도)`);
      } else {
        console.log(`❌ ${platform} 재업로드 실패 (${retryCount}번째 시도)`);
      }
    }
    
    if (!success) {
      retryResults[platform] = {
        success: false,
        retryCount,
        error: `${maxRetries}번 재시도 후에도 실패`,
      };
    }
  }
  
  return retryResults;
}