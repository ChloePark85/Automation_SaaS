import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ContentCreationStateType } from "../types";

const llm = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0.4, // 메타데이터 생성을 위해 균형잡힌 온도
});

// 플랫폼별 메타데이터 요구사항
const PLATFORM_REQUIREMENTS = {
  youtube: {
    title: { min: 5, max: 100, optimal: 60 },
    description: { min: 100, max: 5000, optimal: 200 },
    tags: { min: 3, max: 15, optimal: 10 },
    category: "required",
    thumbnail: "required",
  },
  tiktok: {
    title: { min: 1, max: 150, optimal: 50 },
    description: { min: 20, max: 2200, optimal: 100 },
    hashtags: { min: 3, max: 30, optimal: 15 },
    category: "optional",
  },
  instagram: {
    caption: { min: 10, max: 2200, optimal: 150 },
    hashtags: { min: 5, max: 30, optimal: 20 },
    alt_text: { max: 100 },
  },
  spotify: {
    title: { max: 200 },
    description: { max: 1000 },
    category: "required",
    tags: { max: 50 },
  },
};

// SEO 키워드 추출
async function extractSEOKeywords(
  script: string,
  userInput: string
): Promise<{
  primary: string[];
  secondary: string[];
  long_tail: string[];
}> {
  const prompt = `다음 콘텐츠에서 SEO에 효과적인 키워드를 추출해주세요:

주제: ${userInput}
스크립트: ${script.substring(0, 500)}...

추출 조건:
1. Primary Keywords (1-2단어, 핵심 주제) - 5개
2. Secondary Keywords (2-3단어, 연관 주제) - 10개  
3. Long-tail Keywords (3-5단어, 구체적 검색어) - 5개

JSON 형태로 반환해주세요.`;

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    const content = response.content as string;
    
    // JSON 파싱 시도
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    console.warn("키워드 추출 파싱 실패:", error);
  }
  
  // 실패시 기본 키워드 생성
  const words = userInput.split(' ').filter(w => w.length > 2);
  return {
    primary: words.slice(0, 3),
    secondary: words.slice(0, 5).map(w => `${w} 관련`),
    long_tail: [`${userInput} 설명`, `${userInput} 가이드`],
  };
}

// 플랫폼별 제목 생성
async function generatePlatformTitles(
  userInput: string,
  script: string,
  keywords: any,
  platforms: string[]
): Promise<Record<string, string[]>> {
  const titles: Record<string, string[]> = {};
  
  for (const platform of platforms) {
    const requirements = PLATFORM_REQUIREMENTS[platform as keyof typeof PLATFORM_REQUIREMENTS];
    if (!requirements) continue;

    const prompt = `${platform} 플랫폼에 최적화된 매력적인 제목을 3개 작성해주세요:

주제: ${userInput}
플랫폼: ${platform}
키워드: ${keywords.primary.join(', ')}
${requirements.title ? `길이: ${requirements.title.min}-${requirements.title.max}자 (최적: ${requirements.title.optimal}자)` : ''}

요구사항:
1. ${platform} 사용자들에게 어필하는 톤앤매너
2. 클릭률을 높이는 매력적인 표현
3. 주요 키워드 자연스럽게 포함
4. 플랫폼별 특성 반영

제목만 번호와 함께 반환해주세요.`;

    try {
      const response = await llm.invoke([new HumanMessage(prompt)]);
      const content = response.content as string;
      
      titles[platform] = content
        .split('\n')
        .filter(line => line.match(/^\d+\./))
        .map(line => line.replace(/^\d+\.\s*/, '').trim())
        .slice(0, 3);
        
    } catch (error) {
      console.warn(`${platform} 제목 생성 실패:`, error);
      titles[platform] = [
        `${userInput} - ${platform}용 콘텐츠`,
        `완전 정리! ${userInput}`,
        `${userInput} 알아보기`
      ];
    }
  }
  
  return titles;
}

// 플랫폼별 설명 생성
async function generatePlatformDescriptions(
  userInput: string,
  script: string,
  keywords: any,
  platforms: string[]
): Promise<Record<string, string>> {
  const descriptions: Record<string, string> = {};
  
  for (const platform of platforms) {
    const requirements = PLATFORM_REQUIREMENTS[platform as keyof typeof PLATFORM_REQUIREMENTS];
    if (!requirements) continue;

    const prompt = `${platform} 플랫폼에 최적화된 설명을 작성해주세요:

주제: ${userInput}
스크립트 요약: ${script.substring(0, 300)}...
플랫폼: ${platform}
키워드: ${keywords.primary.concat(keywords.secondary).join(', ')}

설명 요구사항:
${requirements.description ? `- 길이: ${requirements.description.min}-${requirements.description.max}자` : ''}
- ${platform} 사용자에게 적합한 톤앤매너
- 주요 키워드 자연스럽게 포함
- 액션 유도 문구 포함
- SEO 최적화된 구조

설명만 반환해주세요.`;

    try {
      const response = await llm.invoke([new HumanMessage(prompt)]);
      descriptions[platform] = response.content as string;
      
    } catch (error) {
      console.warn(`${platform} 설명 생성 실패:`, error);
      descriptions[platform] = `${userInput}에 대한 상세한 설명입니다. ${script.substring(0, 100)}...`;
    }
  }
  
  return descriptions;
}

// 해시태그 생성
async function generateHashtags(
  userInput: string,
  keywords: any,
  platforms: string[]
): Promise<Record<string, string[]>> {
  const hashtags: Record<string, string[]> = {};
  
  for (const platform of platforms) {
    if (!['tiktok', 'instagram'].includes(platform)) continue;
    
    const prompt = `${platform}용 해시태그를 생성해주세요:

주제: ${userInput}
키워드: ${keywords.primary.concat(keywords.secondary).slice(0, 10).join(', ')}

요구사항:
- ${platform} 플랫폼에 최적화
- 인기 해시태그와 니치 해시태그 혼합
- 트렌딩 해시태그 고려
- 15-20개 해시태그

#를 포함한 해시태그 목록만 반환해주세요.`;

    try {
      const response = await llm.invoke([new HumanMessage(prompt)]);
      const content = response.content as string;
      
      hashtags[platform] = content
        .split(/[\s\n]+/)
        .filter(tag => tag.startsWith('#'))
        .slice(0, 20);
        
    } catch (error) {
      console.warn(`${platform} 해시태그 생성 실패:`, error);
      hashtags[platform] = keywords.primary.map((k: string) => `#${k}`);
    }
  }
  
  return hashtags;
}

// 카테고리 자동 분류
function categorizeContent(userInput: string, script: string): {
  youtube: string;
  spotify: string;
  primary: string;
} {
  const categories = {
    youtube: [
      'Education', 'Entertainment', 'Science & Technology', 'News & Politics',
      'Howto & Style', 'Gaming', 'Music', 'Sports', 'Travel & Events', 'People & Blogs'
    ],
    spotify: [
      'Technology', 'Business', 'Education', 'Comedy', 'News', 'Health & Fitness',
      'Arts', 'Society & Culture', 'Science', 'True Crime'
    ]
  };

  const content = (userInput + ' ' + script).toLowerCase();
  
  // 간단한 키워드 기반 카테고리 매칭
  const techKeywords = ['ai', '기술', 'technology', '프로그래밍', '개발'];
  const educationKeywords = ['교육', '학습', '배우', 'education', 'learn', '가르'];
  const businessKeywords = ['비즈니스', '마케팅', '창업', 'business', 'startup'];
  
  let youtubeCategory = 'Education';
  let spotifyCategory = 'Technology';
  let primary = 'education';
  
  if (techKeywords.some(keyword => content.includes(keyword))) {
    youtubeCategory = 'Science & Technology';
    spotifyCategory = 'Technology';
    primary = 'technology';
  } else if (businessKeywords.some(keyword => content.includes(keyword))) {
    youtubeCategory = 'Howto & Style';
    spotifyCategory = 'Business';
    primary = 'business';
  } else if (educationKeywords.some(keyword => content.includes(keyword))) {
    youtubeCategory = 'Education';
    spotifyCategory = 'Education';
    primary = 'education';
  }
  
  return {
    youtube: youtubeCategory,
    spotify: spotifyCategory,
    primary,
  };
}

// 메타데이터 품질 검증
function validateMetadata(metadata: any, platform: string): {
  isValid: boolean;
  score: number;
  issues: string[];
} {
  const issues: string[] = [];
  let score = 100;
  
  const requirements = PLATFORM_REQUIREMENTS[platform as keyof typeof PLATFORM_REQUIREMENTS];
  if (!requirements) return { isValid: true, score: 100, issues: [] };
  
  // 제목 길이 검증
  if (requirements.title && metadata.titles?.[platform]?.[0]) {
    const titleLength = metadata.titles[platform][0].length;
    if (titleLength < requirements.title.min || titleLength > requirements.title.max) {
      issues.push(`제목 길이가 부적절합니다 (${titleLength}자)`);
      score -= 20;
    }
  }
  
  // 설명 길이 검증
  if (requirements.description && metadata.descriptions?.[platform]) {
    const descLength = metadata.descriptions[platform].length;
    if (descLength < requirements.description.min || descLength > requirements.description.max) {
      issues.push(`설명 길이가 부적절합니다 (${descLength}자)`);
      score -= 15;
    }
  }
  
  // 해시태그 수 검증
  if (requirements.hashtags && metadata.hashtags?.[platform]) {
    const tagCount = metadata.hashtags[platform].length;
    if (tagCount < requirements.hashtags.min || tagCount > requirements.hashtags.max) {
      issues.push(`해시태그 수가 부적절합니다 (${tagCount}개)`);
      score -= 10;
    }
  }
  
  return {
    isValid: score >= 80,
    score: Math.max(0, score),
    issues,
  };
}

export async function metadataAgent(state: ContentCreationStateType) {
  console.log("📝 Metadata Agent 실행 중...");
  
  try {
    if (!state.script || !state.userInput) {
      throw new Error("스크립트와 사용자 입력이 필요합니다.");
    }

    // 배포 대상 플랫폼 결정
    const targetPlatforms = ['youtube', 'tiktok', 'instagram', 'spotify'];
    
    console.log("🔍 SEO 키워드 추출 중...");
    const keywords = await extractSEOKeywords(state.script, state.userInput);
    
    console.log("🏷️ 콘텐츠 카테고리 분류 중...");
    const categories = categorizeContent(state.userInput, state.script);
    
    console.log("📖 플랫폼별 제목 생성 중...");
    const titles = await generatePlatformTitles(
      state.userInput, 
      state.script, 
      keywords, 
      targetPlatforms
    );
    
    console.log("📄 플랫폼별 설명 생성 중...");
    const descriptions = await generatePlatformDescriptions(
      state.userInput,
      state.script,
      keywords,
      targetPlatforms
    );
    
    console.log("🏷️ 해시태그 생성 중...");
    const hashtags = await generateHashtags(
      state.userInput,
      keywords,
      targetPlatforms
    );

    // 전체 메타데이터 구성
    const generatedMetadata = {
      keywords,
      categories,
      titles,
      descriptions,
      hashtags,
      seo: {
        primaryKeywords: keywords.primary,
        metaDescription: descriptions.youtube?.substring(0, 160) || state.userInput,
        metaTitle: titles.youtube?.[0] || state.userInput,
        canonicalUrl: '',
        ogTitle: titles.youtube?.[0] || state.userInput,
        ogDescription: descriptions.youtube?.substring(0, 200) || state.userInput,
        ogImage: state.selectedThumbnail || '',
      },
      analytics: {
        contentType: state.contentType,
        estimatedDuration: state.metadata?.estimatedDuration || 0,
        wordCount: state.script.split(' ').length,
        language: state.targetLanguage,
        createdAt: new Date().toISOString(),
      },
    };

    // 플랫폼별 메타데이터 품질 검증
    const validationResults: Record<string, any> = {};
    for (const platform of targetPlatforms) {
      validationResults[platform] = validateMetadata(generatedMetadata, platform);
    }

    const overallScore = Object.values(validationResults)
      .reduce((sum: number, result: any) => sum + result.score, 0) / targetPlatforms.length;

    console.log(`📊 메타데이터 품질 점수: ${overallScore.toFixed(1)}/100`);

    return {
      messages: [...state.messages, new AIMessage(`메타데이터 생성 완료 (품질점수: ${overallScore.toFixed(1)}/100)`)],
      metadata: {
        ...state.metadata,
        platformMetadata: generatedMetadata,
        validationResults,
        overallQualityScore: overallScore,
      },
      completedSteps: [...state.completedSteps, "metadata"],
      currentStep: "distribution",
    };

  } catch (error) {
    console.error("Metadata Agent 오류:", error);
    return {
      errors: [...state.errors, `Metadata Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 특정 플랫폼용 메타데이터만 생성
export async function generatePlatformSpecificMetadata(
  script: string,
  userInput: string,
  platform: string
): Promise<any> {
  const keywords = await extractSEOKeywords(script, userInput);
  const titles = await generatePlatformTitles(userInput, script, keywords, [platform]);
  const descriptions = await generatePlatformDescriptions(userInput, script, keywords, [platform]);
  
  return {
    titles: titles[platform],
    description: descriptions[platform],
    keywords: keywords.primary,
    category: categorizeContent(userInput, script)[platform as keyof ReturnType<typeof categorizeContent>],
  };
}