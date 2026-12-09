# GUNGLOVE Android 패키징 & Google Play 출시 가이드

## 1. 지금 바로 안드로이드 폰에 APK 설치해 테스트하기 (Android Studio 불필요!)
1. GitHub 저장소(`https://github.com/realseungju/gunglove/actions`) 접속
2. 최신 **`Build Android Debug APK`** 워크플로 클릭
3. 하단 Artifacts에서 **`gunglove-debug-apk`** 다운로드 후 압축 해제 → `app-debug.apk`
4. 안드로이드 폰에서 `app-debug.apk` 탭 → "출처를 알 수 없는 앱 허용" → 설치 및 실행!

## 2. 로컬에서 Android Studio로 직접 빌드 / AAB 서명하기
1. Android Studio 설치 후 프로젝트의 `android/` 폴더 열기 (`npm run cap:open`)
2. 웹 코드 수정 후 반영: `npm run cap:sync`
3. 플레이스토어 업로드용 번들 생성: Android Studio → `Build > Generate Signed Bundle / APK > Android App Bundle (.aab)`
   - 키스토어(`.jks`) 파일과 비밀번호는 **절대 Git에 커밋하지 말고** 안전한 곳에 백업!

## 3. 정식 출시(Production) 직전 체크리스트
- **AdMob 라이브 ID 교체**:
  1. `android/app/src/main/AndroidManifest.xml`의 `com.google.android.gms.ads.APPLICATION_ID`를 본인 AdMob 앱 ID로 변경
  2. `src/services/adService.ts`의 `IS_TESTING_ADS = false` 및 `ANDROID_REWARDED_AD_ID` / `ANDROID_INTERSTITIAL_AD_ID`를 실제 광고 단위 ID로 교체
- **개인정보 처리방침 URL**: `https://realseungju.github.io/gunglove/privacy.html` (자동 호스팅 완료)
- **스토어 등록 에셋**: 앱 아이콘 512×512 PNG, 그래픽 이미지 1024×500 PNG, 폰 스크린샷 4~8장
- **Google Play 14일 비공개 테스트**: 내부 테스트 확인 후 테스터 12명+ 옵트인 14일 유지 → 프로덕션 신청!
