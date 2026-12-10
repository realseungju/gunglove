# GUNGLOVE Android 패키징 · 고정 서명키 · Google Play 출시 가이드

> **패키지명 (`applicationId`)**: `com.realseungju.gunglove`  
> **개인정보 처리방침 URL**: `https://realseungju.github.io/gunglove/privacy.html`  
> **스토어 등록 에셋**: `store-assets/` (`playstore-icon-512.png`, `playstore-feature-graphic-1024x500.png`)  
> **Play Console 입력 문구·데이터 보안·연령등급 전체 키트**: `docs/PLAYSTORE_RELEASE_KIT.md`

---

## 1. 실기기 테스트 APK 받기 (고정 Debug 서명키 적용 완료!)

이제 GitHub Actions가 고정 서명키(`ANDROID_DEBUG_KEYSTORE_BASE64` Secret)와 자동 증가 `versionCode`로 빌드하므로, **최초 1회(`com.gunglove.game` → `com.realseungju.gunglove` 전환 시)만 기존 앱을 삭제하면 이후부터는 덮어쓰기 업데이트가 가능합니다!**

1. GitHub Actions → **`Build Android Debug APK`** 최신 성공 실행 클릭
2. Artifacts에서 **`gunglove-debug-apk`** 다운로드 → 압축 해제 → `app-debug.apk`
3. 안드로이드 폰에서 `app-debug.apk` 탭 → **업데이트** 클릭 (세이브 유지!)

---

## 2. Google Play 업로드용 Release 키스토어 생성 (최초 1회)

`gunglove` 저장소는 **Public**이므로 Release 키스토어와 비밀번호는 **절대 Git에 커밋하지 않습니다.**
로컬 PowerShell에서 전용 스크립트를 실행하면 비밀번호가 터미널 마스크 입력으로만 처리되고, 키스토어는 Git 밖(`%USERPROFILE%\.android\gunglove-release.keystore`)에 저장되며, GitHub Secrets 4종이 자동 등록됩니다:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\setup-release-keystore.ps1
```

자동 등록되는 GitHub Secrets:
- `ANDROID_RELEASE_KEYSTORE_BASE64` — 업로드 키스토어(PKCS12) Base64
- `ANDROID_RELEASE_STORE_PASSWORD` — 키스토어 비밀번호
- `ANDROID_RELEASE_KEY_ALIAS` — 키 별칭 (기본값 `gunglove-upload`)
- `ANDROID_RELEASE_KEY_PASSWORD` — 키 비밀번호

> ⚠️ **백업 필수**: `%USERPROFILE%\.android\gunglove-release.keystore` 파일과 비밀번호는 비밀번호 관리자 + 암호화 클라우드(또는 USB)에 반드시 백업하세요. Google Play 앱 서명(Play App Signing)을 켜 두면 분실 시 업로드 키 재설정은 가능하지만, 미리 백업하는 것이 가장 안전합니다.

---

## 3. Google Play용 Release `.aab` 빌드 (Android Studio 불필요!)

1. GitHub 저장소 → **Actions** → **`Build Android Release AAB (Google Play)`** → **Run workflow**
2. 입력값 설정:
   - `version_name`: 예) `1.0.0`
   - `version_code`: 비워 두면 자동 증가(`run_number + 100`), 직접 지정도 가능 (Play Console 업로드 시 이전보다 무조건 커야 함)
   - `enable_live_ads`:
     - **내부 테스트 / 비공개 테스트(AdMob 승인 전)**: `false` (안전한 Google 공식 테스트 광고 유지)
     - **프로덕션 정식 출시(AdMob ID 등록 후)**: `true`
3. 빌드 완료 후 **`gunglove-release-aab-...`** 아티팩트 다운로드 → `app-release.aab`를 Google Play Console에 업로드!

*(또는 `git tag v1.0.0 && git push origin v1.0.0` 푸시 시 자동으로 Release AAB가 빌드됩니다.)*

---

## 4. AdMob 라이브 ID 연결 (정식 출시 직전)

`src/services/adService.ts`와 `android/app/build.gradle`은 **Debug = 무조건 테스트 광고 / Release = GitHub Secrets 주입**으로 완전 분리되어 있습니다.

Google AdMob에서 Android 앱(`com.realseungju.gunglove`)과 광고 단위 2개(보상형·전면)를 만든 뒤 GitHub Secrets 3개만 등록하면 코드 수정 없이 바로 라이브 광고로 전환됩니다:

```powershell
gh secret set ADMOB_APP_ID -R realseungju/gunglove              # 예: ca-app-pub-XXXX~YYYY
gh secret set ADMOB_REWARDED_ID -R realseungju/gunglove         # 예: ca-app-pub-XXXX/AAAA
gh secret set ADMOB_INTERSTITIAL_ID -R realseungju/gunglove     # 예: ca-app-pub-XXXX/BBBB
```

추가로 AdMob 수익 보호를 위해 `public/app-ads.txt`에 AdMob 콘솔이 제공하는 1줄을 추가해 배포하세요:
```text
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```
(GitHub Pages URL을 Play Console 개발자 웹사이트로 등록하면 AdMob이 `app-ads.txt`를 자동 검증합니다.)

---

## 5. 아이콘 / 스플래시 / 스토어 그래픽 재생성

`tools/build_android_assets.py`로 Android 전체 해상도 아이콘(15종), 다크 스플래시(11종), 웹 파비콘, Play Store 512×512 아이콘 및 1024×500 그래픽 이미지를 한 번에 재생성할 수 있습니다.
