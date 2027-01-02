#!/usr/bin/env python3
"""
StellPlay - GitHub Actions용 스텔라이브 공식 신곡 동기화 스크립트
- 스텔라이브 공식 재생목록(커버곡 & 오리지널곡)에서 최신 곡 목록 조회
- songs-latest.json 갱신 및 배포
"""

import sys
import os
import re
import json
import hashlib
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
DATA_DIR = os.path.join(ROOT_DIR, 'data')
BANNED_IDS_PATH = os.path.join(DATA_DIR, 'banned-ids.json')
MANUAL_OVERRIDES_PATH = os.path.join(DATA_DIR, 'manual-overrides.json')
QUARANTINE_PATH = os.path.join(DATA_DIR, 'quarantine.json')

if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

try:
    import sabi_detector
    HAS_SABI_DETECTOR = True
except ImportError:
    sabi_detector = None
    HAS_SABI_DETECTOR = False

VALID_MOODS = {'upbeat', 'chill', 'bright', 'groovy', 'cute'}


def normalize_mood(mood):
    if not mood:
        return None
    m = str(mood).strip().lower()
    if m in VALID_MOODS:
        return m
    if m in ('intense', 'energetic', 'rock', 'powerful', 'hype'):
        return 'upbeat'
    if m in ('emotional', 'dreamy', 'ballad', 'calm', 'healing', 'sad'):
        return 'chill'
    if m in ('cool', 'funk', 'rnb', 'hiphop'):
        return 'groovy'
    if m in ('lovely', 'sweet', 'pop'):
        return 'cute'
    return 'bright'


def _read_json_safe(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"[JSON Load Skip] {path}: {e}", file=sys.stderr)
        return default


def _write_json_lf(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    serialized = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').replace('\r\n', '\n')
    with open(path, 'wb') as f:
        f.write(serialized.encode('utf-8'))


def load_banned_ids():
    raw = _read_json_safe(BANNED_IDS_PATH, {})
    if isinstance(raw, list):
        return {str(x).strip() for x in raw if x}
    if isinstance(raw, dict):
        ids = raw.get('ids', [])
        if isinstance(ids, list):
            return {str(x).strip() for x in ids if x}
    return set()


def load_manual_overrides():
    raw = _read_json_safe(MANUAL_OVERRIDES_PATH, {})
    if isinstance(raw, dict) and isinstance(raw.get('tracks'), dict):
        return raw['tracks']
    return {}


def load_quarantine():
    raw = _read_json_safe(QUARANTINE_PATH, [])
    return raw if isinstance(raw, list) else []


def save_quarantine(entries):
    # 최근 50건 유지 (detectedAt 내림차순 및 최신 추가 우선)
    trimmed = entries[:50]
    _write_json_lf(QUARANTINE_PATH, trimmed)


def apply_manual_override(track_obj, override):
    """data/manual-overrides.json에 정의된 필드를 절대 덮어쓰지 않고 최우선 반영한다."""
    if not isinstance(override, dict):
        return track_obj
    if override.get('title'):
        track_obj['title'] = sanitize_metadata_string(override['title'], 200)
    if isinstance(override.get('members'), list) and override['members']:
        track_obj['members'] = [sanitize_metadata_string(m, 40) for m in override['members'] if m]
    if override.get('defaultMember'):
        track_obj['defaultMember'] = sanitize_metadata_string(override['defaultMember'], 40)
    if override.get('type'):
        track_obj['defaultType'] = sanitize_metadata_string(override['type'], 40)
    elif override.get('defaultType'):
        track_obj['defaultType'] = sanitize_metadata_string(override['defaultType'], 40)
    if override.get('mood'):
        norm_mood = normalize_mood(override['mood'])
        if norm_mood:
            track_obj['mood'] = norm_mood
    if override.get('publishedAt'):
        track_obj['publishedAt'] = sanitize_metadata_string(override['publishedAt'], 20)
    if isinstance(override.get('sabi'), dict):
        sb = override['sabi']
        if sb.get('start') is not None and sb.get('end') is not None:
            st = int(sb['start'])
            en = int(sb['end'])
            if 0 <= st < en:
                track_obj['sabi'] = {
                    'start': st,
                    'end': en,
                    'source': sanitize_metadata_string(override.get('sabiSource', 'verified'), 20) or 'verified'
                }
    return track_obj

KST = timezone(timedelta(hours=9))
RSS_FEEDS = [
    'https://www.youtube.com/feeds/videos.xml?playlist_id=PLLjd981H8qSN9PQ8-X6wINqBF1GjGxusy',
    'https://www.youtube.com/feeds/videos.xml?playlist_id=PLLjd981H8qSMGC4Nir0hD2Gj9n9PDUoHX',
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC2b4WRE5BZ6SIUWBeJU8rwg',  # 스텔라이브 공식
    'https://www.youtube.com/feeds/videos.xml?channel_id=UClbYIn9LDbbFZ9w2shX3K0g',  # 유니
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC0YQnenKBCu5sGb7H61n6HA',  # 후야
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC6YnTqZidFg4WUiXpiCtSSQ',  # 칸나
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC1afpiIuBDcjYlmruAa0HiA',  # 히나
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC_eeSpMBz8PG4ssdBPnP07g',  # 마시로
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC7-m6jQLinZQWIbwm9W-1iw',  # 리제
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCAHVQ44O81aehLWfy9O6Elw',  # 타비
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCYxLMfeX1CbMBll9MsGlzmw',  # 시부키
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCQmcltnre6aG9SkDRYZqFIg',  # 린
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCcA21_PzN1EhNe7xS4MJGsQ',  # 나나
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCj0c1jUr91dTetIQP2pFeLA',  # 리코
    'https://www.youtube.com/feeds/videos.xml?channel_id=UClcSEuDF_g_6g4snw_nAavw',  # 토아
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCQ6LlsI7Bbj2yhSqLMI1gGA',  # 랑
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCHAr9pWGS30akL4MQCQT4uQ',  # 히요리
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCGSt1yNG5l-jpYRLpJ5oNtA',  # 메리
]

def fetch_rss_kst_dates():
    ns = {'atom': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
    date_map = {}
    for feed_url in RSS_FEEDS:
        try:
            req = urllib.request.Request(feed_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=5) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            for entry in root.findall('atom:entry', ns):
                vid = entry.findtext('yt:videoId', default='', namespaces=ns)
                pub = entry.findtext('atom:published', default='', namespaces=ns)
                if vid and pub:
                    try:
                        kst_date = datetime.fromisoformat(pub.replace('Z', '+00:00')).astimezone(KST).strftime('%Y-%m-%d')
                        date_map[vid] = kst_date
                    except Exception:
                        date_map[vid] = pub[:10]
        except Exception as e:
            print(f"[RSS Date Lookup Skip] {feed_url}: {e}", file=sys.stderr)
    return date_map

# 콘솔 UTF-8 설정
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

try:
    import yt_dlp
    HAS_YTDLP = True
except ImportError:
    HAS_YTDLP = False
    print("yt-dlp is not installed. Please run: pip install yt-dlp", file=sys.stderr)
    sys.exit(1)

# 스텔라이브 공식 큐레이션 재생목록 및 10인 멤버 채널
OFFICIAL_SOURCES = [
    {
        'category': 'cover',
        'defaultMember': 'group',
        'url': 'https://www.youtube.com/playlist?list=PLLjd981H8qSN9PQ8-X6wINqBF1GjGxusy',
        'limit': 50,
        'isChannel': False
    },
    {
        'category': 'original',
        'defaultMember': 'group',
        'url': 'https://www.youtube.com/playlist?list=PLLjd981H8qSMGC4Nir0hD2Gj9n9PDUoHX',
        'limit': 30,
        'isChannel': False
    },
    # 스텔라이브 공식 채널
    {'category': 'original', 'defaultMember': 'group', 'url': 'https://www.youtube.com/@stellive_official/videos', 'limit': 6, 'isChannel': True},
    # 1기 에버리스
    {'category': 'cover', 'defaultMember': 'yuni', 'url': 'https://www.youtube.com/@ayatsunoyuni/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'huya', 'url': 'https://www.youtube.com/channel/UC0YQnenKBCu5sGb7H61n6HA/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'kanna', 'url': 'https://www.youtube.com/channel/UC6YnTqZidFg4WUiXpiCtSSQ/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'tabi', 'url': 'https://www.youtube.com/@arahashitabi/videos', 'limit': 6, 'isChannel': True},
    # 2기 유니버스
    {'category': 'cover', 'defaultMember': 'lize', 'url': 'https://www.youtube.com/@akanelize/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'hina', 'url': 'https://www.youtube.com/@shirayukihina/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'mashiro', 'url': 'https://www.youtube.com/@neneko_mashiro/videos', 'limit': 6, 'isChannel': True},
    # 3기 클리셰
    {'category': 'cover', 'defaultMember': 'rin', 'url': 'https://www.youtube.com/@aokumorin/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'shibuki', 'url': 'https://www.youtube.com/@tenkoshibuki/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'nana', 'url': 'https://www.youtube.com/@hanako_nana/videos', 'limit': 8, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'riko', 'url': 'https://www.youtube.com/@yuzuhariko/videos', 'limit': 8, 'isChannel': True},
    # 4기 어비스
    {'category': 'cover', 'defaultMember': 'toa', 'url': 'https://www.youtube.com/@ShizukiToa/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'rang', 'url': 'https://www.youtube.com/@coganerang/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'hiyori', 'url': 'https://www.youtube.com/@HanayoHiyori/videos', 'limit': 6, 'isChannel': True},
    {'category': 'cover', 'defaultMember': 'mary', 'url': 'https://www.youtube.com/@TokinoMaryChannel/videos', 'limit': 6, 'isChannel': True},
]

# 멤버 판별 키워드
MEMBER_KEYWORDS = {
    'yuni': ['유니', 'yuni', '아야츠노', '아야츠노 유니', 'ayatsuno'],
    'huya': ['후야', 'huya', 'fuya', '사키하네', '사키하네 후야', 'sakihane'],
    'kanna': ['칸나', 'kanna', '아이리', '아이리 칸나', 'airi'],
    'hina': ['히나', 'hina', '시라유키', '시라유키 히나', 'shirayuki'],
    'lize': ['리제', 'lize', '아카네', '아카네 리제', 'akane'],
    'tabi': ['타비', 'tabi', '아라하시', '아라하시 타비', 'arahashi'],
    'mashiro': ['마시로', 'mashiro', '네네코', '네네코 마시로', 'neneko'],
    'rin': ['린', 'rin', '아오쿠모', '아오쿠모 린', 'aokumo'],
    'nana': ['나나', 'nana', '하나코', '하나코 나나', 'hanako'],
    'chloe': ['클로에', 'chloe', '하나히라', '하나히라 클로에', 'hanahira'],
    'kura': ['쿠라', 'kura', '유리르', '유리르 쿠라', 'yurir'],
    'riko': ['리코', 'riko', '유즈하', '유즈하 리코', 'yuzuha'],
    'shibuki': ['시부키', 'shibuki', '텐코', '텐코 시부키', 'tenko'],
    'raden': ['라덴', 'raden', '하쿠', 'haku'],
    'toa': ['토아', 'toa', '시즈키', '시즈키 토아', 'shizuki'],
    'rang': ['랑', 'rang', '코가네', '코가네 랑', 'cogane'],
    'hiyori': ['히요리', 'hiyori', '하나요', '하나요 히요리', 'hanayo'],
    'mary': ['메리', 'mary', '토키노', '토키노 메리', 'tokino']
}

JAPANESE_SONG_MAP = {
    '타상연화': ('打上花火', '타상연화'),
    'uchiage hanabi': ('打上花火', '타상연화'),
    '혁명도중': ('革命道中', '혁명도중'),
    '革命道中': ('革命道中', '혁명도중'),
    '제육감': ('第六感', '제육감'),
    'sixth sense': ('第六感', '제육감'),
    '第六感': ('第六感', '제육감'),
    '유령이 되고싶어': ('ゆうれいになりたい', '유령이 되고싶어'),
    'ゆうれいになりたい': ('ゆうれいになりたい', '유령이 되고싶어'),
    '도쿄 테디베어': ('東京テディベア', '도쿄 테디베어'),
    '東京テディ베어': ('東京テディベア', '도쿄 테디베어'),
    '東京テディベア': ('東京テディベア', '도쿄 테디베어'),
    'tokyo teddy bear': ('東京テディベア', '도쿄 테디베어'),
    '아 프리오리': ('ア・プリオリ', '아 프리오리'),
    'ア・プリオリ': ('ア・プリオリ', '아 프리오리'),
    'a priori': ('ア・プリオリ', '아 프리오리'),
    '오버라이드': ('オーバーライド', '오버라이드'),
    'オーバーライド': ('オーバーライド', '오버라이드'),
    'override': ('オーバーライド', '오버라이드'),
    '불가행력': ('不可幸力', '불가행력'),
    '不可幸力': ('不可幸力', '불가행력'),
    'fukakouryoku': ('不可幸力', '불가행력'),
    '나에게 꽃다발': ('わたしに花束', '나에게 꽃다발'),
    'わたしに花束': ('わたしに花束', '나에게 꽃다발'),
    '私に花束': ('わたしに花束', '나에게 꽃다발'),
    '브레인 롯': ('ブレインロット', '브레인 롯'),
    'ブレインロット': ('ブレインロット', '브레인 롯'),
    '소녀레이': ('少女レイ', '소녀레이'),
    '소녀 레이': ('少女レイ', '소녀레이'),
    '少女レイ': ('少女レイ', '소녀레이'),
    '비바해피': ('ビバハピ', '비바해피'),
    'ビバハピ': ('ビバハピ', '비바해피'),
    'otsukare summer': ('おつかれsummer', '수고했어 summer'),
    'おつかれsummer': ('おつかれsummer', '수고했어 summer'),
    '물떼새': ('千鳥', '물떼새'),
    '千鳥': ('千鳥', '물떼새'),
    'chidori': ('千鳥', '물떼새'),
    'mosi mosi?': ('もしもし？', '모시모시?'),
    'もしもし？': ('もしもし？', '모시모시?'),
    '모시모시': ('もしもし？', '모시모시?'),
    '구르는 바위, 네게 아침이 내린다': ('転がる岩、君に朝が降る', '구르는 바위, 네게 아침이 내린다'),
    '転がる岩、君に朝が降る': ('転がる岩、君に朝が降る', '구르는 바위, 네게 아침이 내린다'),
    '푸른 산호초': ('青い珊瑚礁', '푸른 산호초'),
    '青い珊瑚礁': ('青い珊瑚礁', '푸른 산호초'),
    '네, 기꺼이': ('はいよろこんで', '네, 기꺼이'),
    '네 기꺼이': ('はいよろこんで', '네, 기꺼이'),
    'はいよろこんで': ('はいよろこんで', '네, 기꺼이'),
    'はいよろんで': ('はいよろこんで', '네, 기꺼이'),
    '논브레스 오블리주': ('ノンブレス・オブリージュ', '논브레스 오블리주'),
    'ノンブレス・オブリージュ': ('ノンブレス・オブリージュ', '논브레스 오블리주'),
    '희극': ('喜劇', '희극'),
    '喜劇': ('喜劇', '희극'),
    '우리! 쓰레기 분리수거단': ('われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'),
    'われら！ゴミ分別隊': ('われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'),
    '我ら！ゴミ分別団': ('われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'),
    '서머타임레코드': ('サマータイムレコード', '서머타임 레코드'),
    '서머타임 레코드': ('サマータイムレコード', '서머타임 레코드'),
    'サマータイムレコード': ('サマータイムレコード', '서머타임 레코드'),
    '청록': ('青緑', '청록'),
    '青緑': ('青緑', '청록'),
    'blue-green': ('青緑', '청록'),
    '친애하는 소년이여': ('拝啓、少年よ', '친애하는 소년이여'),
    '삼가 아룁니다, 소년이여': ('拝啓、少年よ', '친애하는 소년이여'),
    '拝啓、少年よ': ('拝啓、少年よ', '친애하는 소년이여'),
    '밤새도록 널 생각해': ('夜もすがら君想ふ', '밤새도록 널 생각해'),
    '夜もすがら君想ふ': ('夜もすがら君想ふ', '밤새도록 널 생각해'),
    '무대에 서서': ('舞台に立って', '무대에 서서'),
    '舞台に立って': ('舞台に立って', '무대에 서서'),
    'standing on the stage': ('舞台に立って', '무대에 서서'),
    '내일 또 보자': ('またあした', '내일 또 보자'),
    'またあした': ('またあした', '내일 또 보자'),
    'また明日': ('またあした', '내일 또 보자'),
    '망상 아스파탐': ('妄想アスパルテーム', '망상 아스파탐'),
    '妄想アスパルテーム': ('妄想アスパルテーム', '망상 아스파탐'),
    'delusional aspartame': ('妄想アスパルテーム', '망상 아스파탐'),
    '악마가 아닌걸': ('デビルじゃないもん', '악마가 아닌걸'),
    'デビルじゃないもん': ('デビルじゃないもん', '악마가 아닌걸'),
    '悪魔じゃないもん': ('デビルじゃないもん', '악마가 아닌걸'),
    '춘수': ('春愁', '춘수'),
    '春愁': ('春愁', '춘수'),
    '부탁해 달링': ('おねがいダーリン', '부탁해 달링'),
    'おねがいダーリン': ('おねがいダーリン', '부탁해 달링'),
    '멜트': ('メルト', '멜트'),
    'メルト': ('メルト', '멜트'),
    '오렌지': ('オレンジ', '오렌지'),
    'オレンジ': ('オレンジ', '오렌지'),
    '아이네 클라이네': ('アイネクライネ', '아이네 클라이네'),
    'アイネクライネ': ('アイネクライネ', '아이네 클라이네'),
    'eine kleine': ('アイネクライネ', '아이네 클라이네'),
    '숨바꼭질': ('かくれんぼ', '숨바꼭질'),
    'かくれんぼ': ('かくれんぼ', '숨바꼭질'),
    '푸른 하늘의 랩소디': ('青空のラプソディ', '푸른 하늘의 랩소디'),
    '青空のラプソディ': ('青空のラプソ디', '푸른 하늘의 랩소디'),
    '사랑 감기에 실려': ('恋風邪にのせて', '사랑 감기에 실려'),
    '恋風邪にのせて': ('恋風邪にのせて', '사랑 감기에 실려'),
    'carried on a love cold': ('恋風邪にのせて', '사랑 감기에 실려'),
    '포니': ('フォニイ', '포니'),
    'フォニイ': ('フォニイ', '포니'),
    'phony': ('フォニイ', '포니'),
    '행복에 대해 내가 생각한 것': ('幸せについて、僕が考えたこと', '행복에 대해 내가 생각한 것'),
    '幸せについて、僕が考えたこと': ('幸せについて、僕が考えたこと', '행복에 대해 내가 생각한 것'),
    '푸른 보석과 어린 용': ('青い宝石と竜の子', '푸른 보석과 어린 용'),
    '青い宝石と竜の子': ('青い宝石と竜の子', '푸른 보석과 어린 용'),
    '색채': ('色彩', '색채'),
    '色彩': ('色彩', '색채'),
    '세카이': ('セカイ', '세카이'),
    'セカイ': ('セカイ', '세카이'),
    '라일락': ('ライラック', '라일락'),
    'ライラック': ('ライラック', '라일락'),
    'lilac': ('ライラック', '라일락'),
    '귀여워서 미안해': ('可愛くてごめん', '귀여워서 미안해'),
    '可愛くてごめん': ('可愛くてごめん', '귀여워서 미안해'),
    '강풍 올백': ('強風オールバック', '강풍 올백'),
    '강풍올백': ('強風オールバック', '강풍 올백'),
    '強風オールバック': ('強風オールバック', '강풍 올백'),
    '실루엣': ('シルエット', '실루엣'),
    'シルエット': ('シルエット', '실루엣'),
    '루즈의 전언': ('ルージュの伝言', '루즈의 전언'),
    'ルージュの伝言': ('ルージュの伝言', '루즈의 전언'),
    '팬서비스': ('ファンサ', '팬서비스'),
    '팬 서비스': ('ファンサ', '팬서비스'),
    'ファンサ': ('ファンサ', '팬서비스'),
    '금목서': ('金木犀', '금목서'),
    '金木犀': ('金木犀', '금목서'),
    '눈물이 마르지 않아': ('涙が乾くまで', '눈물이 마르지 않아'),
    '涙が乾くまで': ('涙が乾くまで', '눈물이 마르지 않아'),
    '스파클': ('スパークル', '스파클'),
    'スパークル': ('スパークル', '스파클'),
    '쏘아올린 불꽃': ('打上花火', '타상연화'),
    '打上花火': ('打上花火', '타상연화'),
    '마로니에': ('マロニエ', '마로니에'),
    'マロニエ': ('マロニエ', '마로니에'),
    '메피스토': ('メフィスト', '메피스토'),
    'メフィスト': ('メフィスト', '메피스토'),
    '아이돌': ('アイドル', '아이돌'),
    'アイドル': ('アイドル', '아이돌'),
    '뱀파이어': ('ヴァンパイア', '뱀파이어'),
    'ヴァンパイア': ('ヴァンパイア', '뱀파이어'),
    '신 같네': ('神っぽいな', '신 같네'),
    '神っぽいな': ('神っぽいな', '신 같네'),
    '굿바이 선언': ('グッバイ宣言', '굿바이 선언'),
    'グッバイ宣言': ('グッバイ宣言', '굿바이 선언'),
    '피스 사인': ('ピースサイン', '피스 사인'),
    'ピースサイン': ('ピースサイン', '피스 사인'),
    '괴물': ('怪物', '괴물'),
    '怪物': ('怪物', '괴물'),
    '밤을 달리다': ('夜に駆ける', '밤을 달리다'),
    '夜に駆ける': ('夜に駆ける', '밤을 달리다'),
    '봄을 고하다': ('春を告げる', '봄을 고하다'),
    '春を告げる': ('春を告げる', '봄을 고하다'),
    '말해줘': ('言って。', '말해줘'),
    '言って。': ('言って。', '말해줘'),
    '그저 네게 맑아라': ('ただ君に晴れ', '그저 네게 맑아라'),
    'ただ君に晴れ': ('ただ君に晴れ', '그저 네게 맑아라'),
    '사계절이 흐르고': ('四季刻歌', '사계절이 흐르고'),
    '四季刻歌': ('四季刻歌', '사계절이 흐르고'),
    '백일': ('白日', '백일'),
    '白日': ('白日', '백일'),
    '마리골드': ('マリーゴールド', '마리골드'),
    'マリーゴールド': ('マリーゴールド', '마리골드'),
    '시간의 비, 최종전쟁': ('時ノ雨、最終戦争', '시간의 비, 최종전쟁'),
    '時ノ雨、最終戦争': ('時ノ雨、最終戦争', '시간의 비, 최종전쟁'),
    'pajama parties song': ('パジャマパーティーズのうた', '파자마 파티즈의 노래'),
    '파자마 파티즈의 노래': ('パジャマパーティーズのうた', '파자마 파티즈의 노래'),
    '파자마 파티스의 노래': ('パジャマパーティーズのうた', '파자마 파티즈의 노래'),
    'パジャマパーティーズのうた': ('パジャマパーティーズのうた', '파자마 파티즈의 노래'),
}

ENGLISH_TITLES_SET = {
    'deja vu', 'to you, my light', 'star trail', 'dancehall', 'orion', 'acacia',
    'stellar stellar', 'one last kiss', 'ray', 'twinkle', 'chewing luv', 'festa!',
    'our tales', 'supadopa', 'stars align', 'dear my fairy', 'hit on shot',
    'addict!on', 'milky way', 'berry verry strawberry', 'villain alert',
    'high hopes', 'drivers license', 'hollowness', 'booo!', 'loveit?', 'start',
    'oh...', 'mela!', 'daybreak frontline', 'henceforth', 'surges', 'summer',
    'refrain', 'drowning', 'pale', 'question', 'identity', 'ego rock', 'king',
    'villain', 'w●rk', 'confrontation', 'alive 2', 'land of lola', 'dynamite',
    'dance the night away', 'catallena', '100% for you', 'loop in june',
    'kick back', 'pretender', 'lemon', 'tomboy', 'joker', 'aizo',
    'error', 'toxic till the end'
}

_PY_MEMBER_TAIL_PAT = (
    r'(?:시즈키\s*토아|Shizuki\s+Toa|코가네\s*랑|Cogane\s+Rang|하나요\s*히요리|Hanayo\s+Hiyori|토키노\s*메리|Tokino\s+Mary|'
    r'사키하네\s*후야|Sakihane\s+Huya|호시미야\s*후야|Hoshimiya\s+Huya|아야츠노\s*유니|Ayatsuno\s+Yuni|'
    r'아이리\s*칸나|Airi\s+Kanna|시라유키\s*히나|Shirayuki\s+Hina|네네코\s*마시로|Neneko\s+Mashiro|'
    r'아카네\s*리제|Akane\s+Lize|아라하시\s*타비|Arahashi\s+Tabi|텐코\s*시부키|Tenko\s+Shibuki|'
    r'아오쿠모\s*린|Aokumo\s+Rin|하나코\s*나나|Hanako\s+Nana|유즈하\s*리코|Yuzuha\s+Riko|'
    r'스텔라이브|StelLive|ABYSS|Clich[eé]|Universe|Mystic|Everlys)'
)

def clean_title(title, raw_title=''):
    if not title:
        return ""
    t = title.strip()
    raw = raw_title.strip() if raw_title else ""
    if re.search(r'where\s*stars\s*begin|별이\s*시작되는\s*곳', f"{t} {raw}", re.IGNORECASE):
        return '별이 시작되는 곳'
    if re.search(r'타상연화|打上花火|쏘아올린\s*불꽃', f"{t} {raw}"):
        return '打上花火 (타상연화)'
    if re.search(r'혁명도중|革命道中', f"{t} {raw}"):
        return '革命道中 (혁명도중)'
    if re.search(r'ch4nge|체인지', f"{t} {raw}", re.IGNORECASE):
        return 'CH4NGE (체인지)'
    if re.search(r'pajama\s*part(?:y|ies)|파자마\s*파티[즈스]?의\s*노래|パジャマパーティーズのうた', f"{t} {raw}", re.IGNORECASE):
        return 'パジャマパーティーズのうた (파자마 파티즈의 노래)'

    # 0. 유튜브 메타데이터, 선행 태그 및 채널/멤버 접두어 제거
    t = re.sub(r'\s*-\s*YouTube$', '', t, flags=re.IGNORECASE)
    for _ in range(2):
        t = re.sub(r'^\s*[\[【\(]\s*(?:Official\s*(?:Audio|MV|Music\s*Video|Video)|4K|UHD|HD|MV|Live|Cover|3D\s*Live|3D\s*Cover)[^\]】\)]*[\]】\)]\s*', '', t, flags=re.IGNORECASE)
    t = re.sub(r'^(?:\[STELLIVE\]\s*(?:ABYSS|Universe|Clich[eé])?\s*[\-\|ㅣ]\s*)', '', t, flags=re.IGNORECASE)
    t = re.sub(r'^(?:스텔라이브\s*\(StelLive\)\s*(?:Clich[eé]|Universe)?\s*[\|Iㅣ]\s*|STELLIVE\s*\(스텔라이브\)\s*|StelLive\s*[\|ㅣ]\s*)', '', t, flags=re.IGNORECASE)
    t = re.sub(r'^(?:스텔라이브\s*\(STELLIVE\)\s*Universe\s*[\|ㅣ]\s*)', '', t, flags=re.IGNORECASE)
    t = re.sub(rf'^{_PY_MEMBER_TAIL_PAT}(?:\s*\([^\)]+\))?\s*(?:\s*(?:x|X|&|,)\s*{_PY_MEMBER_TAIL_PAT}(?:\s*\([^\)]+\))?)*\s*(?:[\|ㅣ:]|\s-\s)\s*', '', t, flags=re.IGNORECASE)

    # 1. 태그 및 커버/아티스트 크레딧 잡음 제거 (구체적 / 멤버 Cover 패턴을 단독 Cover보다 먼저 제거!)
    t = re.sub(r'[\s\|ㅣ/]*[\[【\(]\s*(?:4K|UHD|HD|MV|Live|Official|3D\s*Live)\s*[\]】\)]', '', t, flags=re.IGNORECASE)
    t = re.sub(r'[\/\|ㅣ\-]\s*[^\]】」』\/\|ㅣ\-]*?(?:Cover|불러보았다|歌ってみた|うたってみた|utattemita|Cover곡|커버|MV|Music\s*Video|Official\s*(?:MV|Audio|Video))[\s\S]*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(r'(?<=[\]】」』\)])\s*[^\[\(\]】」』\/\|ㅣ\-]*?(?:Cover|불러보았다|歌ってみた|うたってみた|Cover곡|커버)[\s\S]*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(rf'\s*[\/\|ㅣ]\s*{_PY_MEMBER_TAIL_PAT}[\s\S]*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(rf'\s+\-\s+{_PY_MEMBER_TAIL_PAT}[\s\S]*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(rf'\s*{_PY_MEMBER_TAIL_PAT}\s*(?:\([^\)]*\)\s*)?Cover.*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(r'\s*Official\s*(?:Music\s*Video|Audio|Video|MV)\s*$', '', t, flags=re.IGNORECASE)
    t = re.sub(r'\s*(?:Music\s*Video|MV)\s*$', '', t, flags=re.IGNORECASE)
    t = re.sub(r'[\s\|ㅣ/]*[\[【\(]?(?:3D\s*)?(?:Live\s*)?(?:Cover|불러보았다|歌ってみた|うたってみた|Cover곡|커버)[\]】\)]?.*$', '', t, flags=re.IGNORECASE).strip()
    t = re.sub(r'\s*\((?:Feat|Prod)\.[^\)]+\)', '', t, flags=re.IGNORECASE).strip()

    # 스마트 정규식 A: Nested 일본어 인용구 추출
    m_nested = re.search(r'^([가-힣a-zA-Z0-9\s,\.!\?]+)\s*[\(\[][^\)\]]*?[「『]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!·・、]+)[」』][^\)\]]*?[\)\]]$', t)
    if m_nested:
        kor = m_nested.group(1).strip()
        jap = m_nested.group(2).strip()
        return f"{jap} ({kor})"

    # 스마트 정규식 B: 괄호 내 일본어/원곡자/OST 분리 및 원곡자 [대괄호] 제거
    for _ in range(2):
        m_bracket = re.search(r'^(.+?)\s*(?:\[([^\[\]]+)\]|【([^【】]+)】|「([^「」]+)」|『([^『』]+)』|\(([^\(\)]+)\))$', t)
        if not m_bracket:
            break
        prefix = m_bracket.group(1).strip()
        bracket_ch = '[' if m_bracket.group(2) is not None else ('【' if m_bracket.group(3) is not None else ('「' if m_bracket.group(4) is not None else ('『' if m_bracket.group(5) is not None else '(')))
        inside = (m_bracket.group(2) or m_bracket.group(3) or m_bracket.group(4) or m_bracket.group(5) or m_bracket.group(6) or '').strip()
        if re.search(r'(?i)OST', inside):
            return f"{prefix} ({inside})"
        parts = [p.strip() for p in re.split(r'[\/\|lIㅣ:\-]', inside) if p.strip()]
        jap_part = None
        for p in parts:
            if re.search(r'[\u3040-\u309F\u30A0-\u30FF]', p) or (re.search(r'[\u4E00-\u9FFF]', p) and not re.search(r'[가-힣]', p)):
                jap_part = p
                break
        if jap_part:
            jap_clean = re.sub(r'^[「『\'"“‘]+|[」』\'"”’]+$', '', jap_part).strip()
            if re.search(r'[가-힣]', prefix):
                return f"{jap_clean} ({prefix})"
            return jap_clean
        if bracket_ch in '[【' or re.search(rf'(?:Cover|커버|MV|Official|Feat\.|Prod\.|4K|HD|Live|{_PY_MEMBER_TAIL_PAT})', inside, re.IGNORECASE):
            t = prefix
            continue
        break

    # 2. 파이프 분리 (아티스트 | 곡제목)
    pipe_match = re.match(r'^[^\|ㅣ]+[\|ㅣ]\s*[\'‘"“]([^\'’"”]+)[\'’"”]', t)
    if pipe_match:
        t = pipe_match.group(1).strip()
    else:
        pipe_match2 = re.match(r'^[^\|ㅣ]+[\|ㅣ]\s*([^\|ㅣ\n]+)$', t)
        if pipe_match2 and not re.search(r'cover|보았다|mv|라이브', pipe_match2.group(1), re.IGNORECASE):
            t = pipe_match2.group(1).strip()

    t = re.sub(r'^[\'‘"“](.+)[\'’"”]$', r'\1', t).strip()
    t = re.sub(r'^[\|\-ㅣ/]\s*', '', t)
    t = re.sub(r'\s*[\|\-ㅣ/]$', '', t).strip()

    # 3. 한국어 고유 곡명 표준 정리 (영어 부제 및 한자 제거)
    korean_exact = {
        '히로인이 되고 싶어 (I Want to Be a Heroine)': '히로인이 되고 싶어',
        '삐질게 (BBiJilGe)': '삐질게',
        '여로 (Voyage)': '여로',
        '하나 (夏拏)': '하나',
        'HANA': '하나',
        '최종화 (最終花)': '최종화',
        '최종화 (Acoustic Ver.)': '최종화 (Acoustic Ver.)',
        '내꺼 하는 법 (Aiobahn Remix)': '내꺼 하는 법 (Aiobahn Remix)',
        '여로 (Live Clip)': '여로 (Live Clip)',
        '끝나지 않은 노래': '끝나지 않은 노래',
        '꿈의 카니발': '꿈의 카니발',
        '最終花 (최종화)': '최종화',
        'Wish Me Luck [A journey] - WONPIL(DAY6)': '행운을 빌어 줘',
        '「명일방주: 엔드필드」 리노 EP - 미랫빛 라이더 Mirairo Rider': '미랫빛 라이더',
        'My Sea (아이와 나의 바다) [IU]': '아이와 나의 바다',
        '아이와 나의 바다': '아이와 나의 바다',
        'Atlantis Princess': '아틀란티스 소녀',
        '유성우': '유성우',
        '마음악보': '마음악보',
        '봄꿈': '봄꿈',
        '내꺼 하는 법': '내꺼 하는 법',
        '호랑풍류가': '호랑풍류가 (나와 호랑이님 OST)',
        '호랑풍류가 (나와 호랑이님 OST)': '호랑풍류가 (나와 호랑이님 OST)',
        'Villain Alert': '악당주의보',
        'Villain Alert!': '악당주의보',
        'To You, My Light': '별을 쫓던 빛에게',
        'at the end': '마지막으로',
        'At the end': '마지막으로',
    }
    if t in korean_exact:
        return korean_exact[t]

    full_text = f"{t} {raw}".strip()
    full_lower = full_text.lower()

    if 'hero' in full_lower and 'lucy' in full_lower: return '히어로'
    # 특정 OST 및 뮤지컬 곡
    if 'loop in june' in full_lower: return 'Loop in June (명조:워더링 웨이브 OST)'
    if 'confrontation' in full_lower and '지킬' in full_text: return 'Confrontation (지킬 앤 하이드 OST)'
    if 'alive 2' in full_lower and '지킬' in full_text: return 'Alive 2 (지킬 앤 하이드 OST)'
    if 'land of lola' in full_lower and '킹키부츠' in full_text: return 'Land of Lola (킹키부츠 OST)'
    if '웃는남자' in full_text: return '웃는남자 (뮤지컬 웃는남자 OST)'
    if '여우의 별자리' in full_text and '명조' in full_text: return '여우의 별자리 (명조:워더링 웨이브 OST)'

    # 3D 라이브 특별 곡
    if 'dance the night away' in full_lower: return 'Dance The Night Away'
    if 'dynamite' in full_lower and ('bts' in full_lower or '방탄소년단' in full_text): return 'Dynamite'
    if '까탈레나' in full_text or 'catallena' in full_lower: return '까탈레나'
    if '100% for you' in full_lower or 'キミに100パーセント' in full_text or '너에게 100퍼센트' in full_text: return 'キミに100パーセント (너에게 100퍼센트)'

    # 대표 영어 및 일본어 특별 타이틀 정규화
    if 'deja vu' in full_lower and 'olivia' in full_lower: return 'Deja vu'
    if 'drivers license' in full_lower: return 'drivers license'
    if 'dancehall' in full_lower: return 'Dancehall'
    if 'star trail' in full_lower: return 'STAR TRAIL'
    if 'high hopes' in full_lower: return 'High Hopes'
    if 'acacia' in full_lower and 'bump' in full_lower: return 'Acacia'
    if 'one last kiss' in full_lower: return 'One Last Kiss'
    if 'stellar stellar' in full_lower: return 'Stellar Stellar'
    if 'milky way' in full_lower: return 'Milky Way'
    if 'onegai darling' in full_lower or 'おねがいダーリン' in full_text: return 'おねがいダーリン (부탁해 달링)'
    if 'waste sorting squad' in full_lower or 'gomi bunbetsudan' in full_lower: return 'われら！ゴミ分別隊 (우리! 쓰레기 분리수거단)'
    if 'melt cpk' in full_lower or ('melt' in full_lower and 'supercell' in full_lower): return 'メルト (CPK! Remix)'

    # 후미 아티스트 및 인용구 제거
    t = re.sub(r'\s*-\s*[「『【\[].*?[」』】\]]\s*$', '', t)
    t = re.sub(r'\s*\[(?:타다노\s*카에데|只野\s*楓)[^\]]*\]\s*$', '', t)

    # 영어 제목에 한국어 번역이 괄호로 붙은 경우: 'English (한글)' -> 영어 원문 유지 ('영어제목 미번역' 원칙)
    m_eng_kor = re.match(r'^([a-zA-Z0-9\s\?!\.●\'-]+)\s*\(([가-힣\s\?!\.●\'-]+)\)$', t)
    if m_eng_kor:
        eng_cand = m_eng_kor.group(1).strip()
        eng_low = eng_cand.lower()
        if eng_low in ENGLISH_TITLES_SET or re.match(r'^[a-zA-Z0-9\s\?!\.●\'-]+$', eng_cand):
            if eng_low not in [k.lower() for k in JAPANESE_SONG_MAP.keys()]:
                return eng_cand

    # 영어 곡 원문 보존 (한국어 번역/괄호 미적용)
    t_clean_alnum = re.sub(r'[^a-zA-Z0-9\s\?!\.●]', '', t).strip().lower()
    if t_clean_alnum in ENGLISH_TITLES_SET:
        return t.strip()

    # 아이돌 예외
    if t.strip() in ('아이돌', 'アイドル', '아이돌 (YOASOBI)', 'アイドル (YOASOBI)'):
        return 'アイドル (아이돌)'

    # 일본어 곡 원곡명 (번역명) 매핑 검사
    for key, (orig_jap, kor_trans) in JAPANESE_SONG_MAP.items():
        if key in ('아이돌', 'アイドル'): continue
        if key.lower() == t.lower():
            return f"{orig_jap} ({kor_trans})"

    for key, (orig_jap, kor_trans) in JAPANESE_SONG_MAP.items():
        if key in ('아이돌', 'アイドル'): continue
        pattern = rf'(?:^|[\s\[\(『【]){re.escape(key)}(?:$|[\s\]\)』】])'
        if re.search(pattern, t, re.IGNORECASE):
            return f"{orig_jap} ({kor_trans})"

    # '한글 (일본어)' 형태인 경우 -> '일본어 (한글)'로 역전 정규화!
    m_rev = re.match(r'^([가-힣\s0-9,]+)\s*[\(\[『【]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!、,]+)[\)\]』】]$', t)
    if m_rev:
        return f"{m_rev.group(2).strip()} ({m_rev.group(1).strip()})"

    # 이미 '일본어 (한글)' 형태인 경우 정규화 유지
    m_std = re.match(r'^([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!、,]+)\s*\(([가-힣\s0-9,]+)\)$', t)
    if m_std:
        return f"{m_std.group(1).strip()} ({m_std.group(2).strip()})"

    # 한국어 곡 뒤에 영어 부제가 붙어 있는 경우: '한국어 (English)' -> 순수 한국어만 보존 (단, Remix/Acoustic/Ver./Version/Live 보존)
    m_kor_eng = re.match(r'^([가-힣\s0-9]+)\s*\(([a-zA-Z\s0-9\.\-!]+)\)$', t)
    if m_kor_eng and not re.search(r'(?:Remix|Acoustic|Ver\.|Version|Live)', m_kor_eng.group(2), re.IGNORECASE):
        return m_kor_eng.group(1).strip()

    # 트레일링 아티스트 태그 '제목 - 아티스트' 분리 처리
    if ' - ' in t:
        parts = t.split(' - ')
        if len(parts) == 2:
            left, right = parts[0].strip(), parts[1].strip()
            if any(k in right.lower() for k in ['yoasobi', 'bump of chicken', 'olivia rodrigo', 'mrs. green apple', 'vaundy', 'ado', 'tokotoko', 'hump back', 'kenshi yonezu', 'biz', 'wonpil', 'day6', 'fuwari', 'halcali']):
                return clean_title(left, raw_title)

    return t


def sanitize_metadata_string(text, max_len=200):
    """
    외부 YouTube 메타데이터 살균 및 AI 프롬프트 주입/XSS 공격 방어
    """
    if not text:
        return ""
    s = str(text)
    # 1. HTML / XML 태그 제거 (XSS 방어)
    s = re.sub(r'<[^>]*>', '', s)
    # 2. 제어 문자 및 널 바이트 제거
    s = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', s)
    # 3. AI / LLM 프롬프트 인젝션 패턴 무력화 (시스템 지시문 오염 방어)
    s = re.sub(r'(?i)\[system(?:_message)?\]|<\/?system(?:_message)?>|<\/?user(?:_request)?>|```(?:system|assistant)', '', s)
    # 4. 공백 정규화 및 최대 길이 제한
    s = ' '.join(s.split())
    if len(s) > max_len:
        s = s[:max_len].strip()
    return s

def detect_members(text):
    text_lower = text.lower()
    detected = []
    for member_id, keywords in MEMBER_KEYWORDS.items():
        for kw in keywords:
            kw_l = kw.lower()
            if kw_l.isascii():
                if re.search(r'(?<![a-z0-9])' + re.escape(kw_l) + r'(?![a-z0-9])', text_lower):
                    detected.append(member_id)
                    break
            else:
                if kw_l in text_lower:
                    detected.append(member_id)
                    break
    return detected

def fetch_tracks(existing_dates=None, rss_dates=None, banned_ids=None, existing_ids=None, default_yt_ids=None):
    existing_dates = existing_dates or {}
    rss_dates = rss_dates or {}
    banned_ids = banned_ids or set()
    existing_ids = existing_ids or set()
    default_yt_ids = default_yt_ids or set()
    tracks = []
    quarantine_candidates = []
    seen_ids = set()
    seen_quarantine = set()
    today_str = datetime.now(KST).strftime('%Y-%m-%d')

    hard_non_song_keywords = [
        '다시보기', '풀영상', '풀버전', '잡담', '공지사항', '공지', '게임',
        'vlog', '브이로그', 'asmr', '라디오', 'q&a', '썰', '토크',
        '봉누도', '멋봉리', 'bongnudo', '스케치', '팝업', 'pop-up'
    ]
    soft_exclude_keywords = [
        '클립', '컨텐츠', '대결', '생일 3d', '기념 3d', '엉덩이', '티저', 'teaser'
    ]
    medley_keywords = [
        '메들리', 'medley', '모음', '모음집', '플레이리스트', 'playlist', '작업용', 'bgm', '모음곡', '연속재생'
    ]
    channel_music_regex = re.compile(
        r'cover|mv|original|official|커버|노래|sing|music|feat|3d\s*(?:cover|live\s*cover|live\s*mv)|ost|lyric|가사|ver\.|remix|acoustic|ballad|duet|live',
        re.IGNORECASE
    )

    def record_quarantine(vid, raw_title, uploader, dur, reason):
        if vid in seen_quarantine or vid in banned_ids or vid in existing_ids or vid in default_yt_ids:
            return
        seen_quarantine.add(vid)
        quarantine_candidates.append({
            'id': vid,
            'rawTitle': raw_title,
            'uploader': uploader,
            'duration': int(dur) if dur else 0,
            'reason': sanitize_metadata_string(reason, 80),
            'detectedAt': today_str
        })

    for item in OFFICIAL_SOURCES:
        url = item['url']
        category = item['category']
        default_member = item['defaultMember']
        limit = item.get('limit', 20)
        is_channel = item.get('isChannel', False)

        ydl_opts = {
            'extract_flat': True,
            'playlistend': limit,
            'quiet': True,
            'no_warnings': True,
        }

        print(f"Fetching {category} source: {url}")
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=False)
                entries = info.get('entries') or []
                for entry in entries:
                    vid = entry.get('id')
                    # YouTube Video ID 엄격한 포맷 검증 (공격 페이로드 주입 차단)
                    if not vid or not re.match(r'^[a-zA-Z0-9_-]{11}$', str(vid)):
                        continue
                    raw_title = sanitize_metadata_string(entry.get('title', ''), 200)
                    dur = entry.get('duration') or 0
                    uploader = sanitize_metadata_string(entry.get('uploader', ''), 100)

                    if not vid or vid in seen_ids or vid in banned_ids:
                        continue

                    title_lower = raw_title.lower()
                    if '[private video]' in title_lower or '[deleted video]' in title_lower:
                        continue
                    if '#shorts' in title_lower or 'shorts' in title_lower or '#' in raw_title or (dur > 0 and dur < 50):
                        continue
                    if any(k in title_lower for k in hard_non_song_keywords):
                        continue
                    if any(k in title_lower for k in soft_exclude_keywords):
                        if dur >= 50:
                            record_quarantine(vid, raw_title, uploader, dur, 'keyword_filter')
                        continue
                    if vid != '6mVByQMyxdY' and any(k in title_lower for k in medley_keywords):
                        if dur >= 50:
                            record_quarantine(vid, raw_title, uploader, dur, 'medley_or_playlist_filter')
                        continue

                    categories = entry.get('categories') or []
                    is_music_category = any(str(c).strip().lower() == 'music' for c in categories) if isinstance(categories, list) else False
                    if is_channel and not (channel_music_regex.search(title_lower) or is_music_category):
                        if dur >= 50:
                            record_quarantine(vid, raw_title, uploader, dur, 'channel_keyword_mismatch')
                        continue
                    if dur > 420 and vid not in ('DMk4_4Xytz4', '6mVByQMyxdY'):
                        record_quarantine(vid, raw_title, uploader, dur, 'duration_over_420s')
                        continue

                    seen_ids.add(vid)
                    c_title = clean_title(raw_title, raw_title)
                    members = detect_members(f"{raw_title} {uploader}")
                    if not members:
                        members = [default_member]

                    cover_marker_regex = re.compile(r'(?<![a-zA-Z])(?:cover|covered|utattemita)(?![a-zA-Z])|커버|불러보았다|歌ってみた|うたってみた', re.IGNORECASE)
                    is_cover_marked = bool(cover_marker_regex.search(f"{raw_title} {c_title}"))
                    is_ost = (not is_cover_marked) and bool(re.search(r'(?<![a-zA-Z])(?:OST|O\.S\.T)(?![a-zA-Z])', f"{raw_title} {c_title}", re.IGNORECASE))
                    final_type = 'ost' if is_ost else category

                    track_obj = {
                        'id': vid,
                        'title': c_title or raw_title,
                        'rawTitle': raw_title,
                        'duration': int(dur) if dur else 200,
                        'uploader': uploader,
                        'defaultMember': members[0] if len(members) == 1 else 'group',
                        'members': members,
                        'defaultType': final_type,
                        'titleVerified': True
                    }
                    pub_date = rss_dates.get(vid) or existing_dates.get(vid)
                    if not pub_date:
                        u_date = entry.get('upload_date')
                        if u_date and len(str(u_date)) == 8:
                            pub_date = f"{str(u_date)[:4]}-{str(u_date)[4:6]}-{str(u_date)[6:]}"
                    if pub_date:
                        track_obj['publishedAt'] = pub_date
                    tracks.append(track_obj)
        except Exception as e:
            print(f"Error fetching {url}: {e}", file=sys.stderr)

    return tracks, quarantine_candidates

def main():
    output_path = os.path.join(ROOT_DIR, 'songs-latest.json')

    print(f"Target file: {output_path}")
    banned_ids = load_banned_ids()
    manual_overrides = load_manual_overrides()
    existing_quarantine = load_quarantine()

    existing_tracks = []
    existing_dates = {}
    if os.path.exists(output_path):
        try:
            with open(output_path, 'r', encoding='utf-8') as f:
                old_data = json.load(f)
            existing_tracks = old_data.get('tracks', []) if isinstance(old_data, dict) else []
            for ot in existing_tracks:
                if ot.get('id') and ot.get('publishedAt'):
                    existing_dates[ot['id']] = ot['publishedAt']
        except Exception as e:
            print(f"[Existing Date Load Error] {e}", file=sys.stderr)
    existing_ids = {ot.get('id') for ot in existing_tracks if ot.get('id')}

    # Also skip tracks that are already curated in DEFAULT_SONGS (assets/js/songs.js)
    default_yt_ids = set()
    songs_js_path = os.path.join(ROOT_DIR, 'assets', 'js', 'songs.js')
    if os.path.exists(songs_js_path):
        try:
            with open(songs_js_path, 'r', encoding='utf-8') as f:
                songs_js_txt = f.read()
            default_yt_ids = set(re.findall(r'"youtubeId"\s*:\s*"([a-zA-Z0-9_-]{11})"', songs_js_txt))
        except Exception as e:
            print(f"[DEFAULT_SONGS Load Skip] {e}", file=sys.stderr)

    rss_dates = fetch_rss_kst_dates()
    print(
        f"Loaded {len(rss_dates)} exact KST dates from YouTube RSS feeds, "
        f"{len(existing_tracks)} existing tracks, {len(default_yt_ids)} curated DEFAULT_SONGS, "
        f"{len(banned_ids)} banned IDs, {len(manual_overrides)} manual overrides."
    )
    tracks, quarantine_candidates = fetch_tracks(
        existing_dates=existing_dates,
        rss_dates=rss_dates,
        banned_ids=banned_ids,
        existing_ids=existing_ids,
        default_yt_ids=default_yt_ids
    )
    print(f"Fetched total {len(tracks)} tracks, {len(quarantine_candidates)} quarantine candidate(s).")

    # 검수 큐(data/quarantine.json) 갱신 - 변경이 있을 때만 기록 (최근 50건 유지)
    if quarantine_candidates:
        new_q_map = {q['id']: q for q in quarantine_candidates if q.get('id')}
        kept_existing = [
            q for q in existing_quarantine
            if isinstance(q, dict) and q.get('id') and q['id'] not in new_q_map and q['id'] not in banned_ids
        ]
        merged_quarantine = (quarantine_candidates + kept_existing)[:50]
        if merged_quarantine != existing_quarantine:
            save_quarantine(merged_quarantine)
            print(f"Updated {QUARANTINE_PATH} ({len(merged_quarantine)} item(s)).")

    for t in tracks:
        tid = t.get('id')
        if t.get('mood'):
            t['mood'] = normalize_mood(t['mood'])
        if tid in manual_overrides:
            apply_manual_override(t, manual_overrides[tid])

    # 자가 치유(Self-Healing): sabi-db.json 내 fallback 곡 최대 5곡을 YouTube Heatmap으로 재조회해 자동 승격
    healed_count = 0
    if HAS_SABI_DETECTOR:
        try:
            sabi_db = sabi_detector.load_sabi_db()
            existing_by_id = {ot.get('id'): ot for ot in existing_tracks if ot.get('id')}
            fallback_ids = [
                vid for vid, entry in sabi_db.items()
                if isinstance(entry, dict) and entry.get('source') == 'fallback'
            ][:5]
            if fallback_ids:
                print(f"[Self-Healing] Checking {len(fallback_ids)} fallback track(s) for YouTube Heatmap...")
            sabi_db_dirty = False
            for vid in fallback_ids:
                dur_hint = existing_by_id.get(vid, {}).get('duration')
                hm_res = sabi_detector.detect_heatmap_only(vid, duration=dur_hint)
                if hm_res and hm_res.get('source') == 'heatmap':
                    sabi_db[vid] = hm_res
                    sabi_db_dirty = True
                    healed_count += 1
                    print(f"[Self-Healing] Upgraded {vid} -> heatmap ({hm_res['start']}~{hm_res['end']}s)")
                    if vid in existing_by_id:
                        existing_by_id[vid]['sabi'] = {
                            'start': int(hm_res['start']),
                            'end': int(hm_res['end']),
                            'source': 'heatmap'
                        }
            if sabi_db_dirty:
                sabi_detector.save_sabi_db(sabi_db)
        except Exception as e:
            print(f"[Self-Healing Skip] {e}", file=sys.stderr)

    newly_discovered = [
        t for t in tracks
        if t.get('id') and t['id'] not in existing_ids and t['id'] not in default_yt_ids
    ]

    if existing_tracks and not newly_discovered and healed_count == 0:
        print("No new tracks found; preserving existing songs-latest.json and OTA hashes.")
        return

    # 신규 곡에 대해 3중 자동 사비 추출 + 수동 오버라이드 최종 보장
    for t in newly_discovered:
        tid = t.get('id')
        dur = t.get('duration') or 200
        if 'sabi' not in t and HAS_SABI_DETECTOR:
            try:
                sb_res = sabi_detector.detect_sabi(tid, duration=dur, save=True)
                t['sabi'] = {
                    'start': int(sb_res['start']),
                    'end': int(sb_res['end']),
                    'source': sb_res['source']
                }
            except Exception as e:
                print(f"[Sabi Detect Skip] {tid}: {e}", file=sys.stderr)
        if t.get('mood'):
            t['mood'] = normalize_mood(t['mood'])
        t['titleVerified'] = True
        if tid in manual_overrides:
            apply_manual_override(t, manual_overrides[tid])

    merged_tracks = (newly_discovered + existing_tracks)[:150] if existing_tracks else tracks

    payload = {
        'success': True,
        'count': len(merged_tracks),
        'updatedAt': datetime.now(timezone.utc).isoformat(),
        'tracks': merged_tracks
    }

    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + '\n'
    serialized_bytes = serialized.replace('\r\n', '\n').encode('utf-8')
    new_sha256 = hashlib.sha256(serialized_bytes).hexdigest()

    with open(output_path, 'wb') as f:
        f.write(serialized_bytes)

    mobile_output_path = os.path.join(ROOT_DIR, 'mobile', 'songs-latest.json')
    with open(mobile_output_path, 'wb') as f:
        f.write(serialized_bytes)

    # Keep OTA manifest SHA-256 hashes strictly synchronized with songs-latest.json
    for vrel in ('version.json', os.path.join('mobile', 'version.json')):
        vpath = os.path.join(ROOT_DIR, vrel)
        if not os.path.exists(vpath):
            continue
        try:
            with open(vpath, 'r', encoding='utf-8') as f:
                vdata = json.load(f)
            if isinstance(vdata.get('fileHashes'), dict):
                vdata['fileHashes']['songs-latest.json'] = new_sha256
            if isinstance(vdata.get('pcFileHashes'), dict):
                vdata['pcFileHashes']['songs-latest.json'] = new_sha256
            vbytes = (json.dumps(vdata, ensure_ascii=False, indent=2)).replace('\r\n', '\n').encode('utf-8')
            with open(vpath, 'wb') as f:
                f.write(vbytes)
            print(f"Updated SHA-256 hash for songs-latest.json in {vrel}: {new_sha256[:12]}...")
        except Exception as e:
            print(f"[Manifest Hash Update Error] {vrel}: {e}", file=sys.stderr)

    print(f"Successfully merged {len(newly_discovered)} new track(s); total {len(merged_tracks)} tracks in {output_path} and {mobile_output_path}.")

if __name__ == '__main__':
    main()
