/**
 * StellPlay - 스텔라이브 공식 정규/커버/피처링 전곡 데이터베이스 (v3.0 Official Only)
 * - 비공식/팬/AI 편곡 100% 영구 제거 완료
 * - 멤버 공식 채널 및 스텔라이브 공식 채널 정식 음원 전수 탑재
 * - 클리셰(Cliché) 1st EP 『Colorful Strokes』 최신 오리지널 전곡 수록
 * - 멤버별 모던 컬러/이니셜 아바타 메타데이터
 */

const MEMBERS = {
    all: {
        id: 'all',
        name: '전체 (All)',
        initial: 'ALL',
        gen: 'all',
        color: '#7c5cfc',
        glow: 'rgba(124, 92, 252, 0.45)',
        desc: '스텔라이브 전곡 모음'
    },
    group: {
        id: 'group',
        name: '단체 & 유닛',
        initial: 'UNIT',
        gen: 'group',
        color: '#5c7cfa',
        glow: 'rgba(92, 124, 250, 0.45)',
        desc: '스텔라이브 공식 단체 및 유닛 곡'
    },
    // 1기 에버리스 (Everlys)
    yuni: {
        id: 'yuni',
        name: '아야츠노 유니',
        initial: '유니',
        nameEn: 'Ayatsuno Yuni',
        gen: 'g1',
        genName: '1기 Everlys',
        color: '#dfa8c6',
        glow: 'rgba(223, 168, 198, 0.38)',
        desc: '유니콘 요정, 통통 튀는 독보적 음색'
    },
    huya: {
        id: 'huya',
        name: '사키하네 후야',
        initial: '후야',
        nameEn: 'Sakihane Huya',
        gen: 'g1',
        genName: '1기 Everlys',
        color: '#8b5bb5',
        glow: 'rgba(139, 91, 181, 0.38)',
        desc: '에버리스의 새로운 목소리, 청아하고 다채로운 보컬'
    },
    kanna: {
        id: 'kanna',
        name: '아이리 칸나',
        initial: '칸나',
        nameEn: 'Airi Kanna',
        gen: 'g1',
        genName: '1기 Everlys (명예)',
        color: '#4a67a8',
        glow: 'rgba(74, 103, 168, 0.38)',
        desc: '용족의 후예, 파워풀한 감성 보컬'
    },
    // 2기 유니버스 (Universe)
    hina: {
        id: 'hina',
        name: '시라유키 히나',
        initial: '히나',
        nameEn: 'Shirayuki Hina',
        gen: 'g2',
        genName: '2기 Universe',
        color: '#d9c87a',
        glow: 'rgba(217, 200, 122, 0.36)',
        desc: '천상의 목소리, 따스하고 맑은 감성 보컬'
    },
    mashiro: {
        id: 'mashiro',
        name: '네네코 마시로',
        initial: '마시로',
        nameEn: 'Neneko Mashiro',
        gen: 'g2',
        genName: '2기 Universe',
        color: '#94a3b8',
        glow: 'rgba(148, 163, 184, 0.38)',
        desc: '투명하고 순수한 음색, 포근한 힐링 보이스'
    },
    lize: {
        id: 'lize',
        name: '아카네 리제',
        initial: '리제',
        nameEn: 'Akane Lize',
        gen: 'g2',
        genName: '2기 Universe',
        color: '#cf6666',
        glow: 'rgba(207, 102, 102, 0.38)',
        desc: '시원한 사이다 고음, 폭발적인 락 스피릿'
    },
    tabi: {
        id: 'tabi',
        name: '아라하시 타비',
        initial: '타비',
        nameEn: 'Arahashi Tabi',
        gen: 'g2',
        genName: '2기 Universe',
        color: '#68a8cc',
        glow: 'rgba(104, 168, 204, 0.38)',
        desc: '감미로운 미성, 편안하고 서정적인 보컬'
    },
    // 3기 클리셰 (Cliché)
    shibuki: {
        id: 'shibuki',
        name: '텐코 시부키',
        initial: '시부키',
        nameEn: 'Tenko Shibuki',
        gen: 'g3',
        genName: '3기 Cliché',
        color: '#aa84d6',
        glow: 'rgba(170, 132, 214, 0.38)',
        desc: '활기찬 에너지, 직진하는 청춘 락 보컬'
    },
    rin: {
        id: 'rin',
        name: '아오쿠모 린',
        initial: '린',
        nameEn: 'Aokumo Rin',
        gen: 'g3',
        genName: '3기 Cliché',
        color: '#5c85c9',
        glow: 'rgba(92, 133, 201, 0.38)',
        desc: '탁월한 리듬감, 힙합과 락을 넘나드는 음색'
    },
    nana: {
        id: 'nana',
        name: '하나코 나나',
        initial: '나나',
        nameEn: 'Hanako Nana',
        gen: 'g3',
        genName: '3기 Cliché',
        color: '#cf6d9c',
        glow: 'rgba(207, 109, 156, 0.38)',
        desc: '부드러운 하모니와 파워풀 R&B 보컬'
    },
    riko: {
        id: 'riko',
        name: '유즈하 리코',
        initial: '리코',
        nameEn: 'Yuzuha Riko',
        gen: 'g3',
        genName: '3기 Cliché',
        color: '#89b55c',
        glow: 'rgba(137, 181, 92, 0.38)',
        desc: '싱그럽고 매력적인 팝 보이스'
    },
    // 4기 어비스 (Abyss)
    toa: {
        id: 'toa',
        name: '시즈키 토아',
        initial: '토아',
        nameEn: 'Shizuki Toa',
        gen: 'g4',
        genName: '4기 Abyss',
        color: '#cc5c94',
        glow: 'rgba(204, 92, 148, 0.4)',
        desc: '어비스의 핫핑크 보컬, 강렬하고 매혹적인 음색',
        youtubeUrl: 'https://www.youtube.com/@ShizukiToa'
    },
    rang: {
        id: 'rang',
        name: '코가네 랑',
        initial: '랑',
        nameEn: 'Cogane Rang',
        gen: 'g4',
        genName: '4기 Abyss',
        color: '#a6744c',
        glow: 'rgba(166, 116, 76, 0.38)',
        desc: '어비스의 브라운 보컬, 깊이 있고 따뜻한 음색',
        youtubeUrl: 'https://www.youtube.com/@coganerang'
    },
    hiyori: {
        id: 'hiyori',
        name: '하나요 히요리',
        initial: '히요리',
        nameEn: 'Hanayo Hiyori',
        gen: 'g4',
        genName: '4기 Abyss',
        color: '#d98bb2',
        glow: 'rgba(217, 139, 178, 0.38)',
        desc: '어비스의 파스텔 핑크 보컬, 사랑스럽고 화사한 음색',
        youtubeUrl: 'https://www.youtube.com/@HanayoHiyori'
    },
    mary: {
        id: 'mary',
        name: '토키노 메리',
        initial: '메리',
        nameEn: 'Tokino Mary',
        gen: 'g4',
        genName: '4기 Abyss',
        color: '#ccb056',
        glow: 'rgba(204, 176, 86, 0.38)',
        desc: '어비스의 옐로우 보컬, 밝고 빛나는 에너지',
        youtubeUrl: 'https://www.youtube.com/@TokinoMaryChannel'
    }
};

const GENERATIONS = [
    { id: 'all', name: '전체 (All)' },
    { id: 'group', name: '단체 & 유닛' },
    { id: 'g1', name: '1기 Everlys' },
    { id: 'g2', name: '2기 Universe' },
    { id: 'g3', name: '3기 Cliché' },
    { id: 'g4', name: '4기 Abyss' }
];

const DEFAULT_SONGS = [
    {
        "id": "stel-GTraRQ0DKo8",
        "title": "パジャマパーティーズのうた (파자마 파티즈의 노래)",
        "artist": "네네코 마시로 x 아야츠노 유니 x 사키하네 후야 x 텐코 시부키",
        "originalArtist": "파자마 파티즈 (Pajama Parties / 치이카와 OST)",
        "type": "cover",
        "gen": "group",
        "members": [
            "mashiro",
            "yuni",
            "huya",
            "shibuki"
        ],
        "youtubeId": "GTraRQ0DKo8",
        "duration": 220,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: パジャマパーティーズのうた (파자마 파티즈의 노래)"
        },
        "publishedAt": "2027-01-02",
        "mood": "bright"
    },
    {
        "id": "stel-9yvSsAlbUIY",
        "title": "첫소리 (ハジメテノオト)",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "malo (feat. 하츠네 미쿠)",
        "type": "cover",
        "gen": "group",
        "members": [
            "group",
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "9yvSsAlbUIY",
        "duration": 292,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: 첫소리 (ハジメテノオト)"
        },
        "publishedAt": "2027-01-01",
        "mood": "chill"
    },
    {
        "id": "stel-7UU7g7eKpUw",
        "title": "아오쿠모 린의 보카로 냉동고 (보카로 메들리)",
        "artist": "아오쿠모 린",
        "originalArtist": "보카로 8곡 메들리 (모니터링 외 7곡)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "7UU7g7eKpUw",
        "duration": 1698,
        "sabi": {
            "start": 60,
            "end": 96,
            "title": "후렴구: 아오쿠모 린의 보카로 냉동고"
        },
        "publishedAt": "2026-12-31",
        "mood": "chill"
    },
    {
        "id": "stel-bgUIxaeJGws",
        "title": "비밀의 화원 (Secret Garden)",
        "artist": "사키하네 후야",
        "originalArtist": "아이유 (IU)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "bgUIxaeJGws",
        "duration": 224,
        "sabi": {
            "start": 63,
            "end": 99,
            "title": "후렴구: 비밀의 화원"
        },
        "publishedAt": "2026-12-30",
        "mood": "chill"
    },
    {
        "id": "stel-C9J1wADTHWs",
        "title": "Whoo",
        "artist": "네네코 마시로",
        "originalArtist": "위수 (WISUE)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "C9J1wADTHWs",
        "duration": 184,
        "sabi": {
            "start": 51,
            "end": 87,
            "title": "후렴구: Whoo"
        },
        "publishedAt": "2026-12-25",
        "mood": "chill"
    },
    {
        "id": "stel--ZzdM-prO8w",
        "title": "10,000 Hours",
        "artist": "아라하시 타비",
        "originalArtist": "Dan + Shay, Justin Bieber",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "-ZzdM-prO8w",
        "duration": 173,
        "sabi": {
            "start": 47,
            "end": 83,
            "title": "후렴구: 10,000 Hours"
        },
        "publishedAt": "2026-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-6wW4LMeLkjw",
        "title": "回る空うさぎ (회전하는 하늘 토끼)",
        "artist": "텐코 시부키",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "6wW4LMeLkjw",
        "duration": 174,
        "sabi": {
            "start": 48,
            "end": 84,
            "title": "후렴구: 回る空うさぎ"
        },
        "publishedAt": "2026-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-9FNFLI3izMo",
        "title": "Santa Tell Me",
        "artist": "하나코 나나",
        "originalArtist": "Ariana Grande",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "9FNFLI3izMo",
        "duration": 204,
        "sabi": {
            "start": 57,
            "end": 93,
            "title": "후렴구: Santa Tell Me"
        },
        "publishedAt": "2026-12-24",
        "mood": "bright"
    },
    {
        "id": "stel-rZux_UZC9RI",
        "title": "Christmas just makes me happy (Special Performance Ver.)",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Special Performance)",
        "type": "original",
        "gen": "group",
        "members": [
            "group",
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko",
            "toa",
            "rang",
            "hiyori",
            "mary"
        ],
        "youtubeId": "rZux_UZC9RI",
        "duration": 221,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: Christmas just makes me happy"
        },
        "publishedAt": "2026-12-24",
        "mood": "bright"
    },
    {
        "id": "stel-vxcPsriAAj0",
        "title": "瞬き (깜빡임)",
        "artist": "유즈하 리코",
        "originalArtist": "back number",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "vxcPsriAAj0",
        "duration": 326,
        "sabi": {
            "start": 93,
            "end": 129,
            "title": "후렴구: 瞬き (깜빡임)"
        },
        "publishedAt": "2026-12-24",
        "mood": "chill"
    },
    {
        "id": "stel-qz_kWk2clkM",
        "title": "Must Have Love",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "브라운아이드걸스 · SG워너비",
        "type": "cover",
        "gen": "group",
        "members": [
            "group",
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko",
            "toa",
            "rang",
            "hiyori",
            "mary"
        ],
        "youtubeId": "qz_kWk2clkM",
        "duration": 263,
        "sabi": {
            "start": 99,
            "end": 135,
            "title": "후렴구: Must Have Love"
        },
        "publishedAt": "2026-12-28",
        "mood": "bright"
    },
    {
        "id": "stel-vPYXOD9Q-Ek",
        "title": "생명의 꽃",
        "artist": "아카네 리제",
        "originalArtist": "아주르 프로밀리아 미나모토 치요 공식 협업 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "vPYXOD9Q-Ek",
        "duration": 155,
        "sabi": {
            "start": 39,
            "end": 75,
            "title": "후렴구: 생명의 꽃"
        },
        "publishedAt": "2026-12-22",
        "mood": "upbeat"
    },
    {
        "id": "stel-y8IsPXkhjwM",
        "title": "Burning Line",
        "artist": "유즈하 리코 × 사키하네 후야",
        "originalArtist": "이터널 리턴 Super Masters 공식 OST",
        "type": "ost",
        "gen": "group",
        "members": [
            "riko",
            "huya"
        ],
        "youtubeId": "y8IsPXkhjwM",
        "duration": 234,
        "sabi": {
            "start": 60,
            "end": 96,
            "title": "후렴구: Burning Line"
        },
        "publishedAt": "2026-12-21",
        "mood": "upbeat"
    },
    {
        "id": "stel-P030aTaTgyY",
        "title": "APPETITE",
        "artist": "토키노 메리",
        "originalArtist": "명조: 워더링 웨이브 안나 공식 협업 OST",
        "type": "ost",
        "gen": "g4",
        "members": [
            "mary"
        ],
        "youtubeId": "P030aTaTgyY",
        "duration": 175,
        "sabi": {
            "start": 51,
            "end": 87,
            "title": "후렴구: APPETITE"
        },
        "publishedAt": "2026-12-21",
        "mood": "upbeat"
    },
    {
        "id": "stel-FyfWg4CLLJE",
        "title": "FANFARE!",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Our Little Christmas)",
        "type": "original",
        "gen": "group",
        "members": [
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko",
            "toa",
            "rang",
            "hiyori",
            "mary"
        ],
        "youtubeId": "FyfWg4CLLJE",
        "duration": 166,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: FANFARE!"
        },
        "publishedAt": "2026-12-21",
        "mood": "bright"
    },
    {
        "id": "stel-UwtJiwxKfGU",
        "title": "Christmas just makes me happy",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Our Little Christmas)",
        "type": "original",
        "gen": "group",
        "members": [
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko",
            "toa",
            "rang",
            "hiyori",
            "mary"
        ],
        "youtubeId": "UwtJiwxKfGU",
        "duration": 215,
        "sabi": {
            "start": 75,
            "end": 111,
            "title": "후렴구: Christmas just makes me happy"
        },
        "publishedAt": "2026-12-21",
        "mood": "bright"
    },
    {
        "id": "stel-uZELKBLxx5k",
        "title": "紅蓮華 (홍련화)",
        "artist": "토키노 메리",
        "originalArtist": "LiSA",
        "type": "cover",
        "gen": "g4",
        "members": [
            "mary"
        ],
        "youtubeId": "uZELKBLxx5k",
        "duration": 237,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: 紅蓮華 (홍련화)"
        },
        "publishedAt": "2026-12-16",
        "mood": "upbeat"
    },
    {
        "id": "stel-wdoM12AJtpk",
        "title": "야라라라",
        "artist": "아카네 리제",
        "originalArtist": "ABM",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "wdoM12AJtpk",
        "duration": 155,
        "sabi": {
            "start": 93,
            "end": 129,
            "title": "후렴구: 야라라라"
        },
        "publishedAt": "2026-12-13",
        "mood": "upbeat"
    },
    {
        "id": "stel-TCPva25tZg8",
        "title": "ねむるまち (잠드는 거리)",
        "artist": "하나코 나나",
        "originalArtist": "くじら (feat. yama)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "TCPva25tZg8",
        "duration": 198,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: ねむるまち (잠드는 거리)"
        },
        "publishedAt": "2026-12-12",
        "mood": "chill"
    },
    {
        "id": "stel-FQbUxtR2kuM",
        "title": "ERROR",
        "artist": "유즈하 리코",
        "originalArtist": "niki",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "FQbUxtR2kuM",
        "duration": 235,
        "sabi": {
            "start": 137,
            "end": 173,
            "title": "후렴구: ERROR"
        },
        "publishedAt": "2026-11-30",
        "mood": "upbeat"
    },
    {
        "id": "stel-2h-xow2kpDs",
        "title": "時ノ雨、最終戦争 (시간의 비, 최종전쟁)",
        "artist": "토키노 메리",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g4",
        "members": [
            "mary"
        ],
        "youtubeId": "2h-xow2kpDs",
        "duration": 222,
        "sabi": {
            "start": 133,
            "end": 169,
            "title": "후렴구: 時ノ雨、最終戦争 (시간의 비, 최종전쟁)"
        },
        "publishedAt": "2026-11-29",
        "mood": "chill"
    },
    {
        "id": "stel-rFOYNcD51S0",
        "title": "Toxic till the end",
        "artist": "아오쿠모 린",
        "originalArtist": "로제 (ROSÉ)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "rFOYNcD51S0",
        "duration": 158,
        "sabi": {
            "start": 95,
            "end": 131,
            "title": "후렴구: Toxic till the end"
        },
        "publishedAt": "2026-11-28",
        "mood": "groovy"
    },
    {
        "id": "stel-BWNQ5n8ONBk",
        "title": "별빛 걸음 (Starlight Step)",
        "artist": "시라유키 히나",
        "originalArtist": "아주르 프로밀리아 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "BWNQ5n8ONBk",
        "duration": 210,
        "sabi": {
            "start": 101,
            "end": 137,
            "title": "후렴구: 별빛 걸음 (Starlight Step)"
        },
        "publishedAt": "2026-11-27",
        "mood": "bright"
    },
    {
        "id": "stel-QuPmTX-GcAU",
        "title": "HELP!!",
        "artist": "시즈키 토아",
        "originalArtist": "Kobo Kanaeru (코보 카나에루)",
        "type": "cover",
        "gen": "g4",
        "members": [
            "toa"
        ],
        "youtubeId": "QuPmTX-GcAU",
        "duration": 188,
        "sabi": {
            "start": 101,
            "end": 137,
            "title": "후렴구: HELP!!"
        },
        "publishedAt": "2026-11-22",
        "mood": "upbeat"
    },
    {
        "id": "stel-lae-GcDKZjo",
        "title": "자그만 기적 (A Tiny Miracle)",
        "artist": "아야츠노 유니",
        "originalArtist": "호랑이 들어와요 2 OP (애니메이션 OST)",
        "type": "ost",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "lae-GcDKZjo",
        "duration": 81,
        "sabi": {
            "start": 38,
            "end": 74,
            "title": "후렴구: 자그만 기적"
        },
        "publishedAt": "2026-11-20",
        "mood": "bright"
    },
    {
        "id": "stel-8lD-6Xyq4Lg",
        "title": "발랄라이카 (BALALAIKA)",
        "artist": "하나코 나나",
        "originalArtist": "9Lana",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "8lD-6Xyq4Lg",
        "duration": 192,
        "sabi": {
            "start": 122,
            "end": 158,
            "title": "후렴구: 발랄라이카"
        },
        "publishedAt": "2026-11-11",
        "mood": "upbeat"
    },
    {
        "id": "stel-Z5N_XqM9Nl8",
        "title": "BUMPA",
        "artist": "네네코 마시로",
        "originalArtist": "비비 (BIBI)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "Z5N_XqM9Nl8",
        "duration": 216,
        "sabi": {
            "start": 132,
            "end": 168,
            "title": "후렴구: BUMPA"
        },
        "publishedAt": "2026-11-08",
        "mood": "dreamy"
    },
    {
        "id": "stel-TM-uVDKQxhg",
        "title": "Loveit?",
        "artist": "유즈하 리코",
        "originalArtist": "biz × ZERA feat. LOLUET",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "TM-uVDKQxhg",
        "duration": 155,
        "sabi": {
            "start": 74,
            "end": 110,
            "title": "후렴구: Loveit?"
        },
        "publishedAt": "2026-11-07",
        "mood": "upbeat"
    },
    {
        "id": "stel-liPEQZJLQh4",
        "title": "로스트원의 호곡 (ロストワンの号哭)",
        "artist": "아카네 리제",
        "originalArtist": "Neru feat. 鏡音リン",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "liPEQZJLQh4",
        "duration": 217,
        "sabi": {
            "start": 139,
            "end": 175,
            "title": "후렴구: 로스트원의 호곡"
        },
        "publishedAt": "2026-11-06",
        "mood": "upbeat"
    },
    {
        "id": "stel-qNOFi7GzpfM",
        "title": "괴도 F의 대본 ~사라진 다이아몬드의 수수께끼~ (怪盗Fの台本〜消えたダイヤの謎〜)",
        "artist": "스텔라이브",
        "originalArtist": "ひとしずく×やま△ (Hitoshizuku-P × Yama△)",
        "type": "cover",
        "gen": "group",
        "members": [
            "yuni",
            "huya",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "qNOFi7GzpfM",
        "duration": 246,
        "sabi": {
            "start": 91,
            "end": 127,
            "title": "후렴구: 괴도 F의 대본"
        },
        "publishedAt": "2026-10-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-v2qdpBGHUrE",
        "title": "オツキミリサイタル (달맞이 리사이틀)",
        "artist": "네네코 마시로",
        "originalArtist": "IA / 진 (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "v2qdpBGHUrE",
        "duration": 227,
        "sabi": {
            "start": 148,
            "end": 184,
            "title": "후렴구: オツキミリサイタル (달맞이 리사이틀)"
        },
        "publishedAt": "2026-10-25",
        "mood": "bright"
    },
    {
        "id": "stel-SRMTyNLUnZY",
        "title": "Letters to me",
        "artist": "사키하네 후야",
        "originalArtist": "이환 공식 협업 OST",
        "type": "ost",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "SRMTyNLUnZY",
        "duration": 250,
        "sabi": {
            "start": 168,
            "end": 204,
            "title": "후렴구: Letters to me"
        },
        "publishedAt": "2026-10-23",
        "mood": "emotional"
    },
    {
        "id": "stel-LmOl01G4DR4",
        "title": "打上花火 (타상연화)",
        "artist": "시라유키 히나 & 아오쿠모 린",
        "originalArtist": "DAOKO × 요네즈 켄시",
        "type": "cover",
        "gen": "group",
        "members": [
            "hina",
            "rin"
        ],
        "youtubeId": "LmOl01G4DR4",
        "duration": 289,
        "sabi": {
            "start": 149,
            "end": 185,
            "title": "후렴구: 타상연화"
        },
        "publishedAt": "2026-10-21",
        "mood": "upbeat"
    },
    {
        "id": "stel-3Xf1Wt7Z-RY",
        "title": "革命道中 (혁명도중)",
        "artist": "텐코 시부키",
        "originalArtist": "アイナ・ジ・エンド (AiNA THE END)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "3Xf1Wt7Z-RY",
        "duration": 197,
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "후렴구: 혁명도중"
        },
        "publishedAt": "2026-10-20",
        "mood": "upbeat"
    },
    {
        "id": "stel-EKEts5IShas",
        "title": "별이 시작되는 곳",
        "artist": "어비스 (ABYSS 4기생)",
        "originalArtist": "스텔라이브 4기생 어비스 오리지널 (Original)",
        "type": "original",
        "gen": "g4",
        "members": [
            "toa",
            "rang",
            "hiyori",
            "mary"
        ],
        "youtubeId": "EKEts5IShas",
        "duration": 207,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: 별이 시작되는 곳"
        },
        "publishedAt": "2026-10-20",
        "mood": "bright"
    },
    {
        "id": "stel-VuyZF2VYAfU",
        "title": "CH4NGE (체인지)",
        "artist": "유즈하 리코",
        "originalArtist": "Giga",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "VuyZF2VYAfU",
        "duration": 133,
        "sabi": {
            "start": 64,
            "end": 100,
            "title": "사비구간: CH4NGE"
        },
        "publishedAt": "2026-10-19",
        "mood": "groovy"
    },
    {
        "id": "stel-VjLC811FeTc",
        "title": "おじゃま虫 (방해쟁이)",
        "artist": "네네코 마시로",
        "originalArtist": "DECO*27 (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "VjLC811FeTc",
        "duration": 225,
        "sabi": {
            "start": 126,
            "end": 162,
            "title": "후렴구: おじゃま虫 (방해쟁이)"
        },
        "publishedAt": "2026-10-18",
        "mood": "bright"
    },
    {
        "id": "stel-ObfmBcrG6D4",
        "title": "愛の詩 (사랑의 시)",
        "artist": "네네코 마시로",
        "originalArtist": "LamazeP (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "ObfmBcrG6D4",
        "duration": 227,
        "sabi": {
            "start": 79,
            "end": 115,
            "title": "후렴구: 愛の詩 (사랑의 시)"
        },
        "publishedAt": "2026-10-17",
        "mood": "dreamy"
    },
    {
        "id": "stel-rKQptWhAvO0",
        "title": "東京テディベア (도쿄 테디베어)",
        "artist": "토키노 메리",
        "originalArtist": "Neru",
        "type": "cover",
        "gen": "g4",
        "members": [
            "mary"
        ],
        "youtubeId": "rKQptWhAvO0",
        "duration": 194,
        "sabi": {
            "start": 134,
            "end": 170,
            "title": "후렴구: 도쿄 테디베어"
        },
        "publishedAt": "2026-10-16",
        "mood": "upbeat"
    },
    {
        "id": "stel-ouKcRBeyKbk",
        "title": "ゆうれいになりたい (유령이 되고싶어)",
        "artist": "하나요 히요리",
        "originalArtist": "유이카 (Yuika)",
        "type": "cover",
        "gen": "g4",
        "members": [
            "hiyori"
        ],
        "youtubeId": "ouKcRBeyKbk",
        "duration": 243,
        "sabi": {
            "start": 99,
            "end": 135,
            "title": "후렴구: 유령이 되고싶어"
        },
        "publishedAt": "2026-10-16",
        "mood": "chill"
    },
    {
        "id": "stel-iAoU1UGPoXc",
        "title": "호랑풍류가 (나와 호랑이님 OST)",
        "artist": "코가네 랑",
        "originalArtist": "나와 호랑이님 OST",
        "type": "cover",
        "gen": "g4",
        "members": [
            "rang"
        ],
        "youtubeId": "iAoU1UGPoXc",
        "duration": 253,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: 호랑풍류가"
        },
        "publishedAt": "2026-10-15",
        "mood": "bright"
    },
    {
        "id": "stel-MZNKiadMo3U",
        "title": "第六感 (제육감)",
        "artist": "시즈키 토아",
        "originalArtist": "Reol",
        "type": "cover",
        "gen": "g4",
        "members": [
            "toa"
        ],
        "youtubeId": "MZNKiadMo3U",
        "duration": 195,
        "sabi": {
            "start": 124,
            "end": 160,
            "title": "후렴구: 제육감"
        },
        "publishedAt": "2026-10-15",
        "mood": "upbeat"
    },
    {
        "id": "stel-JLM7z8afU4s",
        "title": "ア・プリオリ (아 프리오리)",
        "artist": "아오쿠모 린",
        "originalArtist": "Mrs. GREEN APPLE",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "JLM7z8afU4s",
        "duration": 206,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: 아 프리오리"
        },
        "publishedAt": "2026-10-12",
        "mood": "upbeat"
    },
    {
        "id": "stel-fXoGiuE6e-I",
        "title": "Loop in June (명조:워더링 웨이브 OST)",
        "artist": "시라유키 히나",
        "originalArtist": "명조:워더링 웨이브 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "fXoGiuE6e-I",
        "duration": 220,
        "sabi": {
            "start": 69,
            "end": 105,
            "title": "후렴구: Loop in June"
        },
        "publishedAt": "2026-10-11",
        "mood": "bright"
    },
    {
        "id": "stel-bmFg-paLaMI",
        "title": "ブレインロット (브레인 롯)",
        "artist": "하나코 나나",
        "originalArtist": "도쿄 마나카 (Tokyo Manaka) feat. 카사네 테토",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "bmFg-paLaMI",
        "duration": 125,
        "sabi": {
            "start": 69,
            "end": 105,
            "title": "후렴구: 브레인 롯"
        },
        "publishedAt": "2026-10-11",
        "mood": "cute"
    },
    {
        "id": "stel-kNzGpNEdBqw",
        "title": "オーバーライド (오버라이드)",
        "artist": "아야츠노 유니",
        "originalArtist": "吉田夜世 (요시다 야세이)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "kNzGpNEdBqw",
        "duration": 139,
        "sabi": {
            "start": 32,
            "end": 68,
            "title": "후렴구: 오버라이드"
        },
        "publishedAt": "2026-10-09",
        "mood": "cute"
    },
    {
        "id": "stel-Qi_JLmXBFFo",
        "title": "不可幸力 (불가행력)",
        "artist": "아오쿠모 린",
        "originalArtist": "Vaundy",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "Qi_JLmXBFFo",
        "duration": 201,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: 불가행력"
        },
        "publishedAt": "2026-09-30",
        "mood": "chill"
    },
    {
        "id": "stel-OlJ-7k9Trm0",
        "title": "Confrontation (지킬 앤 하이드 OST)",
        "artist": "네네코 마시로",
        "originalArtist": "뮤지컬 지킬 앤 하이드 OST",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "OlJ-7k9Trm0",
        "duration": 224,
        "sabi": {
            "start": 76,
            "end": 112,
            "title": "후렴구: Confrontation"
        },
        "publishedAt": "2026-09-27",
        "mood": "upbeat"
    },
    {
        "id": "stel-Qngf5HNfl6Q",
        "title": "少女レイ (소녀레이)",
        "artist": "시라유키 히나 x 유즈하 리코",
        "originalArtist": "みきとP (MikitoP)",
        "type": "cover",
        "gen": "group",
        "members": [
            "hina",
            "riko"
        ],
        "youtubeId": "Qngf5HNfl6Q",
        "duration": 290,
        "sabi": {
            "start": 190,
            "end": 226,
            "title": "후렴구: 소녀레이"
        },
        "publishedAt": "2026-09-27",
        "mood": "chill"
    },
    {
        "id": "stel-Da77IyHlwao",
        "title": "웃는남자 (뮤지컬 웃는남자 OST)",
        "artist": "네네코 마시로",
        "originalArtist": "뮤지컬 웃는남자 OST",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "Da77IyHlwao",
        "duration": 221,
        "sabi": {
            "start": 126,
            "end": 162,
            "title": "후렴구: 웃는남자"
        },
        "publishedAt": "2026-09-26",
        "mood": "chill"
    },
    {
        "id": "stel-FzefgoF26Ac",
        "title": "여우의 별자리 (명조:워더링 웨이브 OST)",
        "artist": "아카네 리제",
        "originalArtist": "명조: 워더링 웨이브 선약 방송국 EP 3.7 공식 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "FzefgoF26Ac",
        "duration": 218,
        "sabi": {
            "start": 144,
            "end": 180,
            "title": "후렴구: 여우의 별자리"
        },
        "publishedAt": "2026-09-26",
        "mood": "chill"
    },
    {
        "id": "stel-j_RAn7yvq_0",
        "title": "Alive 2 (지킬 앤 하이드 OST)",
        "artist": "네네코 마시로",
        "originalArtist": "뮤지컬 지킬 앤 하이드 OST",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "j_RAn7yvq_0",
        "duration": 102,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: Alive 2"
        },
        "publishedAt": "2026-09-25",
        "mood": "upbeat"
    },
    {
        "id": "stel-F7kdEX0VRss",
        "title": "Dance The Night Away",
        "artist": "하나코 나나",
        "originalArtist": "TWICE (트와이스)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "F7kdEX0VRss",
        "duration": 186,
        "sabi": {
            "start": 77,
            "end": 113,
            "title": "후렴구: Dance The Night Away"
        },
        "publishedAt": "2026-09-25",
        "mood": "groovy"
    },
    {
        "id": "stel-jHc5yW6iOPk",
        "title": "Land of Lola (킹키부츠 OST)",
        "artist": "네네코 마시로",
        "originalArtist": "뮤지컬 킹키부츠 OST",
        "type": "live",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "jHc5yW6iOPk",
        "duration": 215,
        "sabi": {
            "start": 116,
            "end": 152,
            "title": "후렴구: Land of Lola"
        },
        "publishedAt": "2026-09-24",
        "mood": "upbeat"
    },
    {
        "id": "stel-y-rdBQSrzSs",
        "title": "Dynamite",
        "artist": "하나코 나나",
        "originalArtist": "BTS (방탄소년단)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "y-rdBQSrzSs",
        "duration": 200,
        "sabi": {
            "start": 84,
            "end": 120,
            "title": "후렴구: Shining through the city with a little funk and soul"
        },
        "publishedAt": "2026-09-21",
        "mood": "groovy"
    },
    {
        "id": "stel-JsnnXkxNGQU",
        "title": "ビバハピ (비바해피)",
        "artist": "에버리스 (사키하네 후야, 아야츠노 유니)",
        "originalArtist": "Mitchie M",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya",
            "yuni"
        ],
        "youtubeId": "JsnnXkxNGQU",
        "duration": 210,
        "sabi": {
            "start": 140,
            "end": 176,
            "title": "후렴구: 비바 비바 해피"
        },
        "publishedAt": "2026-09-20",
        "mood": "cute"
    },
    {
        "id": "stel-qv_VVUJOt0M",
        "title": "까탈레나",
        "artist": "하나코 나나",
        "originalArtist": "오렌지캬라멜 (Orange Caramel)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "qv_VVUJOt0M",
        "duration": 197,
        "sabi": {
            "start": 100,
            "end": 136,
            "title": "후렴구: 까탈레나"
        },
        "publishedAt": "2026-09-17",
        "mood": "cute"
    },
    {
        "id": "stel-npwilOOckxY",
        "title": "キミに100パーセント (너에게 100퍼센트)",
        "artist": "하나코 나나",
        "originalArtist": "커버곡",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "npwilOOckxY",
        "duration": 206,
        "sabi": {
            "start": 55,
            "end": 91,
            "title": "후렴구: 너에게 100퍼센트"
        },
        "publishedAt": "2026-09-14",
        "mood": "bright"
    },
    {
        "id": "stel-blFr5w6o2jQ",
        "title": "아이와 나의 바다",
        "artist": "유즈하 리코",
        "originalArtist": "아이유 (IU)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "blFr5w6o2jQ",
        "duration": 318,
        "sabi": {
            "start": 203,
            "end": 239,
            "title": "후렴구: 아이와 나의 바다"
        },
        "publishedAt": "2026-09-13",
        "mood": "bright"
    },
    {
        "id": "stel-Zetk77I6_s8",
        "title": "おつかれsummer (수고했어 summer)",
        "artist": "하나코 나나, 사키하네 후야",
        "originalArtist": "HALCALI",
        "type": "cover",
        "gen": "group",
        "members": [
            "nana",
            "huya"
        ],
        "youtubeId": "Zetk77I6_s8",
        "duration": 240,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: Otsukare Summer"
        },
        "publishedAt": "2026-09-12",
        "mood": "bright"
    },
    {
        "id": "stel-WpdA5SeBras",
        "title": "LAST STARDUST",
        "artist": "하나코 나나",
        "originalArtist": "Aimer (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "WpdA5SeBras",
        "duration": 317,
        "sabi": {
            "start": 208,
            "end": 244,
            "title": "후렴구: LAST STARDUST"
        },
        "publishedAt": "2026-09-10",
        "mood": "upbeat"
    },
    {
        "id": "tabi-plover",
        "title": "千鳥 (물떼새)",
        "artist": "아라하시 타비",
        "originalArtist": "Yorushika (ヨルシカ)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "uBtFoUXR9Qc",
        "duration": 216,
        "sabi": {
            "start": 28,
            "end": 64,
            "title": "후렴구: 물떼새의 날갯짓처럼 감미로운 멜로디"
        },
        "publishedAt": "2026-09-07",
        "mood": "chill"
    },
    {
        "id": "stel-Rkd03AguDJ4",
        "title": "飛行艇 (비행정)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "Rkd03AguDJ4",
        "duration": 314,
        "sabi": {
            "start": 231,
            "end": 267,
            "title": "후렴구: 飛行艇(비행정) - King Gnu"
        },
        "publishedAt": "2026-09-07",
        "mood": "upbeat"
    },
    {
        "id": "feat-lize-sync100",
        "title": "SYNC 100%",
        "artist": "PLATiNA :: LAB / Mayo (feat. 아카네 리제)",
        "originalArtist": "PLATiNA :: LAB DLC 공식 수록곡",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "LcGrXP-xfHY",
        "duration": 184,
        "sabi": {
            "start": 94,
            "end": 130,
            "title": "후렴구: 심장 박동과 싱크되는 비트"
        },
        "publishedAt": "2026-09-04",
        "mood": "bright"
    },
    {
        "id": "riko-lilac",
        "title": "ライラック (라일락)",
        "artist": "유즈하 리코",
        "originalArtist": "Mrs. GREEN APPLE",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "yuxa6o1_scc",
        "duration": 212,
        "sabi": {
            "start": 51,
            "end": 87,
            "title": "후렴구: 청량하고 맑은 리코의 라이락"
        },
        "publishedAt": "2026-09-02",
        "mood": "upbeat"
    },
    {
        "id": "stel-zQp6ZZAT6ew",
        "title": "もしもし？ (모시모시?)",
        "artist": "텐코 시부키",
        "originalArtist": "楽音 (사사네)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "zQp6ZZAT6ew",
        "duration": 164,
        "sabi": {
            "start": 35,
            "end": 71,
            "title": "후렴구: mosi mosi? (楽音 / 사사네"
        },
        "publishedAt": "2026-09-02",
        "mood": "groovy"
    },
    {
        "id": "hina-atlantis-princess",
        "title": "아틀란티스 소녀",
        "artist": "시라유키 히나",
        "originalArtist": "BoA",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "ekINzN4PQmo",
        "duration": 234,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: 청량한 여름 바다 감성"
        },
        "publishedAt": "2026-09-01",
        "mood": "chill"
    },
    {
        "id": "stel-SiBzI2htX2o",
        "title": "転がる岩、君に朝が降る (구르는 바위, 네게 아침이 내린다)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "SiBzI2htX2o",
        "duration": 274,
        "sabi": {
            "start": 59,
            "end": 95,
            "title": "후렴구: 구르는 바위, 네게 아침이 내린다 ["
        },
        "publishedAt": "2026-09-01",
        "mood": "upbeat"
    },
    {
        "id": "tabi-high-hopes",
        "title": "High Hopes",
        "artist": "아라하시 타비",
        "originalArtist": "Panic! At The Disco",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "nwqIoe_3zbE",
        "duration": 194,
        "sabi": {
            "start": 122,
            "end": 158,
            "title": "후렴구: 긍정의 힘 High Hopes"
        },
        "publishedAt": "2026-08-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-8shKFjkHabo",
        "title": "青い珊瑚礁 (푸른 산호초)",
        "artist": "사키하네 후야",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "8shKFjkHabo",
        "duration": 220,
        "sabi": {
            "start": 144,
            "end": 180,
            "title": "후렴구: 푸른 산호초(青い珊瑚礁) - 松田 聖"
        },
        "publishedAt": "2026-08-31",
        "mood": "chill"
    },
    {
        "id": "duet-mashiro-shibuki-gladly",
        "title": "はいよろこんで (네, 기꺼이)",
        "artist": "네네코 마시로 & 텐코 시부키",
        "originalArtist": "콧치노 켄토",
        "type": "cover",
        "gen": "group",
        "members": [
            "mashiro",
            "shibuki"
        ],
        "youtubeId": "2qEGFmXROQ4",
        "duration": 182,
        "sabi": {
            "start": 92,
            "end": 128,
            "title": "후렴구: 마시로x시부키의 신나는 에너지"
        },
        "publishedAt": "2026-08-29",
        "mood": "cute"
    },
    {
        "id": "stel-rRMDL8lcSOY",
        "title": "かくれんぼ (숨바꼭질) (3D Live Ver.)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "rRMDL8lcSOY",
        "duration": 308,
        "sabi": {
            "start": 196,
            "end": 232,
            "title": "후렴구: 07/26/22 Yuzuha Riko"
        },
        "publishedAt": "2026-08-22",
        "mood": "chill"
    },
    {
        "id": "stel-YXIz7U42pgk",
        "title": "ノンブレス・オブリージュ (논브레스 오블리주)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "YXIz7U42pgk",
        "duration": 212,
        "sabi": {
            "start": 136,
            "end": 172,
            "title": "후렴구: 논브레스 오블리주 [ノンブレス・オブリ"
        },
        "publishedAt": "2026-08-16",
        "mood": "upbeat"
    },
    {
        "id": "duet-riko-shibuki-you",
        "title": "君じゃなきゃダメみたい (네가 아니면 안 될 것 같아)",
        "artist": "유즈하 리코 × 텐코 시부키 × 하나코 나나",
        "originalArtist": "오오이시 마사요시 (노자키군 OP)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko",
            "shibuki",
            "nana"
        ],
        "youtubeId": "xhBUCzzfcw8",
        "duration": 234,
        "sabi": {
            "start": 35,
            "end": 71,
            "title": "후렴구: 리코x시부키의 상큼한 듀엣 하모니"
        },
        "publishedAt": "2026-08-11",
        "mood": "bright"
    },
    {
        "id": "stel-9S3if_u5n_Q",
        "title": "少女レイ (소녀레이)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "9S3if_u5n_Q",
        "duration": 290,
        "sabi": {
            "start": 193,
            "end": 229,
            "title": "후렴구: 소녀레이"
        },
        "publishedAt": "2026-08-11",
        "mood": "chill"
    },
    {
        "id": "stel-wu2a0AeQOCc",
        "title": "미랫빛 라이더",
        "artist": "아카네 리제",
        "originalArtist": "명일방주: 엔드필드 리노 EP 공식 협업 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "wu2a0AeQOCc",
        "duration": 236,
        "sabi": {
            "start": 145,
            "end": 181,
            "title": "후렴구: 「명일방주: 엔드필드」 리노 EP -"
        },
        "publishedAt": "2026-08-10",
        "mood": "upbeat"
    },
    {
        "id": "stel-gkmnG2pWzys",
        "title": "喜劇 (희극)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "gkmnG2pWzys",
        "duration": 232,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: 희극 (Comedy) [喜劇 / 호시"
        },
        "publishedAt": "2026-08-07",
        "mood": "chill"
    },
    {
        "id": "stel-SeDPbIKzmmI",
        "title": "ヒロイン育成計画 (히로인 육성계획)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "SeDPbIKzmmI",
        "duration": 229,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: Heroine Training Pla"
        },
        "publishedAt": "2026-08-04",
        "mood": "chill"
    },
    {
        "id": "duet-rin-riko-waste-sorting",
        "title": "われら！ゴミ分別隊 (우리! 쓰레기 분리수거단)",
        "artist": "아오쿠모 린 & 유즈하 리코",
        "originalArtist": "Giga & TeddyLoid",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "riko"
        ],
        "youtubeId": "MhdJaaEhiHc",
        "duration": 194,
        "sabi": {
            "start": 95,
            "end": 131,
            "title": "후렴구: 린x리코의 귀엽고 힙한 랩 케미"
        },
        "publishedAt": "2026-07-31",
        "mood": "groovy"
    },
    {
        "id": "stel-_g29-2fUPSA",
        "title": "ポッピンキャンディ☆フィーバー! (팝핀 캔디☆피버!)",
        "artist": "아오쿠모 린 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin",
            "riko"
        ],
        "youtubeId": "_g29-2fUPSA",
        "duration": 213,
        "sabi": {
            "start": 59,
            "end": 95,
            "title": "후렴구: 팝핀 캔디☆피버! (Poppin' C"
        },
        "publishedAt": "2026-07-28",
        "mood": "cute"
    },
    {
        "id": "cliche-rin-maid-my-way",
        "title": "Maid My Way",
        "artist": "아오쿠모 린",
        "originalArtist": "오리지널 (1st EP Colorful Strokes)",
        "type": "original",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "ZYSQLv_L26Y",
        "duration": 202,
        "sabi": {
            "start": 107,
            "end": 143,
            "title": "후렴구: 당당하고 매력적인 메이드 마이 웨이"
        },
        "publishedAt": "2026-07-27",
        "mood": "cute"
    },
    {
        "id": "cliche-nana-hush-trap",
        "title": "Hush Trap",
        "artist": "하나코 나나",
        "originalArtist": "오리지널 (1st EP Colorful Strokes)",
        "type": "original",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "jvZRK7W7S9Y",
        "duration": 198,
        "sabi": {
            "start": 103,
            "end": 139,
            "title": "후렴구: 빠져드는 감각의 허쉬 트랩"
        },
        "publishedAt": "2026-07-26",
        "mood": "groovy"
    },
    {
        "id": "cliche-shibuki-strawberry",
        "title": "Berry Verry Strawberry",
        "artist": "텐코 시부키",
        "originalArtist": "오리지널 (1st EP Colorful Strokes)",
        "type": "original",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "nsZmnwC9ukE",
        "duration": 210,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: 상큼발랄 베리베리 스트로베리"
        },
        "publishedAt": "2026-07-25",
        "mood": "cute"
    },
    {
        "id": "cliche-riko-villain-alert",
        "title": "악당주의보",
        "artist": "유즈하 리코",
        "originalArtist": "오리지널 (1st EP Colorful Strokes)",
        "type": "original",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "P_oxx3_VpIY",
        "duration": 208,
        "sabi": {
            "start": 121,
            "end": 157,
            "title": "후렴구: 경고! 매력적인 악당주의보 발령"
        },
        "publishedAt": "2026-07-24",
        "mood": "bright"
    },
    {
        "id": "stel-Akx45HCYgf0",
        "title": "セカイ (세카이)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "Akx45HCYgf0",
        "duration": 262,
        "sabi": {
            "start": 159,
            "end": 195,
            "title": "후렴구: セカイ(SEKAI) - DECO*27"
        },
        "publishedAt": "2026-07-21",
        "mood": "bright"
    },
    {
        "id": "stel-CokAlegAnsM",
        "title": "恋はまるで (사랑은 마치)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "CokAlegAnsM",
        "duration": 139,
        "sabi": {
            "start": 80,
            "end": 116,
            "title": "후렴구: Love Is Like - Music"
        },
        "publishedAt": "2026-07-19",
        "mood": "bright"
    },
    {
        "id": "stel-dhudKbeIMJg",
        "title": "サマータイムレコード (서머타임 레코드)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "dhudKbeIMJg",
        "duration": 276,
        "sabi": {
            "start": 189,
            "end": 225,
            "title": "후렴구: 서머타임레코드 [サマータイムレコード"
        },
        "publishedAt": "2026-07-15",
        "mood": "bright"
    },
    {
        "id": "huya-booo",
        "title": "Booo!",
        "artist": "사키하네 후야",
        "originalArtist": "TOKOTOKO (西沢さんP)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "VITNdv2ZywY",
        "duration": 204,
        "sabi": {
            "start": 96,
            "end": 132,
            "title": "후렴구: 후야의 통통 튀는 보컬"
        },
        "publishedAt": "2026-07-07",
        "mood": "cute"
    },
    {
        "id": "lize-blue-green",
        "title": "青緑 (청록)",
        "artist": "아카네 리제",
        "originalArtist": "it's",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "3Y7Ek6YSGPE",
        "duration": 234,
        "sabi": {
            "start": 76,
            "end": 112,
            "title": "후렴구: 푸르게 물드는 락 감성"
        },
        "publishedAt": "2026-07-04",
        "mood": "upbeat"
    },
    {
        "id": "shibuki-dear-boy",
        "title": "拝啓、少年よ (친애하는 소년이여)",
        "artist": "텐코 시부키",
        "originalArtist": "Hump Back",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "AH8sMk7otKU",
        "duration": 184,
        "sabi": {
            "start": 107,
            "end": 143,
            "title": "후렴구: 직진하는 청춘의 응원가"
        },
        "publishedAt": "2026-06-29",
        "mood": "groovy"
    },
    {
        "id": "stel-y1nUYj_D1Es",
        "title": "千鳥 (물떼새)",
        "artist": "아오쿠모 린",
        "originalArtist": "Yorushika (ヨルシカ)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "y1nUYj_D1Es",
        "duration": 252,
        "sabi": {
            "start": 185,
            "end": 221,
            "title": "후렴구: 물떼새(ヨルシカ - 千鳥)"
        },
        "publishedAt": "2026-06-28",
        "mood": "chill"
    },
    {
        "id": "stel-_BrWJ31tzYs",
        "title": "BLACKHOLE",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "IVE (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "_BrWJ31tzYs",
        "duration": 234,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: BLACKHOLE"
        },
        "publishedAt": "2026-06-25",
        "mood": "upbeat"
    },
    {
        "id": "stel-imggwZXeePQ",
        "title": "学園天国 (학원천국)",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "Finger 5 (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "imggwZXeePQ",
        "duration": 165,
        "sabi": {
            "start": 90,
            "end": 126,
            "title": "후렴구: 学園天国 (학원천국)"
        },
        "publishedAt": "2026-06-24",
        "mood": "upbeat"
    },
    {
        "id": "stel-_pTBkDP1TE0",
        "title": "Loveit?",
        "artist": "하나코 나나",
        "originalArtist": "biz×ZERA",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "_pTBkDP1TE0",
        "duration": 147,
        "sabi": {
            "start": 84,
            "end": 120,
            "title": "후렴구: Loveit? - biz×ZERA(f"
        },
        "publishedAt": "2026-06-22",
        "mood": "bright"
    },
    {
        "id": "tabi-night-thinking",
        "title": "夜もすがら君想ふ (밤새도록 널 생각해)",
        "artist": "아라하시 타비",
        "originalArtist": "TOKOTOKO (西沢さんP)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "39_zaFVluAw",
        "duration": 238,
        "sabi": {
            "start": 149,
            "end": 185,
            "title": "후렴구: 밤새도록 널 생각하는 밤"
        },
        "publishedAt": "2026-06-20",
        "mood": "groovy"
    },
    {
        "id": "stel-2Vbktv5zLgc",
        "title": "ホシアイ (호시아이)",
        "artist": "텐코 시부키",
        "originalArtist": "이토 카시타로 (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "2Vbktv5zLgc",
        "duration": 285,
        "sabi": {
            "start": 187,
            "end": 223,
            "title": "후렴구: ホシアイ (호시아이)"
        },
        "publishedAt": "2026-06-13",
        "mood": "chill"
    },
    {
        "id": "stel-heart-score",
        "title": "마음악보",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "yiprl7-dU04",
        "duration": 230,
        "sabi": {
            "start": 106,
            "end": 142,
            "title": "후렴구: 마음을 담아 연주하는 악보"
        },
        "publishedAt": "2026-06-11",
        "mood": "chill"
    },
    {
        "id": "tabi-wish-me-luck",
        "title": "행운을 빌어 줘",
        "artist": "아라하시 타비",
        "originalArtist": "원필 (DAY6)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "4nVjnxK4j0c",
        "duration": 242,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: 행운을 빌어 줘"
        },
        "publishedAt": "2026-06-11",
        "mood": "groovy"
    },
    {
        "id": "stel-_t4OxKtCHrg",
        "title": "舞台に立って (무대에 서서)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "_t4OxKtCHrg",
        "duration": 211,
        "sabi": {
            "start": 137,
            "end": 173,
            "title": "후렴구: Standing on the Stag"
        },
        "publishedAt": "2026-06-11",
        "mood": "upbeat"
    },
    {
        "id": "stel-VTTQJNcmlD0",
        "title": "またあした (내일 또 보자)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "VTTQJNcmlD0",
        "duration": 333,
        "sabi": {
            "start": 239,
            "end": 275,
            "title": "후렴구: 내일 또 보자(またあした) - ふわり"
        },
        "publishedAt": "2026-06-10",
        "mood": "chill"
    },
    {
        "id": "stel-f7uaxrWNIdE",
        "title": "妄想アスパルテーム (망상 아스파탐)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "f7uaxrWNIdE",
        "duration": 150,
        "sabi": {
            "start": 36,
            "end": 72,
            "title": "후렴구: Delusional Aspartame"
        },
        "publishedAt": "2026-06-10",
        "mood": "cute"
    },
    {
        "id": "shibuki-start",
        "title": "START",
        "artist": "텐코 시부키",
        "originalArtist": "Mrs. GREEN APPLE",
        "type": "live",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "zxVe7IxFbgU",
        "duration": 222,
        "sabi": {
            "start": 109,
            "end": 145,
            "title": "후렴구: 시부키의 활기찬 에너지 StaRt"
        },
        "publishedAt": "2026-06-09",
        "mood": "groovy"
    },
    {
        "id": "rin-one-ok-rock",
        "title": "完全感覚Dreamer (완전감각 Dreamer)",
        "artist": "아오쿠모 린",
        "originalArtist": "ONE OK ROCK",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "pgxzbTzvYdY",
        "duration": 252,
        "sabi": {
            "start": 167,
            "end": 203,
            "title": "후렴구: 폭발적인 린의 락 샤우팅"
        },
        "publishedAt": "2026-06-07",
        "mood": "upbeat"
    },
    {
        "id": "stel-tZQOhC9Ktas",
        "title": "POP/STARS",
        "artist": "Nerissa Ravencroft × 아오쿠모 린",
        "originalArtist": "K/DA (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "tZQOhC9Ktas",
        "duration": 196,
        "sabi": {
            "start": 55,
            "end": 91,
            "title": "후렴구: POP/STARS"
        },
        "publishedAt": "2026-06-06",
        "mood": "groovy"
    },
    {
        "id": "stel-So0ba8NuUq0",
        "title": "神のまにまに (신의 뜻대로)",
        "artist": "클리셰 (Cliché 3기생)",
        "originalArtist": "레루리리 (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "So0ba8NuUq0",
        "duration": 259,
        "sabi": {
            "start": 191,
            "end": 227,
            "title": "후렴구: 神のまにまに (신의 뜻대로)"
        },
        "publishedAt": "2026-06-05",
        "mood": "bright"
    },
    {
        "id": "stel-aACJnJRuCLs",
        "title": "かわいいだけじゃだめですか？ (귀엽기만 하면 안 되나요?)",
        "artist": "아야츠노 유니 × 시라유키 히나 × 아오쿠모 린",
        "originalArtist": "CUTIE STREET (3D 라이브)",
        "type": "live",
        "gen": "group",
        "members": [
            "yuni",
            "hina",
            "rin"
        ],
        "youtubeId": "aACJnJRuCLs",
        "duration": 256,
        "sabi": {
            "start": 67,
            "end": 103,
            "title": "후렴구: かわいいだけじゃだめですか？ (귀엽기만 하면 안 되나요?)"
        },
        "publishedAt": "2026-06-04",
        "mood": "bright"
    },
    {
        "id": "duet-yuni-rin-ego-rock",
        "title": "エゴロック (에고 록)",
        "artist": "아야츠노 유니 & 아오쿠모 린",
        "originalArtist": "Surii (すりぃ)",
        "type": "live",
        "gen": "group",
        "members": [
            "rin",
            "yuni"
        ],
        "youtubeId": "GhHcaH6bAHQ",
        "duration": 174,
        "sabi": {
            "start": 43,
            "end": 79,
            "title": "후렴구: 유니x린의 신나는 에고 록"
        },
        "publishedAt": "2026-06-03",
        "mood": "upbeat"
    },
    {
        "id": "stel-BXAuMEpIJjw",
        "title": "雑魚 (잡어)",
        "artist": "텐코 시부키 × 네네코 마시로",
        "originalArtist": "히이라기 마그네타이트 (3D 라이브)",
        "type": "live",
        "gen": "group",
        "members": [
            "shibuki",
            "mashiro"
        ],
        "youtubeId": "BXAuMEpIJjw",
        "duration": 215,
        "sabi": {
            "start": 94,
            "end": 130,
            "title": "후렴구: 雑魚 (잡어)"
        },
        "publishedAt": "2026-06-03",
        "mood": "upbeat"
    },
    {
        "id": "stel-Rn7Vns5RJIk",
        "title": "ねぇねぇねぇ。 (있잖아 있잖아 있잖아.)",
        "artist": "시라유키 히나 × 아오쿠모 린",
        "originalArtist": "피노키오피 (3D 라이브)",
        "type": "live",
        "gen": "group",
        "members": [
            "hina",
            "rin"
        ],
        "youtubeId": "Rn7Vns5RJIk",
        "duration": 215,
        "sabi": {
            "start": 45,
            "end": 81,
            "title": "후렴구: ねぇねぇねぇ。 (있잖아 있잖아 있잖아.)"
        },
        "publishedAt": "2026-06-01",
        "mood": "upbeat"
    },
    {
        "id": "stel-52c6CGaZBD8",
        "title": "ダンスロボットダンス (댄스 로봇 댄스)",
        "artist": "아오쿠모 린",
        "originalArtist": "나유탄 성인 (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "52c6CGaZBD8",
        "duration": 197,
        "sabi": {
            "start": 45,
            "end": 81,
            "title": "후렴구: ダンスロボットダンス (댄스 로봇 댄스)"
        },
        "publishedAt": "2026-05-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-L_QZzYfB9Ro",
        "title": "여우비",
        "artist": "텐코 시부키",
        "originalArtist": "이선희 (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "L_QZzYfB9Ro",
        "duration": 247,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: 여우비"
        },
        "publishedAt": "2026-05-29",
        "mood": "chill"
    },
    {
        "id": "duet-mashiro-riko-not-devil",
        "title": "デビルじゃないもん (악마가 아닌걸)",
        "artist": "유즈하 리코 & 네네코 마시로",
        "originalArtist": "DECO*27 x 피노키오피",
        "type": "cover",
        "gen": "group",
        "members": [
            "mashiro",
            "riko"
        ],
        "youtubeId": "xKA5wKYMFhM",
        "duration": 204,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: 마시로x리코의 통통 튀는 보컬"
        },
        "publishedAt": "2026-05-28",
        "mood": "cute"
    },
    {
        "id": "stel-yRKJ5-vcMUI",
        "title": "春愁 (춘수)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "yRKJ5-vcMUI",
        "duration": 186,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: Mrs. GREEN APPLE - 춘"
        },
        "publishedAt": "2026-05-27",
        "mood": "chill"
    },
    {
        "id": "stel-MiDetUXu1hw",
        "title": "かくれんぼ (숨바꼭질)",
        "artist": "텐코 시부키",
        "originalArtist": "AliA (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "MiDetUXu1hw",
        "duration": 306,
        "sabi": {
            "start": 194,
            "end": 230,
            "title": "후렴구: かくれんぼ (숨바꼭질)"
        },
        "publishedAt": "2026-05-27",
        "mood": "chill"
    },
    {
        "id": "stel-SUJm8SX87DY",
        "title": "drivers license",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "SUJm8SX87DY",
        "duration": 245,
        "sabi": {
            "start": 115,
            "end": 151,
            "title": "후렴구: drivers license - Ol"
        },
        "publishedAt": "2026-05-24",
        "mood": "chill"
    },
    {
        "id": "stel-L-pn_xrqQkQ",
        "title": "Hollowness",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "L-pn_xrqQkQ",
        "duration": 321,
        "sabi": {
            "start": 224,
            "end": 260,
            "title": "후렴구: Hollowness - 「 美波」ㅣA"
        },
        "publishedAt": "2026-05-23",
        "mood": "upbeat"
    },
    {
        "id": "stel-4-m0OyXFbQ4",
        "title": "メルト (멜트)",
        "artist": "시라유키 히나",
        "originalArtist": "supercell (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "4-m0OyXFbQ4",
        "duration": 265,
        "sabi": {
            "start": 173,
            "end": 209,
            "title": "후렴구: メルト (멜트)"
        },
        "publishedAt": "2026-05-22",
        "mood": "bright"
    },
    {
        "id": "stel-bRa_zAaaCCE",
        "title": "おねがいダーリン (부탁해 달링)",
        "artist": "아야츠노 유니 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "yuni",
            "nana"
        ],
        "youtubeId": "bRa_zAaaCCE",
        "duration": 195,
        "sabi": {
            "start": 38,
            "end": 74,
            "title": "후렴구: Onegai Darling \"Oneg"
        },
        "publishedAt": "2026-05-21",
        "mood": "cute"
    },
    {
        "id": "stel-meteor-shower",
        "title": "유성우",
        "artist": "클리셰 (Cliché 3기생)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "XR81lQrRceg",
        "duration": 216,
        "sabi": {
            "start": 132,
            "end": 168,
            "title": "유성우"
        },
        "publishedAt": "2026-05-19",
        "mood": "bright"
    },
    {
        "id": "stel-xwuVYaJYERo",
        "title": "わたしに花束 (나에게 꽃다발)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "xwuVYaJYERo",
        "duration": 228,
        "sabi": {
            "start": 148,
            "end": 184,
            "title": "후렴구: 나에게 꽃다발 [わたしに花束 - Ad"
        },
        "publishedAt": "2026-05-18",
        "mood": "groovy"
    },
    {
        "id": "stel-NGyCzUHjorI",
        "title": "불꽃",
        "artist": "아오쿠모 린 & 하나코 나나",
        "originalArtist": "2026 대한민국 이스포츠 리그 (이터널 리턴 공식 주제가)",
        "type": "ost",
        "gen": "g3",
        "members": [
            "rin",
            "nana"
        ],
        "youtubeId": "NGyCzUHjorI",
        "duration": 175,
        "publishedAt": "2026-05-13",
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "사비: 가슴속 타오르는 불꽃"
        },
        "mood": "upbeat"
    },
    {
        "id": "stel-KmH0RhhenzE",
        "title": "deja vu",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "KmH0RhhenzE",
        "duration": 218,
        "sabi": {
            "start": 82,
            "end": 118,
            "title": "후렴구: Deja vu (Olivia Rodr"
        },
        "publishedAt": "2026-05-10",
        "mood": "bright"
    },
    {
        "id": "stel-tD9N1BhSrCI",
        "title": "별을 쫓던 빛에게",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "group"
        ],
        "youtubeId": "tD9N1BhSrCI",
        "duration": 221,
        "sabi": {
            "start": 125,
            "end": 161,
            "title": "후렴구: 별을 쫓던 빛에게"
        },
        "publishedAt": "2026-05-08",
        "mood": "bright"
    },
    {
        "id": "stel-v094-E3Pmtk",
        "title": "STAR TRAIL",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "group"
        ],
        "youtubeId": "v094-E3Pmtk",
        "duration": 236,
        "sabi": {
            "start": 47,
            "end": 83,
            "title": "후렴구: 스텔라이브 (StelLive) I"
        },
        "publishedAt": "2026-05-08",
        "mood": "bright"
    },
    {
        "id": "stel-6mVByQMyxdY",
        "title": "추억의 투니버스 메들리",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "group",
            "kanna",
            "yuni",
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "6mVByQMyxdY",
        "duration": 1234,
        "sabi": {
            "start": 675,
            "end": 711,
            "title": "후렴구: 그때 그 시절, 추억의 투니버스 메들리"
        },
        "publishedAt": "2026-05-05",
        "mood": "bright"
    },
    {
        "id": "stel-jTUOSAmCqeI",
        "title": "Dancehall",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "jTUOSAmCqeI",
        "duration": 202,
        "sabi": {
            "start": 103,
            "end": 139,
            "title": "후렴구: Dancehall (Mrs. GREE"
        },
        "publishedAt": "2026-05-03",
        "mood": "groovy"
    },
    {
        "id": "stel--RrbCkl3YJo",
        "title": "メルト (멜트)",
        "artist": "사키하네 후야",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "-RrbCkl3YJo",
        "duration": 271,
        "sabi": {
            "start": 61,
            "end": 97,
            "title": "후렴구: Melt CPK! Remix (初音ミ"
        },
        "publishedAt": "2026-04-30",
        "mood": "bright"
    },
    {
        "id": "stel-C0hOHzutBRI",
        "title": "オレンジ (오렌지)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "C0hOHzutBRI",
        "duration": 352,
        "sabi": {
            "start": 256,
            "end": 292,
            "title": "후렴구: Orange [ オレンジ / Your"
        },
        "publishedAt": "2026-04-30",
        "mood": "bright"
    },
    {
        "id": "stel-CU8hsIhmkwc",
        "title": "orion",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "CU8hsIhmkwc",
        "duration": 287,
        "sabi": {
            "start": 53,
            "end": 89,
            "title": "후렴구: orion - [Kenshi Yone"
        },
        "publishedAt": "2026-04-19",
        "mood": "upbeat"
    },
    {
        "id": "stel-5rQSMZLi5z4",
        "title": "アイネクライネ (아이네 클라이네)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "5rQSMZLi5z4",
        "duration": 289,
        "sabi": {
            "start": 68,
            "end": 104,
            "title": "후렴구: Eine Kleine (アイネクライネ"
        },
        "publishedAt": "2026-04-19",
        "mood": "bright"
    },
    {
        "id": "stel-LxqwR1KE81o",
        "title": "アカシア (아카시아)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "LxqwR1KE81o",
        "duration": 263,
        "sabi": {
            "start": 198,
            "end": 234,
            "title": "후렴구: Acacia (BUMP OF CHIC"
        },
        "publishedAt": "2026-04-18",
        "mood": "chill"
    },
    {
        "id": "stel-fLLX2R-RwVE",
        "title": "かくれんぼ (숨바꼭질)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "fLLX2R-RwVE",
        "duration": 300,
        "sabi": {
            "start": 200,
            "end": 236,
            "title": "후렴구: 숨바꼭질"
        },
        "publishedAt": "2026-04-13",
        "mood": "chill"
    },
    {
        "id": "stel-m-rIYEw5uAs",
        "title": "히로인이 되고 싶어",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "group"
        ],
        "youtubeId": "m-rIYEw5uAs",
        "duration": 197,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: StelLive | 'I Want t"
        },
        "publishedAt": "2026-04-10",
        "mood": "chill"
    },
    {
        "id": "huya-blue-sky",
        "title": "青空のラプソディ (푸른 하늘의 랩소디)",
        "artist": "사키하네 후야",
        "originalArtist": "fhána (코바야시네 메이드래곤 OP)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "Xo1Q-RPAk2c",
        "duration": 278,
        "sabi": {
            "start": 90,
            "end": 126,
            "title": "후렴구: 마음을 울리는 푸른 하늘의 랩소디"
        },
        "publishedAt": "2026-03-30",
        "mood": "upbeat"
    },
    {
        "id": "stel-DHG3s8GF1DM",
        "title": "Stellar Stellar",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "DHG3s8GF1DM",
        "duration": 303,
        "sabi": {
            "start": 83,
            "end": 119,
            "title": "후렴구: Stellar Stellar - [星"
        },
        "publishedAt": "2026-03-29",
        "mood": "upbeat"
    },
    {
        "id": "stel-prBtBX0wGxc",
        "title": "恋風邪にのせて (사랑 감기에 실려)",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "prBtBX0wGxc",
        "duration": 256,
        "sabi": {
            "start": 34,
            "end": 70,
            "title": "후렴구: Carried on a Love Co"
        },
        "publishedAt": "2026-03-28",
        "mood": "groovy"
    },
    {
        "id": "stel-cWnykOC5b_c",
        "title": "フォニイ (포니)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "cWnykOC5b_c",
        "duration": 190,
        "sabi": {
            "start": 45,
            "end": 81,
            "title": "후렴구: phony"
        },
        "publishedAt": "2026-03-26",
        "mood": "bright"
    },
    {
        "id": "stel-RLKm8ymJPlo",
        "title": "Oh...",
        "artist": "아오쿠모 린",
        "originalArtist": "타다노 카에데 (只野 楓)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "RLKm8ymJPlo",
        "duration": 222,
        "sabi": {
            "start": 97,
            "end": 133,
            "title": "후렴구: Oh..."
        },
        "publishedAt": "2026-03-25",
        "mood": "bright"
    },
    {
        "id": "stel-IoBUWPQ3dwc",
        "title": "One Last Kiss",
        "artist": "하나코 나나",
        "originalArtist": "우타다 히카루 (신 에반게리온 극장판 𝄇 OST)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "IoBUWPQ3dwc",
        "duration": 258,
        "sabi": {
            "start": 107,
            "end": 143,
            "title": "후렴구: One Last Kiss - 『宇多田"
        },
        "publishedAt": "2026-03-22",
        "mood": "chill"
    },
    {
        "id": "shibuki-happy-thought",
        "title": "幸せについて、僕が考えたこと (행복에 대해 내가 생각한 것)",
        "artist": "텐코 시부키",
        "originalArtist": "오오이시 마사요시",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "yA25-F9SJh0",
        "duration": 242,
        "sabi": {
            "start": 49,
            "end": 85,
            "title": "후렴구: 마음에 스며드는 시부키의 노래"
        },
        "publishedAt": "2026-03-21",
        "mood": "bright"
    },
    {
        "id": "duet-hina-lize-ray",
        "title": "ray",
        "artist": "시라유키 히나 & 아카네 리제",
        "originalArtist": "BUMP OF CHICKEN",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina",
            "lize"
        ],
        "youtubeId": "UcFBb927-kU",
        "duration": 312,
        "sabi": {
            "start": 61,
            "end": 97,
            "title": "후렴구: 히나x리제의 감동적인 듀엣 하모니"
        },
        "publishedAt": "2026-03-17",
        "mood": "upbeat"
    },
    {
        "id": "stel-5uOxZswwBx4",
        "title": "メイド至上主義 (메이드 지상주의)",
        "artist": "네네코 마시로 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "mashiro",
            "rin"
        ],
        "youtubeId": "5uOxZswwBx4",
        "duration": 149,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: Maid Supremacy [メイド☆"
        },
        "publishedAt": "2026-03-14",
        "mood": "cute"
    },
    {
        "id": "stel-jFF_fNhYua0",
        "title": "여로 (Live Clip)",
        "artist": "아라하시 타비",
        "originalArtist": "오리지널 (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "jFF_fNhYua0",
        "duration": 202,
        "sabi": {
            "start": 113,
            "end": 149,
            "title": "후렴구: 여로 (Live Clip)"
        },
        "publishedAt": "2026-03-06",
        "mood": "chill"
    },
    {
        "id": "stel-PwxagSVntS4",
        "title": "純恋愛のインゴット (순연애의 잉곳)",
        "artist": "아라하시 타비",
        "originalArtist": "tuki. (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "PwxagSVntS4",
        "duration": 249,
        "sabi": {
            "start": 163,
            "end": 199,
            "title": "후렴구: 純恋愛のインゴット (순연애의 잉곳)"
        },
        "publishedAt": "2026-03-02",
        "mood": "chill"
    },
    {
        "id": "stel-LOpOiL7S_0I",
        "title": "しわ (주름)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "LOpOiL7S_0I",
        "duration": 276,
        "sabi": {
            "start": 156,
            "end": 192,
            "title": "후렴구: 주름 맞추기 [しわあわせ - Vaun"
        },
        "publishedAt": "2026-02-27",
        "mood": "upbeat"
    },
    {
        "id": "stel-QXUxnxoOIOI",
        "title": "AIZO",
        "artist": "아오쿠모 린",
        "originalArtist": "King Gnu",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "QXUxnxoOIOI",
        "duration": 218,
        "sabi": {
            "start": 136,
            "end": 172,
            "title": "후렴구: AIZO"
        },
        "publishedAt": "2026-02-24",
        "mood": "upbeat"
    },
    {
        "id": "stel-he2W_4xY5Zo",
        "title": "Twinkle",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "group"
        ],
        "youtubeId": "he2W_4xY5Zo",
        "duration": 230,
        "sabi": {
            "start": 141,
            "end": 177,
            "title": "후렴구: 스텔라이브 (StelLive) | T"
        },
        "publishedAt": "2026-02-23",
        "mood": "bright"
    },
    {
        "id": "tabi-lady",
        "title": "LADY",
        "artist": "아라하시 타비",
        "originalArtist": "요네즈 켄시",
        "type": "live",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "mdPLl3he6A0",
        "duration": 218,
        "sabi": {
            "start": 145,
            "end": 181,
            "title": "후렴구: 부드러운 타비의 시티팝 감성"
        },
        "publishedAt": "2026-02-18",
        "mood": "groovy"
    },
    {
        "id": "stel-noKfckxJ2PU",
        "title": "罪と罰 (죄와 벌)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "noKfckxJ2PU",
        "duration": 287,
        "sabi": {
            "start": 151,
            "end": 187,
            "title": "후렴구: 죄와 벌(罪と罰) [椎名林檎(시이나"
        },
        "publishedAt": "2026-02-17",
        "mood": "bright"
    },
    {
        "id": "stel-NAu_CVmP-bw",
        "title": "海の幽霊 (바다의 유령)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "NAu_CVmP-bw",
        "duration": 235,
        "sabi": {
            "start": 141,
            "end": 177,
            "title": "후렴구: 바다의 유령 (海の幽霊) - Kens"
        },
        "publishedAt": "2026-02-16",
        "mood": "chill"
    },
    {
        "id": "hina-mela",
        "title": "Mela!",
        "artist": "시라유키 히나",
        "originalArtist": "녹황색사회 (緑黄色社会)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "LOD3cnxgoZ0",
        "duration": 240,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: 시원하고 힘찬 멜라 사비"
        },
        "publishedAt": "2026-02-15",
        "mood": "bright"
    },
    {
        "id": "duet-tabi-tsuna-one-page",
        "title": "한 페이지가 될 수 있게",
        "artist": "아라하시 타비 & 네코타 츠나",
        "originalArtist": "DAY6",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "X4nHbp5Rm08",
        "duration": 212,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: 청춘의 한 페이지가 될 수 있게"
        },
        "publishedAt": "2026-02-14",
        "mood": "upbeat"
    },
    {
        "id": "stel-9a_qB79ntPQ",
        "title": "chocolate box",
        "artist": "아야츠노 유니 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "yuni",
            "rin"
        ],
        "youtubeId": "9a_qB79ntPQ",
        "duration": 239,
        "sabi": {
            "start": 72,
            "end": 108,
            "title": "후렴구: choco"
        },
        "publishedAt": "2026-02-14",
        "mood": "cute"
    },
    {
        "id": "stel-Sj51pWOnW1o",
        "title": "CHEWING LUV",
        "artist": "아야츠노 유니 x 사키하네 후야",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni",
            "huya"
        ],
        "youtubeId": "Sj51pWOnW1o",
        "duration": 181,
        "sabi": {
            "start": 85,
            "end": 121,
            "title": "후렴구: CHEWING LUV [아야츠노 유니"
        },
        "publishedAt": "2026-02-14",
        "mood": "cute"
    },
    {
        "id": "stel-vD5g9qVz4zg",
        "title": "ラブレター (러브레터)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "vD5g9qVz4zg",
        "duration": 219,
        "sabi": {
            "start": 133,
            "end": 169,
            "title": "후렴구: ラブレター (YOASOBI)"
        },
        "publishedAt": "2026-02-14",
        "mood": "groovy"
    },
    {
        "id": "stel-PcM0MCXeWgE",
        "title": "Yin and Yang",
        "artist": "하나코 나나",
        "originalArtist": "TEAM ZICO × Crush",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "PcM0MCXeWgE",
        "duration": 132,
        "sabi": {
            "start": 67,
            "end": 103,
            "title": "후렴구: Yin and Yang"
        },
        "publishedAt": "2026-02-10",
        "mood": "groovy"
    },
    {
        "id": "stel-2Wr4WCH1leY",
        "title": "世界は恋に落ちている (세계는 사랑에 빠져있어)",
        "artist": "시라유키 히나",
        "originalArtist": "CHiCO with HoneyWorks (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "2Wr4WCH1leY",
        "duration": 319,
        "sabi": {
            "start": 66,
            "end": 102,
            "title": "후렴구: 世界は恋に落ちている (세계는 사랑에 빠져있어)"
        },
        "publishedAt": "2026-02-10",
        "mood": "bright"
    },
    {
        "id": "stel-X5FVn2gCvQ0",
        "title": "이 지금",
        "artist": "시라유키 히나",
        "originalArtist": "아이유 (IU) (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "X5FVn2gCvQ0",
        "duration": 179,
        "sabi": {
            "start": 107,
            "end": 143,
            "title": "후렴구: 이 지금"
        },
        "publishedAt": "2026-02-06",
        "mood": "bright"
    },
    {
        "id": "stel-sekai-group",
        "title": "セカイ (세카이)",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "DECO*27 x 堀江晶太",
        "type": "cover",
        "gen": "group",
        "members": [
            "kanna",
            "yuni",
            "hina",
            "mashiro",
            "lize",
            "tabi",
            "kangji"
        ],
        "youtubeId": "hGzklPRul4w",
        "duration": 228,
        "sabi": {
            "start": 34,
            "end": 70,
            "title": "후렴구: 끝없이 펼쳐진 세카이"
        },
        "publishedAt": "2026-02-01",
        "mood": "bright"
    },
    {
        "id": "hina-season-crime",
        "title": "계절범죄",
        "artist": "시라유키 히나",
        "originalArtist": "Miiro (미로)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "7idkUwtf-0I",
        "duration": 218,
        "sabi": {
            "start": 146,
            "end": 182,
            "title": "후렴구: 계절을 넘어 퍼지는 목소리"
        },
        "publishedAt": "2026-01-31",
        "mood": "chill"
    },
    {
        "id": "shibuki-daybreak-frontline",
        "title": "DAYBREAK FRONTLINE",
        "artist": "텐코 시부키",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "I8hFyN32Ysk",
        "duration": 214,
        "sabi": {
            "start": 116,
            "end": 152,
            "title": "후렴구: 새벽을 가르는 질주 보컬"
        },
        "publishedAt": "2026-01-31",
        "mood": "groovy"
    },
    {
        "id": "stel-_4Pv7kBbT-4",
        "title": "ファンサ (팬서비스)",
        "artist": "시라유키 히나",
        "originalArtist": "HoneyWorks (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "_4Pv7kBbT-4",
        "duration": 251,
        "sabi": {
            "start": 74,
            "end": 110,
            "title": "후렴구: ファンサ (팬서비스)"
        },
        "publishedAt": "2026-01-29",
        "mood": "bright"
    },
    {
        "id": "stel-bohC14KnON0",
        "title": "Alice in 冷凍庫 (앨리스 인 냉동고)",
        "artist": "시라유키 히나",
        "originalArtist": "Orangestar (3D 라이브)",
        "type": "live",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "bohC14KnON0",
        "duration": 273,
        "sabi": {
            "start": 198,
            "end": 234,
            "title": "후렴구: Alice in 冷凍庫 (앨리스 인 냉동고)"
        },
        "publishedAt": "2026-01-27",
        "mood": "dreamy"
    },
    {
        "id": "stel-lBtlpVXmbYY",
        "title": "夜に駆ける (밤을 달리다)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "lBtlpVXmbYY",
        "duration": 260,
        "sabi": {
            "start": 185,
            "end": 221,
            "title": "후렴구: 밤을 달리다 夜に駆ける - YOASO"
        },
        "publishedAt": "2026-01-25",
        "mood": "bright"
    },
    {
        "id": "stel-Nmkp68aUw1o",
        "title": "かがりびと (카가리비토)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "Nmkp68aUw1o",
        "duration": 309,
        "sabi": {
            "start": 215,
            "end": 251,
            "title": "후렴구: 카가리비토 [カガリビト - mills"
        },
        "publishedAt": "2026-01-24",
        "mood": "bright"
    },
    {
        "id": "nana-rain",
        "title": "Rain (강철의 연금술사 OST)",
        "artist": "하나코 나나",
        "originalArtist": "SID (강철의 연금술사 OST)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "aurVmylo4_Y",
        "duration": 256,
        "sabi": {
            "start": 75,
            "end": 111,
            "title": "후렴구: 가슴을 파고드는 나나의 비장한 보컬"
        },
        "publishedAt": "2026-01-19",
        "mood": "chill"
    },
    {
        "id": "stel-WykYeuqGxh8",
        "title": "メルト (멜트)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "WykYeuqGxh8",
        "duration": 264,
        "sabi": {
            "start": 48,
            "end": 84,
            "title": "후렴구: Melt (メルト/supercell"
        },
        "publishedAt": "2026-01-05",
        "mood": "chill"
    },
    {
        "id": "stel-jyU6GkzD2CA",
        "title": "死神 (사신)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "jyU6GkzD2CA",
        "duration": 182,
        "sabi": {
            "start": 103,
            "end": 139,
            "title": "후렴구: 사신 (요네즈 켄시)"
        },
        "publishedAt": "2025-12-30",
        "mood": "groovy"
    },
    {
        "id": "riko-heroine",
        "title": "ヒロイン (히로인)",
        "artist": "유즈하 리코",
        "originalArtist": "back number",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "qao2gYtY7bs",
        "duration": 296,
        "sabi": {
            "start": 182,
            "end": 218,
            "title": "후렴구: 겨울 눈꽃처럼 내려앉는 감성"
        },
        "publishedAt": "2025-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-YorjOBy85ck",
        "title": "クリスマスソング (크리스마스 송)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "YorjOBy85ck",
        "duration": 257,
        "sabi": {
            "start": 100,
            "end": 136,
            "title": "후렴구: 크리스마스 송(クリスマスソング)"
        },
        "publishedAt": "2025-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-30dd8K_i-38",
        "title": "メリクリ (메리크리)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "30dd8K_i-38",
        "duration": 217,
        "sabi": {
            "start": 75,
            "end": 111,
            "title": "후렴구: 메리크리(メリクリ) BoA"
        },
        "publishedAt": "2025-12-25",
        "mood": "groovy"
    },
    {
        "id": "stel-e2Jn_8JWtNw",
        "title": "No.1 Rock Star",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "e2Jn_8JWtNw",
        "duration": 174,
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "후렴구: Number one rockstar"
        },
        "publishedAt": "2025-12-25",
        "mood": "upbeat"
    },
    {
        "id": "stel-vPFzWl54pt0",
        "title": "真生活 (참생활)",
        "artist": "아야츠노 유니",
        "originalArtist": "案山子 (KAKASHI)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "vPFzWl54pt0",
        "duration": 243,
        "sabi": {
            "start": 47,
            "end": 83,
            "title": "후렴구: 참생활 「真生活」 (KAKASHI)"
        },
        "publishedAt": "2025-12-25",
        "mood": "cute"
    },
    {
        "id": "stel-zHbh6KO1dFo",
        "title": "All I Want for Christmas Is You",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "zHbh6KO1dFo",
        "duration": 133,
        "sabi": {
            "start": 95,
            "end": 128,
            "title": "후렴구: All I Want For Chris"
        },
        "publishedAt": "2025-12-24",
        "mood": "bright"
    },
    {
        "id": "stel-rRvumOvx21Y",
        "title": "ケセラセラ (케세라세라)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "rRvumOvx21Y",
        "duration": 308,
        "sabi": {
            "start": 161,
            "end": 197,
            "title": "후렴구: 케세라세라 [Mrs. GREEN AP"
        },
        "publishedAt": "2025-12-18",
        "mood": "upbeat"
    },
    {
        "id": "duet-nana-hina-joker",
        "title": "Joker",
        "artist": "하나코 나나 & 시라유키 히나",
        "originalArtist": "BIG Naughty",
        "type": "cover",
        "gen": "group",
        "members": [
            "nana",
            "hina"
        ],
        "youtubeId": "yitS4QCqCdU",
        "duration": 192,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: 나나x히나의 감각적인 R&B 조화"
        },
        "publishedAt": "2025-12-14",
        "mood": "groovy"
    },
    {
        "id": "stel-6RKyMwilHJ0",
        "title": "개화",
        "artist": "시라유키 히나",
        "originalArtist": "명조: 워더링 웨이브 선약 방송국 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "6RKyMwilHJ0",
        "duration": 203,
        "sabi": {
            "start": 129,
            "end": 165,
            "title": "후렴구: 피어나는 꽃처럼 개화"
        },
        "publishedAt": "2025-12-07",
        "mood": "chill"
    },
    {
        "id": "stel-td73oLSQug0",
        "title": "TOMBOY",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "td73oLSQug0",
        "duration": 179,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 토도로키 하지메 (轟はじめ) x 하나"
        },
        "publishedAt": "2025-12-05",
        "mood": "upbeat"
    },
    {
        "id": "stel-R_B4tmy2DVA",
        "title": "出航 (출항)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "R_B4tmy2DVA",
        "duration": 208,
        "sabi": {
            "start": 141,
            "end": 177,
            "title": "후렴구: Weigh Anchor [抜錨 (Ba"
        },
        "publishedAt": "2025-12-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-eYaX9aDtlmA",
        "title": "渇きを叫べ (목마름을 외치다)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "eYaX9aDtlmA",
        "duration": 254,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 목마름을 외치다 (美波 - カワキヲア"
        },
        "publishedAt": "2025-11-27",
        "mood": "bright"
    },
    {
        "id": "duet-yuni-huya-poppin",
        "title": "ポッピンキャンディ☆フィーバー! (팝핀 캔디☆피버!)",
        "artist": "아야츠노 유니 & 사키하네 후야",
        "originalArtist": "KITY-P",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni",
            "huya"
        ],
        "youtubeId": "NYN7FHVktsk",
        "duration": 224,
        "sabi": {
            "start": 115,
            "end": 151,
            "title": "후렴구: 유니x후야의 달콤한 듀엣 피버"
        },
        "publishedAt": "2025-11-25",
        "mood": "cute"
    },
    {
        "id": "stel-9kvoxFiYmWU",
        "title": "瞬き (깜빡임)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "9kvoxFiYmWU",
        "duration": 326,
        "sabi": {
            "start": 74,
            "end": 110,
            "title": "후렴구: 깜빡임 (瞬き, back number"
        },
        "publishedAt": "2025-11-21",
        "mood": "chill"
    },
    {
        "id": "stel-bJqdy8925Oc",
        "title": "命に嫌われている。 (생명에게 미움받고 있어)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "bJqdy8925Oc",
        "duration": 257,
        "sabi": {
            "start": 170,
            "end": 206,
            "title": "후렴구: 생명에게 미움받고 있어 (命に嫌われて"
        },
        "publishedAt": "2025-11-14",
        "mood": "groovy"
    },
    {
        "id": "stel-lZHyUw7LWSw",
        "title": "水平線 (수평선)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "lZHyUw7LWSw",
        "duration": 286,
        "sabi": {
            "start": 184,
            "end": 220,
            "title": "후렴구: 수평선 (水平線, back numbe"
        },
        "publishedAt": "2025-11-13",
        "mood": "chill"
    },
    {
        "id": "stel-TDn37k6Ccw0",
        "title": "CHEWING LUV",
        "artist": "아야츠노 유니",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "TDn37k6Ccw0",
        "duration": 180,
        "sabi": {
            "start": 23,
            "end": 59,
            "title": "후렴구: CHEWING LUV"
        },
        "publishedAt": "2025-11-12",
        "mood": "cute"
    },
    {
        "id": "stel-IQbeBUIVmdw",
        "title": "삐질게",
        "artist": "아야츠노 유니",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "IQbeBUIVmdw",
        "duration": 144,
        "sabi": {
            "start": 76,
            "end": 112,
            "title": "후렴구: 아야츠노 유니 ( Ayatsuno Y"
        },
        "publishedAt": "2025-11-12",
        "mood": "cute"
    },
    {
        "id": "rin-stay",
        "title": "STAY",
        "artist": "아오쿠모 린",
        "originalArtist": "The Kid LAROI, Justin Bieber",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "KSCTkOn5Niw",
        "duration": 142,
        "sabi": {
            "start": 70,
            "end": 106,
            "title": "후렴구: 린의 리드미컬한 팝 스타일"
        },
        "publishedAt": "2025-11-11",
        "mood": "bright"
    },
    {
        "id": "stel-tKKyDS5lJkA",
        "title": "裸の勇者 (벌거벗은 용사)",
        "artist": "아오쿠모 린",
        "originalArtist": "Vaundy (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "tKKyDS5lJkA",
        "duration": 207,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: 裸の勇者 (벌거벗은 용사)"
        },
        "publishedAt": "2025-11-10",
        "mood": "upbeat"
    },
    {
        "id": "stel-Ip25Jhh5zU0",
        "title": "IRIS OUT",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "Ip25Jhh5zU0",
        "duration": 148,
        "sabi": {
            "start": 83,
            "end": 119,
            "title": "후렴구: IRIS OUT (요네즈 켄시)"
        },
        "publishedAt": "2025-11-09",
        "mood": "bright"
    },
    {
        "id": "stel-bEgwL-XL05U",
        "title": "STAR WALKIN'",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "bEgwL-XL05U",
        "duration": 217,
        "sabi": {
            "start": 119,
            "end": 155,
            "title": "후렴구: Lil Nas X - Star Wal"
        },
        "publishedAt": "2025-11-09",
        "mood": "upbeat"
    },
    {
        "id": "stel-v8uHfZ1jLWo",
        "title": "スイートマジック (스위트 매직)",
        "artist": "아오쿠모 린",
        "originalArtist": "Junky (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "v8uHfZ1jLWo",
        "duration": 216,
        "sabi": {
            "start": 69,
            "end": 105,
            "title": "후렴구: スイートマジック (스위트 매직)"
        },
        "publishedAt": "2025-11-09",
        "mood": "bright"
    },
    {
        "id": "stel-gnS4fR3H-As",
        "title": "モエチャッカファイア (차가운상어아가씨)",
        "artist": "아오쿠모 린",
        "originalArtist": "弌誠 (3D 라이브)",
        "type": "live",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "gnS4fR3H-As",
        "duration": 158,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: モエチャッカファイア (차가운상어아가씨)"
        },
        "publishedAt": "2025-11-07",
        "mood": "groovy"
    },
    {
        "id": "stel-dxsiVSbpm8k",
        "title": "うたたね (선잠)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "dxsiVSbpm8k",
        "duration": 185,
        "sabi": {
            "start": 38,
            "end": 74,
            "title": "후렴구: Utatane (Leina) / Ak"
        },
        "publishedAt": "2025-10-30",
        "mood": "upbeat"
    },
    {
        "id": "stel-EIii4EXsfsU",
        "title": "Jane Doe",
        "artist": "시라유키 히나 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "hina",
            "rin"
        ],
        "youtubeId": "EIii4EXsfsU",
        "duration": 235,
        "sabi": {
            "start": 85,
            "end": 121,
            "title": "후렴구: JANE DOE (Kenshi Yon"
        },
        "publishedAt": "2025-10-27",
        "mood": "groovy"
    },
    {
        "id": "stel-eHiPI6fybFo",
        "title": "Dynamite",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "eHiPI6fybFo",
        "duration": 202,
        "sabi": {
            "start": 130,
            "end": 166,
            "title": "후렴구: Nerissa Ravencroft x"
        },
        "publishedAt": "2025-10-26",
        "mood": "groovy"
    },
    {
        "id": "stel-nknH0KshgpY",
        "title": "宿命 (숙명)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "nknH0KshgpY",
        "duration": 283,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 숙명 (Official髭男dism -"
        },
        "publishedAt": "2025-10-25",
        "mood": "bright"
    },
    {
        "id": "stel-aH8Io8klASU",
        "title": "Jane Doe",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "aH8Io8klASU",
        "duration": 236,
        "sabi": {
            "start": 54,
            "end": 90,
            "title": "후렴구: JANE DOE (Kenshi Yon"
        },
        "publishedAt": "2025-10-23",
        "mood": "groovy"
    },
    {
        "id": "stel-6gEc7lUi6xs",
        "title": "ヒビカセ (울려퍼져라)",
        "artist": "텐코 시부키 x 하나코 나나",
        "originalArtist": "Giga",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "nana"
        ],
        "youtubeId": "6gEc7lUi6xs",
        "duration": 261,
        "sabi": {
            "start": 42,
            "end": 78,
            "title": "후렴구: 울려퍼져라 (Hibikase ヒビカセ"
        },
        "publishedAt": "2025-10-21",
        "mood": "groovy"
    },
    {
        "id": "stel-rxarDgejkZg",
        "title": "IRIS OUT",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "rxarDgejkZg",
        "duration": 150,
        "sabi": {
            "start": 88,
            "end": 124,
            "title": "후렴구: IRIS OUT (요네즈 켄시)"
        },
        "publishedAt": "2025-10-19",
        "mood": "bright"
    },
    {
        "id": "stel-5iYsqcKaQuw",
        "title": "Enemy",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "5iYsqcKaQuw",
        "duration": 199,
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "후렴구: Enemy - Imagine Drag"
        },
        "publishedAt": "2025-10-19",
        "mood": "bright"
    },
    {
        "id": "stel-O8p_SsnHGhM",
        "title": "マスカレード (가면무도회)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "O8p_SsnHGhM",
        "duration": 244,
        "sabi": {
            "start": 130,
            "end": 166,
            "title": "후렴구: Animal Farm (BIBI) /"
        },
        "publishedAt": "2025-10-18",
        "mood": "upbeat"
    },
    {
        "id": "stel-D0DBLDv_HJM",
        "title": "JANE DOE",
        "artist": "하나코 나나",
        "originalArtist": "체인소맨 OST (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "D0DBLDv_HJM",
        "duration": 236,
        "sabi": {
            "start": 55,
            "end": 91,
            "title": "후렴구: JANE DOE"
        },
        "publishedAt": "2025-10-15",
        "mood": "chill"
    },
    {
        "id": "stel-c_xvBZNKa9g",
        "title": "オドループ (오도루프)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "c_xvBZNKa9g",
        "duration": 262,
        "sabi": {
            "start": 179,
            "end": 215,
            "title": "후렴구: オドループ(Oddloop) - フレデ"
        },
        "publishedAt": "2025-10-13",
        "mood": "bright"
    },
    {
        "id": "stel-fc8eV7D-ANs",
        "title": "テレパシ (텔레파시)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "fc8eV7D-ANs",
        "duration": 141,
        "sabi": {
            "start": 32,
            "end": 68,
            "title": "후렴구: テレパシ(텔레파시) - DECO*27"
        },
        "publishedAt": "2025-10-12",
        "mood": "bright"
    },
    {
        "id": "stel-QgqiJKX0yq0",
        "title": "Henceforth",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "QgqiJKX0yq0",
        "duration": 242,
        "sabi": {
            "start": 165,
            "end": 201,
            "title": "후렴구: Henceforth - Oranges"
        },
        "publishedAt": "2025-10-11",
        "mood": "bright"
    },
    {
        "id": "stel-P51Wh7FO28I",
        "title": "No title",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "P51Wh7FO28I",
        "duration": 248,
        "sabi": {
            "start": 90,
            "end": 126,
            "title": "후렴구: No title - REOL"
        },
        "publishedAt": "2025-10-08",
        "mood": "bright"
    },
    {
        "id": "stel-xn1sosP6kKw",
        "title": "네모네모",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "live",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "xn1sosP6kKw",
        "duration": 183,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: 네모네모(NEMONEMO) - YEN"
        },
        "publishedAt": "2025-10-05",
        "mood": "bright"
    },
    {
        "id": "stel-SIBtVNjRois",
        "title": "バニーガール (바니걸)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "SIBtVNjRois",
        "duration": 218,
        "sabi": {
            "start": 150,
            "end": 186,
            "title": "후렴구: Bunny Girl (AKASAKI)"
        },
        "publishedAt": "2025-10-01",
        "mood": "upbeat"
    },
    {
        "id": "stel-PlbkHHlKO7U",
        "title": "DIVE 2 FIGHT",
        "artist": "아카네 리제",
        "originalArtist": "라이엇 게임즈 2XKO 공식 주제가",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "PlbkHHlKO7U",
        "duration": 185,
        "sabi": {
            "start": 42,
            "end": 78,
            "title": "후렴구: Dive to Fight"
        },
        "publishedAt": "2025-09-29",
        "mood": "upbeat"
    },
    {
        "id": "hina-love-me",
        "title": "愛して愛して愛して (사랑해줘 사랑해줘 사랑해줘)",
        "artist": "시라유키 히나",
        "originalArtist": "Kikuo (きくお)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "Am36NHSuCWQ",
        "duration": 238,
        "sabi": {
            "start": 153,
            "end": 189,
            "title": "후렴구: 히나의 독보적인 감성 보컬"
        },
        "publishedAt": "2025-09-28",
        "mood": "chill"
    },
    {
        "id": "stel-aUZPqPyLD9s",
        "title": "ドンドン前へ! (쿵쿵 앞으로!)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "aUZPqPyLD9s",
        "duration": 95,
        "sabi": {
            "start": 36,
            "end": 72,
            "title": "후렴구: とんとんまーえ！(쿵쿵 앞-으로!) -"
        },
        "publishedAt": "2025-09-28",
        "mood": "bright"
    },
    {
        "id": "stel-icR-Tg7YZwY",
        "title": "プロポーズ (프로포즈)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "icR-Tg7YZwY",
        "duration": 241,
        "sabi": {
            "start": 32,
            "end": 68,
            "title": "후렴구: 프로포즈(プロポーズ)ㅣ아카네 리"
        },
        "publishedAt": "2025-09-27",
        "mood": "upbeat"
    },
    {
        "id": "stel-1rPwUSi_1SA",
        "title": "Soda Pop",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "1rPwUSi_1SA",
        "duration": 151,
        "sabi": {
            "start": 59,
            "end": 95,
            "title": "후렴구: SODA POP"
        },
        "publishedAt": "2025-09-27",
        "mood": "groovy"
    },
    {
        "id": "stel-Tejq1P1TF-M",
        "title": "美少女無罪♡パイレーツ (미소녀무죄♡파이레츠)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "Tejq1P1TF-M",
        "duration": 220,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: 미소녀무죄♡파이레츠 (美少女無罪♡パイ"
        },
        "publishedAt": "2025-09-21",
        "mood": "chill"
    },
    {
        "id": "lize-surges",
        "title": "Surges",
        "artist": "아카네 리제",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "q2uHl6EJh-k",
        "duration": 186,
        "sabi": {
            "start": 76,
            "end": 112,
            "title": "후렴구: 청춘의 파도처럼 벅차오르는 Surges"
        },
        "publishedAt": "2025-09-20",
        "mood": "upbeat"
    },
    {
        "id": "huya-constellation",
        "title": "星座になれたら (별자리가 될 수 있다면)",
        "artist": "사키하네 후야",
        "originalArtist": "결속밴드 (봇치 더 록!)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "huya"
        ],
        "youtubeId": "eeIMg68ug9Y",
        "duration": 258,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: 별자리가 될 수 있다면"
        },
        "publishedAt": "2025-09-19",
        "mood": "chill"
    },
    {
        "id": "yuni-lilac",
        "title": "ライラック (라일락)",
        "artist": "아야츠노 유니",
        "originalArtist": "Mrs. GREEN APPLE",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "DeXGjW0baLo",
        "duration": 204,
        "sabi": {
            "start": 53,
            "end": 89,
            "title": "후렴구: 찬란하게 만개하는 라이락"
        },
        "publishedAt": "2025-09-18",
        "mood": "upbeat"
    },
    {
        "id": "nana-summer",
        "title": "Summer",
        "artist": "하나코 나나",
        "originalArtist": "Paul Blanco Feat. BE'O",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "xlXotzq2NqM",
        "duration": 188,
        "sabi": {
            "start": 54,
            "end": 90,
            "title": "후렴구: 그루비한 서머 멜로디"
        },
        "publishedAt": "2025-09-18",
        "mood": "bright"
    },
    {
        "id": "stel-B5tz8rOMPlU",
        "title": "悪魔の子 (악마의 아이)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "B5tz8rOMPlU",
        "duration": 233,
        "sabi": {
            "start": 40,
            "end": 76,
            "title": "후렴구: 악마의 아이 (悪魔の子)"
        },
        "publishedAt": "2025-09-18",
        "mood": "chill"
    },
    {
        "id": "stel-Dy90S1wHTpM",
        "title": "全方向美少女 (전방향 미소녀)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "Dy90S1wHTpM",
        "duration": 129,
        "sabi": {
            "start": 30,
            "end": 66,
            "title": "후렴구: 전방향 미소녀 (全方向美少女 / no"
        },
        "publishedAt": "2025-09-17",
        "mood": "chill"
    },
    {
        "id": "stel-8gDsaqNwUbo",
        "title": "Ready to Fire!",
        "artist": "아카네 리제",
        "originalArtist": "월드 오브 탱크 공식 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "8gDsaqNwUbo",
        "duration": 202,
        "sabi": {
            "start": 46,
            "end": 82,
            "title": "후렴구: Ready to Fire!"
        },
        "publishedAt": "2025-09-15",
        "mood": "upbeat"
    },
    {
        "id": "stel--uRxUMJ-exw",
        "title": "Healer",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "-uRxUMJ-exw",
        "duration": 228,
        "sabi": {
            "start": 167,
            "end": 203,
            "title": "후렴구: Healer"
        },
        "publishedAt": "2025-09-07",
        "mood": "groovy"
    },
    {
        "id": "stel-AXfEu8_-d-k",
        "title": "シャンティ (샹티)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "AXfEu8_-d-k",
        "duration": 171,
        "sabi": {
            "start": 105,
            "end": 141,
            "title": "후렴구: シャンティ(SHANTI) [wotak"
        },
        "publishedAt": "2025-08-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-WICzT2lsQa8",
        "title": "POP IN 2 (최애의 아이 OST)",
        "artist": "아야츠노 유니 x 아카네 리제 x 유즈하 리코",
        "originalArtist": "B-Komachi (최애의 아이 OST)",
        "type": "cover",
        "gen": "group",
        "members": [
            "yuni",
            "lize",
            "riko"
        ],
        "youtubeId": "WICzT2lsQa8",
        "duration": 268,
        "sabi": {
            "start": 95,
            "end": 131,
            "title": "후렴구: POP IN 2 (최애의 아이 OST"
        },
        "publishedAt": "2025-08-30",
        "mood": "cute"
    },
    {
        "id": "stel-m0Db3CAxzsE",
        "title": "群青 (군청)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "m0Db3CAxzsE",
        "duration": 249,
        "sabi": {
            "start": 157,
            "end": 193,
            "title": "후렴구: YOASOBI - 군청(群青)"
        },
        "publishedAt": "2025-08-27",
        "mood": "chill"
    },
    {
        "id": "stel-1HCo6-YL9AY",
        "title": "Refrain",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "1HCo6-YL9AY",
        "duration": 290,
        "sabi": {
            "start": 191,
            "end": 227,
            "title": "후렴구: Ref:rain - Aimer"
        },
        "publishedAt": "2025-08-26",
        "mood": "chill"
    },
    {
        "id": "stel-Nt9LQLycIZk",
        "title": "KING",
        "artist": "텐코 시부키 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin"
        ],
        "youtubeId": "Nt9LQLycIZk",
        "duration": 137,
        "sabi": {
            "start": 74,
            "end": 110,
            "title": "후렴구: KING (Kanaria)"
        },
        "publishedAt": "2025-08-24",
        "mood": "upbeat"
    },
    {
        "id": "rin-play",
        "title": "PLAY",
        "artist": "아오쿠모 린",
        "originalArtist": "Giga",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "Bhe35DpMlzk",
        "duration": 194,
        "sabi": {
            "start": 94,
            "end": 130,
            "title": "후렴구: 비트를 지배하는 린의 랩&보컬"
        },
        "publishedAt": "2025-08-21",
        "mood": "bright"
    },
    {
        "id": "stel-HgHP9deY17g",
        "title": "灰色と青 (잿빛과 푸름)",
        "artist": "아오쿠모 린 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "riko"
        ],
        "youtubeId": "HgHP9deY17g",
        "duration": 333,
        "sabi": {
            "start": 65,
            "end": 101,
            "title": "후렴구: 잿빛과 푸름 (灰色と青)"
        },
        "publishedAt": "2025-08-17",
        "mood": "chill"
    },
    {
        "id": "stel-qCUeBAUMv80",
        "title": "Cherry Pop",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "qCUeBAUMv80",
        "duration": 141,
        "sabi": {
            "start": 31,
            "end": 67,
            "title": "후렴구: 체리 팝 (チェリーポップ)"
        },
        "publishedAt": "2025-08-14",
        "mood": "bright"
    },
    {
        "id": "stel-d281GlN0nWo",
        "title": "青と夏 (푸름과 여름)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "d281GlN0nWo",
        "duration": 276,
        "sabi": {
            "start": 67,
            "end": 103,
            "title": "후렴구: 푸름과 여름 (Mrs. GREEN A"
        },
        "publishedAt": "2025-08-09",
        "mood": "groovy"
    },
    {
        "id": "stel-5u6yVIVXF60",
        "title": "死ぬのがいいわ (죽는 게 나아)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "5u6yVIVXF60",
        "duration": 192,
        "sabi": {
            "start": 118,
            "end": 154,
            "title": "후렴구: Shinunoga E-Wa [Fuji"
        },
        "publishedAt": "2025-08-07",
        "mood": "bright"
    },
    {
        "id": "stel-m5XU_4r1yV0",
        "title": "いーあるふぁんくらぶ (하나 둘 팬클럽)",
        "artist": "네네코 마시로 x 강지",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "mashiro",
            "kangji"
        ],
        "youtubeId": "m5XU_4r1yV0",
        "duration": 239,
        "sabi": {
            "start": 159,
            "end": 195,
            "title": "후렴구: 하나 둘 팬클럽 (いーあるふぁんくらぶ"
        },
        "publishedAt": "2025-08-06",
        "mood": "cute"
    },
    {
        "id": "stel-cu9oCSWGFIM",
        "title": "걘 아니야 Pt.2",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "cu9oCSWGFIM",
        "duration": 220,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: 걘 아니야 Pt.2 [페노메코 (PE"
        },
        "publishedAt": "2025-08-05",
        "mood": "bright"
    },
    {
        "id": "stel-KJzmhOkm4-E",
        "title": "걘 아니야 Pt.1",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "KJzmhOkm4-E",
        "duration": 218,
        "sabi": {
            "start": 163,
            "end": 199,
            "title": "후렴구: 걘 아니야 Pt.1 [지코 (ZICO"
        },
        "publishedAt": "2025-08-05",
        "mood": "bright"
    },
    {
        "id": "stel-JarYu85ctNY",
        "title": "Golden",
        "artist": "아카네 리제 x 아오쿠모 린 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "lize",
            "rin",
            "nana"
        ],
        "youtubeId": "JarYu85ctNY",
        "duration": 198,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: Golden - HUNTR/X (KP"
        },
        "publishedAt": "2025-08-01",
        "mood": "groovy"
    },
    {
        "id": "stel-WKY-KFCvm-A",
        "title": "Summertime",
        "artist": "시라유키 히나 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "hina",
            "nana"
        ],
        "youtubeId": "WKY-KFCvm-A",
        "duration": 251,
        "sabi": {
            "start": 53,
            "end": 89,
            "title": "후렴구: Summertime (cinnamon"
        },
        "publishedAt": "2025-07-30",
        "mood": "bright"
    },
    {
        "id": "stel-wfZANe71KcM",
        "title": "W●RK",
        "artist": "아오쿠모 린 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "nana"
        ],
        "youtubeId": "wfZANe71KcM",
        "duration": 201,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: Ｗ●ＲＫ (ꉈꀧ꒒꒒ꁄꍈꍈꀧ꒦ꉈ ꉣꅔꎡ"
        },
        "publishedAt": "2025-07-24",
        "mood": "upbeat"
    },
    {
        "id": "ost-hina-arknights",
        "title": "불꽃",
        "artist": "시라유키 히나",
        "originalArtist": "명일방주 (Arknights) 5.5주년 공식 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "vW2U2ZheON4",
        "duration": 248,
        "sabi": {
            "start": 86,
            "end": 122,
            "title": "후렴구: 희망의 씨앗 불꽃"
        },
        "publishedAt": "2025-07-17",
        "mood": "upbeat"
    },
    {
        "id": "lize-drunken",
        "title": "酔いどれ知らず (취한 줄도 모르고)",
        "artist": "아카네 리제",
        "originalArtist": "Kanaria",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "209_dJOJa0Y",
        "duration": 164,
        "sabi": {
            "start": 86,
            "end": 122,
            "title": "후렴구: 매혹적인 리제의 그루브"
        },
        "publishedAt": "2025-07-13",
        "mood": "upbeat"
    },
    {
        "id": "stel-hasPSCi2Q0g",
        "title": "ドンドン前へ! (쿵쿵 앞으로!)",
        "artist": "텐코 시부키 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin"
        ],
        "youtubeId": "hasPSCi2Q0g",
        "duration": 95,
        "sabi": {
            "start": 40,
            "end": 76,
            "title": "후렴구: とんとんまーえ！(쿵쿵 앞-으로!)"
        },
        "publishedAt": "2025-07-13",
        "mood": "bright"
    },
    {
        "id": "stel-i5ZEIsWt0Fk",
        "title": "Summertime (이터널 리턴 OST)",
        "artist": "하나코 나나",
        "originalArtist": "이터널 리턴 시즌 8 공식 협업 OST",
        "type": "ost",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "i5ZEIsWt0Fk",
        "duration": 223,
        "sabi": {
            "start": 101,
            "end": 137,
            "title": "후렴구: Summertime [이터널 리턴 O"
        },
        "publishedAt": "2025-07-11",
        "mood": "bright"
    },
    {
        "id": "nana-enemy",
        "title": "Enemy",
        "artist": "하나코 나나",
        "originalArtist": "Imagine Dragons x J.I.D (아케인 주제곡)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "8vQfO5tT85k",
        "duration": 178,
        "sabi": {
            "start": 100,
            "end": 136,
            "title": "후렴구: 나나의 파워풀한 영어 랩&보컬"
        },
        "publishedAt": "2025-07-06",
        "mood": "bright"
    },
    {
        "id": "stel-ZJ7TFaFyYwc",
        "title": "トウキョウ・シャンディ・ランデヴ (도쿄 션디 랑데부)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "ZJ7TFaFyYwc",
        "duration": 186,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 도쿄 섄디 랑데부 (トウキョウ・シャン"
        },
        "publishedAt": "2025-07-06",
        "mood": "bright"
    },
    {
        "id": "stel-1HSTjpAEgVY",
        "title": "星座になれたら (별자리가 될 수 있다면)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "1HSTjpAEgVY",
        "duration": 260,
        "sabi": {
            "start": 53,
            "end": 89,
            "title": "후렴구: If I could be a cons"
        },
        "publishedAt": "2025-07-05",
        "mood": "chill"
    },
    {
        "id": "stel-9KFsI34I1bs",
        "title": "UNDEAD",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "9KFsI34I1bs",
        "duration": 187,
        "sabi": {
            "start": 82,
            "end": 118,
            "title": "후렴구: UNDEAD (YOASOBI)"
        },
        "publishedAt": "2025-07-05",
        "mood": "groovy"
    },
    {
        "id": "stel-fAgAE9JmnOs",
        "title": "LADY",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "fAgAE9JmnOs",
        "duration": 209,
        "sabi": {
            "start": 136,
            "end": 172,
            "title": "후렴구: LADY - KenshiYonezu("
        },
        "publishedAt": "2025-06-30",
        "mood": "groovy"
    },
    {
        "id": "stel-PdiTCYldc6k",
        "title": "That's Right, Frank!",
        "artist": "텐코 시부키 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "riko"
        ],
        "youtubeId": "PdiTCYldc6k",
        "duration": 155,
        "sabi": {
            "start": 65,
            "end": 101,
            "title": "후렴구: That's Right Frank!"
        },
        "publishedAt": "2025-06-25",
        "mood": "cute"
    },
    {
        "id": "stel-DLFDx_CZwf8",
        "title": "Colorful Tempo",
        "artist": "텐코 시부키",
        "originalArtist": "명조: 워더링 웨이브 솔라리스 해변 이야기 공식 OST",
        "type": "ost",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "DLFDx_CZwf8",
        "duration": 160,
        "sabi": {
            "start": 81,
            "end": 117,
            "title": "후렴구: Colorful Tempo"
        },
        "publishedAt": "2025-06-21",
        "mood": "bright"
    },
    {
        "id": "stel-3qRN6mQJ4K4",
        "title": "야화",
        "artist": "아라하시 타비 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "tabi",
            "nana"
        ],
        "youtubeId": "3qRN6mQJ4K4",
        "duration": 265,
        "sabi": {
            "start": 180,
            "end": 216,
            "title": "후렴구: 야화"
        },
        "publishedAt": "2025-06-15",
        "mood": "groovy"
    },
    {
        "id": "stel-VsRyh2LOtBk",
        "title": "晩餐歌 (만찬가)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "VsRyh2LOtBk",
        "duration": 217,
        "sabi": {
            "start": 80,
            "end": 116,
            "title": "후렴구: 晩餐歌 (tuki.)"
        },
        "publishedAt": "2025-06-14",
        "mood": "bright"
    },
    {
        "id": "stel-xDsvYAnq324",
        "title": "ヴァンパイア (뱀파이어)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "xDsvYAnq324",
        "duration": 182,
        "sabi": {
            "start": 112,
            "end": 148,
            "title": "후렴구: 뱀파이어 (ヴァンパイア)ㅣ아카네 리제"
        },
        "publishedAt": "2025-06-11",
        "mood": "upbeat"
    },
    {
        "id": "stel-x534cEGwAEA",
        "title": "새봄의 노래",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "x534cEGwAEA",
        "duration": 209,
        "sabi": {
            "start": 131,
            "end": 167,
            "title": "후렴구: 새봄의 노래 (Beginning)"
        },
        "publishedAt": "2025-06-11",
        "mood": "groovy"
    },
    {
        "id": "stel-bW_htBZ_emA",
        "title": "病名恋ワズライ (병명 상사병)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "bW_htBZ_emA",
        "duration": 259,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: 병명 상사병(病名恋ワズライ)"
        },
        "publishedAt": "2025-06-10",
        "mood": "bright"
    },
    {
        "id": "stel-CbuiRlGeA-g",
        "title": "Universe",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "CbuiRlGeA-g",
        "duration": 254,
        "sabi": {
            "start": 62,
            "end": 98,
            "title": "후렴구: 스텔라이브 (StelLive) Uni"
        },
        "publishedAt": "2025-06-10",
        "mood": "bright"
    },
    {
        "id": "riko-henceforth",
        "title": "Henceforth",
        "artist": "유즈하 리코",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "apj5_-osMd4",
        "duration": 208,
        "sabi": {
            "start": 155,
            "end": 191,
            "title": "후렴구: 여름 하늘을 날아오르는 청량 보컬"
        },
        "publishedAt": "2025-06-07",
        "mood": "bright"
    },
    {
        "id": "stel-ffF1XHKR5Ug",
        "title": "睨めっ娘 (눈싸움)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "ffF1XHKR5Ug",
        "duration": 161,
        "sabi": {
            "start": 86,
            "end": 122,
            "title": "후렴구: 눈싸움 (睨めっ娘)"
        },
        "publishedAt": "2025-06-01",
        "mood": "groovy"
    },
    {
        "id": "feat-lize-blood",
        "title": "목숨",
        "artist": "Miiro (미로) feat. 아카네 리제",
        "originalArtist": "Miiro Official",
        "type": "featuring",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "6Q78RPXk2es",
        "duration": 205,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: 폭발적인 리제의 고음 샤우팅"
        },
        "publishedAt": "2025-05-30",
        "mood": "upbeat"
    },
    {
        "id": "stel-obS6uOy8vGs",
        "title": "룰라라! 룰루랄라!",
        "artist": "유즈하 리코",
        "originalArtist": "명조: 워더링 웨이브 선약 방송국 EP 2.3 샤콘 공식 OST",
        "type": "ost",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "obS6uOy8vGs",
        "duration": 222,
        "publishedAt": "2025-05-26",
        "sabi": {
            "start": 146,
            "end": 182,
            "title": "사비: Lulala! Lululala!"
        },
        "mood": "bright"
    },
    {
        "id": "stel-YVplo9mgtcs",
        "title": "ロンリーユニバース (론리 유니버스)",
        "artist": "시라유키 히나 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "hina",
            "rin"
        ],
        "youtubeId": "YVplo9mgtcs",
        "duration": 222,
        "sabi": {
            "start": 135,
            "end": 171,
            "title": "후렴구: Lonely Universe(ロンリー"
        },
        "publishedAt": "2025-05-23",
        "mood": "chill"
    },
    {
        "id": "stel-_iNHQuaKuig",
        "title": "恋愛サーキュレーション (연애 서큘레이션)",
        "artist": "아야츠노 유니",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "_iNHQuaKuig",
        "duration": 257,
        "sabi": {
            "start": 175,
            "end": 211,
            "title": "후렴구: 연애 서큘레이션 (恋愛サーキュレーショ"
        },
        "publishedAt": "2025-05-20",
        "mood": "cute"
    },
    {
        "id": "stel-7gYDCoiV7cc",
        "title": "おこちゃま戦争 (어린애 전쟁)",
        "artist": "네네코 마시로 x 아카네 리제",
        "originalArtist": "Giga",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro",
            "lize"
        ],
        "youtubeId": "7gYDCoiV7cc",
        "duration": 72,
        "sabi": {
            "start": 20,
            "end": 56,
            "title": "후렴구: 마시로"
        },
        "publishedAt": "2025-05-20",
        "mood": "upbeat"
    },
    {
        "id": "cliche-mother-goose",
        "title": "アンノウン・マザーグース (언노운 마더구스)",
        "artist": "클리셰 (Cliché 3기생)",
        "originalArtist": "wowaka",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "xqaLEv-Vff4",
        "duration": 232,
        "sabi": {
            "start": 164,
            "end": 200,
            "title": "후렴구: 사랑을 노래해줘 마더구스"
        },
        "publishedAt": "2025-05-18",
        "mood": "bright"
    },
    {
        "id": "nana-grand-escape",
        "title": "グランドエスケープ (그랜드 이스케이프)",
        "artist": "하나코 나나 (feat. Cliché)",
        "originalArtist": "RADWIMPS (날씨의 아이 OST)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana",
            "shibuki",
            "rin",
            "riko"
        ],
        "youtubeId": "L-GJ9pYICDM",
        "duration": 298,
        "sabi": {
            "start": 217,
            "end": 253,
            "title": "후렴구: 하늘을 향해 날아오르는 그랜드 이스케이프"
        },
        "publishedAt": "2025-05-10",
        "mood": "bright"
    },
    {
        "id": "stel-5kTp7SQCR_Y",
        "title": "Tell Your World",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "group"
        ],
        "youtubeId": "5kTp7SQCR_Y",
        "duration": 265,
        "sabi": {
            "start": 152,
            "end": 188,
            "title": "후렴구: STELLIVE  | ' Tell Y"
        },
        "publishedAt": "2025-05-05",
        "mood": "bright"
    },
    {
        "id": "stel-RpX0r_l7FzI",
        "title": "Stand by You",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "RpX0r_l7FzI",
        "duration": 257,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: Stand By You (Offici"
        },
        "publishedAt": "2025-05-03",
        "mood": "bright"
    },
    {
        "id": "stel-zVNbcnSQrCU",
        "title": "Unbreakable Sphere (승리의 여신: 니케 OST)",
        "artist": "아오쿠모 린",
        "originalArtist": "승리의 여신: 니케 2.5주년 공식 협업 OST",
        "type": "ost",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "zVNbcnSQrCU",
        "duration": 226,
        "sabi": {
            "start": 126,
            "end": 162,
            "title": "후렴구: Unbreakable Sphere ("
        },
        "publishedAt": "2025-05-01",
        "mood": "bright"
    },
    {
        "id": "stel-DzSb5b8ehdg",
        "title": "オレンジ (오렌지)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "DzSb5b8ehdg",
        "duration": 360,
        "sabi": {
            "start": 262,
            "end": 298,
            "title": "후렴구: 「Orange(オレンジ) / 4월은"
        },
        "publishedAt": "2025-04-27",
        "mood": "bright"
    },
    {
        "id": "stel-4OzmA6a8sqY",
        "title": "ねぇねぇねぇ。 (있잖아 있잖아 있잖아)",
        "artist": "텐코 시부키 x 유즈하 리코",
        "originalArtist": "피노키오피",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "riko"
        ],
        "youtubeId": "4OzmA6a8sqY",
        "duration": 211,
        "sabi": {
            "start": 95,
            "end": 131,
            "title": "후렴구: 있잖아 있잖아 있잖아 (ねぇねぇねぇ。"
        },
        "publishedAt": "2025-04-26",
        "mood": "groovy"
    },
    {
        "id": "hina-dream-signal",
        "title": "꿈의 신호",
        "artist": "시라유키 히나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "00pp5w9_Cr0",
        "duration": 224,
        "sabi": {
            "start": 69,
            "end": 105,
            "title": "후렴구: 꿈의 신호가 닿는 곳으로"
        },
        "publishedAt": "2025-04-23",
        "mood": "bright"
    },
    {
        "id": "stel-N_vYUNEktsA",
        "title": "도깨비 꽃",
        "artist": "TAK (feat. 텐코 시부키)",
        "originalArtist": "TAK",
        "type": "featuring",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "N_vYUNEktsA",
        "duration": 191,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 피어나는 도깨비 꽃"
        },
        "publishedAt": "2025-04-15",
        "mood": "groovy"
    },
    {
        "id": "stel-vT3xY5UE4Q4",
        "title": "モニタリング (모니터링)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "vT3xY5UE4Q4",
        "duration": 182,
        "sabi": {
            "start": 88,
            "end": 124,
            "title": "후렴구: 모니터링 [モニタリング - DECO*"
        },
        "publishedAt": "2025-04-14",
        "mood": "bright"
    },
    {
        "id": "stel-EPRYt6d8oEY",
        "title": "シルシ (증표)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "EPRYt6d8oEY",
        "duration": 286,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 증표(シルシ)"
        },
        "publishedAt": "2025-04-13",
        "mood": "bright"
    },
    {
        "id": "stel-TFkPG0r-W5U",
        "title": "シュガーロス (슈가로스)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "TFkPG0r-W5U",
        "duration": 200,
        "sabi": {
            "start": 86,
            "end": 122,
            "title": "후렴구: 슈가로스(シュガーロス)"
        },
        "publishedAt": "2025-04-11",
        "mood": "cute"
    },
    {
        "id": "stel-76CJ6U2nxeY",
        "title": "BOW AND ARROW",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "76CJ6U2nxeY",
        "duration": 177,
        "sabi": {
            "start": 33,
            "end": 69,
            "title": "후렴구: BOW AND ARROW (Yonez"
        },
        "publishedAt": "2025-04-05",
        "mood": "bright"
    },
    {
        "id": "stel-8m8xom23aDY",
        "title": "six feet under",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "8m8xom23aDY",
        "duration": 219,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: シックス・フィート・アンダー (식스 피"
        },
        "publishedAt": "2025-04-01",
        "mood": "bright"
    },
    {
        "id": "stel-Ho-tW7OsO54",
        "title": "S・O・S",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "Ho-tW7OsO54",
        "duration": 242,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: SOS (마유즈미 후유코)"
        },
        "publishedAt": "2025-03-21",
        "mood": "groovy"
    },
    {
        "id": "stel-lsshc8umnE4",
        "title": "逆夢 (역몽)",
        "artist": "아오쿠모 린 x 하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "nana"
        ],
        "youtubeId": "lsshc8umnE4",
        "duration": 314,
        "sabi": {
            "start": 80,
            "end": 116,
            "title": "후렴구: 역몽 (逆夢, King Gnu) -"
        },
        "publishedAt": "2025-03-17",
        "mood": "bright"
    },
    {
        "id": "stel-y84L-0bz4zo",
        "title": "ラビットホール (래빗 홀)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "y84L-0bz4zo",
        "duration": 159,
        "sabi": {
            "start": 92,
            "end": 128,
            "title": "후렴구: ラビットホール(래빗 홀)"
        },
        "publishedAt": "2025-03-11",
        "mood": "bright"
    },
    {
        "id": "stel-f3bB5GgEZxw",
        "title": "桜、君、そして僕 (벚꽃, 너, 그리고 나)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "f3bB5GgEZxw",
        "duration": 204,
        "sabi": {
            "start": 126,
            "end": 162,
            "title": "후렴구: Sakura kimi watashi"
        },
        "publishedAt": "2025-03-09",
        "mood": "upbeat"
    },
    {
        "id": "rin-wxy",
        "title": "W/X/Y",
        "artist": "아오쿠모 린",
        "originalArtist": "Tani Yuuki",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "I6bslYOW8Xk",
        "duration": 278,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: 감미로운 R&B 보컬"
        },
        "publishedAt": "2025-03-08",
        "mood": "bright"
    },
    {
        "id": "stel-QQYjoOGbUSQ",
        "title": "ももいろの鍵 (복숭아색 열쇠)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "QQYjoOGbUSQ",
        "duration": 204,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: ももいろの鍵 (복숭아색 열쇠)"
        },
        "publishedAt": "2025-03-03",
        "mood": "bright"
    },
    {
        "id": "stel-Nse1CbmfIj4",
        "title": "연예인",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "Nse1CbmfIj4",
        "duration": 208,
        "sabi": {
            "start": 66,
            "end": 102,
            "title": "후렴구: 연예인 (PSY)"
        },
        "publishedAt": "2025-02-22",
        "mood": "bright"
    },
    {
        "id": "stel-JTMAVnFAff0",
        "title": "Beyond the Way",
        "artist": "아오쿠모 린 x 하나코 나나 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "JTMAVnFAff0",
        "duration": 184,
        "sabi": {
            "start": 27,
            "end": 63,
            "title": "후렴구: Beyond the way"
        },
        "publishedAt": "2025-02-20",
        "mood": "groovy"
    },
    {
        "id": "rin-to-x",
        "title": "To. X",
        "artist": "아오쿠모 린",
        "originalArtist": "태연 (TAEYEON)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "ItUC9TPcb08",
        "duration": 178,
        "sabi": {
            "start": 69,
            "end": 105,
            "title": "후렴구: 섬세하고 감각적인 To. X"
        },
        "publishedAt": "2025-02-15",
        "mood": "bright"
    },
    {
        "id": "stel-HVBL6xHcMRY",
        "title": "心予報 (마음 예보)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "HVBL6xHcMRY",
        "duration": 202,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: 心予報(마음 예보)"
        },
        "publishedAt": "2025-02-14",
        "mood": "chill"
    },
    {
        "id": "stel-TqQFF_wLlR4",
        "title": "モニタリング (모니터링)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "TqQFF_wLlR4",
        "duration": 177,
        "sabi": {
            "start": 29,
            "end": 65,
            "title": "후렴구: 모니터링 (モニタリング - DECO*"
        },
        "publishedAt": "2025-02-06",
        "mood": "bright"
    },
    {
        "id": "lize-asu-no-yozora",
        "title": "アスノヨゾラ哨戒班 (아스노 요조라 초계반)",
        "artist": "아카네 리제",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "fTqvR0U0EC4",
        "duration": 188,
        "sabi": {
            "start": 24,
            "end": 60,
            "title": "후렴구: 하늘을 찌르는 사이다 고음"
        },
        "publishedAt": "2025-02-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-PBh8a0GaNFs",
        "title": "絶対敵対メチャキライヤー (절대적대완전싫어)",
        "artist": "텐코 시부키 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "riko"
        ],
        "youtubeId": "PBh8a0GaNFs",
        "duration": 165,
        "sabi": {
            "start": 104,
            "end": 140,
            "title": "후렴구: 절대적대완전싫어"
        },
        "publishedAt": "2025-01-28",
        "mood": "groovy"
    },
    {
        "id": "nana-flight-boat",
        "title": "飛行艇 (비행정)",
        "artist": "하나코 나나",
        "originalArtist": "King Gnu",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "YC-QnlIEbJU",
        "duration": 260,
        "sabi": {
            "start": 180,
            "end": 216,
            "title": "후렴구: 거침없이 나아가는 비행정"
        },
        "publishedAt": "2025-01-27",
        "mood": "upbeat"
    },
    {
        "id": "stel-lXB628gwlzs",
        "title": "꿈의 카니발",
        "artist": "아오쿠모 린",
        "originalArtist": "명조: 워더링 웨이브 공식 협업 OST",
        "type": "ost",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "lXB628gwlzs",
        "duration": 195,
        "sabi": {
            "start": 107,
            "end": 143,
            "title": "후렴구: 꿈의 카니발"
        },
        "publishedAt": "2025-01-23",
        "mood": "bright"
    },
    {
        "id": "stel-EtkolJZEmpg",
        "title": "花の塔 (꽃의 탑)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "EtkolJZEmpg",
        "duration": 279,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: 꽃의 탑 (花の塔"
        },
        "publishedAt": "2025-01-10",
        "mood": "bright"
    },
    {
        "id": "stel-L1haw5kPB7Q",
        "title": "晩餐歌 (만찬가)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "L1haw5kPB7Q",
        "duration": 226,
        "sabi": {
            "start": 145,
            "end": 181,
            "title": "후렴구: 만찬가『晩餐歌"
        },
        "publishedAt": "2025-01-05",
        "mood": "chill"
    },
    {
        "id": "stel-vCHNh5E4eDU",
        "title": "SPECIALZ",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "vCHNh5E4eDU",
        "duration": 235,
        "sabi": {
            "start": 38,
            "end": 74,
            "title": "후렴구: SPECIALZ(King Gnu)"
        },
        "publishedAt": "2025-01-04",
        "mood": "bright"
    },
    {
        "id": "stel-JCJyXMJMLRM",
        "title": "シル・ヴ・プレジデント (실・부・프레지던트)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "JCJyXMJMLRM",
        "duration": 194,
        "sabi": {
            "start": 79,
            "end": 115,
            "title": "후렴구: シル・ヴ・プレジデント (실・부・프레지"
        },
        "publishedAt": "2024-12-31",
        "mood": "bright"
    },
    {
        "id": "stel-QbSMSvVMHqU",
        "title": "冬のプレゼント (겨울의 선물)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "QbSMSvVMHqU",
        "duration": 302,
        "sabi": {
            "start": 77,
            "end": 113,
            "title": "후렴구: 겨울의 선물 (冬のプレゼント)"
        },
        "publishedAt": "2024-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-gXJMNur50m8",
        "title": "クリスマスソング (크리스마스 송)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "gXJMNur50m8",
        "duration": 341,
        "sabi": {
            "start": 66,
            "end": 102,
            "title": "후렴구: 크리스마스송(クリスマスソング/back"
        },
        "publishedAt": "2024-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-ebnM6X6B1Yg",
        "title": "ハッピーエンド (해피엔드)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "ebnM6X6B1Yg",
        "duration": 322,
        "sabi": {
            "start": 72,
            "end": 108,
            "title": "후렴구: ハッピーエンド (back number"
        },
        "publishedAt": "2024-12-19",
        "mood": "bright"
    },
    {
        "id": "stel-cGjgCLuyAro",
        "title": "しわ (주름)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "cGjgCLuyAro",
        "duration": 274,
        "sabi": {
            "start": 162,
            "end": 198,
            "title": "후렴구: 주름맞추기 (しわあわせ / Vaund"
        },
        "publishedAt": "2024-12-13",
        "mood": "bright"
    },
    {
        "id": "stel-H4T4ihraPic",
        "title": "Born to run",
        "artist": "하나코 나나",
        "originalArtist": "미츠키요 (Mitsukiyo) [봉누도 오프닝 OST]",
        "type": "ost",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "H4T4ihraPic",
        "duration": 128,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: Born to run"
        },
        "publishedAt": "2024-12-12",
        "mood": "bright"
    },
    {
        "id": "tabi-journey",
        "title": "여로",
        "artist": "아라하시 타비",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "G5tTozKJRD4",
        "duration": 226,
        "sabi": {
            "start": 116,
            "end": 152,
            "title": "후렴구: 발걸음이 닿는 여로"
        },
        "publishedAt": "2024-12-11",
        "mood": "chill"
    },
    {
        "id": "stel-3EPEqL_ap-M",
        "title": "ハッピーシンセサイザ (해피 신디사이저)",
        "artist": "아야츠노 유니 x 네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "yuni",
            "mashiro"
        ],
        "youtubeId": "3EPEqL_ap-M",
        "duration": 233,
        "sabi": {
            "start": 51,
            "end": 87,
            "title": "후렴구:"
        },
        "publishedAt": "2024-12-06",
        "mood": "bright"
    },
    {
        "id": "stel-6cv-HiNVgqA",
        "title": "サボタージュ (사보타주)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "6cv-HiNVgqA",
        "duration": 243,
        "sabi": {
            "start": 175,
            "end": 211,
            "title": "후렴구: Sabotage (緑黄色社会)"
        },
        "publishedAt": "2024-12-06",
        "mood": "groovy"
    },
    {
        "id": "duet-yuni-kanna-point",
        "title": "点描の唄 (점묘의 노래)",
        "artist": "아야츠노 유니 & 아이리 칸나",
        "originalArtist": "Mrs. GREEN APPLE feat. Inoue Sonoko",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni",
            "kanna"
        ],
        "youtubeId": "QDIdN_eBvl0",
        "duration": 308,
        "sabi": {
            "start": 192,
            "end": 228,
            "title": "후렴구: 유니x칸나의 감미로운 듀엣 화음"
        },
        "publishedAt": "2024-12-01",
        "mood": "chill"
    },
    {
        "id": "stel-lqU0yh_u7Qo",
        "title": "APT.",
        "artist": "아카네 리제 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "lize",
            "rin"
        ],
        "youtubeId": "lqU0yh_u7Qo",
        "duration": 173,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: APT. (ROSÉ & Bruno"
        },
        "publishedAt": "2024-12-01",
        "mood": "groovy"
    },
    {
        "id": "stel-CmaLZo-DTlU",
        "title": "さよなら、またいつか! (안녕, 또 언젠가!)",
        "artist": "네네코 마시로 x 아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro",
            "tabi"
        ],
        "youtubeId": "CmaLZo-DTlU",
        "duration": 203,
        "sabi": {
            "start": 91,
            "end": 127,
            "title": "후렴구: さよーならまたいつか！(안녕, 또 언젠"
        },
        "publishedAt": "2024-11-30",
        "mood": "bright"
    },
    {
        "id": "stel-_C4t1yi0WDQ",
        "title": "神っぽいな (신 같네)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "_C4t1yi0WDQ",
        "duration": 204,
        "sabi": {
            "start": 36,
            "end": 72,
            "title": "후렴구: 神っぽいな(신 같네)"
        },
        "publishedAt": "2024-11-26",
        "mood": "bright"
    },
    {
        "id": "stel-DMk4_4Xytz4",
        "title": "Alice in Musicland",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "group",
        "members": [
            "group",
            "kanna",
            "yuni",
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "DMk4_4Xytz4",
        "duration": 624,
        "sabi": {
            "start": 464,
            "end": 500,
            "title": "후렴구: ✧Alice in Musicland✧"
        },
        "publishedAt": "2024-11-24",
        "mood": "bright"
    },
    {
        "id": "stel-c6G7vRuJyhs",
        "title": "鏡花水月 (경화수월)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "c6G7vRuJyhs",
        "duration": 267,
        "sabi": {
            "start": 174,
            "end": 210,
            "title": "후렴구: 경화수월(鏡花水月)"
        },
        "publishedAt": "2024-11-21",
        "mood": "bright"
    },
    {
        "id": "stel-pM8_wnJ7JsE",
        "title": "Overdose",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "pM8_wnJ7JsE",
        "duration": 193,
        "sabi": {
            "start": 42,
            "end": 78,
            "title": "후렴구: Overdose (なとり)"
        },
        "publishedAt": "2024-11-17",
        "mood": "groovy"
    },
    {
        "id": "stel-9hLbsRU2neM",
        "title": "ハルカ (하루카)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "9hLbsRU2neM",
        "duration": 248,
        "sabi": {
            "start": 50,
            "end": 86,
            "title": "후렴구: 하루카「ハルカ"
        },
        "publishedAt": "2024-11-16",
        "mood": "chill"
    },
    {
        "id": "lize-jpop-mashup",
        "title": "J-POP 메쉬업",
        "artist": "아카네 리제",
        "originalArtist": "J-POP 15곡 메들리",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "090EFw_FDjU",
        "duration": 348,
        "sabi": {
            "start": 52,
            "end": 88,
            "title": "후렴구: 환상적인 J-POP 킬링파트 메들리"
        },
        "publishedAt": "2024-11-09",
        "mood": "upbeat"
    },
    {
        "id": "stel-J49wnPBsyrU",
        "title": "ケセラセラ (케세라세라)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "J49wnPBsyrU",
        "duration": 279,
        "sabi": {
            "start": 157,
            "end": 193,
            "title": "후렴구: 케세라세라 (Mrs. GREEN AP"
        },
        "publishedAt": "2024-11-01",
        "mood": "upbeat"
    },
    {
        "id": "stel-Pgd_XVwBVU0",
        "title": "死神 (사신)",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "Pgd_XVwBVU0",
        "duration": 183,
        "sabi": {
            "start": 120,
            "end": 156,
            "title": "후렴구: 死神(사신)"
        },
        "publishedAt": "2024-10-31",
        "mood": "groovy"
    },
    {
        "id": "stel-D938bjFYmII",
        "title": "夜明けと蛍 (새벽과 반딧불이)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "D938bjFYmII",
        "duration": 313,
        "sabi": {
            "start": 212,
            "end": 248,
            "title": "후렴구: 새벽과 반딧불이(夜明けと蛍)"
        },
        "publishedAt": "2024-10-26",
        "mood": "chill"
    },
    {
        "id": "stel--yY4Ijb06zg",
        "title": "アイデンティティ (아이덴티티)",
        "artist": "텐코 시부키 x 아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin"
        ],
        "youtubeId": "-yY4Ijb06zg",
        "duration": 159,
        "sabi": {
            "start": 42,
            "end": 78,
            "title": "후렴구: アイデンティティ(아이덴티티) - 아오"
        },
        "publishedAt": "2024-10-26",
        "mood": "groovy"
    },
    {
        "id": "stel-DrZMMirj4zo",
        "title": "끝나지 않은 노래",
        "artist": "아카네 리제",
        "originalArtist": "명조: 워더링 웨이브 1.3 EP 공식 협업 OST",
        "type": "ost",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "DrZMMirj4zo",
        "duration": 252,
        "sabi": {
            "start": 71,
            "end": 107,
            "title": "후렴구: 끝나지 않은 노래"
        },
        "publishedAt": "2024-10-22",
        "mood": "upbeat"
    },
    {
        "id": "stel-dglNAGJiDT8",
        "title": "トンデモワンダーズ (톤데모 원더즈)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "dglNAGJiDT8",
        "duration": 196,
        "sabi": {
            "start": 111,
            "end": 147,
            "title": "후렴구: 톤데모 원더즈『トンデモワンダーズ"
        },
        "publishedAt": "2024-10-18",
        "mood": "bright"
    },
    {
        "id": "mashiro-spring-dream",
        "title": "봄꿈",
        "artist": "네네코 마시로",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "_8uoathMY0A",
        "duration": 208,
        "sabi": {
            "start": 135,
            "end": 171,
            "title": "후렴구: 따스하게 스며드는 봄꿈"
        },
        "publishedAt": "2024-10-16",
        "mood": "bright"
    },
    {
        "id": "rin-love-cold",
        "title": "恋風邪にのせて (사랑 감기에 실려)",
        "artist": "아오쿠모 린",
        "originalArtist": "Vaundy",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "-a6y64hn4DA",
        "duration": 248,
        "sabi": {
            "start": 35,
            "end": 71,
            "title": "후렴구: 감각적인 린의 그루브"
        },
        "publishedAt": "2024-10-12",
        "mood": "groovy"
    },
    {
        "id": "stel-qpBCZ6kYVb4",
        "title": "サムライハート (사무라이 하트)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "qpBCZ6kYVb4",
        "duration": 192,
        "sabi": {
            "start": 24,
            "end": 60,
            "title": "후렴구: サムライハート(Some Like It"
        },
        "publishedAt": "2024-10-05",
        "mood": "upbeat"
    },
    {
        "id": "stel-7CQuc6Jf4UE",
        "title": "GETCHA!",
        "artist": "아오쿠모 린 x 유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin",
            "riko"
        ],
        "youtubeId": "7CQuc6Jf4UE",
        "duration": 233,
        "sabi": {
            "start": 33,
            "end": 69,
            "title": "후렴구: GETCHA! (Giga & KIRA"
        },
        "publishedAt": "2024-10-04",
        "mood": "groovy"
    },
    {
        "id": "stel-7zsY6Ex9dMI",
        "title": "蜜月アン・ドゥ・トロワ (밀월 앙 두 트루아)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "7zsY6Ex9dMI",
        "duration": 256,
        "sabi": {
            "start": 78,
            "end": 114,
            "title": "후렴구: 밀월 Un・Deux・Trois (蜜月"
        },
        "publishedAt": "2024-10-01",
        "mood": "upbeat"
    },
    {
        "id": "stel-G5A-UDCxUiI",
        "title": "レオ (레오)",
        "artist": "텐코 시부키",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "G5A-UDCxUiI",
        "duration": 238,
        "sabi": {
            "start": 147,
            "end": 183,
            "title": "후렴구: Leo (レオ)"
        },
        "publishedAt": "2024-09-30",
        "mood": "groovy"
    },
    {
        "id": "stel-3_0Ut2tlxLM",
        "title": "Festa!",
        "artist": "아카네 리제",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "3_0Ut2tlxLM",
        "duration": 215,
        "sabi": {
            "start": 119,
            "end": 155,
            "title": "후렴구: 아카네 리제(Akane Lize) |"
        },
        "publishedAt": "2024-09-29",
        "mood": "upbeat"
    },
    {
        "id": "stel-Rr2GjXAgJ9E",
        "title": "晴る (맑은 날)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "Rr2GjXAgJ9E",
        "duration": 276,
        "sabi": {
            "start": 40,
            "end": 76,
            "title": "후렴구: 맑은 날(ヨルシカ - 晴る)"
        },
        "publishedAt": "2024-09-23",
        "mood": "bright"
    },
    {
        "id": "stel-O1MqvWf7q58",
        "title": "踊り子 (무희)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "O1MqvWf7q58",
        "duration": 230,
        "sabi": {
            "start": 152,
            "end": 188,
            "title": "후렴구: 무희 (Vaundy)"
        },
        "publishedAt": "2024-09-15",
        "mood": "bright"
    },
    {
        "id": "stel-rQaluJS-Tc0",
        "title": "하나",
        "artist": "시라유키 히나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "rQaluJS-Tc0",
        "duration": 255,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: 시라유키 히나(Shirayuki Hi"
        },
        "publishedAt": "2024-09-11",
        "mood": "chill"
    },
    {
        "id": "stel-PybjJ4CUDF8",
        "title": "Be Somebody",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "PybjJ4CUDF8",
        "duration": 183,
        "sabi": {
            "start": 67,
            "end": 103,
            "title": "후렴구: BE SOMEBODY (육성재)"
        },
        "publishedAt": "2024-09-07",
        "mood": "groovy"
    },
    {
        "id": "stel-6A04OifrfR0",
        "title": "空奏列車 (공상열차)",
        "artist": "아이리 칸나",
        "originalArtist": "Orangestar",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "6A04OifrfR0",
        "duration": 251,
        "sabi": {
            "start": 166,
            "end": 202,
            "title": "후렴구: 空奏列車 (Orangestar) Co"
        },
        "publishedAt": "2024-09-06",
        "mood": "upbeat"
    },
    {
        "id": "stel-Pag28N1mzxg",
        "title": "8.32",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "Pag28N1mzxg",
        "duration": 255,
        "sabi": {
            "start": 95,
            "end": 131,
            "title": "후렴구: 8.32 feat.flower - *"
        },
        "publishedAt": "2024-09-01",
        "mood": "chill"
    },
    {
        "id": "stel-OzncrMNY7cw",
        "title": "Viva La Vida",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "OzncrMNY7cw",
        "duration": 219,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: Viva La Vida (Coldpl"
        },
        "publishedAt": "2024-08-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-vM_XT3MeLrc",
        "title": "青い珊瑚礁 (푸른 산호초)",
        "artist": "하나코 나나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "vM_XT3MeLrc",
        "duration": 223,
        "sabi": {
            "start": 29,
            "end": 65,
            "title": "후렴구: 푸른 산호초 (青い珊瑚礁)"
        },
        "publishedAt": "2024-08-30",
        "mood": "chill"
    },
    {
        "id": "stel-our-tales",
        "title": "Our Tales",
        "artist": "클리셰 (Cliché 3기생)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g3",
        "members": [
            "shibuki",
            "rin",
            "nana",
            "riko"
        ],
        "youtubeId": "GN-rdF8tEpU",
        "duration": 204,
        "sabi": {
            "start": 97,
            "end": 133,
            "title": "후렴구: 우리가 함께 써 내려갈 이야기"
        },
        "publishedAt": "2024-08-24",
        "mood": "bright"
    },
    {
        "id": "stel-T10fmu7T4eA",
        "title": "地球をあげる (지구를 줄게)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "T10fmu7T4eA",
        "duration": 278,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: 지구를 줄게 (地球をあげる)"
        },
        "publishedAt": "2024-08-23",
        "mood": "bright"
    },
    {
        "id": "stel-Nr3AhMP1lVg",
        "title": "Love wins all",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "Nr3AhMP1lVg",
        "duration": 269,
        "sabi": {
            "start": 180,
            "end": 216,
            "title": "후렴구: Love wins all (IU)"
        },
        "publishedAt": "2024-08-18",
        "mood": "upbeat"
    },
    {
        "id": "stel-oAa_PoRopSs",
        "title": "Rumor",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "oAa_PoRopSs",
        "duration": 177,
        "sabi": {
            "start": 26,
            "end": 62,
            "title": "후렴구: Rumor ルーマー (Police P"
        },
        "publishedAt": "2024-08-11",
        "mood": "groovy"
    },
    {
        "id": "stel-CGYa8wsbii4",
        "title": "Super Power",
        "artist": "아야츠노 유니",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "CGYa8wsbii4",
        "duration": 66,
        "sabi": {
            "start": 25,
            "end": 61,
            "title": "후렴구: SUPERPOWER (2024 발로란"
        },
        "publishedAt": "2024-08-11",
        "mood": "cute"
    },
    {
        "id": "shibuki-fox-rain",
        "title": "여우비",
        "artist": "텐코 시부키",
        "originalArtist": "이선희 (내 여자친구는 구미호 OST)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "sWZoIawG0tA",
        "duration": 248,
        "sabi": {
            "start": 116,
            "end": 152,
            "title": "후렴구: 애절하고 아련한 여우비 감성"
        },
        "publishedAt": "2024-08-09",
        "mood": "groovy"
    },
    {
        "id": "kanna-blue-crystal",
        "title": "青い宝石と竜の子 (푸른 보석과 어린 용)",
        "artist": "아이리 칸나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "gq3gzxPBOK0",
        "duration": 242,
        "sabi": {
            "start": 162,
            "end": 198,
            "title": "후렴구: 용의 숨결과 푸른 보석"
        },
        "publishedAt": "2024-07-25",
        "mood": "bright"
    },
    {
        "id": "riko-kaiju-flower",
        "title": "怪獣の花唄 (괴수의 꽃노래)",
        "artist": "유즈하 리코",
        "originalArtist": "Vaundy",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "CtXv2_NBBOU",
        "duration": 224,
        "sabi": {
            "start": 112,
            "end": 148,
            "title": "후렴구: 리코만의 맑고 순수한 열창"
        },
        "publishedAt": "2024-07-21",
        "mood": "upbeat"
    },
    {
        "id": "stel-zcaAsuA54pI",
        "title": "さよなら、またいつか! (안녕, 또 언젠가!)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "zcaAsuA54pI",
        "duration": 205,
        "sabi": {
            "start": 110,
            "end": 146,
            "title": "후렴구: 안녕, 또 언젠가! (요네즈 켄시)"
        },
        "publishedAt": "2024-07-21",
        "mood": "bright"
    },
    {
        "id": "lize-drowning",
        "title": "Drowning",
        "artist": "아카네 리제",
        "originalArtist": "WOODZ (조승연)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "CyOAmEihVHs",
        "duration": 252,
        "sabi": {
            "start": 147,
            "end": 183,
            "title": "후렴구: 깊게 빠져드는 감성 보컬"
        },
        "publishedAt": "2024-07-20",
        "mood": "upbeat"
    },
    {
        "id": "ost-kanna-epicseven",
        "title": "Frozen Eclipse",
        "artist": "아이리 칸나",
        "originalArtist": "에픽세븐 (Epic Seven) 공식 OST",
        "type": "ost",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "RbQv87f4mvg",
        "duration": 235,
        "sabi": {
            "start": 61,
            "end": 97,
            "title": "후렴구: 얼어붙은 일식의 세계"
        },
        "publishedAt": "2024-07-06",
        "mood": "upbeat"
    },
    {
        "id": "stel-VLOeGwI_xgk",
        "title": "Frozen Eclipse (Japanese Version)",
        "artist": "아이리 칸나",
        "originalArtist": "에픽세븐 (Epic Seven) 공식 OST",
        "type": "ost",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "VLOeGwI_xgk",
        "duration": 215,
        "sabi": {
            "start": 39,
            "end": 75,
            "title": "후렴구: Frozen Eclipse (Japanese Version)"
        },
        "publishedAt": "2024-07-06",
        "mood": "upbeat"
    },
    {
        "id": "mashiro-dance-robot",
        "title": "ダンスロボットダンス (댄스 로봇 댄스)",
        "artist": "네네코 마시로",
        "originalArtist": "나유탄 성인",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "DvFUMLxvyvw",
        "duration": 190,
        "sabi": {
            "start": 54,
            "end": 90,
            "title": "후렴구: 중독성 넘치는 댄스 로봇 댄스"
        },
        "publishedAt": "2024-07-05",
        "mood": "groovy"
    },
    {
        "id": "stel-ZMgLAy-VKe4",
        "title": "メルト (멜트)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "ZMgLAy-VKe4",
        "duration": 259,
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "후렴구: Melt (メルト)"
        },
        "publishedAt": "2024-06-30",
        "mood": "upbeat"
    },
    {
        "id": "hina-stay-at-your-house",
        "title": "I Really Want to Stay At Your House",
        "artist": "시라유키 히나",
        "originalArtist": "사이버펑크: 엣지러너 OST",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "RGrSmTKmBA4",
        "duration": 242,
        "sabi": {
            "start": 57,
            "end": 93,
            "title": "후렴구: 달빛 아래 아련한 선율"
        },
        "publishedAt": "2024-06-29",
        "mood": "chill"
    },
    {
        "id": "stel-R_RAWjqdgTs",
        "title": "SUPADOPA",
        "artist": "아야츠노 유니",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "R_RAWjqdgTs",
        "duration": 155,
        "sabi": {
            "start": 91,
            "end": 127,
            "title": "후렴구: 아야츠노 유니 ( Ayatsuno Y"
        },
        "publishedAt": "2024-06-19",
        "mood": "cute"
    },
    {
        "id": "stel-pKPPV1RMk-c",
        "title": "プライド革命 (프라이드 혁명)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "pKPPV1RMk-c",
        "duration": 238,
        "sabi": {
            "start": 176,
            "end": 212,
            "title": "후렴구: 프라이드 혁명 (プライド革命)"
        },
        "publishedAt": "2024-06-11",
        "mood": "upbeat"
    },
    {
        "id": "stel-gGQqeRJub3E",
        "title": "히어로",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "gGQqeRJub3E",
        "duration": 198,
        "sabi": {
            "start": 63,
            "end": 99,
            "title": "후렴구: 히어로 (LUCY)"
        },
        "publishedAt": "2024-06-11",
        "mood": "groovy"
    },
    {
        "id": "stel-VhBXWT6Oqto",
        "title": "17歳の歌 (17살의 노래)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "VhBXWT6Oqto",
        "duration": 312,
        "sabi": {
            "start": 208,
            "end": 244,
            "title": "후렴구: 17살의 노래(17さいのうた。)"
        },
        "publishedAt": "2024-06-10",
        "mood": "chill"
    },
    {
        "id": "kanna-backlight",
        "title": "逆光 (역광)",
        "artist": "아이리 칸나",
        "originalArtist": "Ado (원피스 필름 레드 OST)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "q-QjjmJjU_8",
        "duration": 238,
        "sabi": {
            "start": 34,
            "end": 70,
            "title": "후렴구: 파워풀한 역광 샤우팅"
        },
        "publishedAt": "2024-06-09",
        "mood": "upbeat"
    },
    {
        "id": "stel-6-Kz5sWJBg4",
        "title": "オトノナルホウヘ→ (소리가 나는 쪽으로)",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "6-Kz5sWJBg4",
        "duration": 218,
        "sabi": {
            "start": 150,
            "end": 186,
            "title": "후렴구: 스텔라이브 (StelLive) Uni"
        },
        "publishedAt": "2024-06-09",
        "mood": "bright"
    },
    {
        "id": "stel-sEYBQaw1vRs",
        "title": "さようなら、花泥棒さん (안녕, 꽃도둑씨)",
        "artist": "네네코 마시로",
        "originalArtist": "메루 (メル)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "sEYBQaw1vRs",
        "duration": 272,
        "sabi": {
            "start": 56,
            "end": 92,
            "title": "후렴구: 안녕, 꽃도둑씨 (さようなら、花泥棒さ"
        },
        "publishedAt": "2024-05-27",
        "mood": "chill"
    },
    {
        "id": "stel-lfxl4YlY0lE",
        "title": "勇者 (용사)",
        "artist": "유즈하 리코",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "riko"
        ],
        "youtubeId": "lfxl4YlY0lE",
        "duration": 196,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: 용사(YOASOBI)"
        },
        "publishedAt": "2024-05-17",
        "mood": "bright"
    },
    {
        "id": "stel-v7UNI2YuqFc",
        "title": "偽顔 (가짜 얼굴)",
        "artist": "하나코 나나",
        "originalArtist": "yama",
        "type": "cover",
        "gen": "g3",
        "members": [
            "nana"
        ],
        "youtubeId": "v7UNI2YuqFc",
        "duration": 151,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: 가짜 얼굴(yama)"
        },
        "publishedAt": "2024-05-17",
        "mood": "bright"
    },
    {
        "id": "shibuki-tongue-out",
        "title": "あっかんべ (너에게 메롱)",
        "artist": "텐코 시부키",
        "originalArtist": "Hifumi",
        "type": "cover",
        "gen": "g3",
        "members": [
            "shibuki"
        ],
        "youtubeId": "KtZi0BN6lwg",
        "duration": 196,
        "sabi": {
            "start": 37,
            "end": 73,
            "title": "후렴구: 시부키의 장난기 가득한 메롱"
        },
        "publishedAt": "2024-05-16",
        "mood": "groovy"
    },
    {
        "id": "stel-UWa_OiXDiQA",
        "title": "幽霊東京 (유령도쿄)",
        "artist": "아오쿠모 린",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g3",
        "members": [
            "rin"
        ],
        "youtubeId": "UWa_OiXDiQA",
        "duration": 203,
        "sabi": {
            "start": 58,
            "end": 94,
            "title": "후렴구: 유령도쿄(Ayase)"
        },
        "publishedAt": "2024-05-16",
        "mood": "bright"
    },
    {
        "id": "stel-IRvrDhVYXHQ",
        "title": "傷つく誰かの心を守ることができたなら (상처 입은 누군가의 마음을 지킬 수 있다면)",
        "artist": "아이리 칸나",
        "originalArtist": "ツユ (TUYU)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "IRvrDhVYXHQ",
        "duration": 210,
        "sabi": {
            "start": 136,
            "end": 172,
            "title": "후렴구: If I Can Stop One He"
        },
        "publishedAt": "2024-05-15",
        "mood": "upbeat"
    },
    {
        "id": "stel-Tmjy9uLbMFc",
        "title": "春を待つ (봄을 기다리다)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "Tmjy9uLbMFc",
        "duration": 266,
        "sabi": {
            "start": 35,
            "end": 71,
            "title": "후렴구: 봄을 기다리다(春を待つ)"
        },
        "publishedAt": "2024-05-10",
        "mood": "chill"
    },
    {
        "id": "stel-yCVZq40vqLk",
        "title": "怪獣の花唄 (괴수의 꽃노래)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "yCVZq40vqLk",
        "duration": 229,
        "sabi": {
            "start": 124,
            "end": 160,
            "title": "후렴구: 괴수의 꽃노래 (怪獣の花唄)"
        },
        "publishedAt": "2024-05-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-stars-align",
        "title": "Stars Align",
        "artist": "유니버스 (Universe 2기생)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "Jt6UCd7JhAA",
        "duration": 222,
        "sabi": {
            "start": 112,
            "end": 148,
            "title": "후렴구: 밤하늘을 수놓는 별들의 화음"
        },
        "publishedAt": "2024-04-30",
        "mood": "bright"
    },
    {
        "id": "stel-dear-my-fairy",
        "title": "Dear my fairy",
        "artist": "시라유키 히나 & 네네코 마시로",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g2",
        "members": [
            "hina",
            "mashiro"
        ],
        "youtubeId": "uTj88854gZ0",
        "duration": 214,
        "sabi": {
            "start": 71,
            "end": 107,
            "title": "후렴구: 동화 같은 몽환적 선율"
        },
        "publishedAt": "2024-04-21",
        "mood": "chill"
    },
    {
        "id": "stel-a6imWKGILZA",
        "title": "きゅうくらりん (두근어질)",
        "artist": "아야츠노 유니",
        "originalArtist": "이요와 (いよわ)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "a6imWKGILZA",
        "duration": 219,
        "sabi": {
            "start": 45,
            "end": 81,
            "title": "후렴구:  두근어질 (큐 큐라"
        },
        "publishedAt": "2024-04-16",
        "mood": "cute"
    },
    {
        "id": "stel-hit-on-shot",
        "title": "Hit On Shot",
        "artist": "아이리 칸나 & 아카네 리제",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "kanna",
            "lize"
        ],
        "youtubeId": "suyhkCwKX48",
        "duration": 196,
        "sabi": {
            "start": 64,
            "end": 100,
            "title": "후렴구: 폭발하는 락 스피릿 하모니"
        },
        "publishedAt": "2024-04-03",
        "mood": "upbeat"
    },
    {
        "id": "stel-tmk0qlr4AeM",
        "title": "愛しているんだ (사랑하고 있는 거야)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "tmk0qlr4AeM",
        "duration": 242,
        "sabi": {
            "start": 134,
            "end": 170,
            "title": "후렴구: 사랑하고 있는거야 (恋しているのさ)"
        },
        "publishedAt": "2024-03-31",
        "mood": "chill"
    },
    {
        "id": "stel-NcXfMM_TL3A",
        "title": "ラプンツェル (라푼젤)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "NcXfMM_TL3A",
        "duration": 268,
        "sabi": {
            "start": 142,
            "end": 178,
            "title": "후렴구: ラプンツェル(Rapunzel)"
        },
        "publishedAt": "2024-03-29",
        "mood": "chill"
    },
    {
        "id": "stel-HBoqsgRoDw4",
        "title": "初恋 (첫사랑)",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "HBoqsgRoDw4",
        "duration": 190,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: 첫사랑 ( 백아 )"
        },
        "publishedAt": "2024-03-27",
        "mood": "groovy"
    },
    {
        "id": "stel-xRkZVxvk55U",
        "title": "Sweet Dreams, My Dear",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "xRkZVxvk55U",
        "duration": 186,
        "sabi": {
            "start": 90,
            "end": 126,
            "title": "후렴구: Sweet Dreams, My Dea"
        },
        "publishedAt": "2024-03-15",
        "mood": "chill"
    },
    {
        "id": "stel-iCCqSFvz9kM",
        "title": "최종화 (Acoustic Ver.)",
        "artist": "아이리 칸나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "iCCqSFvz9kM",
        "duration": 247,
        "sabi": {
            "start": 163,
            "end": 199,
            "title": "후렴구: 최종화 (Acoustic Ver.)"
        },
        "publishedAt": "2024-03-03",
        "mood": "upbeat"
    },
    {
        "id": "lize-utatane",
        "title": "うたたね (선잠)",
        "artist": "아카네 리제",
        "originalArtist": "Leina",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "t6EzltrzGNo",
        "duration": 240,
        "sabi": {
            "start": 85,
            "end": 121,
            "title": "후렴구: 깊은 새벽의 감성 멜로디"
        },
        "publishedAt": "2024-03-02",
        "mood": "upbeat"
    },
    {
        "id": "stel-milkyway",
        "title": "Milky Way",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "group",
        "members": [
            "kanna",
            "yuni",
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "YcyDo-jp4YM",
        "duration": 218,
        "sabi": {
            "start": 127,
            "end": 163,
            "title": "후렴구: 은하수를 건너 빛나는 우리"
        },
        "publishedAt": "2024-02-24",
        "mood": "bright"
    },
    {
        "id": "stel-d6MyuSLx4pY",
        "title": "Starry Way",
        "artist": "스텔라이브 (STELLIVE)",
        "originalArtist": "오리지널 (Milky Way Single)",
        "type": "original",
        "gen": "group",
        "members": [
            "kanna",
            "yuni",
            "hina",
            "mashiro",
            "lize",
            "tabi"
        ],
        "youtubeId": "d6MyuSLx4pY",
        "duration": 188,
        "sabi": {
            "start": 31,
            "end": 67,
            "title": "후렴구: Starry Way"
        },
        "publishedAt": "2024-02-21",
        "mood": "bright"
    },
    {
        "id": "stel-0nVQggWAzyE",
        "title": "ちゅ、多様性。 (츄 다양성)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "0nVQggWAzyE",
        "duration": 185,
        "sabi": {
            "start": 53,
            "end": 89,
            "title": "후렴구: 츄 다양성 (ちゅ、多様性 )"
        },
        "publishedAt": "2024-02-18",
        "mood": "groovy"
    },
    {
        "id": "stel-d_YvT_ULGkc",
        "title": "絶頂讃歌 (절정찬가)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "d_YvT_ULGkc",
        "duration": 184,
        "sabi": {
            "start": 135,
            "end": 171,
            "title": "후렴구: 절정찬가 (絶頂讃歌) / Akane"
        },
        "publishedAt": "2024-02-17",
        "mood": "upbeat"
    },
    {
        "id": "hina-finale",
        "title": "フィナーレ。 (피날레)",
        "artist": "시라유키 히나",
        "originalArtist": "eill",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "_-uHa5KiR90",
        "duration": 236,
        "sabi": {
            "start": 158,
            "end": 194,
            "title": "후렴구: 아름다운 밤의 피날레"
        },
        "publishedAt": "2024-02-11",
        "mood": "chill"
    },
    {
        "id": "kanna-kaiju-flower",
        "title": "怪獣の花唄 (괴수의 꽃노래)",
        "artist": "아이리 칸나",
        "originalArtist": "Vaundy",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "of5l0st1kA8",
        "duration": 220,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: 감성 록 보컬의 정점"
        },
        "publishedAt": "2024-02-10",
        "mood": "upbeat"
    },
    {
        "id": "stel-cOLX5n5q4yc",
        "title": "雪解け (눈녹음)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "cOLX5n5q4yc",
        "duration": 244,
        "sabi": {
            "start": 70,
            "end": 106,
            "title": "후렴구: 雪解け (tayori) / Akane"
        },
        "publishedAt": "2024-02-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-8z-2uO9Cg2c",
        "title": "내꺼 하는 법 (Aiobahn Remix)",
        "artist": "아야츠노 유니",
        "originalArtist": "오리지널 (Aiobahn Remix)",
        "type": "original",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "8z-2uO9Cg2c",
        "duration": 148,
        "sabi": {
            "start": 87,
            "end": 123,
            "title": "후렴구: 내꺼 하는 법 (Aiobahn Remix)"
        },
        "publishedAt": "2024-01-31",
        "mood": "upbeat"
    },
    {
        "id": "stel-bdapY46xR7A",
        "title": "ただ君に晴れ (그저 네게 맑아라)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "bdapY46xR7A",
        "duration": 204,
        "sabi": {
            "start": 44,
            "end": 80,
            "title": "후렴구: 그저 네게 맑아라 (ただ君に晴れ)"
        },
        "publishedAt": "2024-01-13",
        "mood": "chill"
    },
    {
        "id": "mashiro-astronaut",
        "title": "宇宙飛行士のうた (우주 비행사의 노래)",
        "artist": "네네코 마시로",
        "originalArtist": "사카모토 마아야",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "66axQApR3rM",
        "duration": 224,
        "sabi": {
            "start": 92,
            "end": 128,
            "title": "후렴구: 밤하늘을 유영하는 마시로의 음색"
        },
        "publishedAt": "2023-12-25",
        "mood": "chill"
    },
    {
        "id": "stel-h7l0Ho1Fjkg",
        "title": "Stranger",
        "artist": "아카네 리제",
        "originalArtist": "오리지널 (Fan Gift Song)",
        "type": "original",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "h7l0Ho1Fjkg",
        "duration": 178,
        "sabi": {
            "start": 88,
            "end": 124,
            "title": "후렴구: 아카네 리제(Akane Lize )ㅣ"
        },
        "publishedAt": "2023-12-10",
        "mood": "upbeat"
    },
    {
        "id": "stel-6eb-U8R0nHQ",
        "title": "Mela!",
        "artist": "아야츠노 유니",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "6eb-U8R0nHQ",
        "duration": 240,
        "sabi": {
            "start": 141,
            "end": 177,
            "title": "후렴구:  Mela!"
        },
        "publishedAt": "2023-12-09",
        "mood": "bright"
    },
    {
        "id": "tabi-moon-in-the-day",
        "title": "낮에 뜨는 달",
        "artist": "아라하시 타비",
        "originalArtist": "안예은",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "5j8voUwxzmU",
        "duration": 224,
        "sabi": {
            "start": 115,
            "end": 151,
            "title": "후렴구: 동양풍 서정미 넘치는 보컬"
        },
        "publishedAt": "2023-12-08",
        "mood": "groovy"
    },
    {
        "id": "stel-eLJENPbBe8A",
        "title": "勘ぐれい (의심쩍어)",
        "artist": "아이리 칸나",
        "originalArtist": "ZUTOMAYO",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "eLJENPbBe8A",
        "duration": 251,
        "sabi": {
            "start": 38,
            "end": 74,
            "title": "후렴구: 勘ぐれい (ZUTOMAYO)"
        },
        "publishedAt": "2023-11-18",
        "mood": "upbeat"
    },
    {
        "id": "kanna-the-last-flower",
        "title": "최종화",
        "artist": "아이리 칸나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "ajDAmJYPQ-U",
        "duration": 234,
        "sabi": {
            "start": 157,
            "end": 193,
            "title": "후렴구: 마지막 꽃이 피어나는 순간"
        },
        "publishedAt": "2023-11-09",
        "mood": "upbeat"
    },
    {
        "id": "lize-i-am",
        "title": "僕のこと (나라는 것)",
        "artist": "아카네 리제",
        "originalArtist": "Mrs. GREEN APPLE",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "lbBbNysWWCo",
        "duration": 236,
        "sabi": {
            "start": 42,
            "end": 78,
            "title": "후렴구: 마음을 울리는 리제의 열창"
        },
        "publishedAt": "2023-11-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-OgwD6f_tdIY",
        "title": "愛して愛して愛して (사랑해줘 사랑해줘 사랑해줘)",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "OgwD6f_tdIY",
        "duration": 251,
        "sabi": {
            "start": 151,
            "end": 187,
            "title": "후렴구: 愛して愛して愛して (Kikuo)"
        },
        "publishedAt": "2023-10-31",
        "mood": "upbeat"
    },
    {
        "id": "kanna-spinning-globe",
        "title": "地球儀 (지구본)",
        "artist": "아이리 칸나",
        "originalArtist": "요네즈 켄시 (그대들은 어떻게 살 것인가 OST)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "8VdlQZQ46D4",
        "duration": 272,
        "sabi": {
            "start": 200,
            "end": 236,
            "title": "후렴구: 회전하는 지구본 위에 새긴 기억"
        },
        "publishedAt": "2023-10-25",
        "mood": "upbeat"
    },
    {
        "id": "mashiro-pale",
        "title": "Pale",
        "artist": "네네코 마시로",
        "originalArtist": "MIMI",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "pnU-h63twZM",
        "duration": 196,
        "sabi": {
            "start": 58,
            "end": 94,
            "title": "후렴구: 투명하고 아련한 피아노와 보컬"
        },
        "publishedAt": "2023-10-21",
        "mood": "chill"
    },
    {
        "id": "kanna-kick-back",
        "title": "KICK BACK",
        "artist": "아이리 칸나",
        "originalArtist": "요네즈 켄시 (체인소 맨 OP)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "Ei1WobzwsVI",
        "duration": 196,
        "sabi": {
            "start": 123,
            "end": 159,
            "title": "후렴구: 강렬한 킥백 록 에너지"
        },
        "publishedAt": "2023-10-14",
        "mood": "upbeat"
    },
    {
        "id": "stel-GdH0TsPznUs",
        "title": "LADY",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "GdH0TsPznUs",
        "duration": 210,
        "sabi": {
            "start": 136,
            "end": 172,
            "title": "후렴구: LADY (米津玄師)"
        },
        "publishedAt": "2023-09-23",
        "mood": "groovy"
    },
    {
        "id": "stel-Y52kljOrCsc",
        "title": "あの夏に咲け (그 여름에 피어나)",
        "artist": "아라하시 타비",
        "originalArtist": "TUYU",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "Y52kljOrCsc",
        "duration": 256,
        "sabi": {
            "start": 63,
            "end": 99,
            "title": "후렴구: 그 여름에 피어나 (あの夏に咲け)"
        },
        "publishedAt": "2023-09-18",
        "mood": "groovy"
    },
    {
        "id": "stel-nYgMMdYDGak",
        "title": "ねむるまち (잠드는 거리)",
        "artist": "아이리 칸나",
        "originalArtist": "くじら (Kujira)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "nYgMMdYDGak",
        "duration": 199,
        "sabi": {
            "start": 78,
            "end": 114,
            "title": "후렴구: ねむるまち (くじら)"
        },
        "publishedAt": "2023-09-02",
        "mood": "upbeat"
    },
    {
        "id": "stel-RoPzUi4rt9A",
        "title": "メルメルメルメルメルメ (메루메루메루메루메)",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "RoPzUi4rt9A",
        "duration": 100,
        "sabi": {
            "start": 24,
            "end": 60,
            "title": "후렴구: 메루메루메루메루메루메 [ 마시로 co"
        },
        "publishedAt": "2023-08-27",
        "mood": "cute"
    },
    {
        "id": "stel-u1UbWeVxhpY",
        "title": "ドラマ (드라마)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "u1UbWeVxhpY",
        "duration": 132,
        "sabi": {
            "start": 46,
            "end": 82,
            "title": "후렴구: 드라마(Drama)"
        },
        "publishedAt": "2023-07-28",
        "mood": "chill"
    },
    {
        "id": "yuni-how-to-be-mine",
        "title": "내꺼 하는 법",
        "artist": "아야츠노 유니",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "pkypi5nXSYM",
        "duration": 182,
        "sabi": {
            "start": 128,
            "end": 164,
            "title": "후렴구: 내꺼 하는 법을 알려줄게"
        },
        "publishedAt": "2023-07-20",
        "mood": "cute"
    },
    {
        "id": "yuni-idol",
        "title": "アイドル (아이돌)",
        "artist": "아야츠노 유니",
        "originalArtist": "YOASOBI",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "ZL5m1EDh-z8",
        "duration": 214,
        "sabi": {
            "start": 28,
            "end": 64,
            "title": "후렴구: 완벽하고 궁극적인 아이돌"
        },
        "publishedAt": "2023-07-15",
        "mood": "cute"
    },
    {
        "id": "stel-AsoPg-h-644",
        "title": "色彩 (색채)",
        "artist": "아이리 칸나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "AsoPg-h-644",
        "duration": 230,
        "sabi": {
            "start": 152,
            "end": 188,
            "title": "후렴구: 色彩 / Team. Palette 【"
        },
        "publishedAt": "2023-07-07",
        "mood": "upbeat"
    },
    {
        "id": "stel-W-Xr4ceMOXI",
        "title": "あの夏のいつかは (그 여름의 어느 날은)",
        "artist": "아라하시 타비",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "tabi"
        ],
        "youtubeId": "W-Xr4ceMOXI",
        "duration": 248,
        "sabi": {
            "start": 67,
            "end": 103,
            "title": "후렴구: 그 여름의 어느 날은 (あの夏のいつか"
        },
        "publishedAt": "2023-06-09",
        "mood": "groovy"
    },
    {
        "id": "stel-naWmFCbwi3M",
        "title": "怪物 (괴물)",
        "artist": "아카네 리제",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "lize"
        ],
        "youtubeId": "naWmFCbwi3M",
        "duration": 209,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: 괴물 (怪物)"
        },
        "publishedAt": "2023-06-09",
        "mood": "upbeat"
    },
    {
        "id": "stel-Y3McmrSFy1E",
        "title": "Question",
        "artist": "네네코 마시로",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "mashiro"
        ],
        "youtubeId": "Y3McmrSFy1E",
        "duration": 166,
        "sabi": {
            "start": 102,
            "end": 138,
            "title": "후렴구: 퀘스천 (Question)"
        },
        "publishedAt": "2023-06-08",
        "mood": "groovy"
    },
    {
        "id": "stel-gBWIv6NvLcU",
        "title": "都落ち (낙향)",
        "artist": "시라유키 히나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g2",
        "members": [
            "hina"
        ],
        "youtubeId": "gBWIv6NvLcU",
        "duration": 251,
        "sabi": {
            "start": 58,
            "end": 94,
            "title": "후렴구: 낙향(都落ち)"
        },
        "publishedAt": "2023-06-08",
        "mood": "chill"
    },
    {
        "id": "stel-kPdB6iGYBBc",
        "title": "ADDICT!ON",
        "artist": "아이리 칸나",
        "originalArtist": "오리지널 (Original)",
        "type": "original",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "kPdB6iGYBBc",
        "duration": 217,
        "sabi": {
            "start": 138,
            "end": 174,
            "title": "후렴구: 藍璃かんな(Airi Kanna) |"
        },
        "publishedAt": "2023-05-26",
        "mood": "upbeat"
    },
    {
        "id": "stel-4_Aknw7fm_8",
        "title": "アイドル (아이돌)",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "4_Aknw7fm_8",
        "duration": 215,
        "sabi": {
            "start": 146,
            "end": 182,
            "title": "후렴구: アイドル (YOASOBI)"
        },
        "publishedAt": "2023-05-24",
        "mood": "upbeat"
    },
    {
        "id": "yuni-goodbye-declaration",
        "title": "グッバイ宣言 (굿바이 선언)",
        "artist": "아야츠노 유니",
        "originalArtist": "Chinozo",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "ZokeGI54Kqo",
        "duration": 178,
        "sabi": {
            "start": 108,
            "end": 144,
            "title": "후렴구: 굿바이 선언 포즈"
        },
        "publishedAt": "2023-05-20",
        "mood": "cute"
    },
    {
        "id": "kanna-error",
        "title": "ERROR",
        "artist": "아이리 칸나",
        "originalArtist": "nikiP",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "eNlXPUp9WBw",
        "duration": 224,
        "sabi": {
            "start": 145,
            "end": 181,
            "title": "후렴구: 폭발적인 샤우팅 ERROR"
        },
        "publishedAt": "2023-04-22",
        "mood": "upbeat"
    },
    {
        "id": "stel-v8MjiqzLKTs",
        "title": "すずめ (스즈메)",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "v8MjiqzLKTs",
        "duration": 241,
        "sabi": {
            "start": 171,
            "end": 207,
            "title": "후렴구: すずめ Suzume (RADWIMPS"
        },
        "publishedAt": "2023-04-09",
        "mood": "upbeat"
    },
    {
        "id": "stel-3PxbqWrDCz4",
        "title": "三文小説 (삼문소설)",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "3PxbqWrDCz4",
        "duration": 283,
        "sabi": {
            "start": 191,
            "end": 227,
            "title": "후렴구: 三文小説 (King Gnu)"
        },
        "publishedAt": "2023-03-19",
        "mood": "upbeat"
    },
    {
        "id": "kanna-new-genesis",
        "title": "新時代 (신시대)",
        "artist": "아이리 칸나",
        "originalArtist": "Ado (원피스 필름 레드 주제가)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "_nYgmgYMdW0",
        "duration": 228,
        "sabi": {
            "start": 60,
            "end": 96,
            "title": "후렴구: 신시대를 여는 청량한 보컬"
        },
        "publishedAt": "2023-03-04",
        "mood": "upbeat"
    },
    {
        "id": "stel-yXemOzx8Cw8",
        "title": "愛言葉Ⅳ (사랑의 말 Ⅳ)",
        "artist": "아야츠노 유니",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "yXemOzx8Cw8",
        "duration": 219,
        "sabi": {
            "start": 144,
            "end": 180,
            "title": "후렴구:  사랑의 말 Ⅳ"
        },
        "publishedAt": "2023-02-14",
        "mood": "cute"
    },
    {
        "id": "yuni-betelgeuse",
        "title": "ベテルギウス (베텔기우스)",
        "artist": "아야츠노 유니",
        "originalArtist": "Yuuri (優里)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "YJJbVAPTZLg",
        "duration": 234,
        "sabi": {
            "start": 40,
            "end": 76,
            "title": "후렴구: 영원히 빛나는 베텔기우스처럼"
        },
        "publishedAt": "2023-01-28",
        "mood": "cute"
    },
    {
        "id": "kanna-sukidakara",
        "title": "好きだから。 (좋아하니까)",
        "artist": "아이리 칸나",
        "originalArtist": "Yuika",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "futqIdI0rOY",
        "duration": 226,
        "sabi": {
            "start": 54,
            "end": 90,
            "title": "후렴구: 마음을 울리는 칸나의 감성 고백"
        },
        "publishedAt": "2023-01-14",
        "mood": "upbeat"
    },
    {
        "id": "yuni-proud-idol",
        "title": "誇り高きアイドル (긍지높은 아이돌)",
        "artist": "아야츠노 유니",
        "originalArtist": "HoneyWorks",
        "type": "cover",
        "gen": "g1",
        "members": [
            "yuni"
        ],
        "youtubeId": "UKzvG2SP5wg",
        "duration": 236,
        "sabi": {
            "start": 54,
            "end": 90,
            "title": "후렴구: 누구에게도 지지 않는 아이돌의 긍지"
        },
        "publishedAt": "2023-01-04",
        "mood": "cute"
    },
    {
        "id": "stel-MhtScZvcsiQ",
        "title": "私は最強 (나는 최강)",
        "artist": "아이리 칸나",
        "originalArtist": "커버 (Cover)",
        "type": "cover",
        "gen": "g1",
        "members": [
            "kanna"
        ],
        "youtubeId": "MhtScZvcsiQ",
        "duration": 257,
        "sabi": {
            "start": 174,
            "end": 210,
            "title": "후렴구: I'm Invincible (Ado)"
        },
        "publishedAt": "2022-08-20",
        "mood": "upbeat"
    },
    {
        "id": "stel-2jSW47-0smE",
        "title": "마지막으로",
        "artist": "이한울 (feat. 강지)",
        "originalArtist": "이한울",
        "type": "featuring",
        "gen": "group",
        "members": [
            "group",
            "kangji"
        ],
        "youtubeId": "2jSW47-0smE",
        "duration": 163,
        "sabi": {
            "start": 99,
            "end": 135,
            "title": "후렴구: 마지막으로"
        },
        "publishedAt": "2021-04-13",
        "mood": "bright"
    },
    {
        "id": "stel-eEnEH7IpQtc",
        "title": "어젯밤도",
        "artist": "이한울 (feat. 강지)",
        "originalArtist": "이한울",
        "type": "featuring",
        "gen": "group",
        "members": [
            "group",
            "kangji"
        ],
        "youtubeId": "eEnEH7IpQtc",
        "duration": 191,
        "sabi": {
            "start": 121,
            "end": 157,
            "title": "후렴구: 어젯밤도"
        },
        "publishedAt": "2020-06-30",
        "mood": "bright"
    }
];

// 롱폼/비커버/비음원 영상 영구 차단 블랙리스트 ID
const BANNED_NON_SONG_IDS = new Set([
    'W5KthC3ZWsE', 'F1Z0uUObYao', 'GEkkL_4cCFU', 'gGZtkYpZ65U',
    'I39TsTSla7c', 'AX1XyaDMwmQ', 'qz29KlB8Qx0', 'zISpAiwawVM',
    'iQ9062YZRio', 'KzwlPuoVopE', '-5uKjMUnlqY', '9uXMUAbIoVo',
    'sN5e9ftbVvY', '6NDV1oky-Ng', '9AQ3o2CgqtI', 'XAPaEXF7wwY',
    'YtqUA52ZT2c', '8IAD5m1M8p0', 'EHhxKoWhKIk', '4C6GJvqG1gk',
    'lpukv7wjy6o'
]);

// 헬퍼 함수들 (O(1) 메모리 캐시 + 정규식 사전 컴파일 최적화)
let _cachedAllSongs = null;
let _cachedSongByIdMap = null;
let _songIdsMigratedOnce = false;
const _titleCleanCache = new Map();

function invalidateSongsCache() {
    _cachedAllSongs = null;
    _cachedSongByIdMap = null;
}
window.invalidateSongsCache = invalidateSongsCache;

function getAllSongs() {
    if (_cachedAllSongs !== null) {
        return _cachedAllSongs;
    }

    let custom = [];
    let autoDetected = [];
    try {
        if (window.StorageManager) {
            if (typeof window.StorageManager.getCustomSongs === 'function') {
                custom = window.StorageManager.getCustomSongs() || [];
            }
            if (typeof window.StorageManager.getAutoDetectedSongs === 'function') {
                autoDetected = window.StorageManager.getAutoDetectedSongs() || [];
            }
        }
    } catch (e) {
        custom = [];
        autoDetected = [];
    }

    // DEFAULT_SONGS 정규 카탈로그 인덱스 부여
    DEFAULT_SONGS.forEach((s, idx) => {
        if (!s._catalogIndex) s._catalogIndex = idx + 1;
    });

    // DEFAULT_SONGS에 이미 정식 수록된 곡은 autoDetected 목록에서 제외 (정식 큐레이션 데이터 우선)
    const defaultYtIds = new Set(DEFAULT_SONGS.map(s => s.youtubeId).filter(Boolean));
    const defaultIds = new Set(DEFAULT_SONGS.map(s => s.id).filter(Boolean));
    const filteredAuto = autoDetected.filter(s => {
        const ytid = s.youtubeId || (s.id && s.id.startsWith('auto-') ? s.id.replace('auto-', '') : null);
        if (ytid && defaultYtIds.has(ytid)) return false;
        if (s.id && defaultIds.has(s.id)) return false;
        return true;
    });

    // 신곡 자동 감지 곡(최신) -> 사용자 직접 추가 곡 -> 정규 카탈로그 순으로 통합
    const baseList = [...filteredAuto, ...custom, ...DEFAULT_SONGS];
    
    // ID 및 유튜브 ID 이중 중복 완벽 방지
    const seenIds = new Set();
    const seenYtIds = new Set();
    let all = [];
    for (const song of baseList) {
        const sid = song.id;
        const ytid = song.youtubeId || (song.id && song.id.startsWith('auto-') ? song.id.replace('auto-', '') : null);
        if (ytid && BANNED_NON_SONG_IDS.has(ytid)) continue;
        if (sid && BANNED_NON_SONG_IDS.has(sid)) continue;
        const dur = Number(song.duration) || 0;
        if (dur > 420 && ytid !== 'DMk4_4Xytz4' && ytid !== '6mVByQMyxdY') continue;
        if (sid && seenIds.has(sid)) continue;
        if (ytid && seenYtIds.has(ytid)) continue;
        if (sid) seenIds.add(sid);
        if (ytid) seenYtIds.add(ytid);
        all.push({ ...song });
    }

    // 전곡 한국어 제목 자동 정제 및 날짜 정규화, 3D 라이브/OST 분류 기본 처리
    const OST_DETECTION_REGEX = /(?<![a-zA-Z])(?:OST|O\.S\.T)(?![a-zA-Z])/i;
    const COVER_MARKER_REGEX = /(?<![a-zA-Z])(?:cover|covered|utattemita)(?![a-zA-Z])|커버|불러보았다|歌ってみた|うたってみた/i;
    const LIVE_MUSICAL_REGEX = /(?:방구석\s*뮤지컬|3D\s*Live|4K\s*3D|3D\s*Cover|3D\s*라이브|뮤지컬|지킬|웃는남자|킹키부츠)/i;

    all.forEach(song => {
        if (song) {
            if (song.title && !song.titleVerified && !defaultIds.has(song.id)) {
                song.title = cleanAndKoreanizeTitle(song.title);
            }
            if (!song.releaseDate && song.publishedAt) {
                song.releaseDate = song.publishedAt;
            }
            if (!song.publishedAt && song.releaseDate) {
                song.publishedAt = song.releaseDate;
            }
            // 마시로의 뮤지컬 곡 및 3D 라이브 곡은 3D 라이브(live)로 분류 (OST 감지보다 우선)
            const isLive = (song.type === 'live') ||
                LIVE_MUSICAL_REGEX.test(`${song.title || ''} ${song.rawTitle || ''}`) ||
                (song.artist && song.artist.includes('마시로') && /(?:뮤지컬|지킬|웃는남자|킹키부츠)/i.test(`${song.title || ''} ${song.originalArtist || ''}`));
            
            const metaText = `${song.title || ''} ${song.rawTitle || ''} ${song.originalArtist || ''}`;
            const hasCoverMarker = COVER_MARKER_REGEX.test(metaText);
            const hasOstMarker = OST_DETECTION_REGEX.test(metaText) || (song.id && song.id.startsWith('ost-'));
            const isAutoDetectedEntry = !!(song.isAutoAdded || (song.id && song.id.startsWith('auto-')));

            if (isLive) {
                song.type = 'live';
            } else if (isAutoDetectedEntry) {
                if (song.type === 'ost' && hasCoverMarker) {
                    song.type = 'cover';
                } else if (!song.type) {
                    song.type = (hasOstMarker && !hasCoverMarker) ? 'ost' : 'cover';
                }
            } else if (!song.type) {
                if (hasOstMarker && !hasCoverMarker) {
                    song.type = 'ost';
                }
            }

            // 곡 분위기 기본값 보장 (누락 시 자동 추론)
            if (!song.mood || song.mood === 'none') {
                if (typeof window.detectSongMood === 'function') {
                    song.mood = window.detectSongMood(song) || 'bright';
                } else {
                    song.mood = 'bright';
                }
            }
        }
    });

    // 사용자 맞춤 곡 정보 수정(Overrides) 및 맞춤 사비는 최우선(최종)으로 병합하여 보장
    try {
        if (window.StorageManager) {
            const overrides = typeof window.StorageManager.getSongOverrides === 'function'
                ? window.StorageManager.getSongOverrides()
                : {};
            const customSabis = typeof window.StorageManager.getCustomSabis === 'function'
                ? window.StorageManager.getCustomSabis()
                : {};

            all.forEach(song => {
                if (overrides && overrides[song.id]) {
                    Object.assign(song, overrides[song.id]);
                }
                if (customSabis && customSabis[song.id]) {
                    song.sabi = { ...song.sabi, ...customSabis[song.id] };
                }
            });

            const hidden = typeof window.StorageManager.getHiddenSongs === 'function'
                ? window.StorageManager.getHiddenSongs()
                : [];
            if (hidden && hidden.length > 0) {
                const hiddenSet = new Set(hidden);
                all = all.filter(s => !hiddenSet.has(s.id));
            }
        }
    } catch (e) {}

    // O(1) 검색 및 초고속 정렬용 인덱스 필드 + ID Lookup Map 구축
    const byIdMap = new Map();
    for (let i = 0; i < all.length; i++) {
        const s = all[i];
        const dStr = s.publishedAt || s.releaseDate || '';
        s._time = dStr ? (new Date(dStr).getTime() || 0) : (s.addedAt || s._catalogIndex || 0);
        s._searchText = `${s.title || ''} ${s.artist || ''} ${s.originalArtist || ''} ${s.streamTitle || ''}`.toLowerCase();
        if (s.id) byIdMap.set(s.id, s);
        if (s.youtubeId) {
            if (!byIdMap.has(s.youtubeId)) byIdMap.set(s.youtubeId, s);
            if (!byIdMap.has(`stel-${s.youtubeId}`)) byIdMap.set(`stel-${s.youtubeId}`, s);
            if (!byIdMap.has(`auto-${s.youtubeId}`)) byIdMap.set(`auto-${s.youtubeId}`, s);
        }
    }

    _cachedAllSongs = all;
    _cachedSongByIdMap = byIdMap;
    if (!_songIdsMigratedOnce && typeof window !== 'undefined' && window.StorageManager && typeof window.StorageManager.migrateSongIds === 'function') {
        _songIdsMigratedOnce = true;
        try {
            const migRes = window.StorageManager.migrateSongIds(all);
            if (migRes && migRes.migratedCount > 0) {
                console.info(`[StellPlay] auto-/stel- 곡 ID 자동 마이그레이션 완료: ${migRes.migratedCount}건`);
            }
        } catch (_) {}
    }
    return all;
}

const JAPANESE_SONG_MAP = {
    '타상연화': ['打上花火', '타상연화'],
    '혁명도중': ['革命道中', '혁명도중'],
    '革命道中': ['革命道中', '혁명도중'],
    'uchiage hanabi': ['打上花火', '타상연화'],
    '제육감': ['第六感', '제육감'],
    'sixth sense': ['第六感', '제육감'],
    '第六感': ['第六感', '제육감'],
    '유령이 되고싶어': ['ゆうれいになりたい', '유령이 되고싶어'],
    'ゆうれいになりたい': ['ゆうれいになりたい', '유령이 되고싶어'],
    '도쿄 테디베어': ['東京テディベア', '도쿄 테디베어'],
    '東京テディベア': ['東京テディベア', '도쿄 테디베어'],
    'tokyo teddy bear': ['東京テディベア', '도쿄 테디베어'],
    '아 프리오리': ['ア・プリオリ', '아 프리오리'],
    'ア・プリオリ': ['ア・プリオリ', '아 프리오리'],
    'a priori': ['ア・プリオリ', '아 프리오리'],
    '오버라이드': ['オーバーライド', '오버라이드'],
    'オーバーライド': ['オーバーライド', '오버라이드'],
    'override': ['オーバーライド', '오버라이드'],
    '불가행력': ['不可幸力', '불가행력'],
    '不可幸力': ['不可幸力', '불가행력'],
    'fukakouryoku': ['不可幸力', '불가행력'],
    '나에게 꽃다발': ['わたしに花束', '나에게 꽃다발'],
    'わたしに花束': ['わたしに花束', '나에게 꽃다발'],
    '私に花束': ['わたしに花束', '나에게 꽃다발'],
    '브레인 롯': ['ブレインロット', '브레인 롯'],
    'ブレインロット': ['ブレインロット', '브레인 롯'],
    '소녀레이': ['少女レイ', '소녀레이'],
    '소녀 레이': ['少女レイ', '소녀레이'],
    '少女レイ': ['少女レイ', '소녀레이'],
    '비바해피': ['ビバハピ', '비바해피'],
    'ビバハピ': ['ビバハピ', '비바해피'],
    'otsukare summer': ['おつかれsummer', '수고했어 summer'],
    'おつかれsummer': ['おつかれsummer', '수고했어 summer'],
    '물떼새': ['千鳥', '물떼새'],
    '千鳥': ['千鳥', '물떼새'],
    'chidori': ['千鳥', '물떼새'],
    'mosi mosi?': ['もしもし？', '모시모시?'],
    'もしもし？': ['もしもし？', '모시모시?'],
    '모시모시': ['もしもし？', '모시모시?'],
    '구르는 바위, 네게 아침이 내린다': ['転がる岩、君に朝が降る', '구르는 바위, 네게 아침이 내린다'],
    '転がる岩、君に朝が降る': ['転がる岩、君に朝が降る', '구르는 바위, 네게 아침이 내린다'],
    '푸른 산호초': ['青い珊瑚礁', '푸른 산호초'],
    '青い珊瑚礁': ['青い珊瑚礁', '푸른 산호초'],
    '네, 기꺼이': ['はいよろこんで', '네, 기꺼이'],
    '네 기꺼이': ['はいよろこんで', '네, 기꺼이'],
    'はいよろこんで': ['はいよろこんで', '네, 기꺼이'],
    'はいよろんで': ['はいよろこんで', '네, 기꺼이'],
    '논브레스 오블리주': ['ノンブレス・オブリージュ', '논브레스 오블리주'],
    'ノンブレス・オブリージュ': ['ノンブレス・オブリージュ', '논브레스 오블리주'],
    '희극': ['喜劇', '희극'],
    '喜劇': ['喜劇', '희극'],
    '우리! 쓰레기 분리수거단': ['われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'],
    'われら！ゴミ分別隊': ['われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'],
    '我ら！ゴミ分別団': ['われら！ゴミ分別隊', '우리! 쓰레기 분리수거단'],
    '서머타임레코드': ['サマータイムレコード', '서머타임 레코드'],
    '서머타임 레코드': ['サマータイムレコード', '서머타임 레코드'],
    'サマータイムレコード': ['サマータイムレコード', '서머타임 레코드'],
    '청록': ['青緑', '청록'],
    '青緑': ['青緑', '청록'],
    'blue-green': ['青緑', '청록'],
    '친애하는 소년이여': ['拝啓、少年よ', '친애하는 소년이여'],
    '삼가 아룁니다, 소년이여': ['拝啓、少年よ', '친애하는 소년이여'],
    '拝啓、少年よ': ['拝啓、少年よ', '친애하는 소년이여'],
    '밤새도록 널 생각해': ['夜もすがら君想ふ', '밤새도록 널 생각해'],
    '夜もすがら君想ふ': ['夜もすがら君想ふ', '밤새도록 널 생각해'],
    '무대에 서서': ['舞台に立って', '무대에 서서'],
    '舞台に立って': ['舞台に立って', '무대에 서서'],
    'standing on the stage': ['舞台に立って', '무대에 서서'],
    '내일 또 보자': ['またあした', '내일 또 보자'],
    'またあした': ['またあした', '내일 또 보자'],
    'また明日': ['またあした', '내일 또 보자'],
    '망상 아스파탐': ['妄想アスパルテーム', '망상 아스파탐'],
    '妄想アスパルテーム': ['妄想アスパルテーム', '망상 아스파탐'],
    'delusional aspartame': ['妄想アスパルテーム', '망상 아스파탐'],
    '악마가 아닌걸': ['デビルじゃないもん', '악마가 아닌걸'],
    'デビルじゃないもん': ['デビルじゃないもん', '악마가 아닌걸'],
    '悪魔じゃないもん': ['デビルじゃないもん', '악마가 아닌걸'],
    '춘수': ['春愁', '춘수'],
    '春愁': ['春愁', '춘수'],
    '부탁해 달링': ['おねがいダーリン', '부탁해 달링'],
    'おねがいダーリン': ['おねがいダーリン', '부탁해 달링'],
    '멜트': ['メルト', '멜트'],
    'メルト': ['メルト', '멜트'],
    '오렌지': ['オレンジ', '오렌지'],
    'オレンジ': ['オレンジ', '오렌지'],
    '아이네 클라이네': ['アイネクライネ', '아이네 클라이네'],
    'アイネクライネ': ['アイネクライ네', '아이네 클라이네'],
    'eine kleine': ['アイネクライネ', '아이네 클라이네'],
    '숨바꼭질': ['かくれんぼ', '숨바꼭질'],
    'かくれんぼ': ['かくれんぼ', '숨바꼭질'],
    '푸른 하늘의 랩소디': ['青空のラプソディ', '푸른 하늘의 랩소디'],
    '青空のラプソディ': ['青空のラプソディ', '푸른 하늘의 랩소디'],
    '사랑 감기에 실려': ['恋風邪にのせて', '사랑 감기에 실려'],
    '恋風邪にのせて': ['恋風邪にのせて', '사랑 감기에 실려'],
    'carried on a love cold': ['恋風邪にのせて', '사랑 감기에 실려'],
    '포니': ['フォニイ', '포니'],
    'フォニイ': ['フォニイ', '포니'],
    'phony': ['フォニイ', '포니'],
    '행복에 대해 내가 생각한 것': ['幸せについて、僕が考えたこと', '행복에 대해 내가 생각한 것'],
    '幸せについて、僕が考えたこと': ['幸せについて、僕が考えたこと', '행복에 대해 내가 생각한 것'],
    '푸른 보석과 어린 용': ['青い宝石と竜の子', '푸른 보석과 어린 용'],
    '青い宝石と竜の子': ['青い宝石と竜の子', '푸른 보석과 어린 용'],
    '색채': ['色彩', '색채'],
    '色彩': ['色彩', '색채'],
    '세카이': ['セカイ', '세카이'],
    'セカイ': ['セカイ', '세카이'],
    '라일락': ['ライラック', '라일락'],
    'ライラック': ['ライラック', '라일락'],
    'lilac': ['ライラック', '라일락'],
    '귀여워서 미안해': ['可愛くてごめん', '귀여워서 미안해'],
    '可愛くてごめん': ['可愛くてごめん', '귀여워서 미안해'],
    '강풍 올백': ['強風オールバック', '강풍 올백'],
    '강풍올백': ['強風オールバック', '강풍 올백'],
    '強風オールバック': ['強風オールバック', '강풍 올백'],
    '실루엣': ['シルエット', '실루엣'],
    'シルエット': ['シルエット', '실루엣'],
    '루즈의 전언': ['ルージュの伝言', '루즈의 전언'],
    'ルージュの伝言': ['ルージュの伝言', '루즈의 전언'],
    '팬서비스': ['ファンサ', '팬서비스'],
    '팬 서비스': ['ファンサ', '팬서비스'],
    'ファンサ': ['ファンサ', '팬서비스'],
    '금목서': ['金木犀', '금목서'],
    '金木犀': ['金木犀', '금목서'],
    '눈물이 마르지 않아': ['涙が乾くまで', '눈물이 마르지 않아'],
    '涙が乾くまで': ['涙が乾くまで', '눈물이 마르지 않아'],
    '스파클': ['スパークル', '스파클'],
    'スパークル': ['スパークル', '스파클'],
    '쏘아올린 불꽃': ['打上花火', '타상연화'],
    '打上花火': ['打上花火', '타상연화'],
    '마로니에': ['マロニエ', '마로니에'],
    'マロニエ': ['マロニエ', '마로니에'],
    '메피스토': ['メフィスト', '메피스토'],
    'メフィスト': ['メフィスト', '메피스토'],
    '아이돌': ['アイドル', '아이돌'],
    'アイドル': ['アイドル', '아이돌'],
    '뱀파이어': ['ヴァンパイア', '뱀파이어'],
    'ヴァンパイア': ['ヴァンパイア', '뱀파이어'],
    '신 같네': ['神っぽいな', '신 같네'],
    '神っぽいな': ['神っぽいな', '신 같네'],
    '굿바이 선언': ['グッバイ宣言', '굿바이 선언'],
    'グッバイ宣言': ['グッバイ宣言', '굿바이 선언'],
    '피스 사인': ['ピースサイン', '피스 사인'],
    'ピースサイン': ['ピースサイン', '피스 사인'],
    '괴물': ['怪物', '괴물'],
    '怪物': ['怪物', '괴물'],
    '밤을 달리다': ['夜に駆ける', '밤을 달리다'],
    '夜に駆ける': ['夜に駆ける', '밤을 달리다'],
    '봄을 고하다': ['春を告げる', '봄을 고하다'],
    '春を告げる': ['春を告げる', '봄을 고하다'],
    '말해줘': ['言って。', '말해줘'],
    '言って。': ['言って。', '말해줘'],
    '그저 네게 맑아라': ['ただ君に晴れ', '그저 네게 맑아라'],
    'ただ君に晴れ': ['ただ君に晴れ', '그저 네게 맑아라'],
    '사계절이 흐르고': ['四季刻歌', '사계절이 흐르고'],
    '四季刻歌': ['四季刻歌', '사계절이 흐르고'],
    '백일': ['白日', '백일'],
    '白日': ['白日', '백일'],
    '마리골드': ['マリーゴールド', '마리골드'],
    'マリーゴールド': ['マリーゴールド', '마리골드'],
    '시간의 비, 최종전쟁': ['時ノ雨、最終戦争', '시간의 비, 최종전쟁'],
    '時ノ雨、最終戦争': ['時ノ雨、最終戦争', '시간의 비, 최종전쟁'],
    'pajama parties song': ['パジャマパーティーズのうた', '파자마 파티즈의 노래'],
    '파자마 파티즈의 노래': ['パジャマパーティーズのうた', '파자마 파티즈의 노래'],
    '파자마 파티스의 노래': ['パジャマパーティーズのうた', '파자마 파티즈의 노래'],
    'パジャマパーティーズのうた': ['パジャマパーティーズのうた', '파자마 파티즈의 노래'],
};

const ENGLISH_TITLES_SET = new Set([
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
]);

const _JS_MEMBER_TAIL_PAT =
    '(?:시즈키\\s*토아|Shizuki\\s+Toa|코가네\\s*랑|Cogane\\s+Rang|하나요\\s*히요리|Hanayo\\s+Hiyori|토키노\\s*메리|Tokino\\s+Mary|' +
    '사키하네\\s*후야|Sakihane\\s+Huya|호시미야\\s*후야|Hoshimiya\\s+Huya|아야츠노\\s*유니|Ayatsuno\\s+Yuni|' +
    '아이리\\s*칸나|Airi\\s+Kanna|시라유키\\s*히나|Shirayuki\\s+Hina|네네코\\s*마시로|Neneko\\s+Mashiro|' +
    '아카네\\s*리제|Akane\\s+Lize|아라하시\\s*타비|Arahashi\\s+Tabi|텐코\\s*시부키|Tenko\\s+Shibuki|' +
    '아오쿠모\\s*린|Aokumo\\s+Rin|하나코\\s*나나|Hanako\\s+Nana|유즈하\\s*리코|Yuzuha\\s+Riko|' +
    '스텔라이브|StelLive|ABYSS|Clich[eé]|Universe|Mystic|Everlys)';
const _JS_RE_LEAD_PREFIX = new RegExp(`^${_JS_MEMBER_TAIL_PAT}(?:\\s*\\([^\\)]+\\))?(?:\\s*(?:x|X|&|,)\\s*${_JS_MEMBER_TAIL_PAT}(?:\\s*\\([^\\)]+\\))?)*\\s*(?:[\\|ㅣ:]|\\s-\\s)\\s*`, 'i');
const _JS_RE_TAIL_MEMBER_SLASH = new RegExp(`\\s*[\\/\\|ㅣ]\\s*${_JS_MEMBER_TAIL_PAT}[\\s\\S]*$`, 'i');
const _JS_RE_TAIL_MEMBER_DASH = new RegExp(`\\s+\\-\\s+${_JS_MEMBER_TAIL_PAT}[\\s\\S]*$`, 'i');
const _JS_RE_TAIL_MEMBER_COVER = new RegExp(`\\s*${_JS_MEMBER_TAIL_PAT}\\s*(?:\\([^\\)]*\\)\\s*)?Cover.*$`, 'i');
const _JS_RE_BRACKET_MEMBER = new RegExp(`(?:Cover|커버|MV|Official|Feat\\.|Prod\\.|4K|HD|Live|${_JS_MEMBER_TAIL_PAT})`, 'i');

// 사전 컴파일된 일본어 곡 매핑 사전 (매 호출 RegExp 생성 방지)
const JAPANESE_SONG_EXACT_MAP = new Map();
const JAPANESE_SONG_REGEX_LIST = [];
for (const [key, val] of Object.entries(JAPANESE_SONG_MAP)) {
    if (key === '아이돌' || key === 'アイドル') continue;
    const formatted = `${val[0]} (${val[1]})`;
    JAPANESE_SONG_EXACT_MAP.set(key.toLowerCase(), formatted);
    JAPANESE_SONG_REGEX_LIST.push({
        re: new RegExp(`(^|[\\s\\[\\(『【])${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[\\s\\]\\)』】])`, 'i'),
        formatted
    });
}

function cleanAndKoreanizeTitle(title, rawTitle = '') {
    if (!title) return '';
    const cacheKey = rawTitle ? `${title}\u0000${rawTitle}` : title;
    const cachedTitle = _titleCleanCache.get(cacheKey);
    if (cachedTitle !== undefined) return cachedTitle;

    const saveCache = (res) => {
        if (_titleCleanCache.size > 1200) _titleCleanCache.clear();
        _titleCleanCache.set(cacheKey, res);
        return res;
    };

    let t = title.trim();
    if (t === '여로 (Live Clip)' || t === '최종화 (Acoustic Ver.)' || t === '내꺼 하는 법 (Aiobahn Remix)') return saveCache(t);
    if (/Where\s*Stars\s*Begin|별이\s*시작되는\s*곳/i.test(t) || /Where\s*Stars\s*Begin|별이\s*시작되는\s*곳/i.test(rawTitle)) return saveCache('별이 시작되는 곳');
    if (/타상연화|打上花火|쏘아올린\s*불꽃/i.test(t) || /타상연화|打上花火|쏘아올린\s*불꽃/i.test(rawTitle)) return saveCache('打上花火 (타상연화)');
    if (/혁명도중|革命道中/i.test(t) || /혁명도중|革命道中/i.test(rawTitle)) return saveCache('革命道中 (혁명도중)');
    if (/CH4NGE|체인지/i.test(t) || /CH4NGE|체인지/i.test(rawTitle)) return saveCache('CH4NGE (체인지)');
    if (/Pajama\s*Part(?:y|ies)|파자마\s*파티[즈스]?의\s*노래|パジャマパーティーズのうた/i.test(t) || /Pajama\s*Part(?:y|ies)|파자마\s*파티[즈스]?의\s*노래|パジャマパーティーズのうた/i.test(rawTitle)) return saveCache('パジャマパーティーズのうた (파자마 파티즈의 노래)');
    const raw = rawTitle ? rawTitle.trim() : '';

    // 0. 유튜브 메타데이터, 선행 태그 및 채널/멤버 접두어 제거
    t = t.replace(/\s*-\s*YouTube$/i, '');
    for (let i = 0; i < 2; i++) {
        t = t.replace(/^\s*[\[【\(]\s*(?:Official\s*(?:Audio|MV|Music\s*Video|Video)|4K|UHD|HD|MV|Live|Cover|3D\s*Live|3D\s*Cover)[^\]】\)]*[\]】\)]\s*/i, '');
    }
    t = t.replace(/^(?:\[STELLIVE\]\s*(?:ABYSS|Universe|Clich[eé])?\s*[\-\|ㅣ]\s*)/i, '');
    t = t.replace(/^(?:스텔라이브\s*\(StelLive\)\s*(?:Clich[eé]|Universe)?\s*[\|Iㅣ]\s*|STELLIVE\s*\(스텔라이브\)\s*|StelLive\s*[\|ㅣ]\s*)/i, '');
    t = t.replace(/^(?:스텔라이브\s*\(STELLIVE\)\s*Universe\s*[\|ㅣ]\s*)/i, '');
    t = t.replace(_JS_RE_LEAD_PREFIX, '');

    // 1. 태그 및 커버/아티스트 크레딧 잡음 제거 (구체적 / 멤버 Cover 패턴을 단독 Cover보다 먼저 제거!)
    t = t.replace(/[\s\|ㅣ/]*[\[【\(]\s*(?:4K|UHD|HD|MV|Live|Official|3D\s*Live)\s*[\]】\)]/gi, '');
    t = t.replace(/[\/\|ㅣ\-]\s*[^\]】」』\/\|ㅣ\-]*?(?:Cover|불러보았다|歌ってみた|うたってみた|utattemita|Cover곡|커버|MV|Music\s*Video|Official\s*(?:MV|Audio|Video))[\s\S]*$/gi, '').trim();
    t = t.replace(/(?<=[\]】」』\)])\s*[^\[\(\]】」』\/\|ㅣ\-]*?(?:Cover|불러보았다|歌ってみた|うたってみた|Cover곡|커버)[\s\S]*$/gi, '').trim();
    t = t.replace(_JS_RE_TAIL_MEMBER_SLASH, '').trim();
    t = t.replace(_JS_RE_TAIL_MEMBER_DASH, '').trim();
    t = t.replace(_JS_RE_TAIL_MEMBER_COVER, '').trim();
    t = t.replace(/\s*Official\s*(?:Music\s*Video|Audio|Video|MV)\s*$/gi, '');
    t = t.replace(/\s*(?:Music\s*Video|MV)\s*$/gi, '');
    t = t.replace(/[\s\|ㅣ/]*[\[【\(]?(?:3D\s*)?(?:Live\s*)?(?:Cover|불러보았다|歌ってみた|うたってみた|Cover곡|커버)[\]】\)]?.*$/gi, '').trim();
    t = t.replace(/\s*\((?:Feat|Prod)\.[^\)]+\)/gi, '').trim();

    // 1-2. 스마트 정규식: Nested 일본어 인용구 추출
    const mNested = t.match(/^([가-힣a-zA-Z0-9\s,\.!\?]+)\s*[\(\[][^\)\]]*?[「『]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!·・、]+)[」』][^\)\]]*?[\)\]]$/);
    if (mNested) {
        return saveCache(`${mNested[2].trim()} (${mNested[1].trim()})`);
    }

    // 1-3. 스마트 정규식: 괄호 내 일본어/원곡자/OST 분리 및 원곡자 [대괄호] 자동 제거
    for (let i = 0; i < 2; i++) {
        const mBracket = t.match(/^(.+?)\s*(?:\[([^\[\]]+)\]|【([^【】]+)】|「([^「」]+)」|『([^『』]+)』|\(([^\(\)]+)\))$/);
        if (!mBracket) break;
        const prefix = mBracket[1].trim();
        const openBracket = mBracket[2] !== undefined ? '[' : (mBracket[3] !== undefined ? '【' : (mBracket[4] !== undefined ? '「' : (mBracket[5] !== undefined ? '『' : '(')));
        const inside = (mBracket[2] ?? mBracket[3] ?? mBracket[4] ?? mBracket[5] ?? mBracket[6] ?? '').trim();
        if (/OST/i.test(inside)) {
            return saveCache(`${prefix} (${inside})`);
        }
        const parts = inside.split(/[\/\|lIㅣ:\-]/).map(p => p.trim()).filter(Boolean);
        let japPart = null;
        for (const p of parts) {
            if (/[\u3040-\u309F\u30A0-\u30FF]/.test(p) || (/[\u4E00-\u9FFF]/.test(p) && !/[가-힣]/.test(p))) {
                japPart = p;
                break;
            }
        }
        if (japPart) {
            const japClean = japPart.replace(/^[「『'"“‘]+|[」』'"”’]+$/g, '').trim();
            return saveCache(/[가-힣]/.test(prefix) ? `${japClean} (${prefix})` : japClean);
        }
        if (openBracket === '[' || openBracket === '【' || _JS_RE_BRACKET_MEMBER.test(inside)) {
            t = prefix;
            continue;
        }
        break;
    }

    // 2. 파이프 분리 (아티스트 | 곡제목)
    const pipeMatch = t.match(/^[^\|ㅣ]+[\|ㅣ]\s*[\'‘"“]([^\'’"”]+)[\'’"”]/);
    if (pipeMatch) {
        t = pipeMatch[1].trim();
    } else {
        const pipeMatch2 = t.match(/^[^\|ㅣ]+[\|ㅣ]\s*([^\|ㅣ\n]+)$/);
        if (pipeMatch2 && !/cover|보았다|mv|라이브/i.test(pipeMatch2[1])) {
            t = pipeMatch2[1].trim();
        }
    }

    t = t.replace(/^[\'‘"“](.+)[\'’"”]$/, '$1').trim();
    t = t.replace(/^[\|\-ㅣ/]\s*/, '').replace(/\s*[\|\-ㅣ/]$/, '').trim();

    // 3. 한국어 고유 곡명 표준 정리
    const KOREAN_EXACT = {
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
        'At the end': '마지막으로'
    };
    if (KOREAN_EXACT[t]) return saveCache(KOREAN_EXACT[t]);

    const fullText = (t + ' ' + raw).trim();
    const fullLower = fullText.toLowerCase();

    if (fullLower.includes('hero') && fullLower.includes('lucy')) return saveCache('히어로');
    if (fullLower.includes('loop in june')) return saveCache('Loop in June (명조:워더링 웨이브 OST)');
    if (fullLower.includes('confrontation') && fullText.includes('지킬')) return saveCache('Confrontation (지킬 앤 하이드 OST)');
    if (fullLower.includes('alive 2') && fullText.includes('지킬')) return saveCache('Alive 2 (지킬 앤 하이드 OST)');
    if (fullLower.includes('land of lola') && fullText.includes('킹키부츠')) return saveCache('Land of Lola (킹키부츠 OST)');
    if (fullText.includes('웃는남자')) return saveCache('웃는남자 (뮤지컬 웃는남자 OST)');
    if (fullText.includes('여우의 별자리') && fullText.includes('명조')) return saveCache('여우의 별자리 (명조:워더링 웨이브 OST)');

    if (fullLower.includes('dance the night away')) return saveCache('Dance The Night Away');
    if (fullLower.includes('dynamite') && (fullLower.includes('bts') || fullText.includes('방탄소년단'))) return saveCache('Dynamite');
    if (fullText.includes('까탈레나') || fullLower.includes('catallena')) return saveCache('까탈레나');
    if (fullLower.includes('100% for you') || fullText.includes('キミに100パーセント') || fullText.includes('너에게 100퍼센트')) return saveCache('キミに100パーセント (너에게 100퍼센트)');

    if (fullLower.includes('deja vu') && fullLower.includes('olivia')) return saveCache('Deja vu');
    if (fullLower.includes('drivers license')) return saveCache('drivers license');
    if (fullLower.includes('mela')) return saveCache('Mela!');
    if (fullLower.includes('dancehall')) return saveCache('Dancehall');
    if (fullLower.includes('star trail')) return saveCache('STAR TRAIL');
    if (fullLower.includes('high hopes')) return saveCache('High Hopes');
    if (fullLower.includes('acacia') && fullLower.includes('bump')) return saveCache('Acacia');
    if (fullLower.includes('one last kiss')) return saveCache('One Last Kiss');
    if (fullLower.includes('stellar stellar')) return saveCache('Stellar Stellar');
    if (fullLower.includes('milky way')) return saveCache('Milky Way');
    if (fullLower.includes('onegai darling') || fullText.includes('おねがいダーリン')) return saveCache('おねがいダーリン (부탁해 달링)');
    if (fullLower.includes('waste sorting squad') || fullLower.includes('gomi bunbetsudan')) return saveCache('われら！ゴミ分別隊 (우리! 쓰레기 분리수거단)');
    if (fullLower.includes('melt cpk') || (fullLower.includes('melt') && fullLower.includes('supercell'))) return saveCache('メルト (CPK! Remix)');

    t = t.replace(/\s*-\s*[「『【\[].*?[」』】\]]\s*$/, '');
    t = t.replace(/\s*\[(?:타다노\s*카에데|只野\s*楓)[^\]]*\]\s*$/, '');

    const mEngKor = t.match(/^([a-zA-Z0-9\s\?!\.●\'-]+)\s*\(([가-힣\s\?!\.●\'-]+)\)$/);
    if (mEngKor) {
        const engCandidate = mEngKor[1].trim();
        const engLow = engCandidate.toLowerCase();
        if (ENGLISH_TITLES_SET.has(engLow) || /^[a-zA-Z0-9\s\?!\.●\'-]+$/.test(engCandidate)) {
            if (!JAPANESE_SONG_MAP[engCandidate] && !JAPANESE_SONG_MAP[engLow]) {
                return saveCache(engCandidate);
            }
        }
    }

    const tCleanAlnum = t.replace(/[^a-zA-Z0-9\s\?!\.●]/g, '').trim().toLowerCase();
    if (ENGLISH_TITLES_SET.has(tCleanAlnum)) {
        return saveCache(t.trim());
    }

    if (['아이돌', 'アイドル', '아이돌 (YOASOBI)', 'アイドル (YOASOBI)'].includes(t.trim())) {
        return saveCache('アイドル (아이돌)');
    }

    // 일본어 곡 원곡명 (번역명) 매핑 검사 (O(1) Map + 사전 컴파일 RegExp)
    const tLow = t.toLowerCase();
    const exactMatch = JAPANESE_SONG_EXACT_MAP.get(tLow);
    if (exactMatch) {
        return saveCache(exactMatch);
    }

    for (let i = 0; i < JAPANESE_SONG_REGEX_LIST.length; i++) {
        const entry = JAPANESE_SONG_REGEX_LIST[i];
        if (entry.re.test(t)) {
            return saveCache(entry.formatted);
        }
    }

    const mRev = t.match(/^([가-힣\s0-9,]+)\s*[\(\[『【]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!、,]+)[\)\]』】]$/);
    if (mRev) {
        return saveCache(`${mRev[2].trim()} (${mRev[1].trim()})`);
    }

    const mStd = t.match(/^([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\s0-9\.\-!、,]+)\s*\(([가-힣\s0-9,]+)\)$/);
    if (mStd) {
        return saveCache(`${mStd[1].trim()} (${mStd[2].trim()})`);
    }

    const mKorEng = t.match(/^([가-힣\s0-9]+)\s*\([a-zA-Z\s0-9\.\-!]+\)$/);
    if (mKorEng) {
        const engInside = t.match(/\(([a-zA-Z\s0-9\.\-!]+)\)$/);
        if (!engInside || !/(?:Remix|Acoustic|Ver\.|Version|Live)/i.test(engInside[1])) {
            return saveCache(mKorEng[1].trim());
        }
    }

    if (t.includes(' - ')) {
        const parts = t.split(' - ');
        if (parts.length === 2) {
            const rightLow = parts[1].trim().toLowerCase();
            if (['yoasobi', 'bump of chicken', 'olivia rodrigo', 'mrs. green apple', 'vaundy', 'ado', 'tokotoko', 'hump back', 'kenshi yonezu', 'biz', 'wonpil', 'day6', 'fuwari', 'halcali'].some(k => rightLow.includes(k))) {
                return saveCache(cleanAndKoreanizeTitle(parts[0].trim(), rawTitle));
            }
        }
    }

    return saveCache(t);
}
window.cleanAndKoreanizeTitle = cleanAndKoreanizeTitle;

function getSongById(id) {
    if (!id) return null;
    getAllSongs();
    if (_cachedSongByIdMap) {
        const direct = _cachedSongByIdMap.get(id);
        if (direct) return direct;
        const pureId = String(id).replace(/^(auto|stel)-/, '');
        return _cachedSongByIdMap.get(pureId) || _cachedSongByIdMap.get(`stel-${pureId}`) || _cachedSongByIdMap.get(`auto-${pureId}`) || null;
    }
    return null;
}

function getSongsByMember(memberId) {
    const songs = getAllSongs();
    if (memberId === 'all') return songs;
    if (memberId && memberId.startsWith('gen-')) {
        const genKey = memberId.replace('gen-', '');
        return songs.filter(s => s.gen === genKey);
    }
    if (memberId === 'group') return songs.filter(s => s.gen === 'group' || (s.members && s.members.length > 1));
    return songs.filter(s => s.members && s.members.includes(memberId));
}

function getSongsByGen(genId) {
    const songs = getAllSongs();
    if (genId === 'all') return songs;
    return songs.filter(s => s.gen === genId);
}

function getSongsByType(type) {
    const songs = getAllSongs();
    if (!type || type === 'all') return songs;
    if (type === 'featuring') {
        return songs.filter(s => s.type === 'featuring' || s.type === 'ost');
    }
    return songs.filter(s => s.type === type);
}

function getSabiMedleyQueue() {
    const songs = getAllSongs().filter(s => s.sabi && s.sabi.start !== undefined);
    for (let i = songs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [songs[i], songs[j]] = [songs[j], songs[i]];
    }
    return songs;
}

function getMemberRadioQueue(memberId) {
    const songs = getSongsByMember(memberId);
    for (let i = songs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [songs[i], songs[j]] = [songs[j], songs[i]];
    }
    return songs;
}

function addCustomSong(songData) {
    let vid = songData.youtubeUrlOrId.trim();
    if (vid.includes('v=')) {
        vid = vid.split('v=')[1].split('&')[0];
    } else if (vid.includes('youtu.be/')) {
        vid = vid.split('youtu.be/')[1].split('?')[0];
    }
    if (vid.length !== 11) {
        throw new Error('올바른 유튜브 링크 또는 11자리 영상 ID가 아닙니다.');
    }

    const newSong = {
        id: 'custom-' + Date.now(),
        title: songData.title.trim(),
        artist: songData.artist ? songData.artist.trim() : '스텔라이브',
        originalArtist: songData.originalArtist ? songData.originalArtist.trim() : (songData.type === 'original' ? '스텔라이브 (STELLIVE)' : '커버 (Cover)'),
        type: songData.type || 'cover',
        gen: songData.gen || 'custom',
        members: Array.isArray(songData.members) ? songData.members : ['group'],
        customGroupId: songData.customGroupId || null,
        customSubId: songData.customSubId || null,
        youtubeId: vid,
        duration: 200,
        publishedAt: songData.publishedAt || new Date().toISOString().split('T')[0],
        addedAt: Date.now(),
        mood: songData.mood || 'none',
        sabi: {
            start: songData.sabiStart !== undefined ? Number(songData.sabiStart) : 45,
            end: songData.sabiEnd !== undefined ? Number(songData.sabiEnd) : 80,
            title: '맞춤 후렴구'
        }
    };

    if (window.StorageManager) {
        window.StorageManager.addCustomSong(newSong);
    }
    invalidateSongsCache();
    return newSong;
}

window.MEMBERS = MEMBERS;
window.GENERATIONS = GENERATIONS;
window.DEFAULT_SONGS = DEFAULT_SONGS;
window.getAllSongs = getAllSongs;
window.getSongById = getSongById;
window.getSongsByMember = getSongsByMember;
window.getSongsByGen = getSongsByGen;
window.getSongsByType = getSongsByType;
window.getSabiMedleyQueue = getSabiMedleyQueue;
window.getMemberRadioQueue = getMemberRadioQueue;
window.addCustomSong = addCustomSong;

// ===================================================================
// v1.13.2: 3단계 스마트 분위기 자동 분류 엔진 (365곡 전곡 + 신곡·커스텀 곡 대응)
// ===================================================================
const CURATED_MOOD_BY_YTID = {
    // upbeat (강렬·파워풀)
    'FQbUxtR2kuM': 'upbeat', 'liPEQZJLQh4': 'upbeat', '3Xf1Wt7Z-RY': 'upbeat', 'rKQptWhAvO0': 'upbeat',
    'MZNKiadMo3U': 'upbeat', 'OlJ-7k9Trm0': 'upbeat', 'Da77IyHlwao': 'upbeat',
    'j_RAn7yvq_0': 'upbeat', 'pgxzbTzvYdY': 'upbeat', 'GhHcaH6bAHQ': 'upbeat',
    'QXUxnxoOIOI': 'upbeat', 'hGzklPRul4w': 'upbeat', 'bJqdy8925Oc': 'upbeat',
    'Ei1WobzwsVI': 'upbeat', 'eNlXPUp9WBw': 'upbeat', 'MhtScZvcsiQ': 'upbeat',
    '_nYgmgYMdW0': 'upbeat', 'q-QjjmJjU_8': 'upbeat', '8gDsaqNwUbo': 'upbeat',
    'PlbkHHlKO7U': 'upbeat', '8vQfO5tT85k': 'upbeat', '5iYsqcKaQuw': 'upbeat',
    'vCHNh5E4eDU': 'upbeat', 'naWmFCbwi3M': 'upbeat', '9KFsI34I1bs': 'upbeat',
    'Nt9LQLycIZk': 'upbeat', 'Bhe35DpMlzk': 'upbeat', 'pKPPV1RMk-c': 'upbeat',
    'lfxl4YlY0lE': 'upbeat', 'OzncrMNY7cw': 'upbeat', 'kPdB6iGYBBc': 'upbeat',
    'RbQv87f4mvg': 'upbeat', 'zVNbcnSQrCU': 'upbeat', 'R_B4tmy2DVA': 'upbeat',
    'eYaX9aDtlmA': 'upbeat', 'noKfckxJ2PU': 'upbeat', 'wu2a0AeQOCc': 'upbeat',
    'xqaLEv-Vff4': 'upbeat', '6gEc7lUi6xs': 'upbeat', 'rxarDgejkZg': 'upbeat',
    'Ip25Jhh5zU0': 'upbeat', 'L-pn_xrqQkQ': 'upbeat', 'DHG3s8GF1DM': 'upbeat',
    'qpBCZ6kYVb4': 'upbeat', 'nknH0KshgpY': 'upbeat', 'Y3McmrSFy1E': 'upbeat',
    'P51Wh7FO28I': 'upbeat', '3_0Ut2tlxLM': 'upbeat', 'lBtlpVXmbYY': 'upbeat',
    'ebnM6X6B1Yg': 'upbeat', 'DrZMMirj4zo': 'upbeat', '76CJ6U2nxeY': 'upbeat',
    'jyU6GkzD2CA': 'upbeat', 'Pgd_XVwBVU0': 'upbeat', 'JLM7z8afU4s': 'upbeat',
    'iAoU1UGPoXc': 'upbeat', 'LcGrXP-xfHY': 'upbeat', 'Am36NHSuCWQ': 'upbeat',
    'OgwD6f_tdIY': 'upbeat', 'd_YvT_ULGkc': 'upbeat', 'h7l0Ho1Fjkg': 'upbeat',

    // chill (감성·힐링)
    '2h-xow2kpDs': 'chill', 'SRMTyNLUnZY': 'chill', 'LmOl01G4DR4': 'chill', 'fXoGiuE6e-I': 'chill',
    'FzefgoF26Ac': 'chill', 'blFr5w6o2jQ': 'chill', 'uBtFoUXR9Qc': 'chill',
    'y1nUYj_D1Es': 'chill', '39_zaFVluAw': 'chill',
    'yRKJ5-vcMUI': 'chill', 'SUJm8SX87DY': 'chill', 'KmH0RhhenzE': 'chill',
    'C0hOHzutBRI': 'chill', 'CU8hsIhmkwc': 'chill', '5rQSMZLi5z4': 'chill',
    'prBtBX0wGxc': 'chill', 'IoBUWPQ3dwc': 'chill', 'NAu_CVmP-bw': 'chill',
    'aurVmylo4_Y': 'chill', 'qao2gYtY7bs': 'chill', 'YorjOBy85ck': 'chill',
    '30dd8K_i-38': 'chill', 'lZHyUw7LWSw': 'chill', 'KSCTkOn5Niw': 'chill',
    'B5tz8rOMPlU': 'chill', '1HCo6-YL9AY': 'chill', 'HgHP9deY17g': 'chill',
    '5u6yVIVXF60': 'chill', 'VsRyh2LOtBk': 'chill', 'x534cEGwAEA': 'chill',
    '3qRN6mQJ4K4': 'chill', 'EPRYt6d8oEY': 'chill', 'I6bslYOW8Xk': 'chill',
    'ItUC9TPcb08': 'chill', 'EtkolJZEmpg': 'chill', 'L1haw5kPB7Q': 'chill',
    'gXJMNur50m8': 'chill', 'cGjgCLuyAro': 'chill', 'G5tTozKJRD4': 'chill',
    'QDIdN_eBvl0': 'chill', 'CmaLZo-DTlU': 'chill', 'c6G7vRuJyhs': 'chill',
    'D938bjFYmII': 'chill', 'G5A-UDCxUiI': 'chill', 'rQaluJS-Tc0': 'chill',
    'PybjJ4CUDF8': 'chill', 'Pag28N1mzxg': 'chill', 'Nr3AhMP1lVg': 'chill',
    'CyOAmEihVHs': 'chill', 'RGrSmTKmBA4': 'chill', 'v7UNI2YuqFc': 'chill',
    'UWa_OiXDiQA': 'chill', 'IRvrDhVYXHQ': 'chill', 'Tmjy9uLbMFc': 'chill',
    'uTj88854gZ0': 'chill', 'tmk0qlr4AeM': 'chill', 'NcXfMM_TL3A': 'chill',
    'HBoqsgRoDw4': 'chill', 'xRkZVxvk55U': 'chill', 'iCCqSFvz9kM': 'chill',
    'ajDAmJYPQ-U': 'chill', 't6EzltrzGNo': 'chill', 'dxsiVSbpm8k': 'chill',
    '_-uHa5KiR90': 'chill', 'cOLX5n5q4yc': 'chill',
    '66axQApR3rM': 'chill', '5j8voUwxzmU': 'chill', 'lbBbNysWWCo': 'chill',
    '8VdlQZQ46D4': 'chill', 'pnU-h63twZM': 'chill',
    'nYgMMdYDGak': 'chill', 'W-Xr4ceMOXI': 'chill', 'gBWIv6NvLcU': 'chill',
    'v8MjiqzLKTs': 'chill', '3PxbqWrDCz4': 'chill', 'YJJbVAPTZLg': 'chill',
    '2jSW47-0smE': 'chill', 'eEnEH7IpQtc': 'chill', 'VTTQJNcmlD0': 'chill',
    'LOpOiL7S_0I': 'chill', '6Q78RPXk2es': 'chill', 'Nmkp68aUw1o': 'chill',
    '9kvoxFiYmWU': 'chill', 'sWZoIawG0tA': 'chill', '-uRxUMJ-exw': 'chill',
    'DzSb5b8ehdg': 'chill', '-a6y64hn4DA': 'chill',

    // bright (청량·상쾌)
    'BWNQ5n8ONBk': 'bright', 'EKEts5IShas': 'bright', 'Qngf5HNfl6Q': 'bright', '9S3if_u5n_Q': 'bright',
    'F7kdEX0VRss': 'bright', 'yuxa6o1_scc': 'bright', 'ekINzN4PQmo': 'bright',
    'SiBzI2htX2o': 'bright', 'nwqIoe_3zbE': 'bright', '8shKFjkHabo': 'bright',
    'vM_XT3MeLrc': 'bright', 'Akx45HCYgf0': 'bright', 'dhudKbeIMJg': 'bright',
    '3Y7Ek6YSGPE': 'bright', 'AH8sMk7otKU': 'bright', 'yiprl7-dU04': 'bright',
    '4nVjnxK4j0c': 'bright', '_t4OxKtCHrg': 'bright', 'zxVe7IxFbgU': 'bright',
    'XR81lQrRceg': 'bright', 'xwuVYaJYERo': 'bright', 'tD9N1BhSrCI': 'bright',
    'v094-E3Pmtk': 'bright', '6mVByQMyxdY': 'bright', '-RrbCkl3YJo': 'bright',
    'WykYeuqGxh8': 'bright', 'ZMgLAy-VKe4': 'bright', 'LxqwR1KE81o': 'bright',
    'Xo1Q-RPAk2c': 'bright', 'yA25-F9SJh0': 'bright', 'UcFBb927-kU': 'bright',
    'he2W_4xY5Zo': 'bright', 'LOD3cnxgoZ0': 'bright', '6eb-U8R0nHQ': 'bright',
    'X4nHbp5Rm08': 'bright', '7idkUwtf-0I': 'bright', 'I8hFyN32Ysk': 'bright',
    'rRvumOvx21Y': 'bright', 'J49wnPBsyrU': 'bright', '6RKyMwilHJ0': 'bright',
    'q2uHl6EJh-k': 'bright', 'eeIMg68ug9Y': 'bright', '1HSTjpAEgVY': 'bright',
    'DeXGjW0baLo': 'bright', 'm0Db3CAxzsE': 'bright', 'd281GlN0nWo': 'bright',
    'xlXotzq2NqM': 'bright', 'WKY-KFCvm-A': 'bright', 'i5ZEIsWt0Fk': 'bright',
    'apj5_-osMd4': 'bright', 'QgqiJKX0yq0': 'bright', 'RpX0r_l7FzI': 'bright',
    '5kTp7SQCR_Y': 'bright', '00pp5w9_Cr0': 'bright', 'fTqvR0U0EC4': 'bright',
    '6cv-HiNVgqA': 'bright', '9hLbsRU2neM': 'bright', 'Rr2GjXAgJ9E': 'bright',
    '_8uoathMY0A': 'bright', '6A04OifrfR0': 'bright', 'GN-rdF8tEpU': 'bright',
    'T10fmu7T4eA': 'bright', 'CtXv2_NBBOU': 'bright', 'yCVZq40vqLk': 'bright',
    'of5l0st1kA8': 'bright', 'gGQqeRJub3E': 'bright', 'VhBXWT6Oqto': 'bright',
    '6-Kz5sWJBg4': 'bright', 'Y52kljOrCsc': 'bright', 'u1UbWeVxhpY': 'bright',
    'Jt6UCd7JhAA': 'bright', 'YcyDo-jp4YM': 'bright', 'bdapY46xR7A': 'bright',
    'DMk4_4Xytz4': 'bright', 'zcaAsuA54pI': 'bright', 'rRMDL8lcSOY': 'bright',
    'fLLX2R-RwVE': 'bright', 'e2Jn_8JWtNw': 'bright', 'CbuiRlGeA-g': 'bright',
    'L-GJ9pYICDM': 'bright', 'H4T4ihraPic': 'bright', 'f3bB5GgEZxw': 'bright',

    // groovy (리드미컬·그루비)
    'rFOYNcD51S0': 'groovy', '8lD-6Xyq4Lg': 'groovy', 'Z5N_XqM9Nl8': 'groovy', 'TM-uVDKQxhg': 'groovy',
    '_pTBkDP1TE0': 'groovy', 'VuyZF2VYAfU': 'groovy', 'Qi_JLmXBFFo': 'groovy',
    'jHc5yW6iOPk': 'groovy', 'y-rdBQSrzSs': 'groovy', 'eHiPI6fybFo': 'groovy',
    'Zetk77I6_s8': 'groovy', 'Rkd03AguDJ4': 'groovy', 'YC-QnlIEbJU': 'groovy',
    'gkmnG2pWzys': 'groovy', 'ZYSQLv_L26Y': 'groovy', 'jvZRK7W7S9Y': 'groovy',
    'P_oxx3_VpIY': 'groovy', 'NGyCzUHjorI': 'groovy', 'jTUOSAmCqeI': 'groovy',
    'cWnykOC5b_c': 'groovy', 'RLKm8ymJPlo': 'groovy', 'mdPLl3he6A0': 'groovy',
    'fAgAE9JmnOs': 'groovy', 'GdH0TsPznUs': 'groovy', 'yitS4QCqCdU': 'groovy',
    'td73oLSQug0': 'groovy', 'O8p_SsnHGhM': 'groovy', 'c_xvBZNKa9g': 'groovy',
    'AXfEu8_-d-k': 'groovy', '1rPwUSi_1SA': 'groovy', 'cu9oCSWGFIM': 'groovy',
    'KJzmhOkm4-E': 'groovy', 'JarYu85ctNY': 'groovy', 'wfZANe71KcM': 'groovy',
    '209_dJOJa0Y': 'groovy', 'ZJ7TFaFyYwc': 'groovy', 'PdiTCYldc6k': 'groovy',
    'vT3xY5UE4Q4': 'groovy', 'TqQFF_wLlR4': 'groovy', '8m8xom23aDY': 'groovy',
    'Ho-tW7OsO54': 'groovy', 'lsshc8umnE4': 'groovy', 'Nse1CbmfIj4': 'groovy',
    'JTMAVnFAff0': 'groovy', 'pM8_wnJ7JsE': 'groovy', 'lqU0yh_u7Qo': 'groovy',
    '090EFw_FDjU': 'groovy', '7CQuc6Jf4UE': 'groovy', '7zsY6Ex9dMI': 'groovy',
    'O1MqvWf7q58': 'groovy', 'oAa_PoRopSs': 'groovy', 'DvFUMLxvyvw': 'groovy',
    'eLJENPbBe8A': 'groovy', 'kNzGpNEdBqw': 'groovy', 'bEgwL-XL05U': 'groovy',
    'YXIz7U42pgk': 'groovy', 'vW2U2ZheON4': 'groovy', 'N_vYUNEktsA': 'groovy',
    'f7uaxrWNIdE': 'groovy', 'SIBtVNjRois': 'groovy', 'EIii4EXsfsU': 'groovy',
    'aH8Io8klASU': 'groovy', 'xDsvYAnq324': 'groovy', '_C4t1yi0WDQ': 'groovy',
    '-yY4Ijb06zg': 'groovy',

    // cute (큐트·러블리)
    'QuPmTX-GcAU': 'cute', 'lae-GcDKZjo': 'cute', 'qNOFi7GzpfM': 'cute',
    'ouKcRBeyKbk': 'cute', 'bmFg-paLaMI': 'cute', 'JsnnXkxNGQU': 'cute',
    'qv_VVUJOt0M': 'cute', 'npwilOOckxY': 'cute', 'zQp6ZZAT6ew': 'cute',
    '2qEGFmXROQ4': 'cute', 'xhBUCzzfcw8': 'cute', 'SeDPbIKzmmI': 'cute',
    'MhdJaaEhiHc': 'cute', '_g29-2fUPSA': 'cute', 'NYN7FHVktsk': 'cute',
    'nsZmnwC9ukE': 'cute', 'CokAlegAnsM': 'cute', 'VITNdv2ZywY': 'cute',
    'xKA5wKYMFhM': 'cute', 'bRa_zAaaCCE': 'cute', 'm-rIYEw5uAs': 'cute',
    '5uOxZswwBx4': 'cute', '9a_qB79ntPQ': 'cute', 'Sj51pWOnW1o': 'cute',
    'TDn37k6Ccw0': 'cute', 'vD5g9qVz4zg': 'cute', 'vPFzWl54pt0': 'cute',
    'zHbh6KO1dFo': 'cute', 'IQbeBUIVmdw': 'cute', 'fc8eV7D-ANs': 'cute',
    'xn1sosP6kKw': 'cute', 'aUZPqPyLD9s': 'cute', 'icR-Tg7YZwY': 'cute',
    'Tejq1P1TF-M': 'cute', 'Dy90S1wHTpM': 'cute', 'WICzT2lsQa8': 'cute',
    'qCUeBAUMv80': 'cute', 'm5XU_4r1yV0': 'cute', 'hasPSCi2Q0g': 'cute',
    'DLFDx_CZwf8': 'cute', 'bW_htBZ_emA': 'cute', 'ffF1XHKR5Ug': 'cute',
    'obS6uOy8vGs': 'cute', 'YVplo9mgtcs': 'cute', '_iNHQuaKuig': 'cute',
    '7gYDCoiV7cc': 'cute', '4OzmA6a8sqY': 'cute', 'QQYjoOGbUSQ': 'cute',
    'HVBL6xHcMRY': 'cute', 'y84L-0bz4zo': 'cute', 'PBh8a0GaNFs': 'cute',
    'lXB628gwlzs': 'cute', 'JCJyXMJMLRM': 'cute', 'QbSMSvVMHqU': 'cute',
    '3EPEqL_ap-M': 'cute', 'dglNAGJiDT8': 'cute', 'CGYa8wsbii4': 'cute',
    'gq3gzxPBOK0': 'cute', 'sEYBQaw1vRs': 'cute', 'KtZi0BN6lwg': 'cute',
    'suyhkCwKX48': 'cute', 'a6imWKGILZA': 'cute', '0nVQggWAzyE': 'cute',
    'RoPzUi4rt9A': 'cute', 'pkypi5nXSYM': 'cute', 'ZL5m1EDh-z8': 'cute',
    '4_Aknw7fm_8': 'cute', 'AsoPg-h-644': 'cute', 'ZokeGI54Kqo': 'cute',
    'yXemOzx8Cw8': 'cute', 'futqIdI0rOY': 'cute', 'UKzvG2SP5wg': 'cute',
    'TFkPG0r-W5U': 'cute', 'R_RAWjqdgTs': 'cute'
};

const ORIGINAL_ARTIST_MOOD_MAP = {
    'mrs. green apple': 'bright',
    'orangestar': 'bright',
    'bump of chicken': 'bright',
    'hump back': 'bright',
    'day6': 'bright',
    '녹황색사회': 'bright',
    '결속밴드': 'bright',
    'vaundy': 'groovy',
    'king gnu': 'groovy',
    'giga': 'groovy',
    'kanaria': 'groovy',
    'biz': 'groovy',
    'zutomayo': 'groovy',
    'bibi': 'groovy',
    '비비': 'groovy',
    'paul blanco': 'groovy',
    'yorushika': 'chill',
    'back number': 'chill',
    'yuuri': 'chill',
    '優里': 'chill',
    'radwimps': 'chill',
    '우타다 히카루': 'chill',
    '태연': 'chill',
    '아이유': 'chill',
    '이선희': 'chill',
    '이한울': 'chill',
    'mimi': 'chill',
    'tani yuuki': 'chill',
    'woodz': 'chill',
    '안예은': 'chill',
    'honeyworks': 'cute',
    'mitchie m': 'cute',
    '오렌지캬라멜': 'cute',
    'twice': 'cute',
    '피노키오피': 'cute',
    '이요와': 'cute',
    '도쿄 마나카': 'cute',
    '카사네 테토': 'cute',
    'tokotoko': 'cute',
    'b-komachi': 'cute',
    'one ok rock': 'upbeat',
    'reol': 'upbeat',
    'ado': 'upbeat',
    'neru': 'upbeat',
    'wowaka': 'upbeat',
    'kikuo': 'upbeat',
    '요네즈 켄시': 'upbeat',
    'yoasobi': 'bright'
};

const MOOD_CLASSIFIER_RULES = {
    upbeat: [
        'rock', '록', 'metal', 'alive', 'confrontation', 'enemy', 'kick back',
        '혁명', '프라이드', '전쟁', '괴물', '사신', '제육감', 'error', 'king',
        'dive', 'ready to fire', 'unbreakable', 'viva', '용사', 'dreamer', 'dream',
        'addict', '특수', 'specialz', '역광', '최종병기', '호곡', '심판', '불꽃',
        '배틀', 'battle', 'fighter', 'storm', 'fire', 'thunder', 'blast'
    ],
    chill: [
        'ballad', 'acoustic', '발라드', '어쿠스틱', '잔잔', '여로', '새벽', '밤',
        '달', '별자리', '선잠', '눈', '비', 'rain', '봄을 기다', '첫사랑', '이별',
        '기억', '편지', 'letters', '사랑하고 있는', '안녕', '수평선', '혼자', 'drowning',
        '만찬가', '레오', 'leo', '베텔기우스', '지구본', '물떼새', '스즈메', '아이와 나의',
        'one last kiss', 'drivers license', 'deja vu', 'piano', '피아노', '힐링', 'sleep'
    ],
    bright: [
        'summer', '여름', '청춘', '바다', '하늘', '푸른', '산호초', '라일락', 'lilac',
        'start', 'high hopes', 'stars', 'milky way', 'twinkle', '유성우', 'our tales',
        '행운', '맑은 날', '군청', '아틀란티스', '개화', '케세라세라', '스마일', 'mela',
        '한 페이지', 'henceforth', 'surges', 'daybreak', 'colorful', 'hope', '기적'
    ],
    groovy: [
        'groove', 'funk', 'disco', 'jazz', 'city pop', 'r&b', 'hip hop', 'trap',
        'dynamite', 'apt', 'golden', 'overdose', 'rumor', 'choreo', 'dancehall',
        '무희', '비행정', '희극', '포니', 'ch4nge', 'bumpa', 'villain', 'hush', 'maid',
        'vampire', '뱀파이어', '아이덴티티', 'jane doe', 'monitor', '모니터링', '불가행력',
        '마음', 'w●rk', 'work', '오도루프', 'getcha', 'joker', 'beyond the way'
    ],
    cute: [
        'cute', 'kawaii', '큐트', '귀여', '사랑', '좋아하니까', '달링', 'darling',
        '츄', 'chu', 'berry', 'strawberry', '딸기', 'candy', '캔디', 'sugar', '슈가',
        '초코', 'choco', '메이드', '바니', '비바해피', '까탈레나', '히로인', '팝핀',
        '아이돌', 'idol', '텔레파시', '네모네모', '팬클럽', '두근', '보물', '선물',
        '룰라라', '삐질게', '내꺼', '애교', '토끼', '고양이', '냥', 'bunny', 'magic',
        'help!!', 'booo', '너에게 메롱'
    ]
};

function classifySongMood(song) {
    if (!song) return 'bright';
    const valid = new Set(['upbeat', 'chill', 'bright', 'groovy', 'cute']);

    // 0. 사용자가 곡 수정/추가 시 직접 지정한 분위기 오버라이드가 있으면 최우선 반영
    try {
        const ovMap = (typeof window !== 'undefined' && window.StorageManager && typeof window.StorageManager.getSongOverrides === 'function')
            ? window.StorageManager.getSongOverrides()
            : null;
        const userOvMood = ovMap && song.id && ovMap[song.id] ? ovMap[song.id].mood : null;
        if (userOvMood && valid.has(userOvMood)) return userOvMood;
    } catch (_) {}
    if (song.isCustomAdded && song.mood && valid.has(song.mood)) return song.mood;

    // 1. 카탈로그 365곡 큐레이션 테이블 우선 적용 (구형 DEFAULT_SONGS 정적 태그보다 우선)
    if (song.youtubeId && CURATED_MOOD_BY_YTID[song.youtubeId]) {
        return CURATED_MOOD_BY_YTID[song.youtubeId];
    }

    if (song.mood && valid.has(song.mood)) return song.mood;
    if (song.mood === 'dreamy' || song.mood === 'emotional') return 'chill';

    const origLower = (song.originalArtist || '').toLowerCase();
    for (const [artistKey, mood] of Object.entries(ORIGINAL_ARTIST_MOOD_MAP)) {
        if (origLower.includes(artistKey)) {
            return mood;
        }
    }

    const text = `${song.title || ''} ${song.originalArtist || ''} ${song.artist || ''}`.toLowerCase();
    const scores = { upbeat: 0, chill: 0, bright: 0, groovy: 0, cute: 0 };
    for (const [mood, kws] of Object.entries(MOOD_CLASSIFIER_RULES)) {
        for (const kw of kws) {
            if (text.includes(kw)) scores[mood] += (kw.length >= 4 ? 2 : 1);
        }
    }
    // 가벼운 가중 보정 (뮤지컬/3D라이브 -> 파워풀, OST 발라드 성향 등)
    if (song.type === 'live' && /(?:alive|confrontation|dreamer|enemy)/i.test(text)) scores.upbeat += 2;
    if (song.type === 'ost' && !scores.upbeat && !scores.cute) scores.chill += 1;

    let bestMood = null;
    let bestScore = 0;
    for (const m of ['upbeat', 'chill', 'bright', 'groovy', 'cute']) {
        if (scores[m] > bestScore) {
            bestScore = scores[m];
            bestMood = m;
        }
    }
    if (bestMood) return bestMood;

    // 3단계: 멤버 보컬 색깔 및 곡 유형 기반 스마트 폴백 (미분류 방지)
    const members = Array.isArray(song.members) ? song.members : [];
    const primary = members[0] || '';
    if (['kanna', 'lize', 'toa'].includes(primary)) return 'upbeat';
    if (['hina', 'tabi', 'rang'].includes(primary)) return 'chill';
    if (['yuni', 'mashiro', 'hiyori', 'mary'].includes(primary)) return 'cute';
    if (['nana', 'riko'].includes(primary)) return 'groovy';
    if (['shibuki', 'huya', 'rin'].includes(primary)) return 'bright';
    return 'bright';
}

window.CURATED_MOOD_BY_YTID = CURATED_MOOD_BY_YTID;
window.classifySongMood = classifySongMood;

