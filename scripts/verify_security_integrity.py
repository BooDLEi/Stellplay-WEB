#!/usr/bin/env python3
"""
StellPlay - 보안 정책 및 코드 무결성 검증 도구 (Security & Integrity Verification)
- AI 코드 생성 및 깃허브 배포 환경에서의 악성코드 주입/오염 방어 체계 전수 점검
"""

import os
import sys
import json
import hashlib
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def run_security_audit():
    print("==================================================")
    print(" StellPlay Security & Code Integrity Audit")
    print("==================================================")
    all_passed = True

    # 1. OTA version.json 무결성 및 SHA-256 해시 검증
    print("\n[1] OTA 업데이트 매니페스트 (version.json) 검증:")
    vpath = os.path.join(BASE_DIR, 'mobile', 'version.json')
    if not os.path.exists(vpath):
        print("  [FAIL] mobile/version.json이 존재하지 않습니다.")
        all_passed = False
    else:
        with open(vpath, 'r', encoding='utf-8') as f:
            v_data = json.load(f)
        files = v_data.get('files', [])
        hashes = v_data.get('fileHashes', {})
        print(f"  - 등록된 배포 파일 수: {len(files)}개")
        print(f"  - SHA-256 해시 매핑 수: {len(hashes)}개")

        allowed_exts = {'.html', '.htm', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.svg', '.ico', '.woff2', '.woff', '.ttf', '.txt'}
        for rel in files:
            # 경로 조작 검사
            if '..' in rel or rel.startswith('/') or rel.startswith('\\'):
                print(f"  [FAIL] 경로 조작 위험 감지: {rel}")
                all_passed = False
            # 확장자 검사
            ext = os.path.splitext(rel)[1].lower()
            if ext not in allowed_exts:
                print(f"  [FAIL] 허용되지 않은 파일 확장자: {rel}")
                all_passed = False
            # SHA-256 검사
            full_path = os.path.join(BASE_DIR, 'mobile', rel)
            if not os.path.exists(full_path):
                print(f"  [FAIL] 배포 파일 누락: {rel}")
                all_passed = False
            elif rel in hashes:
                with open(full_path, 'rb') as fp:
                    raw_bytes = fp.read()
                # 텍스트 파일의 경우 Git 및 GitHub 배포 기준인 LF 개행으로 정규화하여 해시 일치성 검증
                if ext in {'.html', '.htm', '.css', '.js', '.json', '.txt'}:
                    raw_bytes = raw_bytes.replace(b'\r\n', b'\n')
                actual = hashlib.sha256(raw_bytes).hexdigest()
                expected = hashes[rel]
                if actual != expected:
                    print(f"  [FAIL] SHA-256 해시 불일치 (위변조 위험): {rel}")
                    all_passed = False
                else:
                    print(f"  [PASS] {rel} (SHA-256 일치: {actual[:12]}...)")
            else:
                print(f"  [WARN] SHA-256 해시 미등록: {rel}")
                all_passed = False

    # 2. 웹 콘텐츠 보안 정책 (CSP) 선언 여부 검사
    print("\n[2] 콘텐츠 보안 정책 (Content Security Policy) 검증:")
    for html_rel in ['mobile/index.html', 'index.html']:
        hpath = os.path.join(BASE_DIR, html_rel)
        if os.path.exists(hpath):
            with open(hpath, 'r', encoding='utf-8') as f:
                content = f.read()
            if 'Content-Security-Policy' in content:
                print(f"  [PASS] {html_rel}: CSP 메타 태그 적용 확인됨")
            else:
                print(f"  [FAIL] {html_rel}: CSP 메타 태그 누락")
                all_passed = False

    # 3. 음원 데이터베이스 (songs-latest.json) 살균 검증
    print("\n[3] 음원 데이터베이스 메타데이터 살균(Sanitization) 검증:")
    songs_path = os.path.join(BASE_DIR, 'songs-latest.json')
    if os.path.exists(songs_path):
        with open(songs_path, 'r', encoding='utf-8') as f:
            s_data = json.load(f)
        tracks = s_data.get('tracks', [])
        print(f"  - 점검 트랙 수: {len(tracks)}곡")
        malicious_found = False
        for t in tracks:
            vid = t.get('id', '')
            title = t.get('title', '')
            raw_title = t.get('rawTitle', '')
            uploader = t.get('uploader', '')

            # YouTube ID 정규식 점검
            if not re.match(r'^[a-zA-Z0-9_-]{11}$', vid):
                print(f"  [FAIL] 비정상 YouTube ID 감지: {vid}")
                malicious_found = True

            # HTML/스크립트 태그 삽입 점검
            for field_name, val in [('title', title), ('rawTitle', raw_title), ('uploader', uploader)]:
                if re.search(r'<[^>]*>', val):
                    print(f"  [FAIL] HTML 태그 주입 감지 [{field_name}]: {val}")
                    malicious_found = True
                if re.search(r'(?i)\[system(?:_message)?\]|<\/?system(?:_message)?>|<\/?user(?:_request)?>', val):
                    print(f"  [FAIL] AI 프롬프트 주입 감지 [{field_name}]: {val}")
                    malicious_found = True

            # 신규 필드 스키마 점검 (sabi, titleVerified, mood)
            if 'sabi' in t and t['sabi'] is not None:
                sb = t['sabi']
                allowed_sabi_sources = {'heatmap', 'audio_dsp', 'verified', 'fallback'}
                if not isinstance(sb, dict):
                    print(f"  [FAIL] 비정상 sabi 타입 감지 ({vid}): {type(sb).__name__}")
                    malicious_found = True
                else:
                    st = sb.get('start')
                    en = sb.get('end')
                    src = sb.get('source')
                    if not isinstance(st, int) or not isinstance(en, int) or isinstance(st, bool) or isinstance(en, bool) or not (0 <= st < en):
                        print(f"  [FAIL] 비정상 sabi 구간 값 감지 ({vid}): start={st}, end={en}")
                        malicious_found = True
                    if src is not None and src not in allowed_sabi_sources:
                        print(f"  [FAIL] 비정상 sabi source 감지 ({vid}): {src}")
                        malicious_found = True
                    for sk, sv in sb.items():
                        if isinstance(sv, str):
                            if re.search(r'<[^>]*>', sv) or re.search(r'(?i)\[system(?:_message)?\]|<\/?system(?:_message)?>|<\/?user(?:_request)?>', sv):
                                print(f"  [FAIL] sabi.{sk} 주입 감지 ({vid}): {sv}")
                                malicious_found = True

            if 'titleVerified' in t and not isinstance(t['titleVerified'], bool):
                print(f"  [FAIL] 비정상 titleVerified 타입 감지 ({vid}): {t['titleVerified']}")
                malicious_found = True

            if 'mood' in t and t['mood'] is not None:
                mood_val = t['mood']
                if not isinstance(mood_val, str) or re.search(r'<[^>]*>', mood_val) or re.search(r'(?i)\[system(?:_message)?\]|<\/?system(?:_message)?>|<\/?user(?:_request)?>', mood_val):
                    print(f"  [FAIL] 비정상 mood 값 감지 ({vid}): {mood_val}")
                    malicious_found = True

        if not malicious_found:
            print("  [PASS] 모든 음원 메타데이터가 정상적이며 안전하게 살균되어 있습니다.")
        else:
            all_passed = False

    # 3-1. data/ SSOT JSON 파일 무결성 및 살균 검증
    print("\n[3-1] data/ SSOT JSON 파일 무결성 검증:")
    data_dir = os.path.join(BASE_DIR, 'data')
    data_files = ['banned-ids.json', 'manual-overrides.json', 'sabi-db.json', 'quarantine.json']
    yt_id_re = re.compile(r'^[a-zA-Z0-9_-]{11}$')
    inject_re = re.compile(r'<[^>]*>|\[system(?:_message)?\]|<\/?system(?:_message)?>|<\/?user(?:_request)?>', re.IGNORECASE)
    allowed_sabi_sources = {'heatmap', 'audio_dsp', 'verified', 'fallback'}

    def _scan_strings(obj, ctx):
        ok = True
        if isinstance(obj, str):
            if inject_re.search(obj):
                print(f"  [FAIL] 위험 문자열 패턴 감지 ({ctx}): {obj[:80]}")
                return False
        elif isinstance(obj, dict):
            for k, v in obj.items():
                if not _scan_strings(v, f"{ctx}.{k}"):
                    ok = False
        elif isinstance(obj, list):
            for idx, v in enumerate(obj):
                if not _scan_strings(v, f"{ctx}[{idx}]"):
                    ok = False
        return ok

    for df in data_files:
        df_path = os.path.join(data_dir, df)
        if not os.path.exists(df_path):
            print(f"  [SKIP] data/{df} 없음")
            continue
        try:
            with open(df_path, 'r', encoding='utf-8') as f:
                d_obj = json.load(f)
        except Exception as e:
            print(f"  [FAIL] data/{df} JSON 파싱 실패: {e}")
            all_passed = False
            continue

        df_ok = _scan_strings(d_obj, df)
        if df == 'banned-ids.json':
            ids = d_obj.get('ids', []) if isinstance(d_obj, dict) else d_obj
            if not isinstance(ids, list) or not all(isinstance(x, str) and yt_id_re.match(x) for x in ids):
                print("  [FAIL] data/banned-ids.json ID 형식 오류")
                df_ok = False
        elif df == 'manual-overrides.json':
            tracks = d_obj.get('tracks', {}) if isinstance(d_obj, dict) else None
            if not isinstance(tracks, dict) or not all(yt_id_re.match(str(k)) for k in tracks.keys()):
                print("  [FAIL] data/manual-overrides.json 트랙 키 형식 오류")
                df_ok = False
        elif df == 'sabi-db.json':
            if not isinstance(d_obj, dict):
                print("  [FAIL] data/sabi-db.json 최상위 객체 오류")
                df_ok = False
            else:
                for k, v in d_obj.items():
                    if not yt_id_re.match(str(k)) or not isinstance(v, dict):
                        print(f"  [FAIL] data/sabi-db.json 엔트리 형식 오류: {k}")
                        df_ok = False
                        break
                    st, en, src = v.get('start'), v.get('end'), v.get('source')
                    if not isinstance(st, int) or not isinstance(en, int) or not (0 <= st < en) or src not in allowed_sabi_sources:
                        print(f"  [FAIL] data/sabi-db.json 값 검증 실패: {k}")
                        df_ok = False
                        break
        elif df == 'quarantine.json':
            if not isinstance(d_obj, list):
                print("  [FAIL] data/quarantine.json 배열 형식 오류")
                df_ok = False
            else:
                for q in d_obj:
                    if not isinstance(q, dict) or not yt_id_re.match(str(q.get('id', ''))):
                        print(f"  [FAIL] data/quarantine.json 엔트리 ID 오류: {q}")
                        df_ok = False
                        break

        if df_ok:
            print(f"  [PASS] data/{df} 무결성 및 살균 확인")
        else:
            all_passed = False

    # 3-2. scripts/github_release_manager.py 하드코딩 GitHub 토큰 누출 검증
    print("\n[3-2] 릴리즈 스크립트 하드코딩 토큰 검사:")
    grm_path = os.path.join(BASE_DIR, 'scripts', 'github_release_manager.py')
    if os.path.exists(grm_path):
        with open(grm_path, 'r', encoding='utf-8') as f:
            grm_code = f.read()
        if re.search(r'(?:gho_|ghp_|github_pat_)[A-Za-z0-9_]{10,}', grm_code):
            print("  [FAIL] scripts/github_release_manager.py 내 하드코딩된 GitHub 토큰 패턴 감지!")
            all_passed = False
        else:
            print("  [PASS] scripts/github_release_manager.py 하드코딩 토큰 없음")
    else:
        print("  [SKIP] scripts/github_release_manager.py 없음")

    # 4. 안드로이드 UpdateManager 네이티브 보안 필터 검증
    print("\n[4] 안드로이드 UpdateManager 네이티브 보안 필터 검증:")
    mgr_path = os.path.join(BASE_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'stellplay', 'app', 'UpdateManager.java')
    if os.path.exists(mgr_path):
        with open(mgr_path, 'r', encoding='utf-8') as f:
            mgr_code = f.read()
        checks = [
            ('SHA-256 해시 검증 (computeFileSha256)', 'computeFileSha256' in mgr_code),
            ('확장자 화이트리스트 (ALLOWED_EXTENSIONS)', 'ALLOWED_EXTENSIONS' in mgr_code),
            ('경로 조작 차단 (Path Traversal check)', 'Blocked illegal path traversal' in mgr_code),
            ('APK 설치 URL 화이트리스트 (isWhitelistedApkUrl)', 'isWhitelistedApkUrl' in mgr_code),
            ('리다이렉트 호스트 검증 (isWhitelistedHost)', 'isWhitelistedHost' in mgr_code),
        ]
        for name, passed in checks:
            if passed:
                print(f"  [PASS] {name} 구현 확인")
            else:
                print(f"  [FAIL] {name} 누락")
                all_passed = False

    # 5. PC 로컬 서버 네트워크 격리 및 CORS/SSRF/CSRF 방어 검증 (server.py)
    print("\n[5] PC 로컬 서버 보안 격리 및 접근 제어 검증 (server.py):")
    srv_path = os.path.join(BASE_DIR, 'server.py')
    if os.path.exists(srv_path):
        with open(srv_path, 'r', encoding='utf-8') as f:
            srv_code = f.read()
        srv_checks = [
            ('로컬 루프백 한정 바인딩 ("127.0.0.1")', '("127.0.0.1", p)' in srv_code),
            ('CORS 출처 제한 (localhost / 127.0.0.1)', "hostname in ('localhost', '127.0.0.1')" in srv_code),
            ('외부 사이트 CSRF 차단 (Sec-Fetch-Site/Origin)', 'Cross-site requests forbidden' in srv_code),
            ('SSRF 방어 유튜브 URL/ID 화이트리스트', 'Blocked non-YouTube URL' in srv_code),
        ]
        for name, passed in srv_checks:
            if passed:
                print(f"  [PASS] {name} 확인됨")
            else:
                print(f"  [FAIL] {name} 미충족")
                all_passed = False

    # 5-1. PC 데스크톱 진입점 루프백 바인딩 검증 (desktop_app.py)
    print("\n[5-1] PC 데스크톱 진입점 루프백 바인딩 검증 (desktop_app.py):")
    da_path = os.path.join(BASE_DIR, 'desktop_app.py')
    if os.path.exists(da_path):
        with open(da_path, 'r', encoding='utf-8') as f:
            da_code = f.read()
        has_loopback = '("127.0.0.1"' in da_code or "('127.0.0.1'" in da_code
        has_wildcard_bind = bool(re.search(r'ThreadingHTTPServer\s*\(\s*\(\s*["\'](?:|0\.0\.0\.0)["\']', da_code))
        da_checks = [
            ('desktop_app.py 루프백(127.0.0.1) 바인딩 확인', has_loopback),
            ('desktop_app.py 와일드카드("", "0.0.0.0") 바인딩 없음', not has_wildcard_bind),
        ]
        for name, passed in da_checks:
            if passed:
                print(f"  [PASS] {name}")
            else:
                print(f"  [FAIL] {name}")
                all_passed = False
    else:
        print("  [SKIP] desktop_app.py 없음")

    # 5-2. PC EXE 빌드 번들 필수 파일 검증 (build_exe.py / StellPlay.spec)
    print("\n[5-2] PC EXE 빌드 번들 필수 파일 검증 (build_exe.py / StellPlay.spec):")
    build_py_path = os.path.join(BASE_DIR, 'build_exe.py')
    spec_path = os.path.join(BASE_DIR, 'StellPlay.spec')
    required_bundle_files = ['version.json', 'patchnotes_pc.txt', 'patchnotes_web.txt', 'patchnotes_android.txt']
    if os.path.exists(build_py_path) or os.path.exists(spec_path):
        for label, cfg_path in [('build_exe.py', build_py_path), ('StellPlay.spec', spec_path)]:
            if not os.path.exists(cfg_path):
                print(f"  [SKIP] {label} 없음")
                continue
            with open(cfg_path, 'r', encoding='utf-8') as f:
                cfg_code = f.read()
            missing = [rf for rf in required_bundle_files if rf not in cfg_code]
            if not missing:
                print(f"  [PASS] {label} 필수 번들 파일 포함 확인 ({', '.join(required_bundle_files)})")
            else:
                print(f"  [FAIL] {label} 필수 번들 파일 누락: {', '.join(missing)}")
                all_passed = False
    else:
        print("  [SKIP] build_exe.py / StellPlay.spec 없음")

    # 6. 안드로이드 브릿지 음원 식별자 살균(Sanitization) 검증 (MainActivity.java, MediaPlaybackService.java)
    print("\n[6] 안드로이드 브릿지 음원 식별자 살균(Sanitization) 검증:")
    main_act_path = os.path.join(BASE_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'stellplay', 'app', 'MainActivity.java')
    if os.path.exists(main_act_path):
        with open(main_act_path, 'r', encoding='utf-8') as f:
            act_code = f.read()
        act_checks = [
            ('MainActivity sanitizeId 구현', 'private String sanitizeId' in act_code),
            ('downloadTrack 식별자 살균 적용', 'final String safeId = sanitizeId(id);' in act_code),
            ('hasOfflineTrack 식별자 살균 적용', 'String safeId = sanitizeId(id);' in act_code),
            ('deleteOfflineTracks 식별자 살균 적용', 'String safeId = sanitizeId(arr.optString(i));' in act_code),
            ('isSongCached 식별자 살균 적용', 'String safeSongId = sanitizeId(songId);' in act_code),
        ]
        for name, passed in act_checks:
            if passed:
                print(f"  [PASS] {name} 확인됨")
            else:
                print(f"  [FAIL] {name} 미충족")
                all_passed = False

    svc_act_path = os.path.join(BASE_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'stellplay', 'app', 'MediaPlaybackService.java')
    if os.path.exists(svc_act_path):
        with open(svc_act_path, 'r', encoding='utf-8') as f:
            svc_code = f.read()
        svc_checks = [
            ('MediaPlaybackService sanitizeId 구현', 'private String sanitizeId' in svc_code),
            ('getLocalFile 식별자 살균 적용', 'String safeId = sanitizeId(id);' in svc_code),
            ('getCachedAudioFile 식별자 살균 적용', 'String safeId = sanitizeId(id);' in svc_code),
        ]
        for name, passed in svc_checks:
            if passed:
                print(f"  [PASS] {name} 확인됨")
            else:
                print(f"  [FAIL] {name} 미충족")
                all_passed = False

    print("\n==================================================")
    if all_passed:
        print(" [결과] 전체 보안 감사 통과: 모든 보안 방어 체계가 활성화되어 있습니다.")
        print("==================================================")
        return 0
    else:
        print(" [결과] 보안 결함 발견: 위의 실패 항목을 조치해주세요.")
        print("==================================================")
        return 1

if __name__ == '__main__':
    sys.exit(run_security_audit())
