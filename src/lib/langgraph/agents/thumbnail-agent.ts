import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ContentCreationStateType } from "../types";
import { interrupt } from "@langchain/langgraph";

const llm = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0.8, // 창의적 프롬프트 생성을 위해 높은 온도
});

// 썸네일 스타일 템플릿
const THUMBNAIL_STYLES = {
  youtube_short: {
    aspectRatio: "9:16",
    style: "bold text, vibrant colors, mobile-optimized",
    textElements: ["large title", "subtitle", "call-to-action"],
  },
  youtube_video: {
    aspectRatio: "16:9", 
    style: "eye-catching, high contrast, desktop optimized",
    textElements: ["compelling title", "preview image", "branding"],
  },
  podcast: {
    aspectRatio: "1:1",
    style: "professional, audio-focused, brand consistent",
    textElements: ["episode title", "speaker names", "episode number"],
  },
  social_media: {
    aspectRatio: "1:1",
    style: "social-friendly, engaging, shareable",
    textElements: ["hook text", "preview", "call-to-action"],
  },
};

// AI 기반 썸네일 프롬프트 생성
async function generateThumbnailPrompts(
  userInput: string,
  script: string,
  contentType: string
): Promise<string[]> {
  
  const style = THUMBNAIL_STYLES[contentType as keyof typeof THUMBNAIL_STYLES] || 
               THUMBNAIL_STYLES.youtube_video;

  const prompt = `다음 콘텐츠를 위한 매력적인 썸네일 이미지 생성 프롬프트 3개를 작성해주세요:

주제: ${userInput}
콘텐츠 타입: ${contentType}
스크립트 요약: ${script.substring(0, 200)}...

썸네일 요구사항:
- 종횡비: ${style.aspectRatio}
- 스타일: ${style.style}
- 포함 요소: ${style.textElements.join(', ')}

각각 다른 스타일로 3개의 DALL-E/Midjourney 프롬프트를 영어로 작성해주세요.
프롬프트만 번호와 함께 반환해주세요.`;

  const response = await llm.invoke([new HumanMessage(prompt)]);
  const promptsText = response.content as string;
  
  return promptsText
    .split('\n')
    .filter(line => line.match(/^\d+\./))
    .map(line => line.replace(/^\d+\.\s*/, '').trim())
    .slice(0, 3);
}

// DALL-E API를 사용한 이미지 생성
async function generateWithDALLE(prompt: string): Promise<{
  imageUrl: string;
  fileName: string;
  revisedPrompt?: string;
}> {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  
  if (!OPENAI_API_KEY) {
    console.log("OpenAI API 키가 없어 Mock 이미지를 생성합니다.");
    return generateMockImage(prompt);
  }

  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: prompt,
        n: 1,
        size: "1024x1024",
        quality: "hd",
        style: "vivid",
      }),
    });

    if (!response.ok) {
      throw new Error(`DALL-E API 오류: ${response.status}`);
    }

    const data = await response.json();
    const imageUrl = data.data[0].url;
    const revisedPrompt = data.data[0].revised_prompt;
    const fileName = `dalle_thumbnail_${Date.now()}.jpg`;
    
    console.log(`🎨 DALL-E 이미지 생성 완료: ${fileName}`);
    
    return {
      imageUrl,
      fileName,
      revisedPrompt,
    };

  } catch (error) {
    console.error("DALL-E 이미지 생성 실패:", error);
    return generateMockImage(prompt);
  }
}

// Mock 이미지 생성 (API 없을 때)
async function generateMockImage(prompt: string): Promise<{
  imageUrl: string;
  fileName: string;
}> {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    imageUrl: `https://via.placeholder.com/1024x1024/4F46E5/FFFFFF?text=${encodeURIComponent(prompt.substring(0, 20))}`,
    fileName: `mock_thumbnail_${Date.now()}.jpg`,
  };
}

// 썸네일 여러 개 생성
async function generateThumbnails(prompts: string[]): Promise<Array<{
  imageUrl: string;
  fileName: string;
  prompt: string;
  revisedPrompt?: string;
}>> {
  console.log("🎨 썸네일 이미지 생성 중...");
  
  const thumbnails = [];
  
  for (let i = 0; i < prompts.length; i++) {
    const prompt = prompts[i];
    console.log(`🎨 썸네일 ${i + 1}/${prompts.length} 생성 중...`);
    
    const result = await generateWithDALLE(prompt);
    thumbnails.push({
      ...result,
      prompt,
    });
  }
  
  console.log(`🎨 썸네일 생성 완료: ${thumbnails.length}개`);
  return thumbnails;
}

// 썸네일 품질 분석
function analyzeThumbnailQuality(
  thumbnail: any,
  userInput: string,
  contentType: string
): {
  score: number;
  strengths: string[];
  improvements: string[];
} {
  const strengths: string[] = [];
  const improvements: string[] = [];
  let score = 75; // 기본 점수

  // 프롬프트 관련성 분석 (간단한 키워드 매칭)
  const inputKeywords = userInput.toLowerCase().split(' ');
  const promptKeywords = thumbnail.prompt.toLowerCase();
  
  const relevanceScore = inputKeywords.filter(keyword => 
    promptKeywords.includes(keyword)
  ).length / inputKeywords.length;
  
  if (relevanceScore > 0.7) {
    strengths.push("주제와 높은 관련성");
    score += 15;
  } else if (relevanceScore < 0.3) {
    improvements.push("주제 관련성 향상 필요");
    score -= 10;
  }

  // 콘텐츠 타입 적합성
  if (contentType === 'short_form' && thumbnail.prompt.includes('mobile')) {
    strengths.push("숏폼 콘텐츠에 적합");
    score += 10;
  }
  
  if (contentType === 'podcast' && thumbnail.prompt.includes('professional')) {
    strengths.push("팟캐스트에 적합한 전문성");
    score += 10;
  }

  // 시각적 매력도 (프롬프트 기반 추정)
  if (thumbnail.prompt.includes('vibrant') || thumbnail.prompt.includes('bold')) {
    strengths.push("시각적으로 매력적");
    score += 5;
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    strengths,
    improvements,
  };
}

export async function thumbnailAgent(state: ContentCreationStateType) {
  console.log("🖼️ Thumbnail Agent 실행 중...");
  
  try {
    if (!state.script) {
      throw new Error("스크립트가 필요합니다.");
    }

    // AI 기반 썸네일 프롬프트 생성
    const thumbnailPrompts = await generateThumbnailPrompts(
      state.userInput,
      state.script,
      state.contentType
    );

    console.log("🎨 생성된 썸네일 프롬프트:", thumbnailPrompts);

    // 여러 썸네일 옵션 생성
    const thumbnailOptions = await generateThumbnails(thumbnailPrompts);
    
    // 각 썸네일 품질 분석
    const analyzedThumbnails = thumbnailOptions.map(thumbnail => ({
      ...thumbnail,
      analysis: analyzeThumbnailQuality(thumbnail, state.userInput, state.contentType),
    }));

    // 품질 순으로 정렬
    analyzedThumbnails.sort((a, b) => b.analysis.score - a.analysis.score);

    // Human-in-the-loop: 썸네일 선택
    const humanChoice = await interrupt({
      step: "thumbnail_selection",
      agent: "thumbnail",
      data: {
        thumbnailOptions: analyzedThumbnails,
        contentType: state.contentType,
        originalPrompt: state.userInput,
        question: "생성된 썸네일 중에서 선택해주세요."
      }
    });

    const selectedThumbnail = humanChoice?.selectedThumbnail || analyzedThumbnails[0];
    let finalThumbnail = selectedThumbnail;

    // 커스텀 수정 요청 처리
    if (humanChoice?.customRequest) {
      console.log("🔄 커스텀 썸네일 생성 요청됨");
      
      const customPrompt = `${selectedThumbnail.prompt}. 
      Additional requirements: ${humanChoice.customRequest}`;
      
      const customResult = await generateWithDALLE(customPrompt);
      finalThumbnail = {
        ...customResult,
        prompt: customPrompt,
        analysis: analyzeThumbnailQuality(
          { ...customResult, prompt: customPrompt },
          state.userInput,
          state.contentType
        ),
      };
    }

    // 썸네일 메타데이터 생성
    const thumbnailMetadata = {
      selectedThumbnail: finalThumbnail,
      allOptions: analyzedThumbnails,
      originalPrompts: thumbnailPrompts,
      contentType: state.contentType,
      qualityScore: finalThumbnail.analysis.score,
      generationMethod: "DALL-E-3",
    };

    return {
      messages: [...state.messages, new AIMessage(`썸네일 생성 완료: ${finalThumbnail.fileName}`)],
      thumbnails: [finalThumbnail.fileName, ...analyzedThumbnails.slice(1).map(t => t.fileName)],
      selectedThumbnail: finalThumbnail.fileName,
      metadata: {
        ...state.metadata,
        thumbnailMetadata,
      },
      completedSteps: [...state.completedSteps, "thumbnail"],
      currentStep: "metadata_generation",
    };

  } catch (error) {
    console.error("Thumbnail Agent 오류:", error);
    return {
      errors: [...state.errors, `Thumbnail Agent 오류: ${error}`],
      currentStep: "error",
    };
  }
}

// 브랜드 일관성을 위한 템플릿 썸네일 생성
export async function generateBrandedThumbnail(
  basePrompt: string,
  brandGuidelines: {
    colors: string[];
    fonts: string[];
    style: string;
    logo?: string;
  }
): Promise<string> {
  const brandedPrompt = `${basePrompt}. 
  Brand colors: ${brandGuidelines.colors.join(', ')}. 
  Style: ${brandGuidelines.style}. 
  Professional branding, consistent visual identity.`;
  
  const result = await generateWithDALLE(brandedPrompt);
  return result.imageUrl;
}

// A/B 테스트용 썸네일 배리에이션 생성
export async function generateThumbnailVariations(
  basePrompt: string,
  variationTypes: string[] = ["color", "composition", "style"]
): Promise<string[]> {
  const variations = [];
  
  for (const type of variationTypes) {
    let modifiedPrompt = basePrompt;
    
    switch (type) {
      case "color":
        modifiedPrompt += ". Different color scheme, high contrast";
        break;
      case "composition":
        modifiedPrompt += ". Alternative composition, different layout";
        break;  
      case "style":
        modifiedPrompt += ". Different artistic style, alternative approach";
        break;
    }
    
    const result = await generateWithDALLE(modifiedPrompt);
    variations.push(result.imageUrl);
  }
  
  return variations;
}