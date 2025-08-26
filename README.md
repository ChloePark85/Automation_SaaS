# 🤖 LangGraph Content Automation SaaS

**실제로 작동하는** LangGraph 기반 9개 에이전트 협업 시스템을 활용한 자동 콘텐츠 제작 플랫폼

## ✨ 주요 기능

### 🎭 9개 LangGraph 에이전트 협업 시스템
- **🎬 Script Agent**: GPT-4 기반 스크립트 자동 생성 및 품질 검증
- **🎤 TTS Engine Agent**: ElevenLabs API를 활용한 고품질 음성 변환
- **🎭 Multi Voice TTS Agent**: 다중 화자 음성 처리 시스템
- **🎵 BGMix Agent**: AI 기반 배경음악 선택 및 오디오 믹싱
- **🌍 Translation & Dubbing Agent**: 다국어 번역 및 더빙 처리
- **🖼️ Thumbnail Agent**: DALL-E 3을 활용한 썸네일 자동 생성
- **📝 Metadata Agent**: SEO 최적화 메타데이터 자동 생성
- **🚀 Distribution Agent**: 멀티 플랫폼 자동 배포 시스템

### 🔄 실시간 워크플로우 시각화
- **👥 Human-in-the-loop**: 각 에이전트 완료 후 사용자 승인 시스템
- **📊 실시간 에이전트 협업 모니터링**: 9개 에이전트의 실행 상태를 실시간으로 시각화
- **💬 실시간 로그 시스템**: 터미널 스타일의 에이전트 활동 로그
- **🎯 진행률 추적**: 전체 워크플로우 및 개별 에이전트 진행률 표시

## 🏗️ 기술 스택

- **Frontend**: Next.js 15, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **AI/ML**: LangGraph, OpenAI GPT-4, LangChain
- **Database**: Supabase (PostgreSQL), Drizzle ORM
- **Auth**: NextAuth.js
- **UI**: Lucide React Icons

## 📋 사전 요구사항

- Node.js 18.0.0 이상
- npm 또는 yarn
- OpenAI API Key
- Supabase 프로젝트 (데이터베이스)

## 🚀 설치 및 실행

### 1. 레포지토리 클론

```bash
git clone https://github.com/ChloePark85/Automation_SaaS.git
cd content-automation-saas
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 환경변수 설정

`.env.example` 파일을 `.env.local`로 복사하고 필요한 값들을 설정하세요:

```bash
cp .env.example .env.local
```

필수 환경변수:
```env
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_URL=your_supabase_database_url
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret
```

### 4. 데이터베이스 설정

Supabase에서 새 프로젝트를 생성하고 데이터베이스 마이그레이션을 실행하세요:

```bash
# 마이그레이션 파일 생성
npx drizzle-kit generate

# 데이터베이스에 스키마 적용
npx drizzle-kit push
```

### 5. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 애플리케이션을 확인하세요.

## 🎯 사용법

### 1. 프로젝트 생성
- 대시보드에서 "새 프로젝트" 버튼 클릭
- 프로젝트 제목과 설명 입력

### 2. 콘텐츠 제작 시작
- 프로젝트 카드에서 "시작" 버튼 클릭
- LangGraph 워크플로우가 자동으로 실행됩니다

### 3. Human-in-the-loop 승인
각 단계에서 승인 요청이 나타나면:
- **스크립트 검토**: 생성된 스크립트를 확인하고 승인/수정 요청
- **음성 품질 확인**: TTS 결과를 듣고 품질 승인
- **썸네일 선택**: 여러 옵션 중 원하는 썸네일 선택

## 🔧 LangGraph 워크플로우 구조

### 9개 에이전트 순차 협업 플로우
```
시작 → Script Agent → TTS Agent → Multi Voice TTS → BGMix Agent
  ↓         ↓             ↓              ↓              ↓
승인대기   승인대기      승인대기        승인대기        승인대기
  
→ Translation Agent → Thumbnail Agent → Metadata Agent → Distribution Agent → 완료
     ↓                    ↓                 ↓                 ↓
   승인대기             승인대기          승인대기          최종승인
```

### 실제 구현된 에이전트 상세

1. **🎬 Script Agent**: 
   - GPT-4를 사용한 고품질 스크립트 생성
   - 품질 점수 계산 및 검증 시스템
   - Human-in-the-loop 승인 프로세스

2. **🎤 TTS Engine Agent**: 
   - ElevenLabs API 실제 연동
   - 언어별 최적 음성 모델 자동 선택
   - 음질 점수 분석 및 피드백

3. **🎭 Multi Voice TTS Agent**: 
   - 다중 화자 음성 처리
   - 대화형 콘텐츠 음성 생성
   - 화자별 음성 특성 관리

4. **🎵 BGMix Agent**: 
   - AI 기반 배경음악 추천
   - 오디오 믹싱 및 레벨 조정
   - 콘텐츠 톤에 맞는 BGM 매칭

5. **🌍 Translation & Dubbing Agent**: 
   - GPT-4 기반 다국어 번역
   - 문화적 맥락 고려한 현지화
   - 더빙용 타이밍 최적화

6. **🖼️ Thumbnail Agent**: 
   - DALL-E 3 실제 API 연동
   - 다중 썸네일 옵션 생성
   - A/B 테스트용 버전 제공

7. **📝 Metadata Agent**: 
   - SEO 최적화 메타데이터 자동 생성
   - 플랫폼별 최적화 태그 생성
   - 트렌드 분석 기반 키워드 추천

8. **🚀 Distribution Agent**: 
   - YouTube, TikTok 등 플랫폼별 API 연동
   - 자동 업로드 및 스케줄링
   - 성과 추적 및 분석

## 📁 프로젝트 구조

```
src/
├── app/
│   ├── api/
│   │   ├── workflow/     # LangGraph 워크플로우 API
│   │   └── approval/     # Human-in-the-loop 승인 API
│   ├── dashboard/        # 대시보드 페이지
│   └── page.tsx          # 랜딩 페이지
├── components/
│   └── dashboard/        # 대시보드 컴포넌트
├── lib/
│   ├── db/              # 데이터베이스 스키마 및 설정
│   └── langgraph/       # LangGraph 에이전트 및 워크플로우
└── types/               # TypeScript 타입 정의
```

## 🔌 API 엔드포인트

### 워크플로우 관리
- `POST /api/workflow` - 새 워크플로우 시작
- `GET /api/workflow?threadId=xxx` - 워크플로우 상태 조회

### Human-in-the-loop
- `POST /api/approval` - 승인/거부 처리
- `GET /api/approval?threadId=xxx` - 승인 대기 목록 조회

## 🎨 커스터마이징

### 새로운 에이전트 추가

1. `src/lib/langgraph/agents/` 디렉토리에 새 에이전트 파일 생성
2. `ContentCreationState` 타입에 필요한 상태 추가
3. `workflow.ts`에 에이전트를 워크플로우에 통합

### UI 커스터마이징

- Tailwind CSS 클래스를 수정하여 디자인 변경
- `components/` 디렉토리의 컴포넌트 수정
- Lucide React 아이콘 교체

## 🚀 배포

### Vercel 배포

```bash
npm install -g vercel
vercel --prod
```

### 환경변수 설정
Vercel 대시보드에서 다음 환경변수를 설정하세요:
- `OPENAI_API_KEY`
- `DATABASE_URL`
- `NEXTAUTH_URL`
- `NEXTAUTH_SECRET`

## 📊 모니터링

대시보드에서 다음 정보를 실시간으로 확인할 수 있습니다:
- 프로젝트 진행 상태
- 각 단계별 승인 대기 상태
- 에러 및 실패한 프로젝트
- 완료된 프로젝트 결과

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 🔗 링크

- [LangGraph 문서](https://langchain-ai.github.io/langgraph/)
- [Next.js 문서](https://nextjs.org/docs)
- [OpenAI API](https://platform.openai.com/docs)
- [Supabase 문서](https://supabase.com/docs)

## 💬 지원

문제가 발생하거나 질문이 있으시면 GitHub Issues를 통해 문의해 주세요.

---

**🎉 Happy Content Creating with AI! 🤖**
