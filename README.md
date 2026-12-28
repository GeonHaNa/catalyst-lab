# 카탈리스트 동아리 Catalyst-Lab
2026 주엽고등학교 과학중점학교 화학 동아리 CATALYST의 실험 아카이브 및 화학 시뮬레이션 웹사이트

## 실험 사진·동영상 공유 설정

자료실은 Supabase Storage와 데이터베이스를 이용해 업로드를 모든 방문자에게 공유합니다. 처음 한 번 다음 설정이 필요합니다.

1. Supabase 프로젝트를 만들고 SQL Editor에서 `supabase-media-setup.sql`의 내용을 실행합니다.
2. 프로젝트 URL과 `anon` 키를 `media-config.js`의 `supabaseUrl`, `anonKey`에 입력합니다. 이 키는 웹에 공개되는 키이므로 `service_role` 키를 입력하지 마세요.
3. 변경 사항을 GitHub Pages에 배포합니다. 같은 실험 자료는 `index.html`과 `simulation.html` 모두에서 보입니다.

이미지(JPEG, PNG, GIF, WebP, AVIF)와 동영상(MP4, WebM, MOV)을 파일당 최대 50 MB까지 올릴 수 있습니다. 업로드와 목록은 공개되며, 현재 방문자는 다른 사용자의 파일을 삭제할 수 없습니다. 누구나 업로드할 수 있도록 설정되므로 개인 정보가 담긴 파일을 올리지 않도록 안내하고, Supabase 대시보드에서 공개 자료와 저장 용량을 정기적으로 관리하세요.
