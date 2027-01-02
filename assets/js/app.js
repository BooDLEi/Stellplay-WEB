/**
 * StellPlay - 메인 앱 컨트롤러 & UI 인터랙션 (v2.0 Modern)
 * - 이모지 제거 및 모던 SVG 벡터 아이콘 탑재
 * - 멤버별 컬러/이니셜 아바타 필터
 * - 트랙별 간편 대기열/플레이리스트 1클릭 추가
 * - 실시간 사용자 지정 사비(후렴구) 핀 & 튜너
 * - 피처링 & OST, 오리지널, 커버곡, 노래방송 라이브 전곡 지원
 */

document.addEventListener('DOMContentLoaded', () => {
    // 플레이어 인스턴스 초기화
    const player = new MusicPlayer();
    window.player = player;
    window.playerInstance = player;

    const CURRENT_PC_VERSION = '1.14.3';
    const CURRENT_PC_OTA_BUILD = 2027010202;

    function isLocalDesktopServer() {
        if (typeof window.pywebview !== 'undefined' || window.__STELLPLAY_DESKTOP__) return true;
        return !!(window.StorageManager && typeof window.StorageManager.isLocalServerConfirmed === 'function' && window.StorageManager.isLocalServerConfirmed());
    }

    function getLocalApiHeaders(extra = {}) {
        if (window.StorageManager && typeof window.StorageManager.getLocalAuthHeaders === 'function') {
            return window.StorageManager.getLocalAuthHeaders(extra);
        }
        return { ...extra };
    }

    function escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[ch]));
    }

    // 커스텀 아티스트/그룹 탭 및 탭 색상 저장소 (모바일과 동일한 키 공유)
    const CUSTOM_GROUPS_STORAGE_KEY = 'stellplay_custom_artist_groups';
    const TAB_COLORS_STORAGE_KEY = 'stellplay_tab_color_overrides';
    const CUSTOM_GROUP_PALETTE = [
        '#7c5cfc', '#3b82f6', '#06b6d4', '#10b981', '#84cc16',
        '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7'
    ];
    const BUILTIN_COLOR_DEFAULTS = {
        all: '#7c5cfc',
        stellive: '#7c5cfc',
        unclassified: '#64748b',
        group: '#7c5cfc',
        g1: '#968ee6',
        g2: '#7467cf',
        g3: '#38aba8',
        g4: '#cc5c94',
        kangji: '#8e76c9'
    };
    const BUILTIN_COLOR_LABELS = [
        { key: 'all', label: '전체 탭' },
        { key: 'stellive', label: '스텔라이브 탭' },
        { key: 'unclassified', label: '미분류 탭' },
        { key: 'group', label: '유닛/단체/듀엣' },
        { key: 'g1', label: '1기생' },
        { key: 'g2', label: '2기생' },
        { key: 'g3', label: '3기생' },
        { key: 'g4', label: '4기생' },
        { key: 'kangji', label: '강지' }
    ];

    function loadCustomGroups() {
        try {
            const raw = localStorage.getItem(CUSTOM_GROUPS_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.filter(g => g && g.id && g.name) : [];
        } catch (_) {
            return [];
        }
    }

    function saveCustomGroups(groups) {
        try {
            localStorage.setItem(CUSTOM_GROUPS_STORAGE_KEY, JSON.stringify(groups || []));
        } catch (_) {}
    }

    function loadTabColorOverrides() {
        try {
            const raw = localStorage.getItem(TAB_COLORS_STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    function saveTabColorOverrides(overrides) {
        try {
            localStorage.setItem(TAB_COLORS_STORAGE_KEY, JSON.stringify(overrides || {}));
        } catch (_) {}
    }

    function getEffectiveTabColor(key) {
        return (state.tabColorOverrides && state.tabColorOverrides[key]) || BUILTIN_COLOR_DEFAULTS[key] || '#7c5cfc';
    }

    // UI 상태
    const state = {
        selectedGroupTab: 'all', // 'all', 'stellive', 'unclassified', or custom group id
        selectedCustomSub: null,
        selectedMajor: 'all',
        selectedSub: null,
        currentFilterGen: 'all',
        currentFilterMember: 'all',
        currentFilterType: 'all', // 'all', 'original', 'cover', 'featuring', 'stream'
        selectedTypes: new Set(),
        selectedMoods: new Set(), // 단일 분위기 필터
        customGroups: loadCustomGroups(),
        tabColorOverrides: loadTabColorOverrides(),
        sortOrder: 'latest', // 'latest', 'oldest', 'title'
        searchQuery: '',
        activeView: 'home', // 'home', 'mood', 'playlists', 'settings'
        selectedPlaylistId: null,
        fullPlayerViewMode: 'art', // 'art' or 'video'
        isQueueSelectMode: false,
        selectedQueueIndices: new Set()
    };

    // DOM 요소 캐싱
    const dom = {
        // 탑바
        searchInput: document.getElementById('search-input'),
        searchClearBtn: document.getElementById('search-clear-btn'),
        sabiQuickToggle: document.getElementById('btn-sabi-quick'),
        btnSyncNewSongs: document.getElementById('btn-sync-new-songs'),
        navItemSwitchMobile: document.getElementById('nav-item-switch-mobile'),
        btnSwitchMobile: document.getElementById('btn-switch-mobile'),
        topbarBtnSwitchMobile: document.getElementById('topbar-btn-switch-mobile'),

        // 네비게이션 & 뷰 컨테이너
        navHome: document.getElementById('nav-home'),
        navMood: document.getElementById('nav-mood'),
        navPlaylists: document.getElementById('nav-playlists'),
        navSettings: document.getElementById('nav-settings'),
        btnAddSong: document.getElementById('btn-add-song'),
        viewHome: document.getElementById('view-home'),
        viewMood: document.getElementById('view-mood'),
        viewPlaylists: document.getElementById('view-playlists'),
        viewSettings: document.getElementById('view-settings'),
        modalSabiEditor: document.getElementById('modal-sabi-editor'),
        modalSelectPlaylist: document.getElementById('modal-select-playlist'),

        // 홈 미니멀 툴바 & 분류/필터 모달 & 커스텀 드롭다운 & 우클릭 메뉴
        btnOpenPcFilter: document.getElementById('btn-open-pc-filter'),
        pcFilterActiveBadge: document.getElementById('pc-filter-active-badge'),
        pcActiveFiltersRow: document.getElementById('pc-active-filters-row'),
        pcSortDropdownWrap: document.getElementById('pc-sort-dropdown-wrap'),
        pcSortDropdownBtn: document.getElementById('pc-sort-dropdown-btn'),
        pcSortDropdownLabel: document.getElementById('pc-sort-dropdown-label'),
        pcSortDropdownMenu: document.getElementById('pc-sort-dropdown-menu'),
        modalPcFilter: document.getElementById('modal-pc-filter'),
        btnClosePcFilter: document.getElementById('btn-close-pc-filter'),
        pcFilterGroupTabs: document.getElementById('pc-filter-group-tabs'),
        pcBtnAddCustomGroup: document.getElementById('pc-btn-add-custom-group'),
        pcFilterStellivePanel: document.getElementById('pc-filter-stellive-panel'),
        pcFilterStelliveSub: document.getElementById('pc-filter-stellive-sub'),
        pcFilterMemberGrid: document.getElementById('pc-filter-member-grid'),
        pcFilterCustomPanel: document.getElementById('pc-filter-custom-panel'),
        pcFilterCustomSub: document.getElementById('pc-filter-custom-sub'),
        pcFilterTypePills: document.getElementById('pc-filter-type-pills'),
        pcFilterMoodPills: document.getElementById('pc-filter-mood-pills'),
        pcBtnFilterReset: document.getElementById('pc-btn-filter-reset'),
        pcBtnFilterApply: document.getElementById('pc-btn-filter-apply'),
        modalPcCustomGroup: document.getElementById('modal-pc-custom-group'),
        formPcCustomGroup: document.getElementById('form-pc-custom-group'),
        pcContextMenu: document.getElementById('pc-track-context-menu'),

        // 툴바 컨트롤
        typeFilterBtns: document.querySelectorAll('.type-filter-btn'),
        trackCountText: document.getElementById('track-count-text'),
        sortOrderSelect: document.getElementById('sort-order-select'),
        btnShufflePlay: document.getElementById('btn-shuffle-play'),

        // 분위기 추천 & 모달
        modalMoodDetail: document.getElementById('modal-mood-detail'),
        moodModalIcon: document.getElementById('mood-modal-icon'),
        moodModalTitle: document.getElementById('mood-modal-title'),
        moodModalSub: document.getElementById('mood-modal-sub'),
        moodModalTrackList: document.getElementById('mood-modal-track-list'),
        btnMoodPlayAll: document.getElementById('btn-mood-play-all'),
        btnMoodSavePlaylist: document.getElementById('btn-mood-save-playlist'),
        btnMoodRefresh: document.getElementById('btn-mood-refresh'),
        btnCloseMoodModal: document.getElementById('btn-close-mood-modal'),

        // 트랙 리스트
        tracksListContainer: document.getElementById('tracks-list-container'),
        homeTopScrollbarWrap: document.getElementById('home-top-scrollbar-wrap'),
        homeTopScrollbarInner: document.getElementById('home-top-scrollbar-inner'),
        plDetailTopScrollbarWrap: document.getElementById('pl-detail-top-scrollbar-wrap'),
        plDetailTopScrollbarInner: document.getElementById('pl-detail-top-scrollbar-inner'),

        // 미니 플레이어
        miniPlayerBar: document.getElementById('mini-player-bar'),
        miniThumb: document.getElementById('mini-thumb'),
        miniTitle: document.getElementById('mini-title'),
        miniArtist: document.getElementById('mini-artist'),
        miniPlayBtn: document.getElementById('mini-play-btn'),
        miniPrevBtn: document.getElementById('mini-prev-btn'),
        miniNextBtn: document.getElementById('mini-next-btn'),
        miniSabiBtn: document.getElementById('mini-sabi-btn'),
        miniSabiPinBtn: document.getElementById('mini-sabi-pin-btn'),
        miniShuffleBtn: document.getElementById('mini-shuffle-btn'),
        miniRepeatBtn: document.getElementById('mini-repeat-btn'),
        miniProgressTrack: document.getElementById('mini-progress-track'),
        miniProgressBar: document.getElementById('mini-progress-bar'),
        progressSliderContainer: document.getElementById('progress-slider-container'),
        progressBarFill: document.getElementById('progress-bar-fill'),
        progressSabiMarker: document.getElementById('progress-sabi-marker'),
        currentTimeText: document.getElementById('current-time-text'),
        totalDurationText: document.getElementById('total-duration-text'),
        volumeSlider: document.getElementById('volume-slider'),
        muteBtn: document.getElementById('btn-mute'),
        openFullPlayerBtn: document.getElementById('btn-open-fullplayer'),
        miniPlayerLeft: document.getElementById('mini-player-left'),
        btnMiniStation: document.getElementById('btn-mini-station'),
        btnToggleQueueDrawer: document.getElementById('btn-toggle-queue-drawer'),
        queueBadgeCount: document.getElementById('queue-badge-count'),

        // 전체화면 플레이어 모달
        fullPlayerModal: document.getElementById('full-player-modal'),
        btnCloseFull: document.getElementById('btn-close-full'),
        fullTrackTitle: document.getElementById('full-track-title'),
        fullTrackArtist: document.getElementById('full-track-artist'),
        btnFullEditSong: document.getElementById('btn-full-edit-song'),
        btnFullToggleQueue: document.getElementById('btn-full-toggle-queue'),
        btnFullSabiEditIcon: document.getElementById('btn-full-sabi-edit-icon'),
        fullAlbumImg: document.getElementById('full-album-img'),
        fullVideoContainer: document.getElementById('full-video-container'),
        btnVideoFullscreen: document.getElementById('btn-video-fullscreen'),
        btnViewArt: document.getElementById('btn-view-art'),
        btnViewVideo: document.getElementById('btn-view-video'),
        fullSabiIndicator: document.getElementById('full-sabi-indicator'),
        fullQueuePanel: document.getElementById('full-queue-panel'),
        fullQueueList: document.getElementById('full-queue-list'),
        fullQueueCount: document.getElementById('full-queue-count'),
        btnFullQueueStation: document.getElementById('btn-full-queue-station'),
        btnFullQueueSaveAll: document.getElementById('btn-full-queue-save-all'),
        btnFullQueueSelectMode: document.getElementById('btn-full-queue-select-mode'),
        fullQueueSelectBar: document.getElementById('full-queue-select-bar'),
        fullQueueSelectCount: document.getElementById('full-queue-select-count'),
        btnFullQueueSaveSelected: document.getElementById('btn-full-queue-save-selected'),
        btnFullQueueCancelSelect: document.getElementById('btn-full-queue-cancel-select'),
        btnClearQueue: document.getElementById('btn-clear-queue'),

        // 슬라이드 대기열 서랍장
        queueDrawer: document.getElementById('queue-drawer'),
        queueDrawerBackdrop: document.getElementById('queue-drawer-backdrop'),
        drawerQueueList: document.getElementById('drawer-queue-list'),
        drawerQueueCount: document.getElementById('drawer-queue-count'),
        btnDrawerStation: document.getElementById('btn-drawer-station'),
        btnDrawerClear: document.getElementById('btn-drawer-clear'),
        btnCloseDrawer: document.getElementById('btn-close-drawer'),

        // 곡 추가 모달
        modalAddSong: document.getElementById('modal-add-song'),
        formAddSong: document.getElementById('form-add-song'),
        selectSongType: document.getElementById('select-song-type'),
        selectSongMood: document.getElementById('select-song-mood'),
        rowStreamTimestamps: document.getElementById('row-stream-timestamps'),
        inputStreamStart: document.getElementById('input-stream-start'),
        inputStreamEnd: document.getElementById('input-stream-end'),
        btnCloseAddSong: document.getElementById('btn-close-add-song'),
        btnCancelAddSong: document.getElementById('btn-cancel-add-song'),

        // 곡 정보 직접 수정 모달
        modalEditSong: document.getElementById('modal-edit-song'),
        formEditSong: document.getElementById('form-edit-song'),
        editSongId: document.getElementById('edit-song-id'),
        editSongTitle: document.getElementById('edit-song-title'),
        editSongArtist: document.getElementById('edit-song-artist'),
        editSongOriginalArtist: document.getElementById('edit-song-original-artist'),
        editSongType: document.getElementById('edit-song-type'),
        editSongMood: document.getElementById('edit-song-mood'),
        editSongMember: document.getElementById('edit-song-member'),
        editSongGen: document.getElementById('edit-song-gen'),
        editSongPublishedAt: document.getElementById('edit-song-published-at'),
        editSabiStart: document.getElementById('edit-sabi-start'),
        editSabiEnd: document.getElementById('edit-sabi-end'),
        btnDeleteSong: document.getElementById('btn-delete-song'),
        btnCloseEditSong: document.getElementById('btn-close-edit-song'),
        btnCancelEditSong: document.getElementById('btn-cancel-edit-song'),
        btnResetSongEdit: document.getElementById('btn-reset-song-edit'),
        btnTodayAdd: document.getElementById('btn-today-add'),
        btnTodayEdit: document.getElementById('btn-today-edit'),
        btnSettingsRestoreHidden: document.getElementById('btn-settings-restore-hidden'),
        modalHiddenSongs: document.getElementById('modal-hidden-songs'),
        hiddenSongsCount: document.getElementById('hidden-songs-count'),
        hiddenSongsList: document.getElementById('hidden-songs-list'),
        btnCloseHiddenSongs: document.getElementById('btn-close-hidden-songs'),
        btnCancelHiddenSongs: document.getElementById('btn-cancel-hidden-songs'),
        btnRestoreAllHidden: document.getElementById('btn-restore-all-hidden'),

        // 플레이리스트 모달
        modalPlaylist: document.getElementById('modal-playlist'),
        playlistListContainer: document.getElementById('playlist-list-container'),
        formCreatePlaylist: document.getElementById('form-create-playlist'),
        inputPlaylistName: document.getElementById('input-playlist-name'),
        btnClosePlaylistModal: document.getElementById('btn-close-playlist-modal'),

        // 토스트 컨테이너
        toastContainer: document.getElementById('toast-container')
    };

    // ===================================================================
    // ===================================================================
    // 1. 초기 렌더링 및 2단 계층형 멤버 필터 & 분위기 추천
    // ===================================================================
    const SUB_FILTER_CONFIG = {
        all: [],
        group: [
            { id: 'full-group', name: '단체곡', btnClass: 'btn-white' },
            { id: 'unit', name: '유닛 & 듀엣곡', btnClass: 'btn-gradient-stellive' }
        ],
        g1: [
            { id: 'mystic', name: '미스틱', btnClass: 'btn-white' },
            { id: 'kanna', name: '아이리 칸나', btnClass: 'btn-kanna' },
            { id: 'everlys', name: '에버리스', btnClass: 'btn-white' },
            { id: 'yuni', name: '아야츠노 유니', btnClass: 'btn-yuni' },
            { id: 'huya', name: '사키하네 후야', btnClass: 'btn-huya' }
        ],
        g2: [
            { id: 'universe', name: '유니버스', btnClass: 'btn-white' },
            { id: 'hina', name: '시라유키 히나', btnClass: 'btn-hina' },
            { id: 'mashiro', name: '네네코 마시로', btnClass: 'btn-mashiro' },
            { id: 'lize', name: '아카네 리제', btnClass: 'btn-lize' },
            { id: 'tabi', name: '아라하시 타비', btnClass: 'btn-tabi' }
        ],
        g3: [
            { id: 'cliche', name: '클리셰', btnClass: 'btn-white' },
            { id: 'shibuki', name: '텐코 시부키', btnClass: 'btn-shibuki' },
            { id: 'rin', name: '아오쿠모 린', btnClass: 'btn-rin' },
            { id: 'nana', name: '하나코 나나', btnClass: 'btn-nana' },
            { id: 'riko', name: '유즈하 리코', btnClass: 'btn-riko' }
        ],
        g4: [
            { id: 'abyss', name: '어비스', btnClass: 'btn-white' },
            { id: 'toa', name: '시즈키 토아', btnClass: 'btn-toa' },
            { id: 'rang', name: '코가네 랑', btnClass: 'btn-rang' },
            { id: 'hiyori', name: '하나요 히요리', btnClass: 'btn-hiyori' },
            { id: 'mary', name: '토키노 메리', btnClass: 'btn-mary' }
        ]
    };

    const STELLIVE_WHOLE_GROUP_YOUTUBE_IDS = new Set([
        '9yvSsAlbUIY', // 첫소리 (ハジメテノオト)
        'qz_kWk2clkM', // Must Have Love
        'rZux_UZC9RI', // Christmas just makes me happy (Special Performance Video)
        'FyfWg4CLLJE', // FANFARE!
        'UwtJiwxKfGU', // Christmas just makes me happy
        'YcyDo-jp4YM', // Milky Way
        '6mVByQMyxdY', // 추억의 투니버스 메들리
        'hGzklPRul4w', // SEKAI (세카이)
        '5kTp7SQCR_Y', // Tell Your World
        'tD9N1BhSrCI', // 너에게, 나의 빛
        'v094-E3Pmtk', // 스타트레일
        'm-rIYEw5uAs', // 히로인이 되고싶어
        'he2W_4xY5Zo', // 트윙클
        'DMk4_4Xytz4'  // Alice in Musicland
    ]);

    const KANGJI_YOUTUBE_IDS = new Set([
        '2jSW47-0smE', // 꽃의 탑 (강지 솔로)
        'eEnEH7IpQtc', // 다이너마이트 (강지 솔로)
        'm5XU_4r1yV0', // 하나 둘 팬클럽 (네네코 마시로 x 강지 듀엣)
        'hGzklPRul4w'  // 세카이 (스텔라이브 단체 + 강지 참여)
    ]);

    const STELLIVE_KNOWN_MEMBER_IDS = new Set([
        'kanna', 'yuni', 'huya',
        'hina', 'mashiro', 'lize', 'tabi',
        'shibuki', 'rin', 'nana', 'riko',
        'toa', 'rang', 'hiyori', 'mary',
        'group', 'kangji'
    ]);

    const UNIT_LOGO_IDS = new Set(['mystic', 'everlys', 'universe', 'cliche', 'abyss']);

    const PC_MEMBER_SHORT_NAMES = {
        mystic: '미스틱',
        kanna: '칸나',
        everlys: '에버리스',
        yuni: '유니',
        huya: '후야',
        universe: '유니버스',
        hina: '히나',
        mashiro: '마시로',
        lize: '리제',
        tabi: '타비',
        cliche: '클리셰',
        shibuki: '시부키',
        rin: '린',
        nana: '나나',
        riko: '리코',
        abyss: '어비스',
        toa: '토아',
        rang: '랑',
        hiyori: '히요리',
        mary: '메리',
        'full-group': '단체곡',
        unit: '유닛 & 듀엣곡'
    };

    function isKangjiSong(s) {
        if (!s) return false;
        if (s.youtubeId && KANGJI_YOUTUBE_IDS.has(s.youtubeId)) return true;
        if (Array.isArray(s.members) && s.members.includes('kangji')) return true;
        const artist = (s.artist || '').toLowerCase();
        return artist.includes('강지') || artist.includes('kangji') || artist.includes('gangg');
    }

    function isStelliveSong(s) {
        if (!s) return false;
        if (s.customGroupId) return false;
        if (isStelliveWholeGroupSong(s) || isKangjiSong(s)) return true;
        if (s.gen && ['group', 'g1', 'g2', 'g3', 'g4'].includes(s.gen)) return true;
        if (Array.isArray(s.members) && s.members.some(m => STELLIVE_KNOWN_MEMBER_IDS.has(m))) return true;
        const artist = (s.artist || '').toLowerCase();
        return /스텔라이브|stellive|미스틱|에버리스|유니버스|클리셰|어비스|칸나|유니|후야|히나|마시로|리제|타비|시부키|린|나나|리코|토아|랑|히요리|메리|강지/.test(artist);
    }

    function songMatchesCustomGroup(s, group, subId = null) {
        if (!s || !group) return false;
        if (s.customGroupId && s.customGroupId === group.id) {
            if (!subId) return true;
            if (s.customSubId && s.customSubId === subId) return true;
            const subObj = (group.subItems || []).find(item => item.id === subId);
            if (!subObj) return false;
            const hay = `${s.title || ''} ${s.artist || ''} ${s.originalArtist || ''}`.toLowerCase();
            return hay.includes((subObj.name || '').toLowerCase());
        }
        const hay = `${s.title || ''} ${s.artist || ''} ${s.originalArtist || ''}`.toLowerCase();
        if (subId) {
            const subObj = (group.subItems || []).find(item => item.id === subId);
            if (!subObj) return false;
            return hay.includes((subObj.name || '').toLowerCase());
        }
        const kws = Array.isArray(group.keywords) && group.keywords.length > 0 ? group.keywords : [group.name];
        const subNames = Array.isArray(group.subItems) ? group.subItems.map(i => i.name).filter(Boolean) : [];
        return [...kws, ...subNames].some(kw => kw && hay.includes(String(kw).toLowerCase()));
    }

    function isStelliveWholeGroupSong(s) {
        if (!s) return false;
        if (s.youtubeId && STELLIVE_WHOLE_GROUP_YOUTUBE_IDS.has(s.youtubeId)) return true;
        const artist = (s.artist || '').trim();
        if ((artist === '스텔라이브 (STELLIVE)' || artist === '스텔라이브') &&
            !artist.includes('&') && !artist.includes('x') && !artist.includes('X') &&
            !artist.includes('유니버스') && !artist.includes('클리셰') && !artist.includes('어비스')) {
            return true;
        }
        return false;
    }

    function initApp() {
        try {
            const raw = localStorage.getItem('stellplay_auto_detected_songs');
            if (raw && (raw.includes('fXoGiuE6e-I') || raw.includes('bmFg-paLaMI'))) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const cleaned = parsed.filter(s => s.youtubeId !== 'fXoGiuE6e-I' && s.id !== 'auto-fXoGiuE6e-I' && s.youtubeId !== 'bmFg-paLaMI' && s.id !== 'auto-bmFg-paLaMI');
                    localStorage.setItem('stellplay_auto_detected_songs', JSON.stringify(cleaned));
                }
            }
        } catch (e) {}

        const initialSettings = window.StorageManager ? window.StorageManager.getSettings() : {};
        applyThemeMode(initialSettings.theme || 'dark');
        initMoodShelf();
        initPcFilterModal();
        initPcCustomGroupModal();
        initPcSortDropdown();
        initPcContextMenu();
        applyMemberTheme(player.currentSong?.members?.[0] || 'all');
        state.fullPlayerViewMode = (player.engineMode === 'video') ? 'video' : 'art';
        if (dom.btnViewArt) dom.btnViewArt.classList.toggle('active', state.fullPlayerViewMode === 'art');
        if (dom.btnViewVideo) dom.btnViewVideo.classList.toggle('active', state.fullPlayerViewMode === 'video');
        refreshTrackList();
        updatePlayerUIState();
        bindEvents();

        // PWA 서비스 워커 등록 (로컬 데스크톱 서버 및 localhost 개발 환경에서는 캐시 고착 방지를 위해 비활성화 + 기존 등록 해제)
        if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
            const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
            if (isLocalHost) {
                navigator.serviceWorker.getRegistrations().then((regs) => {
                    regs.forEach((r) => r.unregister());
                }).catch(() => {});
                if (window.caches && typeof window.caches.keys === 'function') {
                    window.caches.keys().then((keys) => keys.forEach((k) => window.caches.delete(k))).catch(() => {});
                }
            } else {
                const probePromise = (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function')
                    ? window.StorageManager.probeLocalServer()
                    : Promise.resolve(false);
                Promise.resolve(probePromise).then(() => {
                    if (!isLocalDesktopServer()) {
                        navigator.serviceWorker.register('./sw.js').catch(() => {});
                    }
                });
            }
        }

        // 앱 실행 2.5초 후 신규 업데이트 안내 확인 (구버전 사용자 자동 알림)
        setTimeout(() => {
            checkPcUpdateNotificationOnStartup();
        }, 2500);

        // 앱 실행 4초 후 백그라운드 신곡 자동 동기화 (초기 로딩 0초 지연 보장, 12시간 주기)
        setTimeout(() => {
            triggerBackgroundSync(false);
        }, 4000);
    }

    const MEMBER_BUTTON_COLORS = {
        all: { color: '#7c5cfc', glow: 'rgba(124, 92, 252, 0.4)' },
        group: { color: '#7c5cfc', glow: 'rgba(124, 92, 252, 0.4)' },
        g1: { color: '#968ee6', glow: 'rgba(150, 142, 230, 0.38)' },
        g2: { color: '#7467cf', glow: 'rgba(116, 103, 207, 0.38)' },
        g3: { color: '#38aba8', glow: 'rgba(56, 171, 168, 0.38)' },
        g4: { color: '#cc5c94', glow: 'rgba(204, 92, 148, 0.38)' },
        kangji: { color: '#8e76c9', glow: 'rgba(142, 118, 201, 0.38)' },
        yuni: { color: '#dfa8c6', glow: 'rgba(223, 168, 198, 0.38)' },
        huya: { color: '#8b5bb5', glow: 'rgba(139, 91, 181, 0.38)' },
        kanna: { color: '#4a67a8', glow: 'rgba(74, 103, 168, 0.38)' },
        hina: { color: '#d9c87a', glow: 'rgba(217, 200, 122, 0.36)' },
        mashiro: { color: '#94a3b8', glow: 'rgba(148, 163, 184, 0.38)' },
        lize: { color: '#cf6666', glow: 'rgba(207, 102, 102, 0.38)' },
        tabi: { color: '#68a8cc', glow: 'rgba(104, 168, 204, 0.38)' },
        shibuki: { color: '#aa84d6', glow: 'rgba(170, 132, 214, 0.38)' },
        rin: { color: '#5c85c9', glow: 'rgba(92, 133, 201, 0.38)' },
        nana: { color: '#cf6d9c', glow: 'rgba(207, 109, 156, 0.38)' },
        riko: { color: '#89b55c', glow: 'rgba(137, 181, 92, 0.38)' },
        toa: { color: '#cc5c94', glow: 'rgba(204, 92, 148, 0.4)' },
        rang: { color: '#a6744c', glow: 'rgba(166, 116, 76, 0.38)' },
        hiyori: { color: '#d98bb2', glow: 'rgba(217, 139, 178, 0.38)' },
        mary: { color: '#ccb056', glow: 'rgba(204, 176, 86, 0.38)' }
    };

    function applyThemeMode(theme) {
        const isLight = theme === 'light';
        if (isLight) {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
        const selectTheme = document.getElementById('setting-theme-select');
        if (selectTheme) selectTheme.value = theme;

        // 사이드바 테마 전환 스위치 UI 동기화
        const btnToggle = document.getElementById('btn-theme-toggle');
        if (btnToggle) {
            btnToggle.setAttribute('title', isLight ? '다크 모드로 전환' : '라이트 모드로 전환');
            btnToggle.setAttribute('aria-checked', isLight ? 'true' : 'false');
        }

        const currentMember = state.currentFilterMember !== 'all' ? state.currentFilterMember : (state.selectedMajor !== 'all' ? state.selectedMajor : 'all');
        const themeObj = MEMBER_BUTTON_COLORS[currentMember] || MEMBER_BUTTON_COLORS.all;
        applyThemeColor(themeObj.color, themeObj.glow);
    }

    function selectMajorTheme(majorKey) {
        const theme = MEMBER_BUTTON_COLORS[majorKey] || MEMBER_BUTTON_COLORS.all;
        applyThemeColor(theme.color, theme.glow);
    }

    let _lastPcThemeSig = '';
    function applyThemeColor(color, glow) {
        const root = document.documentElement;
        const isLight = root.getAttribute('data-theme') === 'light';
        const sig = `${isLight}|${color}|${glow}`;
        if (_lastPcThemeSig === sig) return;
        _lastPcThemeSig = sig;
        root.style.setProperty('--theme-color', color);
        root.style.setProperty('--theme-glow', glow);
        root.style.setProperty('--theme-gradient', `linear-gradient(135deg, ${color}, #3b82f6)`);
        root.style.setProperty('--theme-gradient-subtle', isLight ? `linear-gradient(135deg, ${glow}, rgba(0,0,0,0.02))` : `linear-gradient(135deg, ${glow}, rgba(255,255,255,0.02))`);
    }

    let lastPcCurSec = -1;
    let lastPcDurSec = -1;
    let lastPcSabiRem = null;
    function setPcProgressVisual(ratio) {
        const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
        const tx = `scaleX(${clamped})`;
        if (dom.progressBarFill) dom.progressBarFill.style.transform = tx;
        if (dom.miniProgressBar) dom.miniProgressBar.style.transform = tx;
    }

    /**
     * 멤버의 고유 버튼 컬러로 전체 UI 발광 및 테마 컬러 동적 변경
     */
    function applyMemberTheme(memberKey) {
        const theme = MEMBER_BUTTON_COLORS[memberKey] || MEMBER_BUTTON_COLORS.all;
        applyThemeColor(theme.color, theme.glow);
    }

    // ===================================================================
    // 2. 분위기 & 바이브 추천 프리셋 설정
    // ===================================================================
    const MOOD_PRESETS = {
        upbeat: {
            id: 'upbeat',
            title: '파워풀',
            iconSvg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h3l2.5-6.5 3.5 13 3.5-10 2.5 5 2-1.5h3"/></svg>',
            desc: '강렬한 비트와 폭발적인 락 & 고음 보컬 컬렉션',
            keywords: []
        },
        chill: {
            id: 'chill',
            title: '감성힐링',
            iconSvg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
            desc: '새벽 감성과 따뜻한 위로를 전하는 잔잔한 발라드',
            keywords: []
        },
        bright: {
            id: 'bright',
            title: '청량상쾌',
            iconSvg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>',
            desc: '맑고 투명한 청춘 에너지, 밝고 희망찬 멜로디',
            keywords: []
        },
        groovy: {
            id: 'groovy',
            title: '그루비',
            iconSvg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
            desc: '트렌디한 비트와 감각적인 리듬, R&B & 힙합 스타일',
            keywords: []
        },
        cute: {
            id: 'cute',
            title: '큐트',
            iconSvg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ec4899" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
            desc: '사랑스럽고 통통 튀는 요정들의 깜찍한 보이스',
            keywords: []
        }
    };

    let currentMoodSongs = [];
    let currentMoodPreset = null;
    let currentMoodKey = null;

    function getMoodCandidates(moodKey) {
        const preset = MOOD_PRESETS[moodKey];
        if (!preset) return [];
        const all = window.getAllSongs ? window.getAllSongs() : [];
        const result = [];

        all.forEach(song => {
            if (!song || (song.duration && song.duration > 0 && song.duration < 65)) return;
            const resolved = detectSongMood(song);
            if (resolved === moodKey) {
                result.push(song);
            }
        });
        return result;
    }

    function rollRandomMoodPlaylist(moodKey, count = 20) {
        let pool = getMoodCandidates(moodKey);
        if (!pool || pool.length === 0) {
            const all = window.getAllSongs ? window.getAllSongs() : [];
            pool = all.filter(s => !s.duration || s.duration >= 65);
        }
        if (pool.length === 0) return [];
        const shuffled = [...pool];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(shuffled[i % shuffled.length]);
        }
        return result;
    }

    function renderMoodTrackList() {
        if (!dom.moodModalTrackList) return;
        dom.moodModalTrackList.innerHTML = '';
        if (!currentMoodSongs || currentMoodSongs.length === 0) {
            dom.moodModalTrackList.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted);">추천할 수 있는 곡이 없습니다.</div>';
            return;
        }

        currentMoodSongs.forEach((song, idx) => {
            const row = document.createElement('div');
            row.className = 'mood-track-row';
            row.dataset.songId = song.id;
            const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
            const durStr = formatTime(song.duration);

            row.innerHTML = `
                <div class="mood-track-left">
                    <img class="mood-track-thumb" src="${thumbUrl}" alt="${escapeHtml(song.title)}" loading="lazy" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'40\\' height=\\'40\\' viewBox=\\'0 0 24 24\\' fill=\\'%236c5ce7\\'><rect width=\\'24\\' height=\\'24\\' fill=\\'%231e202e\\'/><polygon points=\\'10,8 16,12 10,16\\' fill=\\'%238b5cf6\\'/></svg>'">
                    <div class="mood-track-info">
                        <div class="mood-track-title">${escapeHtml(song.title)}</div>
                        <div class="mood-track-artist">${escapeHtml(song.artist)}</div>
                    </div>
                </div>
                <div class="mood-track-right">
                    <span style="font-size:0.8rem; color:var(--text-muted);">${durStr}</span>
                    <button class="btn-icon-action btn-mood-play-single" title="재생">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                    </button>
                </div>
            `;

            row.addEventListener('click', () => {
                player.setQueue(currentMoodSongs, idx, true);
                showToast(`'${song.title}' 재생을 시작합니다.`);
                closeMoodModal();
            });

            dom.moodModalTrackList.appendChild(row);
        });
    }

    function openMoodModal(moodKey) {
        const preset = MOOD_PRESETS[moodKey];
        if (!preset) return;
        currentMoodKey = moodKey;
        currentMoodPreset = preset;

        currentMoodSongs = rollRandomMoodPlaylist(moodKey, 20);

        if (dom.moodModalIcon) dom.moodModalIcon.innerHTML = preset.iconSvg || '';
        if (dom.moodModalTitle) dom.moodModalTitle.textContent = `${preset.title} (${currentMoodSongs.length}곡 추천)`;
        if (dom.moodModalSub) dom.moodModalSub.textContent = `${preset.desc} · 언제든 새로고침으로 새로운 조합을 만날 수 있습니다`;

        renderMoodTrackList();

        if (dom.modalMoodDetail) dom.modalMoodDetail.classList.add('open');
    }

    function closeMoodModal() {
        if (dom.modalMoodDetail) dom.modalMoodDetail.classList.remove('open');
    }

    function initMoodShelf() {
        document.querySelectorAll('.mood-chip-card').forEach(card => {
            card.addEventListener('click', () => {
                const mood = card.dataset.mood;
                openMoodModal(mood);
            });
        });

        if (dom.btnCloseMoodModal) {
            dom.btnCloseMoodModal.addEventListener('click', closeMoodModal);
        }
        if (dom.modalMoodDetail) {
            dom.modalMoodDetail.addEventListener('click', (e) => {
                if (e.target === dom.modalMoodDetail) closeMoodModal();
            });
        }
        if (dom.btnMoodRefresh) {
            dom.btnMoodRefresh.addEventListener('click', () => {
                if (!currentMoodKey) return;
                currentMoodSongs = rollRandomMoodPlaylist(currentMoodKey, 20);
                if (dom.moodModalTitle && currentMoodPreset) {
                    dom.moodModalTitle.textContent = `${currentMoodPreset.title} (${currentMoodSongs.length}곡 추천)`;
                }
                renderMoodTrackList();
                showToast(`새로운 '${currentMoodPreset ? currentMoodPreset.title : '분위기'}' 추천 곡 목록을 불러왔습니다.`);
            });
        }
        if (dom.btnMoodPlayAll) {
            dom.btnMoodPlayAll.addEventListener('click', () => {
                if (!currentMoodSongs || currentMoodSongs.length === 0) return;
                player.setQueue(currentMoodSongs, 0, true);
                showToast(`'${currentMoodPreset ? currentMoodPreset.title : '분위기'}' ${currentMoodSongs.length}곡을 재생합니다.`);
                closeMoodModal();
            });
        }
        if (dom.btnMoodSavePlaylist) {
            dom.btnMoodSavePlaylist.addEventListener('click', () => {
                if (!currentMoodSongs || currentMoodSongs.length === 0) return;
                const songIds = currentMoodSongs.map(s => s.id);
                openSelectPlaylistModal(songIds);
            });
        }
        let isLoadingMoreMood = false;
        function loadMoreMoodSongs() {
            if (isLoadingMoreMood || !currentMoodKey) return;
            isLoadingMoreMood = true;

            const moreSongs = rollRandomMoodPlaylist(currentMoodKey, 20);
            if (moreSongs.length === 0) {
                isLoadingMoreMood = false;
                return;
            }

            const startIndex = currentMoodSongs.length;
            currentMoodSongs = [...currentMoodSongs, ...moreSongs];

            if (dom.moodModalTitle && currentMoodPreset) {
                dom.moodModalTitle.textContent = `${currentMoodPreset.title} (${currentMoodSongs.length}곡 추천)`;
            }

            moreSongs.forEach((song, idx) => {
                const actualIndex = startIndex + idx;
                const row = document.createElement('div');
                row.className = 'mood-track-row';
                row.dataset.songId = song.id;
                const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
                const durStr = formatTime(song.duration);

                row.innerHTML = `
                    <div class="mood-track-left">
                        <img class="mood-track-thumb" src="${thumbUrl}" alt="${escapeHtml(song.title)}" loading="lazy" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'40\\' height=\\'40\\' viewBox=\\'0 0 24 24\\' fill=\\'%236c5ce7\\'><rect width=\\'24\\' height=\\'24\\' fill=\\'%231e202e\\'/><polygon points=\\'10,8 16,12 10,16\\' fill=\\'%238b5cf6\\'/></svg>'">
                        <div class="mood-track-info">
                            <div class="mood-track-title">${escapeHtml(song.title)}</div>
                            <div class="mood-track-artist">${escapeHtml(song.artist)}</div>
                        </div>
                    </div>
                    <div class="mood-track-right">
                        <span style="font-size:0.8rem; color:var(--text-muted);">${durStr}</span>
                        <button class="btn-icon-action btn-mood-play-single" title="재생">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                        </button>
                    </div>
                `;

                row.addEventListener('click', () => {
                    player.setQueue(currentMoodSongs, actualIndex, true);
                    showToast(`'${song.title}' 재생을 시작합니다.`);
                    closeMoodModal();
                });

                if (dom.moodModalTrackList) {
                    dom.moodModalTrackList.appendChild(row);
                }
            });

            setTimeout(() => { isLoadingMoreMood = false; }, 300);
        }

        if (dom.moodModalTrackList) {
            dom.moodModalTrackList.addEventListener('scroll', () => {
                const { scrollTop, scrollHeight, clientHeight } = dom.moodModalTrackList;
                if (scrollTop + clientHeight >= scrollHeight - 50) {
                    loadMoreMoodSongs();
                }
            });
        }
    }

    // ===================================================================
    // 3. 한국어 표준 제목 정규화 & 멤버 자동 감지 유틸리티
    // ===================================================================
    const _underlyingCleanAndKoreanizeTitle = (typeof window.cleanAndKoreanizeTitle === 'function') ? window.cleanAndKoreanizeTitle : null;

    function cleanAndKoreanizeTitle(title, rawTitle = '') {
        if (!title) return '';
        if (_underlyingCleanAndKoreanizeTitle) {
            return _underlyingCleanAndKoreanizeTitle(title, rawTitle || title);
        }
        if (/Where\s*Stars\s*Begin|별이\s*시작되는\s*곳/i.test(title) || /Where\s*Stars\s*Begin|별이\s*시작되는\s*곳/i.test(rawTitle)) return '별이 시작되는 곳';
        if (/타상연화|打上花火|쏘아올린\s*불꽃/i.test(title) || /타상연화|打上花火|쏘아올린\s*불꽃/i.test(rawTitle)) return '打上花火 (타상연화)';
        if (/혁명도중|革命道中/i.test(title) || /혁명도중|革命道中/i.test(rawTitle)) return '革命道中 (혁명도중)';
        if (/\bCH4NGE\b|^체인지$/i.test(title.trim()) || /\bCH4NGE\b/i.test(rawTitle)) return 'CH4NGE (체인지)';
        let t = title;
        t = t.replace(/\s*-\s*YouTube$/i, '');

        const nameReplacements = [
            [/\bAiri\s+Kanna\b/gi, '아이리 칸나'],
            [/\bKanna\s+Airi\b/gi, '아이리 칸나'],
            [/\bAyatsuno\s+Yuni\b/gi, '아야츠노 유니'],
            [/\bYuni\s+Ayatsuno\b/gi, '아야츠노 유니'],
            [/\bHoshimiya\s+Huya\b/gi, '호시미야 후야'],
            [/\bSakihane\s+Huya\b/gi, '사키하네 후야'],
            [/\bHuya\s+Sakihane\b/gi, '사키하네 후야'],
            [/\bShirayuki\s+Hina\b/gi, '시라유키 히나'],
            [/\bHina\s+Shirayuki\b/gi, '시라유키 히나'],
            [/\bNeneko\s+Mashiro\b/gi, '네네코 마시로'],
            [/\bMashiro\s+Neneko\b/gi, '네네코 마시로'],
            [/\bAkane\s+Lize\b/gi, '아카네 리제'],
            [/\bLize\s+Akane\b/gi, '아카네 리제'],
            [/\bArahashi\s+Tabi\b/gi, '아라하시 타비'],
            [/\bTabi\s+Arahashi\b/gi, '아라하시 타비'],
            [/\bTenko\s+Shibuki\b/gi, '텐코 시부키'],
            [/\bShibuki\s+Tenko\b/gi, '텐코 시부키'],
            [/\bAokumo\s+Rin\b/gi, '아오쿠모 린'],
            [/\bRin\s+Aokumo\b/gi, '아오쿠모 린'],
            [/\bHanako\s+Nana\b/gi, '하나코 나나'],
            [/\bNana\s+Hanako\b/gi, '하나코 나나'],
            [/\bYuzuha\s+Riko\b/gi, '유즈하 리코'],
            [/\bRiko\s+Yuzuha\b/gi, '유즈하 리코'],
            [/\bShizuki\s+Toa\b/gi, '시즈키 토아'],
            [/\bCogane\s+Rang\b/gi, '코가네 랑'],
            [/\bHanayo\s+Hiyori\b/gi, '하나요 히요리'],
            [/\bTokino\s+Mary\b/gi, '토키노 메리'],
            [/\bStellive\b/gi, '스텔라이브'],
            [/\bMystic\b/gi, '미스틱'],
            [/\bEverlys\b/gi, '에버리스'],
            [/\bUniverse\b/gi, '유니버스'],
            [/\bClich[eé]\b/gi, '클리셰'],
            [/\bAbyss\b/gi, '어비스']
        ];

        nameReplacements.forEach(([pattern, kor]) => {
            t = t.replace(pattern, kor);
        });

        t = t.replace(/【(?:MV|Music Video|COVER|Cover|커버|스텔라이브|오피셜|공식|4K)[^】]*】/gi, '');
        t = t.replace(/\[(?:MV|Music Video|COVER|Cover|커버|스텔라이브|4K)[^\]]*\]/gi, '');
        t = t.replace(/\s*[/ㅣ|]\s*(?:스텔라이브|어비스|클리셰|유니버스|미스틱|에버리스|아이리 칸나|아야츠노 유니|사키하네 후야|시라유키 히나|네네코 마시로|아카네 리제|아라하시 타비|텐코 시부키|아오쿠모 린|하나코 나나|유즈하 리코|시즈키 토아|코가네 랑|하나요 히요리|토키노 메리|cover|Cover|COVER|MV|Music Video|OFFICIAL MV)[\s\S]*$/i, '');
        t = t.replace(/^(?:스텔라이브|어비스|클리셰|유니버스|미스틱|에버리스)\s*(?:어비스|클리셰|유니버스)?\s*[/ㅣ|: -]\s*/i, '');
        t = t.replace(/^(?:아이리 칸나|아야츠노 유니|사키하네 후야|시라유키 히나|네네코 마시로|아카네 리제|아라하시 타비|텐코 시부키|아오쿠모 린|하나코 나나|유즈하 리코|시즈키 토아|코가네 랑|하나요 히요리|토키노 메리)(?:\s*(?:x|X|&|,)\s*(?:아이리 칸나|아야츠노 유니|사키하네 후야|시라유키 히나|네네코 마시로|아카네 리제|아라하시 타비|텐코 시부키|아오쿠모 린|하나코 나나|유즈하 리코|시즈키 토아|코가네 랑|하나요 히요리|토키노 메리))*\s*[/ㅣ|: -]\s*/i, '');
        t = t.replace(/^['"‘“「『]+|['"’”」』]+$/g, '');

        return t.trim();
    }

    function detectMembersFromText(text) {
        if (!text) return [];
        const t = text.toLowerCase();
        const detected = new Set();

        const rules = [
            { id: 'kanna', keywords: ['칸나', '아이리', 'airikanna', 'airi kanna', 'kanna', 'airi', 'カンナ', '藍莉'] },
            { id: 'yuni', keywords: ['유니', '아야츠노', 'ayatsunoyuni', 'ayatsuno yuni', 'yuni', 'ayatsuno', 'ユニ', '綾津野'] },
            { id: 'huya', keywords: ['후야', '사키하네', '호시미야', 'sakihanehuya', 'sakihane', 'hoshimiya', 'huya', 'フヤ', '星宮'] },
            { id: 'hina', keywords: ['히나', '시라유키', 'shirayukihina', 'shirayuki hina', 'hina', 'shirayuki', 'ヒナ', '白雪'] },
            { id: 'mashiro', keywords: ['마시로', '네네코', 'nenekomashiro', 'neneko_mashiro', 'neneko mashiro', 'mashiro', 'neneko', 'マシロ', '音猫'] },
            { id: 'lize', keywords: ['리제', '아카네', 'akanelize', 'akane lize', 'lize', 'akane', 'リゼ', '朱音'] },
            { id: 'tabi', keywords: ['타비', '아라하시', 'arahashitabi', 'arahashi tabi', 'tabi', 'arahashi', 'タビ', '荒橋'] },
            { id: 'shibuki', keywords: ['시부키', '텐코', 'tenkoshibuki', 'tenko shibuki', 'shibuki', 'tenko', 'シブキ', '天狐'] },
            { id: 'rin', keywords: ['린', '아오쿠모', 'aokumorin', 'aokumo rin', 'rin', 'aokumo', 'リン', '蒼雲'] },
            { id: 'nana', keywords: ['나나', '하나코', 'hanakonana', 'hanako_nana', 'hanako nana', 'nana', 'hanako', 'ナナ', '花子'] },
            { id: 'riko', keywords: ['리코', '유즈하', 'yuzuhariko', 'yuzuha riko', 'riko', 'yuzuha', 'リコ', '柚葉'] },
            { id: 'toa', keywords: ['토아', '시즈키', 'shizukitoa', 'shizuki toa', 'toa', 'shizuki', 'トア', '静樹'] },
            { id: 'rang', keywords: ['랑', '코가네', 'coganerang', 'cogane rang', 'koganerang', 'rang', 'cogane', 'kogane', 'ラン', '黄金'] },
            { id: 'hiyori', keywords: ['히요리', '하나요', 'hanayohiyori', 'hanayo hiyori', 'hiyori', 'hanayo', 'ヒヨリ', '花代', '花夜'] },
            { id: 'mary', keywords: ['메리', '토키노', 'tokinomary', 'tokino mary', 'mary', 'tokino', 'メリー', '時野'] }
        ];

        if (t.includes('스텔라이브') || t.includes('stellive') || t.includes('단체') || t.includes('stellive_official') || t.includes('@stellive')) {
            detected.add('group');
        }
        if (t.includes('미스틱') || t.includes('mystic')) {
            detected.add('kanna');
            detected.add('yuni');
        }
        if (t.includes('에버리스') || t.includes('everlys') || t.includes("everly's")) {
            detected.add('yuni');
            detected.add('huya');
        }
        if (t.includes('유니버스') || t.includes('universe')) {
            detected.add('hina');
            detected.add('mashiro');
            detected.add('lize');
            detected.add('tabi');
        }
        if (t.includes('클리셰') || t.includes('cliche') || t.includes('cliché')) {
            detected.add('shibuki');
            detected.add('rin');
            detected.add('nana');
            detected.add('riko');
        }
        if (t.includes('어비스') || t.includes('abyss')) {
            detected.add('toa');
            detected.add('rang');
            detected.add('hiyori');
            detected.add('mary');
        }

        rules.forEach(rule => {
            for (const kw of rule.keywords) {
                let matched = false;
                if (/^[a-z0-9_ ]+$/i.test(kw)) {
                    const re = new RegExp(`\\b${kw.trim()}\\b`, 'i');
                    matched = re.test(t);
                } else if (/^[가-힣]$/.test(kw)) {
                    const re = new RegExp(`(?<![가-힣])${kw}(?![가-힣])`);
                    matched = re.test(t);
                } else {
                    matched = t.includes(kw);
                }
                if (matched) {
                    detected.add(rule.id);
                    break;
                }
            }
        });

        return Array.from(detected);
    }

    window.cleanAndKoreanizeTitle = cleanAndKoreanizeTitle;
    window.detectMembersFromText = detectMembersFromText;

    // ===================================================================
    // 4. 트랙 필터링 및 목록 렌더링
    // ===================================================================
    function getFilteredSongs() {
        let songs = window.getAllSongs ? window.getAllSongs() : [];

        // 0. 쇼츠 및 해시태그 영상 원천 배제
        songs = songs.filter(s => {
            const title = s.title || '';
            if (title.includes('#')) return false;
            const tl = title.toLowerCase();
            if (tl.includes('shorts') || tl.includes('#shorts') || tl.includes('chal') || tl.includes('틱톡')) return false;
            if (s.duration && s.duration > 0 && s.duration < 65) return false;
            return true;
        });

        // 1. 뷰 모드별 필터
        if (state.activeView === 'favorites') {
            const favs = window.StorageManager.getFavorites();
            songs = songs.filter(s => favs.includes(s.id));
        } else if (state.activeView === 'playlist' && state.selectedPlaylistId) {
            const playlists = window.StorageManager.getPlaylists();
            const pl = playlists.find(p => p.id === state.selectedPlaylistId);
            if (pl) {
                songs = songs.filter(s => pl.songIds.includes(s.id));
            }
        }

        // 2. 아티스트/그룹 탭 + 기수·멤버 계층형 필터
        let groupTab = state.selectedGroupTab || 'all';
        if (groupTab !== 'all' && groupTab !== 'stellive' && groupTab !== 'unclassified') {
            const existsCustom = (state.customGroups || []).some(g => g.id === groupTab);
            if (!existsCustom) {
                groupTab = 'all';
                state.selectedGroupTab = 'all';
                state.selectedCustomSub = null;
            }
        }
        if (groupTab === 'stellive') {
            songs = songs.filter(s => isStelliveSong(s));
            if (state.selectedMajor && state.selectedMajor !== 'all') {
                if (state.selectedMajor === 'kangji') {
                    songs = songs.filter(s => isKangjiSong(s));
                } else if (state.selectedSub) {
                    const sub = state.selectedSub;
                    if (sub === 'mystic') {
                        songs = songs.filter(s => s.members && s.members.includes('kanna') && s.members.includes('yuni') && s.members.length <= 3);
                    } else if (sub === 'everlys') {
                        songs = songs.filter(s => s.members && s.members.includes('yuni') && s.members.includes('huya') && s.members.length <= 3);
                    } else if (sub === 'universe') {
                        songs = songs.filter(s => !isStelliveWholeGroupSong(s) && ((s.gen === 'g2' && (s.artist && (s.artist.includes('유니버스') || s.artist.includes('Universe')))) ||
                            (s.members && ['hina', 'mashiro', 'lize', 'tabi'].every(m => s.members.includes(m)))));
                    } else if (sub === 'cliche') {
                        songs = songs.filter(s => (s.gen === 'g3' && (s.artist && (s.artist.includes('클리셰') || s.artist.includes('Cliché') || s.artist.includes('Cliche')))) ||
                            (s.members && ['shibuki', 'rin', 'nana', 'riko'].every(m => s.members.includes(m))));
                    } else if (sub === 'abyss') {
                        songs = songs.filter(s => (s.gen === 'g4' && (s.artist && (s.artist.includes('어비스') || s.artist.includes('Abyss') || s.artist.includes('abyss')))) ||
                            (s.members && ['toa', 'rang', 'hiyori', 'mary'].every(m => s.members.includes(m))));
                    } else if (sub === 'full-group') {
                        songs = songs.filter(s => isStelliveWholeGroupSong(s));
                    } else if (sub === 'unit') {
                        songs = songs.filter(s => {
                            if (isStelliveWholeGroupSong(s)) return false;
                            const isMultiArtist = s.artist && (s.artist.includes('&') || s.artist.includes('x') || s.artist.includes('X') || s.artist.includes('feat') || s.artist.includes('Feat') || s.artist.includes('유니버스') || s.artist.includes('클리셰') || s.artist.includes('어비스'));
                            const isMultiMember = s.members && s.members.filter(m => m !== 'group').length >= 2;
                            return isMultiArtist || isMultiMember || s.gen === 'group';
                        });
                    } else {
                        songs = songs.filter(s => s.members && s.members.includes(sub));
                    }
                } else {
                    if (state.selectedMajor === 'group') {
                        songs = songs.filter(s => isStelliveWholeGroupSong(s) || s.gen === 'group' || (s.members && s.members.filter(m => m !== 'group').length >= 2) || (s.artist && (s.artist.includes('스텔라이브') || s.artist.includes('유니버스') || s.artist.includes('클리셰') || s.artist.includes('어비스') || s.artist.includes('&') || s.artist.includes('x') || s.artist.includes('X'))));
                    } else if (state.selectedMajor === 'g1') {
                        songs = songs.filter(s => (s.members && s.members.some(m => ['kanna', 'yuni', 'huya'].includes(m))) || s.gen === 'g1');
                    } else if (state.selectedMajor === 'g2') {
                        songs = songs.filter(s => (s.members && s.members.some(m => ['hina', 'mashiro', 'lize', 'tabi'].includes(m))) || s.gen === 'g2');
                    } else if (state.selectedMajor === 'g3') {
                        songs = songs.filter(s => (s.members && s.members.some(m => ['shibuki', 'rin', 'nana', 'riko'].includes(m))) || s.gen === 'g3');
                    } else if (state.selectedMajor === 'g4') {
                        songs = songs.filter(s => (s.members && s.members.some(m => ['toa', 'rang', 'hiyori', 'mary'].includes(m))) || s.gen === 'g4');
                    }
                }
            }
        } else if (groupTab === 'unclassified') {
            songs = songs.filter(s => {
                if (isStelliveSong(s)) return false;
                if (Array.isArray(state.customGroups) && state.customGroups.some(g => songMatchesCustomGroup(s, g, null))) {
                    return false;
                }
                return true;
            });
        } else if (groupTab !== 'all') {
            const customGroup = (state.customGroups || []).find(g => g.id === groupTab);
            if (customGroup) {
                songs = songs.filter(s => songMatchesCustomGroup(s, customGroup, state.selectedCustomSub));
            }
        }

        // 2.5 분위기 필터 (단일 선택)
        if (state.selectedMoods && state.selectedMoods.size > 0) {
            const targetMood = Array.from(state.selectedMoods)[0];
            songs = songs.filter(s => detectSongMood(s) === targetMood);
        }

        // 3. 타입 필터 (다중 토글 카테고리 지원)
        const typeSet = state.selectedTypes;
        if (typeSet && typeSet.size > 0) {
            songs = songs.filter(s => {
                for (const t of typeSet) {
                    if (t === 'featuring' && (s.type === 'featuring' || s.type === 'ost')) return true;
                    if (t === 'ost' && s.type === 'ost') return true;
                    if (s.type === t) return true;
                }
                return false;
            });
        } else if (state.currentFilterType && state.currentFilterType !== 'all' && state.currentFilterType !== 'custom') {
            if (state.currentFilterType === 'featuring') {
                songs = songs.filter(s => s.type === 'featuring' || s.type === 'ost');
            } else if (state.currentFilterType === 'ost') {
                songs = songs.filter(s => s.type === 'ost');
            } else if (state.currentFilterType === 'live') {
                songs = songs.filter(s => s.type === 'live');
            } else {
                songs = songs.filter(s => s.type === state.currentFilterType);
            }
        }

        // 4. 검색어 필터 (사전 계산된 _searchText / _searchHay 캐시 활용으로 O(N) 고속 매칭)
        if (state.searchQuery) {
            const q = state.searchQuery.toLowerCase();
            songs = songs.filter(s => {
                if (s._searchText) return s._searchText.includes(q);
                if (s._searchHay === undefined) {
                    s._searchHay = `${s.title || ''} ${s.artist || ''} ${s.originalArtist || ''} ${s.streamTitle || ''}`.toLowerCase();
                }
                return s._searchHay.includes(q);
            });
        }

        // 5. 정렬 (최신순 / 오래된순 / 곡명순 - 사전 계산된 _time 활용)
        const sortOrder = state.sortOrder || 'latest';
        if (sortOrder === 'latest') {
            songs.sort((a, b) => {
                const timeA = a._time !== undefined ? a._time : (a.addedAt || a._catalogIndex || 0);
                const timeB = b._time !== undefined ? b._time : (b.addedAt || b._catalogIndex || 0);
                if (timeA !== timeB) return timeB - timeA;
                return (a._catalogIndex || 0) - (b._catalogIndex || 0);
            });
        } else if (sortOrder === 'oldest') {
            songs.sort((a, b) => {
                const timeA = a._time !== undefined ? a._time : (a.addedAt || a._catalogIndex || 0);
                const timeB = b._time !== undefined ? b._time : (b.addedAt || b._catalogIndex || 0);
                if (timeA !== timeB) return timeA - timeB;
                return (a._catalogIndex || 0) - (b._catalogIndex || 0);
            });
        } else if (sortOrder === 'title') {
            songs.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ko'));
        }

        return songs;
    }

    // ===================================================================
    // 다중 선택 상태 및 플로팅 액션 바 제어
    // ===================================================================
    const selectedSongIds = new Set();
    let isMultiSelectMode = false;

    function toggleMultiSelectMode() {
        isMultiSelectMode = !isMultiSelectMode;
        const btn = document.getElementById('btn-toggle-multiselect');
        if (btn) btn.classList.toggle('active', isMultiSelectMode);
        document.body.classList.toggle('multiselect-active', isMultiSelectMode);

        if (isMultiSelectMode) {
            updateMultiSelectUI();
        } else {
            clearSongSelection();
        }
    }

    function toggleSongSelection(songId, isSelected) {
        if (isSelected) {
            selectedSongIds.add(songId);
        } else {
            selectedSongIds.delete(songId);
        }
        updateMultiSelectUI();
    }

    function clearSongSelection() {
        selectedSongIds.clear();
        isMultiSelectMode = false;
        updateMultiSelectUI();
        document.querySelectorAll('.track-select-chk').forEach(chk => { chk.checked = false; });
        document.querySelectorAll('.track-row.selected').forEach(row => { row.classList.remove('selected'); });
    }

    function updateMultiSelectUI() {
        const count = selectedSongIds.size;
        const bar = document.getElementById('multiselect-action-bar');
        const badge = document.getElementById('multiselect-count-badge');
        const btn = document.getElementById('btn-toggle-multiselect');

        if (isMultiSelectMode || count > 0) {
            if (bar) bar.style.display = 'flex';
            if (badge) badge.textContent = `${count}곡 선택됨`;
            document.body.classList.add('multiselect-active');
            if (btn) btn.classList.add('active');
        } else {
            if (bar) bar.style.display = 'none';
            document.body.classList.remove('multiselect-active');
            if (btn) btn.classList.remove('active');
        }
    }

    // ===================================================================
    // 뮤직 스테이션 (YouTube Music 스타일 유사곡 기반 무한 추천 & 아티스트 다양성 교차 큐 생성)
    // ===================================================================
    const STATION_MOOD_KEYWORDS = {
        upbeat: [
            'hit on shot', 'king', '에고 록', 'ego rock', 'star walkin', 'w●rk', 'apt', '아이덴티티',
            '역몽', 'joker', '숙명', '언노운 마더구스', 'phony', '히비카세', 'hibikase', '왕가는 이상해',
            'god-ish', '신인류', '불꽃', 'flame', 'kick back', '괴수', 'rock', 'metal', 'power', 'fire',
            'unravel', 'vampire', '우타카타', '괴도', '골리앗', '천본앵', '노심융해', '고스트 룰',
            'ghost rule', '히바나', 'hibana', '판도라', '충동', '질주', '개화', '치사', '괴물', '통증', 'super power'
        ],
        chill: [
            '점묘', '잿빛', '여로', '별자리', '히로인', '그저 네게 맑아라', 'dear my fairy',
            '마음악보', '8.32', 'leo', 'constel', '사요나라', '산호초', 'melt', '야화', '소녀a',
            '호시아이', '마음 예보', '편지', '새벽', '달빛', '눈물', '기억', 'acoustic', 'ballad',
            'snow', '위로', '겨울', '가을', '추억', '어쿠스틱', '잔잔', '위안', '포근', '소나기',
            '너에게 닿기를', '바람기억', '눈의 꽃', '취중진담', '달밤', '그리움', '회상', 'quiet', 'calm',
            'dream signal', '푸른 밤', 'planetarium', '첫눈', '너를 보내고', '마음', '밤하늘', '달의 노래'
        ],
        bright: [
            'milky way', 'stars align', 'our tales', '유성우', 'summertime', '보석과 어린 용',
            '네가 아니면 안 될 것 같아', '꿈의 신호', '봄꿈', 'step back', '달빛천사', '너의 이름은',
            'summer', '청춘', '바다', '하늘', '바람', '햇살', 'smile', '희망', 'rainbow', 'lulala',
            'colorful', 'strokes', 'cliché', '기적', 'fly', '날개', 'sparkle', 'spring', '설렘',
            '청량', 'twinkle', 'starlight', '하늘바라기', '비행기', '여행', 'blue bird', '스마일', '피크닉'
        ],
        groovy: [
            'golden', 'apt', 'beyond the way', 'joker', 'w●rk', '야화', 'jane doe', 'lonely universe',
            'getcha', 'trash', '분리수거단', '도쿄 플래시', 'groove', 'r&b', 'funk', 'hip hop', 'hiphop',
            'dance', 'trap', 'bounce', 'city pop', 'club', 'trendy', 'plastic love', 'stay with me',
            'telecaster b-boy', '오버도즈', 'overdose', '루머', 'rumor', '댄스', 'beat'
        ],
        cute: [
            '팝핀 캔디', 'onegai darling', '오네가이 달링', 'chewing luv', '악마가 아닌걸', '네, 기꺼이',
            '해피 신디사이저', '텔레파시', '당신의 연인이 되고 싶어', '쿵쿵', 'booo', 'choco', '초코',
            'cute', 'candy', 'sweet', '귀여운', '요정', '하트', 'magic', 'lulala', '애교', '달콤',
            'chu', '츄', '냥', '고양이', '토끼', 'strawberry', '딸기', '핑크', 'sugar', 'marshmallow',
            '마시멜로', '애교송', '큐티', '귀여워', '소악마', '마법소녀', '두근두근', '달링', '아이돌', '러빗'
        ]
    };

    const VOCAL_AFFINITIES = {
        kanna: ['lize', 'tabi', 'rin', 'toa'],
        lize: ['kanna', 'hina', 'rin', 'tabi', 'shibuki'],
        hina: ['lize', 'shibuki', 'rin', 'hiyori', 'huya', 'kanna'],
        tabi: ['kanna', 'lize', 'toa', 'shibuki', 'rang'],
        mashiro: ['yuni', 'nana', 'mary', 'riko'],
        yuni: ['mashiro', 'nana', 'mary', 'huya', 'riko'],
        huya: ['yuni', 'hina', 'hiyori', 'kanna'],
        shibuki: ['hina', 'rin', 'rang', 'lize', 'toa'],
        rin: ['kanna', 'lize', 'hina', 'shibuki', 'toa'],
        nana: ['yuni', 'mashiro', 'mary', 'riko'],
        riko: ['nana', 'mashiro', 'mary', 'yuni'],
        toa: ['kanna', 'tabi', 'rin', 'shibuki'],
        rang: ['shibuki', 'tabi', 'kanna', 'toa'],
        hiyori: ['hina', 'huya', 'lize', 'rin'],
        mary: ['yuni', 'mashiro', 'nana', 'riko']
    };

    function detectSongMood(song) {
        if (!song) return null;
        if (typeof window.classifySongMood === 'function') {
            return window.classifySongMood(song);
        }
        return (song.mood && song.mood !== 'none') ? song.mood : 'bright';
    }

    function buildMusicStationQueue(seedSong, catalog) {
        if (!seedSong) return [];
        const all = (catalog && catalog.length > 0) ? catalog : (window.getAllSongs ? window.getAllSongs() : (window.DEFAULT_SONGS || []));
        if (!all || all.length === 0) return [seedSong];

        // 쇼츠(#shorts) 및 너무 짧은 챌린지 클립 제외
        const validCandidates = all.filter(s => {
            if (!s || !s.id || s.id === seedSong.id) return false;
            const title = s.title || '';
            if (title.includes('#')) return false;
            const tl = title.toLowerCase();
            if (tl.includes('shorts') || tl.includes('#shorts') || tl.includes('chal') || tl.includes('틱톡')) return false;
            if (s.duration && s.duration > 0 && s.duration < 65) return false;
            return true;
        });

        const seedMembers = Array.isArray(seedSong.members) ? seedSong.members : [];
        const seedPrimary = (seedMembers.length > 0) ? seedMembers[0] : (seedSong.artist || 'unknown');
        const seedArtist = (seedSong.artist || '').trim().toLowerCase();
        const seedOrigArtist = (seedSong.originalArtist || '').trim().toLowerCase();
        const seedType = seedSong.type || '';
        const seedGen = seedSong.gen || '';
        const seedMood = detectSongMood(seedSong);

        const scored = validCandidates.map(s => {
            let score = 0;
            const sMembers = Array.isArray(s.members) ? s.members : [];
            const sPrimary = (sMembers.length > 0) ? sMembers[0] : (s.artist || 'unknown');
            const sArtist = (s.artist || '').trim().toLowerCase();
            const sOrigArtist = (s.originalArtist || '').trim().toLowerCase();
            const sType = s.type || '';
            const sGen = s.gen || '';
            const sMood = detectSongMood(s);

            // 1. 참여 멤버 매칭: 동일 가수의 큐 독점을 방지하기 위해 24점(적정선)으로 조정
            if (seedMembers.length > 0 && sMembers.length > 0) {
                const commonMembers = sMembers.filter(m => seedMembers.includes(m));
                if (commonMembers.length === seedMembers.length && commonMembers.length === sMembers.length) {
                    score += 24; // 동일 멤버/솔로 곡
                } else if (commonMembers.length > 0) {
                    score += 18 * commonMembers.length; // 듀엣/유닛 참여 멤버 교집합
                }
            } else if (seedArtist && sArtist && (seedArtist === sArtist || sArtist.includes(seedArtist) || seedArtist.includes(sArtist))) {
                score += 18;
            }

            // 2. 분위기 / 음악 스타일 일치도 (핵심 가중치: 다른 가수의 비슷한 느낌 곡 적극 발굴)
            if (seedMood && sMood && seedMood === sMood) {
                score += 35;
            }

            // 3. 원곡자 일치 (예: 같은 보컬로이드/J-POP 작곡가 커버)
            if (seedOrigArtist && sOrigArtist && seedOrigArtist !== '스텔라이브' && seedOrigArtist === sOrigArtist) {
                score += 30;
            }

            // 4. 보컬 음색 & 스타일 친화도 (서로 잘 어울리는 다른 가수의 목소리 매칭)
            if (seedPrimary && sPrimary && seedPrimary !== sPrimary) {
                const affinities = VOCAL_AFFINITIES[seedPrimary] || [];
                if (affinities.includes(sPrimary)) {
                    score += 16;
                }
            }

            // 5. 곡 형태 (오리지널 / 커버 / OST)
            if (seedType && sType === seedType) {
                score += 14;
            }

            // 6. 기수/소속 유닛 일치도 (1기/2기/3기/단체)
            if (seedGen && sGen === seedGen) {
                score += 12;
            }

            // 7. 자연스러운 셔플 지터 (항상 신선하고 다채로운 믹스)
            score += Math.random() * 6;

            return { song: s, score, primary: sPrimary };
        });

        // 1차 유사도 정렬
        scored.sort((a, b) => b.score - a.score);

        // 2차 지능형 인터리빙 (Artist Cooldown Window = 2: 동일 가수의 연속 재생 방지 및 교차 배치)
        const queue = [seedSong];
        const recentPrimaries = [seedPrimary];
        const pool = [...scored];
        const COOLDOWN_WINDOW = 2;

        while (pool.length > 0) {
            // 최근 2곡 동안 등장하지 않은 다른 가수의 최고 유사도 곡 탐색
            let foundIdx = -1;
            const recentSlice = recentPrimaries.slice(-COOLDOWN_WINDOW);
            for (let i = 0; i < pool.length; i++) {
                if (!recentSlice.includes(pool[i].primary)) {
                    foundIdx = i;
                    break;
                }
            }

            // 후보가 없으면 직전 1곡만 다른 곡 탐색
            if (foundIdx === -1) {
                const last = recentPrimaries[recentPrimaries.length - 1];
                for (let i = 0; i < pool.length; i++) {
                    if (pool[i].primary !== last) {
                        foundIdx = i;
                        break;
                    }
                }
            }

            // 그래도 없으면 가장 앞선 곡 선택
            if (foundIdx === -1) {
                foundIdx = 0;
            }

            const chosen = pool.splice(foundIdx, 1)[0];
            queue.push(chosen.song);
            recentPrimaries.push(chosen.primary);
        }

        return queue;
    }

    function startMusicStation(seedSong) {
        if (!seedSong) return;
        if (player.isShuffle) {
            player.toggleShuffle();
        }
        const catalog = window.getAllSongs ? window.getAllSongs() : (window.DEFAULT_SONGS || []);
        const stationQueue = buildMusicStationQueue(seedSong, catalog);
        player.setQueue(stationQueue, 0, true);
        if (seedSong.members && seedSong.members[0]) {
            applyMemberTheme(seedSong.members[0]);
        }

        // 대기열 자동 표시 (전체화면 열려있으면 대기열 탭으로, 아니면 대기열 서랍 오픈)
        if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open')) {
            if (typeof switchFullPlayerTab === 'function') switchFullPlayerTab('queue');
        } else {
            openQueueDrawer();
        }
    }
    window.startMusicStation = startMusicStation;
    window.buildMusicStationQueue = buildMusicStationQueue;

    const PC_TRACK_PAGE_SIZE = 50;
    let pcHomeRenderedCount = 0;
    let pcHomeRenderToken = 0;
    let pcHomeSentinelObserver = null;
    let pcHomeScrollCheckBound = false;

    function buildPcTrackRowHtml(song, index, customSabis) {
        const isPlayingThis = player.currentSong?.id === song.id && player.isPlaying;
        const isCurrent = player.currentSong?.id === song.id;
        const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        const durationStr = formatTime(song.duration);

        const isCustomSabi = !!customSabis[song.id];
        const effectiveSabi = customSabis[song.id] || song.sabi;
        const sabiStr = effectiveSabi ? `${formatTime(effectiveSabi.start)} ~ ${formatTime(effectiveSabi.end)}` : '전체';

        let badgeClass = 'badge-cover';
        let badgeText = 'COVER';
        if (song.type === 'original') {
            badgeClass = 'badge-original';
            badgeText = 'ORIGINAL';
        } else if (song.type === 'ost') {
            badgeClass = 'badge-ost';
            badgeText = 'OST';
        } else if (song.type === 'featuring') {
            badgeClass = 'badge-featuring';
            badgeText = 'FEAT';
        } else if (song.type === 'live') {
            badgeClass = 'badge-live';
            badgeText = '3D LIVE';
        } else if (song.type === 'stream') {
            badgeClass = 'badge-stream';
            badgeText = 'LIVE';
        }

        const isSelected = selectedSongIds.has(song.id);

        const safeSongId = escapeHtml(song.id);
        const safeTitle = escapeHtml(song.title);
        const safeArtist = escapeHtml(song.artist);
        return `
            <div class="track-row ${isCurrent ? 'active' : ''} ${isPlayingThis ? 'playing' : ''} ${isSelected ? 'selected' : ''}" data-song-id="${safeSongId}" data-index="${index}">
                <div class="track-col-index">
                    <input type="checkbox" class="track-select-chk" data-song-id="${safeSongId}" ${isSelected ? 'checked' : ''} onclick="event.stopPropagation();">
                    <span class="track-number">${String(index + 1).padStart(2, '0')}</span>
                    <div class="track-playing-equalizer">
                        <span class="eq-bar"></span>
                        <span class="eq-bar"></span>
                        <span class="eq-bar"></span>
                    </div>
                </div>
                <div class="track-col-info">
                    <div class="track-thumb-box">
                        <img class="track-thumb-img" src="${thumbUrl}" alt="${safeTitle}" width="46" height="46" loading="lazy" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'46\' height=\'46\' viewBox=\'0 0 24 24\' fill=\'%236c5ce7\'><rect width=\'24\' height=\'24\' fill=\'%231e202e\'/><polygon points=\'10,8 16,12 10,16\' fill=\'%238b5cf6\'/></svg>'">
                        <div class="track-thumb-play-overlay">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                        </div>
                    </div>
                    <div class="track-title-meta">
                        <span class="track-title-text">${safeTitle}</span>
                        <span class="track-artist-text">${safeArtist}</span>
                    </div>
                </div>
                <div>
                    ${song.isAutoAdded ? '<span class="badge-tag badge-new" style="margin-right: 4px;">NEW</span>' : ''}
                    <span class="badge-tag ${badgeClass}">
                        ${badgeText}
                    </span>
                </div>
                <div class="track-col-sabi" data-id="${safeSongId}" style="cursor: pointer;" title="클릭하여 사비(후렴구) 구간 편집">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
                    </svg>
                    <span>${sabiStr}</span>
                    ${isCustomSabi ? '<span class="track-sabi-custom-tag">MY</span>' : ''}
                </div>
                <div class="track-col-duration">${durationStr}</div>
                <div class="track-col-actions">
                    <button type="button" class="btn-track-more" data-id="${song.id}" title="곡 메뉴 열기 (우클릭 가능)" aria-label="곡 메뉴">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }

    function updatePcTrackSentinelUI() {
        const sentinel = document.getElementById('pc-tracks-sentinel');
        if (!sentinel) return;
        const total = currentRenderedSongs.length;
        if (pcHomeRenderedCount >= total) {
            sentinel.remove();
            return;
        }
        sentinel.innerHTML = `
            <span>${pcHomeRenderedCount} / ${total}곡 표시 중 · 스크롤 시 ${PC_TRACK_PAGE_SIZE}곡씩 자동 추가</span>
            <button type="button" class="tracks-load-more-btn" id="pc-btn-load-more-tracks">50곡 더 보기</button>
        `;
        const moreBtn = document.getElementById('pc-btn-load-more-tracks');
        if (moreBtn) {
            moreBtn.addEventListener('click', () => appendNextPcTrackPage());
        }
    }

    function appendNextPcTrackPage() {
        if (!dom.tracksListContainer || pcHomeRenderedCount >= currentRenderedSongs.length) return;
        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
        const nextEnd = Math.min(pcHomeRenderedCount + PC_TRACK_PAGE_SIZE, currentRenderedSongs.length);
        let chunkHtml = '';
        for (let i = pcHomeRenderedCount; i < nextEnd; i++) {
            chunkHtml += buildPcTrackRowHtml(currentRenderedSongs[i], i, customSabis);
        }
        const sentinel = document.getElementById('pc-tracks-sentinel');
        if (sentinel) {
            sentinel.insertAdjacentHTML('beforebegin', chunkHtml);
        } else {
            dom.tracksListContainer.insertAdjacentHTML('beforeend', chunkHtml);
        }
        pcHomeRenderedCount = nextEnd;
        updatePcTrackSentinelUI();
        if (window.syncHomeTopScrollbar) {
            setTimeout(window.syncHomeTopScrollbar, 20);
        }
    }

    function setupPcTrackPaginationObserver() {
        if (pcHomeSentinelObserver) {
            pcHomeSentinelObserver.disconnect();
            pcHomeSentinelObserver = null;
        }
        const sentinel = document.getElementById('pc-tracks-sentinel');
        if (!sentinel || pcHomeRenderedCount >= currentRenderedSongs.length) return;

        if ('IntersectionObserver' in window) {
            pcHomeSentinelObserver = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    appendNextPcTrackPage();
                }
            }, { rootMargin: '480px 0px' });
            pcHomeSentinelObserver.observe(sentinel);
        } else if (!pcHomeScrollCheckBound) {
            pcHomeScrollCheckBound = true;
            let pcScrollRafPending = false;
            const checkNearBottom = () => {
                if (pcScrollRafPending) return;
                pcScrollRafPending = true;
                requestAnimationFrame(() => {
                    pcScrollRafPending = false;
                    if (state.activeView !== 'home' || pcHomeRenderedCount >= currentRenderedSongs.length) return;
                    const s = document.getElementById('pc-tracks-sentinel');
                    if (!s) return;
                    const rect = s.getBoundingClientRect();
                    if (rect.top <= window.innerHeight + 480) {
                        appendNextPcTrackPage();
                    }
                });
            };
            window.addEventListener('scroll', checkNearBottom, { passive: true });
            const contentViews = document.querySelector('.content-views');
            if (contentViews) contentViews.addEventListener('scroll', checkNearBottom, { passive: true });
        }
    }

    function refreshTrackList() {
        const songs = getFilteredSongs();
        if (dom.trackCountText) {
            dom.trackCountText.textContent = `총 ${songs.length}곡`;
        }
        if (typeof updatePcFilterSummaryAndCount === 'function') {
            updatePcFilterSummaryAndCount(songs.length);
        }

        if (pcHomeSentinelObserver) {
            pcHomeSentinelObserver.disconnect();
            pcHomeSentinelObserver = null;
        }
        pcHomeRenderToken++;

        if (songs.length === 0) {
            currentRenderedSongs = [];
            pcHomeRenderedCount = 0;
            dom.tracksListContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/>
                        </svg>
                    </div>
                    <h3>해당 조건의 곡이 없습니다</h3>
                    <p>검색어나 분류 · 필터 조건을 변경하거나 좌측 하단에서 새 곡을 추가해보세요.</p>
                </div>
            `;
            return;
        }

        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};

        let html = `
            <div class="tracks-table-header">
                <div>#</div>
                <div>곡 정보</div>
                <div>유형</div>
                <div class="track-col-sabi">사비(후렴구)</div>
                <div>재생시간</div>
                <div style="text-align: right;">메뉴</div>
            </div>
        `;

        const initialEnd = Math.min(PC_TRACK_PAGE_SIZE, songs.length);
        for (let i = 0; i < initialEnd; i++) {
            html += buildPcTrackRowHtml(songs[i], i, customSabis);
        }
        if (songs.length > initialEnd) {
            html += `<div class="tracks-load-sentinel" id="pc-tracks-sentinel"></div>`;
        }

        currentRenderedSongs = songs;
        pcHomeRenderedCount = initialEnd;
        dom.tracksListContainer.innerHTML = html;
        initTracksListDelegation();
        updatePcTrackSentinelUI();
        setupPcTrackPaginationObserver();

        if (window.syncHomeTopScrollbar) {
            setTimeout(window.syncHomeTopScrollbar, 20);
        }
    }

    let currentRenderedSongs = [];
    let isTracksListDelegationInitialized = false;

    function initTracksListDelegation() {
        if (isTracksListDelegationInitialized || !dom.tracksListContainer) return;
        isTracksListDelegationInitialized = true;

        dom.tracksListContainer.addEventListener('click', (e) => {
            const btnMore = e.target.closest('.btn-track-more');
            if (btnMore) {
                e.stopPropagation();
                const song = currentRenderedSongs.find(s => s.id === btnMore.dataset.id);
                if (song) {
                    const rect = btnMore.getBoundingClientRect();
                    openTrackContextMenu(song, rect.right - 236, rect.bottom + 6);
                }
                return;
            }

            const btnSabi = e.target.closest('.track-col-sabi, .btn-edit-sabi');
            if (btnSabi) {
                e.stopPropagation();
                const song = currentRenderedSongs.find(s => s.id === btnSabi.dataset.id);
                if (song) openSabiEditor(song);
                return;
            }

            if (e.target.closest('.track-select-chk') || (e.target.closest('.track-col-actions') && !e.target.closest('button'))) {
                return;
            }

            const row = e.target.closest('.track-row');
            if (row) {
                if (isMultiSelectMode) {
                    const songId = row.dataset.songId;
                    const chk = row.querySelector('.track-select-chk');
                    const newState = !selectedSongIds.has(songId);
                    if (chk) chk.checked = newState;
                    toggleSongSelection(songId, newState);
                    row.classList.toggle('selected', newState);
                    return;
                }
                const songId = row.dataset.songId;
                const clickedSong = currentRenderedSongs.find(s => s.id === songId);
                if (clickedSong) {
                    const isSearching = !!(state.searchQuery && state.searchQuery.trim().length > 0);
                    if (isSearching) {
                        startMusicStation(clickedSong);
                        return;
                    }
                    player.setQueue(currentRenderedSongs, parseInt(row.dataset.index, 10), true);
                    if (clickedSong.members && clickedSong.members[0]) {
                        applyMemberTheme(clickedSong.members[0]);
                    }
                }
            }
        });

        dom.tracksListContainer.addEventListener('change', (e) => {
            const chk = e.target.closest('.track-select-chk');
            if (chk) {
                const songId = chk.dataset.songId;
                toggleSongSelection(songId, chk.checked);
                const row = chk.closest('.track-row');
                if (row) row.classList.toggle('selected', chk.checked);
            }
        });
    }

    // ===================================================================
    // 3. 플레이어 UI 업데이트 및 이벤트 연동
    // ===================================================================
    function updatePlayerUIState() {
        const song = player.currentSong;
        if (!song) return;

        const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        dom.miniThumb.src = thumbUrl;
        dom.miniTitle.textContent = song.title;
        dom.miniArtist.textContent = song.artist;
        dom.totalDurationText.textContent = formatTime(song.duration);

        // 전체 플레이어
        dom.fullTrackTitle.textContent = song.title;
        dom.fullTrackArtist.textContent = `${song.artist} • ${song.originalArtist || '스텔라이브'}`;
        dom.fullAlbumImg.src = thumbUrl;

        // 사비 모드 마커 시크바 표시
        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
        const effectiveSabi = customSabis[song.id] || song.sabi;

        if (effectiveSabi && song.duration > 0) {
            const startPct = (effectiveSabi.start / song.duration) * 100;
            const widthPct = ((effectiveSabi.end - effectiveSabi.start) / song.duration) * 100;
            dom.progressSabiMarker.style.left = `${startPct}%`;
            dom.progressSabiMarker.style.width = `${widthPct}%`;
            dom.progressSabiMarker.style.display = 'block';
        } else {
            dom.progressSabiMarker.style.display = 'none';
        }

        // 대기열 UI 갱신
        renderQueue();

        // 버튼 상태 갱신
        updatePlayPauseButtons();
        updateSabiButtons();
        updateShuffleRepeatButtons();
    }

    function updatePlayPauseButtons() {
        if (player.isPlaying) {
            dom.miniPlayBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16"/>
                    <rect x="14" y="4" width="4" height="16"/>
                </svg>
            `;
        } else {
            dom.miniPlayBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="6 4 20 12 6 20 6 4"/>
                </svg>
            `;
        }
        dom.fullPlayerModal.classList.toggle('playing', player.isPlaying);
        refreshTrackListRowActive();
    }

    function updateSabiButtons() {
        const active = player.sabiMode;
        if (dom.miniSabiBtn) dom.miniSabiBtn.classList.toggle('active', active);
        if (dom.sabiQuickToggle) {
            dom.sabiQuickToggle.classList.toggle('active', active);
            dom.sabiQuickToggle.title = active ? '사비 메들리 모드 ON (클릭하여 해제)' : '사비(후렴구) 메들리 모드 ON/OFF';
        }
        if (dom.heroSabiBtn) dom.heroSabiBtn.classList.toggle('active', active);
        if (dom.fullSabiIndicator) dom.fullSabiIndicator.style.display = active ? 'flex' : 'none';
    }

    function updateShuffleRepeatButtons() {
        dom.miniShuffleBtn.classList.toggle('active', player.isShuffle);
        dom.miniRepeatBtn.classList.toggle('active', player.repeatMode !== 'off');

        if (player.repeatMode === 'one') {
            dom.miniRepeatBtn.title = '1곡 반복 모드 (단축키: R)';
            dom.miniRepeatBtn.innerHTML = `
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                    <text x="12" y="15" font-size="8" font-weight="bold" fill="currentColor" text-anchor="middle" stroke="none">1</text>
                </svg>
            `;
        } else {
            dom.miniRepeatBtn.title = player.repeatMode === 'all' ? '전체 반복 (단축키: R)' : '반복 끄기 (단축키: R)';
            dom.miniRepeatBtn.innerHTML = `
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                </svg>
            `;
        }
    }

    function refreshTrackListRowActive() {
        const curId = player.currentSong?.id;
        const currentActiveRows = document.querySelectorAll('.track-row.active, .track-row.playing');
        currentActiveRows.forEach(row => {
            if (row.dataset.songId !== curId) {
                row.classList.remove('active', 'playing');
            }
        });
        if (curId) {
            const targetRows = document.querySelectorAll(`.track-row[data-song-id="${curId}"]`);
            targetRows.forEach(row => {
                row.classList.add('active');
                row.classList.toggle('playing', !!player.isPlaying);
            });
        }
    }

    // ===================================================================
    // 현재 재생목록 (대기열 / Queue) 렌더링 및 조작
    // ===================================================================
    const PC_QUEUE_WINDOW_SIZE = 80;
    const PC_QUEUE_WINDOW_STEP = 60;
    let pcQueueFullDirty = false;
    let pcQueueDrawerDirty = false;
    let pcQueueMutationVersion = 0;
    const pcQueueRenderState = { full: null, drawer: null };

    function isPcFullQueueOpen() {
        return !!(dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open') && !dom.fullPlayerModal.classList.contains('hide-queue'));
    }

    function isPcDrawerQueueOpen() {
        return !!(dom.queueDrawer && dom.queueDrawer.classList.contains('open'));
    }

    function isPcQueueVisible() {
        return isPcFullQueueOpen() || isPcDrawerQueueOpen();
    }

    function initQueueContainerDelegation(container, isFullQueue) {
        if (!container || container.dataset.queueDelegated === '1') return;
        container.dataset.queueDelegated = '1';
        const key = isFullQueue ? 'full' : 'drawer';
        let autoScrollTimer = null;
        const stopAutoScroll = () => {
            if (autoScrollTimer) {
                clearInterval(autoScrollTimer);
                autoScrollTimer = null;
            }
        };

        container.addEventListener('click', (e) => {
            const loadPrevBtn = e.target.closest('.btn-queue-load-prev');
            if (loadPrevBtn) {
                e.stopPropagation();
                const st = pcQueueRenderState[key];
                if (st && st.start > 0) {
                    const nextStart = Math.max(0, st.start - PC_QUEUE_WINDOW_STEP);
                    renderQueueContainer(container, isFullQueue, player.queue || [], player.currentIndex, nextStart, st.end);
                }
                return;
            }
            const loadNextBtn = e.target.closest('.btn-queue-load-next');
            if (loadNextBtn) {
                e.stopPropagation();
                const st = pcQueueRenderState[key];
                const queue = player.queue || [];
                if (st && st.end < queue.length) {
                    const nextEnd = Math.min(queue.length, st.end + PC_QUEUE_WINDOW_STEP);
                    renderQueueContainer(container, isFullQueue, queue, player.currentIndex, st.start, nextEnd);
                }
                return;
            }
            const delBtn = e.target.closest('.btn-queue-del');
            if (delBtn) {
                e.stopPropagation();
                const idx = parseInt(delBtn.dataset.queueIndex || delBtn.dataset.index, 10);
                if (!isNaN(idx)) player.removeFromQueue(idx);
                return;
            }
            if (e.target.closest('.queue-select-chk') || e.target.closest('.queue-item-actions')) {
                e.stopPropagation();
                return;
            }
            const item = e.target.closest('.queue-item');
            if (!item) return;
            const idx = parseInt(item.dataset.queueIndex || item.dataset.index, 10);
            if (isNaN(idx)) return;
            if (isFullQueue && state.isQueueSelectMode) {
                e.stopPropagation();
                toggleQueueItemSelect(idx);
                return;
            }
            player.playQueueIndex(idx);
        });

        container.addEventListener('change', (e) => {
            const chk = e.target.closest('.queue-select-chk');
            if (!chk) return;
            e.stopPropagation();
            const idx = parseInt(chk.dataset.queueIndex || chk.dataset.index, 10);
            if (!isNaN(idx)) toggleQueueItemSelect(idx, chk.checked);
        });

        container.addEventListener('dragstart', (e) => {
            const handle = e.target.closest('.queue-handle');
            if (!handle) return;
            const item = handle.closest('.queue-item');
            if (!item) return;
            const fromIdx = parseInt(item.dataset.queueIndex || item.dataset.index, 10);
            if (isNaN(fromIdx)) return;
            item.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(fromIdx));
        });

        container.addEventListener('dragend', () => {
            stopAutoScroll();
            container.querySelectorAll('.queue-item.drag-over-top, .queue-item.drag-over-bottom, .queue-item.dragging').forEach(el => {
                el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
            });
        });

        container.addEventListener('dragover', (e) => {
            const item = e.target.closest('.queue-item');
            if (!item) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const rect = item.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (e.clientY < midY) {
                item.classList.add('drag-over-top');
                item.classList.remove('drag-over-bottom');
            } else {
                item.classList.add('drag-over-bottom');
                item.classList.remove('drag-over-top');
            }

            const cRect = container.getBoundingClientRect();
            const edgeThreshold = 60;
            if (e.clientY < cRect.top + edgeThreshold) {
                if (!autoScrollTimer) {
                    autoScrollTimer = setInterval(() => { container.scrollTop -= 12; }, 16);
                }
            } else if (e.clientY > cRect.bottom - edgeThreshold) {
                if (!autoScrollTimer) {
                    autoScrollTimer = setInterval(() => { container.scrollTop += 12; }, 16);
                }
            } else {
                stopAutoScroll();
            }
        });

        container.addEventListener('dragleave', (e) => {
            const item = e.target.closest('.queue-item');
            if (!item) return;
            if (!item.contains(e.relatedTarget)) {
                item.classList.remove('drag-over-top', 'drag-over-bottom');
            }
        });

        container.addEventListener('drop', (e) => {
            const item = e.target.closest('.queue-item');
            if (!item) return;
            e.preventDefault();
            stopAutoScroll();
            item.classList.remove('drag-over-top', 'drag-over-bottom');
            const toIdx = parseInt(item.dataset.queueIndex || item.dataset.index, 10);
            const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
            if (!isNaN(fromIdx) && !isNaN(toIdx) && fromIdx !== toIdx) {
                player.moveQueueItem(fromIdx, toIdx);
            }
        });
    }

    function patchQueueActiveRow(container, prevIdx, nextIdx) {
        if (!container) return false;
        const nextRow = container.querySelector(`.queue-item[data-queue-index="${nextIdx}"]`);
        if (nextIdx >= 0 && !nextRow) return false;

        if (prevIdx !== nextIdx) {
            container.querySelectorAll('.queue-item.active').forEach(el => el.classList.remove('active'));
            container.querySelectorAll('.queue-item-status-tag').forEach(el => el.remove());

            if (nextRow) {
                nextRow.classList.add('active');
                const titleRow = nextRow.querySelector('.queue-item-title-row');
                if (titleRow) {
                    titleRow.insertAdjacentHTML('beforeend', `<span class="queue-item-status-tag status-playing"><span class="eq-bar" style="height:8px;"></span><span>재생 중</span></span>`);
                }
            }
            const upNextRow = container.querySelector(`.queue-item[data-queue-index="${nextIdx + 1}"]`);
            if (upNextRow) {
                const upTitleRow = upNextRow.querySelector('.queue-item-title-row');
                if (upTitleRow) {
                    upTitleRow.insertAdjacentHTML('beforeend', `<span class="queue-item-status-tag status-next">다음 곡</span>`);
                }
            }
        }
        return true;
    }

    function buildQueueWindowHtml(queue, curIdx, isFullQueue, start, end) {
        let html = '';
        if (start > 0) {
            const morePrev = Math.min(PC_QUEUE_WINDOW_STEP, start);
            html += `<button type="button" class="tracks-load-more-btn btn-queue-load-prev" style="width:100%; margin:0 0 6px;">이전 ${morePrev}곡 더 보기 (${start}곡 생략)</button>`;
        }
        for (let idx = start; idx < end; idx++) {
            const song = queue[idx];
            if (!song) continue;
            const isCurrent = idx === curIdx;
            const isNext = idx === curIdx + 1;
            const isSelected = isFullQueue && state.selectedQueueIndices.has(idx);

            let tagHtml = '';
            if (isCurrent) {
                tagHtml = `<span class="queue-item-status-tag status-playing">
                    <span class="eq-bar" style="height:8px;"></span>
                    <span>재생 중</span>
                </span>`;
            } else if (isNext) {
                tagHtml = `<span class="queue-item-status-tag status-next">다음 곡</span>`;
            }

            const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;

            html += `
                <div class="queue-item ${isCurrent ? 'active' : ''} ${isSelected ? 'selected' : ''}" data-queue-index="${idx}" data-index="${idx}">
                    <div class="queue-item-left">
                        ${isFullQueue ? `<input type="checkbox" class="queue-select-chk" data-queue-index="${idx}" data-index="${idx}" ${isSelected ? 'checked' : ''}>` : ''}
                        <span class="queue-item-index">${idx + 1}</span>
                        <img class="queue-item-thumb" src="${thumbUrl}" alt="썸네일" loading="lazy">
                        <div class="queue-item-meta">
                            <div class="queue-item-title-row">
                                <span class="queue-item-title" title="${escapeHtml(song.title)}">${escapeHtml(song.title)}</span>
                                ${tagHtml}
                            </div>
                            <span class="queue-item-artist">${escapeHtml(song.artist)}</span>
                        </div>
                    </div>
                    <div class="queue-item-actions">
                        <button type="button" class="queue-btn-remove btn-queue-del" data-queue-index="${idx}" data-index="${idx}" title="대기열에서 제거">✕</button>
                        <div class="queue-handle" data-queue-index="${idx}" data-index="${idx}" draggable="true" title="핸들을 잡고 드래그하여 순서 변경">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
                            </svg>
                        </div>
                    </div>
                </div>
            `;
        }
        if (end < queue.length) {
            const remain = queue.length - end;
            const moreNext = Math.min(PC_QUEUE_WINDOW_STEP, remain);
            html += `<button type="button" class="tracks-load-more-btn btn-queue-load-next" style="width:100%; margin:6px 0 0;">다음 ${moreNext}곡 더 보기 (${remain}곡 남음)</button>`;
        }
        return html;
    }

    function renderQueueContainer(container, isFullQueue, queue, curIdx, forceStart = null, forceEnd = null) {
        if (!container) return;
        const key = isFullQueue ? 'full' : 'drawer';
        initQueueContainerDelegation(container, isFullQueue);

        if (queue.length === 0) {
            container.innerHTML = '<div class="empty-state" style="padding: 36px 12px;"><div class="empty-state-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></div><p>대기열이 비어있습니다.</p></div>';
            pcQueueRenderState[key] = { ver: pcQueueMutationVersion, len: 0, start: 0, end: 0, curIdx: -1, selectMode: state.isQueueSelectMode, selSize: state.selectedQueueIndices.size };
            return;
        }

        const prev = pcQueueRenderState[key];
        const selSize = isFullQueue ? state.selectedQueueIndices.size : 0;
        const selectMode = isFullQueue ? !!state.isQueueSelectMode : false;

        if (forceStart === null && forceEnd === null && prev &&
            prev.ver === pcQueueMutationVersion &&
            prev.len === queue.length &&
            prev.selectMode === selectMode &&
            prev.selSize === selSize &&
            curIdx >= prev.start && curIdx < prev.end &&
            container.querySelector('.queue-item')) {
            if (patchQueueActiveRow(container, prev.curIdx, curIdx)) {
                prev.curIdx = curIdx;
                return;
            }
        }

        const start = forceStart !== null ? Math.max(0, forceStart) : Math.max(0, (curIdx >= 0 ? curIdx : 0) - 25);
        const end = forceEnd !== null ? Math.min(queue.length, forceEnd) : Math.min(queue.length, start + PC_QUEUE_WINDOW_SIZE);
        container.innerHTML = buildQueueWindowHtml(queue, curIdx, isFullQueue, start, end);
        pcQueueRenderState[key] = { ver: pcQueueMutationVersion, len: queue.length, start, end, curIdx, selectMode, selSize };
    }

    function renderQueue(autoScroll = true) {
        const queue = player.queue || [];
        const curIdx = player.currentIndex;

        if (dom.fullQueueCount) dom.fullQueueCount.textContent = `총 ${queue.length}곡`;
        if (dom.drawerQueueCount) dom.drawerQueueCount.textContent = `${queue.length}곡`;
        if (dom.queueBadgeCount) dom.queueBadgeCount.textContent = `${queue.length}`;

        const fullOpen = isPcFullQueueOpen();
        const drawerOpen = isPcDrawerQueueOpen();

        if (!fullOpen) pcQueueFullDirty = true;
        if (!drawerOpen) pcQueueDrawerDirty = true;

        if (fullOpen && dom.fullQueueList) {
            pcQueueFullDirty = false;
            renderQueueContainer(dom.fullQueueList, true, queue, curIdx);
        }
        if (drawerOpen && dom.drawerQueueList) {
            pcQueueDrawerDirty = false;
            renderQueueContainer(dom.drawerQueueList, false, queue, curIdx);
        }

        if (autoScroll) {
            if (drawerOpen) {
                requestAnimationFrame(() => { scrollPcQueueToActiveTrack('drawer', true); });
            }
            if (fullOpen) {
                requestAnimationFrame(() => { scrollPcQueueToActiveTrack('full', true); });
            }
        }
    }

    function scrollPcQueueToActiveTrack(target = 'all', smooth = true) {
        const scrollContainer = (container) => {
            if (!container) return;
            const activeItem = container.querySelector('.queue-item.active');
            if (!activeItem) return;

            let targetTop = 0;
            const containerHeight = container.clientHeight || 450;
            const itemHeight = activeItem.clientHeight || 54;

            if (activeItem.offsetParent === container) {
                targetTop = activeItem.offsetTop - (containerHeight / 2) + (itemHeight / 2);
            } else {
                const containerRect = container.getBoundingClientRect();
                const itemRect = activeItem.getBoundingClientRect();
                if (containerRect.height > 0) {
                    const relativeTop = (itemRect.top - containerRect.top) + container.scrollTop;
                    targetTop = relativeTop - (containerHeight / 2) + (itemHeight / 2);
                } else {
                    targetTop = activeItem.offsetTop - (containerHeight / 2) + (itemHeight / 2);
                }
            }

            const finalTop = Math.max(0, targetTop);
            try {
                container.scrollTo({
                    top: finalTop,
                    behavior: smooth ? 'smooth' : 'auto'
                });
            } catch (e) {
                container.scrollTop = finalTop;
            }
        };

        if (target === 'all' || target === 'drawer') {
            if (dom.drawerQueueList) {
                scrollContainer(dom.drawerQueueList);
            }
        }
        if (target === 'all' || target === 'full') {
            if (dom.fullQueueList) {
                scrollContainer(dom.fullQueueList);
            }
        }
    }

    function toggleQueueItemSelect(idx, force) {
        if (typeof force === 'boolean') {
            if (force) state.selectedQueueIndices.add(idx);
            else state.selectedQueueIndices.delete(idx);
        } else {
            if (state.selectedQueueIndices.has(idx)) {
                state.selectedQueueIndices.delete(idx);
            } else {
                state.selectedQueueIndices.add(idx);
            }
        }
        updateQueueSelectCount();
        if (dom.fullQueueList) {
            const item = dom.fullQueueList.querySelector(`.queue-item[data-index="${idx}"]`);
            if (item) {
                const isSel = state.selectedQueueIndices.has(idx);
                item.classList.toggle('selected', isSel);
                const chk = item.querySelector('.queue-select-chk');
                if (chk) chk.checked = isSel;
            }
        }
    }

    function updateQueueSelectCount() {
        if (dom.fullQueueSelectCount) {
            dom.fullQueueSelectCount.textContent = `${state.selectedQueueIndices.size}곡 선택됨`;
        }
    }

    function toggleQueueSelectMode(force) {
        const nextMode = (typeof force === 'boolean') ? force : !state.isQueueSelectMode;
        state.isQueueSelectMode = nextMode;
        if (dom.fullQueuePanel) {
            dom.fullQueuePanel.classList.toggle('queue-select-active', nextMode);
        }
        if (dom.btnFullQueueSelectMode) {
            dom.btnFullQueueSelectMode.classList.toggle('active', nextMode);
        }
        if (dom.fullQueueSelectBar) {
            dom.fullQueueSelectBar.style.display = nextMode ? 'flex' : 'none';
        }
        if (!nextMode) {
            state.selectedQueueIndices.clear();
        }
        updateQueueSelectCount();
        updateQueueUI();
    }

    function openQueueDrawer() {
        if (dom.queueDrawer) dom.queueDrawer.classList.add('open');
        if (dom.queueDrawerBackdrop) dom.queueDrawerBackdrop.classList.add('open');
        if (dom.btnToggleQueueDrawer) dom.btnToggleQueueDrawer.classList.add('active');
        renderQueue(false);

        // 재생목록(대기열) 서랍 오픈 시 현재 재생 곡으로 자동 중앙 스크롤
        requestAnimationFrame(() => {
            scrollPcQueueToActiveTrack('drawer', false);
        });
        setTimeout(() => {
            scrollPcQueueToActiveTrack('drawer', true);
        }, 120);
        setTimeout(() => {
            scrollPcQueueToActiveTrack('drawer', true);
        }, 360);
    }

    function closeQueueDrawer() {
        if (dom.queueDrawer) dom.queueDrawer.classList.remove('open');
        if (dom.queueDrawerBackdrop) dom.queueDrawerBackdrop.classList.remove('open');
        if (dom.btnToggleQueueDrawer) dom.btnToggleQueueDrawer.classList.remove('active');
    }

    function toggleQueueDrawer() {
        if (dom.queueDrawer && dom.queueDrawer.classList.contains('open')) {
            closeQueueDrawer();
        } else {
            openQueueDrawer();
        }
    }

    // ===================================================================
    // 4. 이벤트 리스너 바인딩
    // ===================================================================
    function bindEvents() {
        // 플레이어 제어 버튼
        dom.miniPlayBtn.addEventListener('click', () => player.togglePlay());
        dom.miniPrevBtn.addEventListener('click', () => player.playPrev());
        dom.miniNextBtn.addEventListener('click', () => player.playNext());
        dom.miniShuffleBtn.addEventListener('click', () => player.toggleShuffle());
        dom.miniRepeatBtn.addEventListener('click', () => player.toggleRepeat());

        // 사비 메들리 모드 토글
        const toggleSabi = () => {
            player.toggleSabiMode();
            showToast(player.sabiMode
                ? '사비 메들리 ON: 곡들의 하이라이트만 연속 재생합니다.'
                : '사비 메들리가 해제되어 전곡 재생 모드로 전환되었습니다.'
            );
        };
        if (dom.miniSabiBtn) dom.miniSabiBtn.addEventListener('click', toggleSabi);
        if (dom.sabiQuickToggle) dom.sabiQuickToggle.addEventListener('click', toggleSabi);
        if (dom.heroSabiBtn) dom.heroSabiBtn.addEventListener('click', toggleSabi);

        // 실시간 사용자 맞춤 사비 지정 핀 버튼
        if (dom.miniSabiPinBtn) {
            dom.miniSabiPinBtn.addEventListener('click', () => {
                if (!player.currentSong) {
                    showToast('먼저 곡을 재생해주세요.');
                    return;
                }
                const newSabi = player.pinCurrentAsSabi();
                if (newSabi) {
                    dom.miniSabiPinBtn.classList.add('pinned');
                    setTimeout(() => dom.miniSabiPinBtn.classList.remove('pinned'), 1500);
                    showToast(`[${player.currentSong.title}] 사비 구간이 ${formatTime(newSabi.start)} ~ ${formatTime(newSabi.end)} 로 지정되었습니다.`);
                    updatePlayerUIState();
                    refreshTrackList();
                }
            });
        }

        // 멤버 라디오 무한 스트리밍 재생
        if (dom.btnMemberRadio) {
            dom.btnMemberRadio.addEventListener('click', () => {
                player.startRadio(state.currentFilterMember);
                const member = window.MEMBERS[state.currentFilterMember];
                const name = member?.name || '스텔라이브 전곡';
                showToast(`${name} 무한 라디오 믹스를 시작합니다.`);
            });
        }

        // 히어로 배너 전체 재생 버튼 (레거시 방어)
        if (dom.heroPlayAllBtn) {
            dom.heroPlayAllBtn.addEventListener('click', () => {
                const songs = getFilteredSongs();
                if (songs.length > 0) {
                    player.setQueue(songs, 0, true);
                    showToast(`총 ${songs.length}곡 재생을 시작합니다.`);
                }
            });
        }

        // 시크바 인터랙션 (클릭 및 드래그 탐색 지원)
        let isScrubbingProgress = false;
        const setupScrubbing = (container, isMini = false) => {
            if (!container) return;
            let isDragging = false;

            const updateSeekFromEvent = (e, commit = false) => {
                const rect = container.getBoundingClientRect();
                if (rect.width <= 0) return;
                const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const duration = player.getDuration();
                const seekTime = duration * pos;

                // UI 실시간 반응 (드래그 중 매끄러운 진행바 및 시간 표시)
                setPcProgressVisual(pos);
                if (!isMini && dom.currentTimeText) {
                    dom.currentTimeText.textContent = formatTime(seekTime);
                }

                if (commit) {
                    player.seekTo(seekTime);
                }
            };

            container.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                isDragging = true;
                isScrubbingProgress = true;
                try {
                    container.setPointerCapture(e.pointerId);
                } catch (_) {}
                updateSeekFromEvent(e, false);
            });

            container.addEventListener('pointermove', (e) => {
                if (!isDragging) return;
                updateSeekFromEvent(e, false);
            });

            const handlePointerUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                isScrubbingProgress = false;
                try {
                    container.releasePointerCapture(e.pointerId);
                } catch (_) {}
                updateSeekFromEvent(e, true);
            };

            container.addEventListener('pointerup', handlePointerUp);
            container.addEventListener('pointercancel', handlePointerUp);
        };

        setupScrubbing(dom.progressSliderContainer, false);
        setupScrubbing(dom.miniProgressTrack, true);

        // 볼륨 & 음소거
        dom.volumeSlider.value = player.volume;
        dom.volumeSlider.addEventListener('input', (e) => {
            player.setVolume(parseInt(e.target.value, 10));
        });

        const updateMuteIcon = () => {
            dom.muteBtn.innerHTML = player.isMuted
                ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 .5 6.07"/></svg>`
                : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
        };

        dom.muteBtn.addEventListener('click', () => {
            player.toggleMute();
            updateMuteIcon();
        });

        // 전체화면 플레이어 열기/닫기 (토글 지원 & 좌측 곡 정보 영역 버블링 방지)
        if (dom.miniPlayerLeft) {
            dom.miniPlayerLeft.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFullPlayer();
            });
        }
        if (dom.openFullPlayerBtn) {
            dom.openFullPlayerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFullPlayer();
            });
        }
        if (dom.btnCloseFull) {
            dom.btnCloseFull.addEventListener('click', (e) => {
                e.stopPropagation();
                closeFullPlayer();
            });
        }

        // 미니 플레이어 바 빈 공간 클릭 시 전체화면 플레이어 토글 (요구사항 8)
        if (dom.miniPlayerBar) {
            dom.miniPlayerBar.addEventListener('click', (e) => {
                if (e.target.closest('button, input, a, .progress-slider-container, .player-progress-row, .volume-control-wrapper, #mini-player-left')) {
                    return;
                }
                toggleFullPlayer();
            });
        }

        // 전체화면 플레이어 빈 공간 아래로 드래그 시 닫기 제스처
        if (dom.fullPlayerModal) {
            let touchStartY = 0;
            let isDragging = false;
            dom.fullPlayerModal.addEventListener('touchstart', (e) => {
                if (e.target.closest('button, input, select, textarea, a, .queue-handle, iframe, #youtube-player-embed')) return;
                touchStartY = e.touches[0].clientY;
                isDragging = false;
            }, { passive: true });

            dom.fullPlayerModal.addEventListener('touchmove', (e) => {
                const currentY = e.touches[0].clientY;
                if (currentY - touchStartY > 60) {
                    isDragging = true;
                }
            }, { passive: true });

            dom.fullPlayerModal.addEventListener('touchend', () => {
                if (isDragging) {
                    closeFullPlayer();
                    isDragging = false;
                }
            });

            let mouseStartY = 0;
            let isMouseDown = false;
            let canDragModal = false;

            dom.fullPlayerModal.addEventListener('mousedown', (e) => {
                if (e.target.closest('button, input, select, textarea, a, .queue-handle, iframe, #youtube-player-embed')) return;
                if (e.target.closest('.full-queue-list') && e.target.closest('.queue-item')) return;
                mouseStartY = e.clientY;
                isMouseDown = true;
                canDragModal = true;
            });

            window.addEventListener('mousemove', (e) => {
                if (!isMouseDown || !canDragModal) return;
                if (e.clientY - mouseStartY > 70) {
                    closeFullPlayer();
                    isMouseDown = false;
                    canDragModal = false;
                }
            });

            window.addEventListener('mouseup', () => {
                isMouseDown = false;
                canDragModal = false;
            });
        }

        function syncDockTransition() {
            let start = performance.now();
            function step() {
                updatePcDockPosition();
                if (performance.now() - start < 400 && dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open')) {
                    requestAnimationFrame(step);
                }
            }
            requestAnimationFrame(step);
        }

        // 대기열 버튼 (메인화면: 서랍 토글 / 재생창: 대기열 패널 온오프 토글)
        if (dom.btnToggleQueueDrawer) {
            dom.btnToggleQueueDrawer.addEventListener('click', () => {
                if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open')) {
                    dom.fullPlayerModal.classList.toggle('hide-queue');
                    updateFullPlayerQueueToggleBtn();
                    syncDockTransition();
                    if (!dom.fullPlayerModal.classList.contains('hide-queue')) {
                        requestAnimationFrame(() => scrollPcQueueToActiveTrack('full', false));
                        setTimeout(() => scrollPcQueueToActiveTrack('full', true), 120);
                        setTimeout(() => scrollPcQueueToActiveTrack('full', true), 360);
                    }
                } else {
                    toggleQueueDrawer();
                }
            });
        }
        if (dom.btnFullToggleQueue) {
            dom.btnFullToggleQueue.addEventListener('click', (e) => {
                e.stopPropagation();
                dom.fullPlayerModal.classList.toggle('hide-queue');
                updateFullPlayerQueueToggleBtn();
                syncDockTransition();
                if (!dom.fullPlayerModal.classList.contains('hide-queue')) {
                    if (pcQueueFullDirty) renderQueue(false);
                    requestAnimationFrame(() => scrollPcQueueToActiveTrack('full', false));
                    setTimeout(() => scrollPcQueueToActiveTrack('full', true), 120);
                    setTimeout(() => scrollPcQueueToActiveTrack('full', true), 360);
                }
            });
        }
        if (dom.btnCloseDrawer) {
            dom.btnCloseDrawer.addEventListener('click', () => closeQueueDrawer());
        }
        if (dom.queueDrawerBackdrop) {
            dom.queueDrawerBackdrop.addEventListener('click', () => closeQueueDrawer());
        }
        if (dom.btnClearQueue) {
            dom.btnClearQueue.addEventListener('click', () => {
                player.clearQueue();
                showToast('현재 재생 곡을 제외한 대기열이 비워졌습니다.');
            });
        }
        if (dom.btnDrawerClear) {
            dom.btnDrawerClear.addEventListener('click', () => {
                player.clearQueue();
                showToast('현재 재생 곡을 제외한 대기열이 비워졌습니다.');
            });
        }

        // 뮤직 스테이션 버튼 연동 (미니 플레이어, 풀 플레이어 대기열, 슬라이드 서랍장)
        if (dom.btnMiniStation) {
            dom.btnMiniStation.addEventListener('click', () => {
                const cur = player.currentSong;
                if (!cur) {
                    showToast('현재 재생 중인 곡이 없습니다.');
                    return;
                }
                startMusicStation(cur);
            });
        }
        if (dom.btnFullQueueStation) {
            dom.btnFullQueueStation.addEventListener('click', () => {
                const cur = player.currentSong;
                if (!cur) {
                    showToast('현재 재생 중인 곡이 없습니다.');
                    return;
                }
                startMusicStation(cur);
            });
        }
        if (dom.btnDrawerStation) {
            dom.btnDrawerStation.addEventListener('click', () => {
                const cur = player.currentSong;
                if (!cur) {
                    showToast('현재 재생 중인 곡이 없습니다.');
                    return;
                }
                startMusicStation(cur);
            });
        }

        // 비디오 모드 vs 앨범 아트 모드 전환
        dom.btnViewArt.addEventListener('click', () => switchFullPlayerView('art'));
        dom.btnViewVideo.addEventListener('click', () => switchFullPlayerView('video'));
        if (dom.btnVideoFullscreen) {
            dom.btnVideoFullscreen.addEventListener('click', (e) => {
                e.stopPropagation();
                const wrap = document.getElementById('pc-youtube-player-wrap');
                if (!wrap) return;
                const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                if (!isFs) {
                    if (wrap.requestFullscreen) {
                        wrap.requestFullscreen().catch(err => console.warn(err));
                    } else if (wrap.webkitRequestFullscreen) {
                        wrap.webkitRequestFullscreen();
                    }
                } else {
                    if (document.exitFullscreen) {
                        document.exitFullscreen().catch(err => console.warn(err));
                    } else if (document.webkitExitFullscreen) {
                        document.webkitExitFullscreen();
                    }
                }
            });
        }
        let dockRafPending = false;
        const throttledUpdatePcDockPosition = () => {
            if (dockRafPending) return;
            dockRafPending = true;
            requestAnimationFrame(() => {
                dockRafPending = false;
                updatePcDockPosition();
            });
        };
        window.addEventListener('resize', () => {
            if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open') && state.fullPlayerViewMode === 'video') {
                throttledUpdatePcDockPosition();
            } else {
                undockPcPlayer();
            }
        }, { passive: true });
        window.addEventListener('scroll', () => {
            if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open') && state.fullPlayerViewMode === 'video') {
                throttledUpdatePcDockPosition();
            }
        }, { passive: true });

        // 검색 (150ms 디바운스로 UI 렌더링 부하 최적화)
        let pcSearchDebounceTimer = null;
        dom.searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            dom.searchClearBtn.style.display = query ? 'block' : 'none';
            clearTimeout(pcSearchDebounceTimer);
            pcSearchDebounceTimer = setTimeout(() => {
                state.searchQuery = query;
                refreshTrackList();
            }, 150);
        });
        dom.searchClearBtn.addEventListener('click', () => {
            dom.searchInput.value = '';
            state.searchQuery = '';
            dom.searchClearBtn.style.display = 'none';
            refreshTrackList();
        });

        // 곡 유형 필터 (다중 카테고리 스위치 토글 방식)
        dom.typeFilterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                if (!state.selectedTypes) state.selectedTypes = new Set();

                if (type === 'all') {
                    // 전체 버튼 클릭: 모든 개별 필터 끄고 전체 모드로 리셋
                    state.selectedTypes.clear();
                    state.currentFilterType = 'all';
                    dom.typeFilterBtns.forEach(b => b.classList.toggle('active', b.dataset.type === 'all'));
                } else {
                    // 개별 카테고리 클릭: 스위치 온/오프
                    if (state.selectedTypes.has(type)) {
                        state.selectedTypes.delete(type);
                    } else {
                        state.selectedTypes.add(type);
                    }

                    if (state.selectedTypes.size === 0) {
                        // 모든 개별 필터가 꺼지면 기본값인 '전체'로 복귀
                        state.currentFilterType = 'all';
                        dom.typeFilterBtns.forEach(b => b.classList.toggle('active', b.dataset.type === 'all'));
                    } else {
                        state.currentFilterType = 'custom';
                        dom.typeFilterBtns.forEach(b => {
                            if (b.dataset.type === 'all') {
                                b.classList.remove('active');
                            } else {
                                b.classList.toggle('active', state.selectedTypes.has(b.dataset.type));
                            }
                        });
                    }
                }
                refreshTrackList();
            });
        });

        // 정렬 드롭다운 & 랜덤 셔플 재생
        if (dom.sortOrderSelect) {
            dom.sortOrderSelect.addEventListener('change', (e) => {
                state.sortOrder = e.target.value;
                refreshTrackList();
            });
        }

        if (dom.btnShufflePlay) {
            dom.btnShufflePlay.addEventListener('click', () => {
                const songs = getFilteredSongs();
                if (!songs || songs.length === 0) {
                    showToast('재생할 곡이 없습니다.');
                    return;
                }
                const shuffled = [...songs];
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                player.setQueue(shuffled, 0, true);
                showToast(`${shuffled.length}곡을 랜덤 재생합니다.`);
            });
        }

        // 사이드바 네비게이션
        if (dom.navHome) {
            dom.navHome.addEventListener('click', () => {
                if (state.activeView === 'home') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    switchNavView('home', dom.navHome);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        }
        if (dom.navMood) dom.navMood.addEventListener('click', () => switchNavView('mood', dom.navMood));
        if (dom.navPlaylists) dom.navPlaylists.addEventListener('click', () => switchNavView('playlists', dom.navPlaylists));
        if (dom.navSettings) dom.navSettings.addEventListener('click', () => switchNavView('settings', dom.navSettings));

        // 선택 모드 토글 버튼
        const btnToggleMulti = document.getElementById('btn-toggle-multiselect');
        if (btnToggleMulti) {
            btnToggleMulti.addEventListener('click', () => {
                toggleMultiSelectMode();
            });
        }

        // 다중 선택 하단 플로팅 바 버튼들
        const btnMultiPlay = document.getElementById('btn-multiselect-play');
        if (btnMultiPlay) {
            btnMultiPlay.addEventListener('click', () => {
                const allSongs = window.getAllSongs ? window.getAllSongs() : [];
                const toPlay = allSongs.filter(s => selectedSongIds.has(s.id));
                if (toPlay.length > 0) {
                    player.setQueue(toPlay, 0, true);
                    showToast(`${toPlay.length}곡 재생을 시작합니다.`);
                    clearSongSelection();
                }
            });
        }

        const btnMultiAddPl = document.getElementById('btn-multiselect-add-pl');
        if (btnMultiAddPl) {
            btnMultiAddPl.addEventListener('click', () => {
                if (selectedSongIds.size === 0) return;
                openSelectPlaylistModal(Array.from(selectedSongIds));
            });
        }

        const btnMultiCancel = document.getElementById('btn-multiselect-cancel');
        if (btnMultiCancel) {
            btnMultiCancel.addEventListener('click', () => {
                clearSongSelection();
            });
        }

        // 영상 모드 전체화면 상태 변화 동기화 (아이콘 및 툴팁)
        const handleFullscreenChange = () => {
            const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
            if (dom.btnVideoFullscreen) {
                dom.btnVideoFullscreen.classList.toggle('active', isFs);
                dom.btnVideoFullscreen.title = isFs ? '전체화면 종료' : '영상 전체화면 확대';
                dom.btnVideoFullscreen.innerHTML = isFs ? `
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>
                    </svg>
                ` : `
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                    </svg>
                `;
            }
            updatePcDockPosition();
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

        // 재생중 창 대기열 플레이리스트 저장 액션들 (요구사항 3)
        if (dom.btnFullQueueSaveAll) {
            dom.btnFullQueueSaveAll.addEventListener('click', () => {
                if (!player.queue || player.queue.length === 0) {
                    showToast('저장할 대기열 곡이 없습니다.');
                    return;
                }
                const allSongIds = player.queue.map(s => s.id);
                openSelectPlaylistModal(allSongIds);
            });
        }

        if (dom.btnFullQueueSelectMode) {
            dom.btnFullQueueSelectMode.addEventListener('click', () => {
                toggleQueueSelectMode();
            });
        }

        if (dom.btnFullQueueCancelSelect) {
            dom.btnFullQueueCancelSelect.addEventListener('click', () => {
                toggleQueueSelectMode(false);
            });
        }

        if (dom.btnFullQueueSaveSelected) {
            dom.btnFullQueueSaveSelected.addEventListener('click', () => {
                if (state.selectedQueueIndices.size === 0) {
                    showToast('선택된 곡이 없습니다.');
                    return;
                }
                const selectedSongIds = Array.from(state.selectedQueueIndices)
                    .map(i => player.queue[i] ? player.queue[i].id : null)
                    .filter(Boolean);
                if (selectedSongIds.length === 0) {
                    showToast('선택된 곡이 없습니다.');
                    return;
                }
                openSelectPlaylistModal(selectedSongIds);
                toggleQueueSelectMode(false);
            });
        }

        // 전체화면 플레이어 사비 편집 버튼
        const handleOpenSabiFromFull = (e) => {
            e.stopPropagation();
            if (player.currentSong) {
                openSabiEditor(player.currentSong);
            } else {
                showToast('현재 재생 중인 곡이 없습니다.');
            }
        };
        const btnFullSabiEdit = document.getElementById('btn-full-sabi-edit');
        if (btnFullSabiEdit) btnFullSabiEdit.addEventListener('click', handleOpenSabiFromFull);
        if (dom.btnFullSabiEditIcon) dom.btnFullSabiEditIcon.addEventListener('click', handleOpenSabiFromFull);

        // 신곡 추가 모달
        dom.btnAddSong.addEventListener('click', () => openAddSongModal());
        dom.btnCloseAddSong.addEventListener('click', () => closeAddSongModal());
        dom.btnCancelAddSong.addEventListener('click', () => closeAddSongModal());
        dom.formAddSong.addEventListener('submit', (e) => handleAddSongSubmit(e));

        // 멤버 자동 감지 버튼
        const btnAutoDetect = document.getElementById('btn-auto-detect-members');
        if (btnAutoDetect) {
            btnAutoDetect.addEventListener('click', () => {
                const title = document.getElementById('input-song-title')?.value || '';
                const artist = document.getElementById('input-song-artist')?.value || '';
                const artistInput = document.getElementById('input-song-artist');
                const detected = detectMembersFromText(`${title} ${artist}`);
                if (detected && detected.length > 0) {
                    applyDetectedToPcPicker('add', detected, artistInput);
                    showToast(`멤버 ${detected.length}명이 자동 감지되었습니다.`);
                } else {
                    showToast('감지된 멤버가 없습니다. 직접 선택해주세요.');
                }
            });
        }

        const btnEditDetect = document.getElementById('btn-edit-detect-members');
        if (btnEditDetect) {
            btnEditDetect.addEventListener('click', () => {
                const title = dom.editSongTitle ? dom.editSongTitle.value : '';
                const artist = dom.editSongArtist ? dom.editSongArtist.value : '';
                const detected = detectMembersFromText(`${title} ${artist}`);
                if (detected && detected.length > 0) {
                    applyDetectedToPcPicker('edit', detected, dom.editSongArtist);
                    showToast(`멤버 ${detected.length}명이 자동 감지되었습니다.`);
                } else {
                    showToast('감지된 멤버가 없습니다. 직접 선택해주세요.');
                }
            });
        }

        // 유튜브 링크 자동 분석 버튼
        const btnAutoFetch = document.getElementById('btn-auto-fetch-info');
        if (btnAutoFetch) {
            btnAutoFetch.addEventListener('click', async () => {
                const urlInput = document.getElementById('input-yt-url');
                const url = urlInput ? urlInput.value.trim() : '';
                if (!url) {
                    showToast('유튜브 링크 또는 영상 ID를 먼저 입력해주세요.');
                    return;
                }
                btnAutoFetch.disabled = true;
                btnAutoFetch.textContent = '분석 중...';
                try {
                    let data = null;
                    if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                        await window.StorageManager.probeLocalServer();
                    }
                    const isWeb = !isLocalDesktopServer();

                    if (!isWeb) {
                        try {
                            const resp = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
                            if (resp.ok) {
                                data = await resp.json();
                            }
                        } catch (e) {}
                    }

                    let vid = url;
                    if (vid.includes('v=')) {
                        vid = vid.split('v=')[1].split('&')[0];
                    } else if (vid.includes('youtu.be/')) {
                        vid = vid.split('youtu.be/')[1].split('?')[0];
                    }

                    if (!data) {
                        // 웹 환경 폴백 1: YouTube oEmbed API
                        try {
                            const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&format=json`;
                            const oembedResp = await fetch(oembedUrl);
                            if (oembedResp.ok) {
                                const oembedData = await oembedResp.json();
                                data = {
                                    title: oembedData.title,
                                    artist: oembedData.author_name,
                                    uploader: oembedData.author_name,
                                    duration: 200
                                };
                            }
                        } catch (oeErr) {}
                    }

                    if (!data) {
                        // 웹 환경 폴백 2: noembed.com API
                        try {
                            const noembedUrl = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`;
                            const noembedResp = await fetch(noembedUrl);
                            if (noembedResp.ok) {
                                const noembedData = await noembedResp.json();
                                data = {
                                    title: noembedData.title,
                                    artist: noembedData.author_name,
                                    uploader: noembedData.author_name,
                                    duration: 200
                                };
                            }
                        } catch (neErr) {}
                    }

                    if (!data) throw new Error('YouTube 메타데이터 조회 실패');

                    const rawTitle = data.title || '';
                    if (rawTitle) {
                        document.getElementById('input-song-title').value = cleanAndKoreanizeTitle(rawTitle);
                    }

                    // 1. 발매일 자동 완성
                    const pubInput = document.getElementById('input-song-published-at');
                    if (pubInput && (data.publishedAt || data.uploadDate)) {
                        pubInput.value = data.publishedAt || data.uploadDate;
                    }

                    // 2. 원곡자 자동 분석 (제목 패턴: 원곡:, Original:, (원곡 - 가수), 또는 오리지널곡)
                    const origInput = document.getElementById('input-song-original-artist');
                    if (origInput) {
                        let extractedOriginal = '';
                        const origMatch1 = rawTitle.match(/(?:원곡|original|原曲)\s*[:：]\s*([^\)\],\/]+)/i);
                        const origMatch2 = rawTitle.match(/\(([^\)]+)\s*-\s*([^\)]+)\)/);
                        if (origMatch1) {
                            extractedOriginal = origMatch1[1].trim();
                        } else if (origMatch2 && origMatch2[2]) {
                            extractedOriginal = origMatch2[2].trim();
                        }

                        const typeSelect = document.getElementById('select-song-type');
                        const isOriginalSong = /(?:오리지널|original)/i.test(rawTitle) && !/(?:cover|커버)/i.test(rawTitle);
                        if (isOriginalSong) {
                            if (typeSelect) typeSelect.value = 'original';
                            setPillSelectValue('add-type-pills', 'select-song-type', 'original');
                            origInput.value = '스텔라이브 (STELLIVE)';
                        } else if (extractedOriginal) {
                            origInput.value = extractedOriginal;
                        }
                    }

                    // 3. 사비 추천 구간 설정
                    if (data.duration) {
                        const sStart = Math.floor(data.duration * 0.25);
                        const sEnd = Math.floor(sStart + 35);
                        document.getElementById('input-sabi-start').value = sStart;
                        document.getElementById('input-sabi-end').value = sEnd;
                    }

                    // 4. 참여 멤버 & 가수명 고도화 자동 분석
                    const textToAnalyze = `${rawTitle} ${data.artist || ''} ${data.uploader || ''} ${data.channelTitle || ''}`;
                    const detected = detectMembersFromText(textToAnalyze);
                    const artistInput = document.getElementById('input-song-artist');

                    if (detected && detected.length > 0) {
                        applyDetectedToPcPicker('add', detected, artistInput);
                    } else if (data.artist) {
                        setPcUnifiedPickerState('add', { isUnclassified: true }, artistInput);
                        if (artistInput) {
                            artistInput.value = cleanAndKoreanizeTitle(data.artist);
                        }
                    }

                    showToast('유튜브 곡 정보를 성공적으로 불러왔습니다!');
                } catch (err) {
                    showToast('영상 정보를 가져오지 못했습니다. 직접 입력해주세요.');
                } finally {
                    btnAutoFetch.disabled = false;
                    btnAutoFetch.textContent = '자동 분석';
                }
            });
        }

        // 신곡 탐색 동기화 버튼
        if (dom.btnSyncNewSongs) {
            dom.btnSyncNewSongs.addEventListener('click', () => {
                triggerBackgroundSync(true);
            });
        }

        // PC 웹 -> 모바일 웹 버전 전환 버튼 (웹 브라우저 환경에서만 노출, PC 클라이언트 프로그램에서는 엄격 차단)
        const checkIsDesktopClient = () => {
            if (window.location.search.includes('client=pc')) return true;
            if (typeof window.pywebview !== 'undefined') return true;
            if (localStorage.getItem('stellplay_is_desktop_client') === 'true') return true;
            const port = parseInt(window.location.port, 10);
            if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && port >= 8180 && port <= 8200) {
                return true;
            }
            return false;
        };

        const isDesktop = checkIsDesktopClient();
        if (isDesktop) {
            try { localStorage.setItem('stellplay_is_desktop_client', 'true'); } catch (_) {}
            if (dom.navItemSwitchMobile) dom.navItemSwitchMobile.style.setProperty('display', 'none', 'important');
            if (dom.topbarBtnSwitchMobile) dom.topbarBtnSwitchMobile.style.setProperty('display', 'none', 'important');
        } else {
            // 순수 웹 브라우저 환경에서만 사이드바 모바일 전환 버튼 활성화 (상단 바는 검색창 전용 유지)
            if (dom.navItemSwitchMobile) dom.navItemSwitchMobile.style.setProperty('display', 'block', 'important');
            if (dom.topbarBtnSwitchMobile) dom.topbarBtnSwitchMobile.style.setProperty('display', 'none', 'important');

            const handleSwitchToMobile = (e) => {
                e.preventDefault();
                try {
                    localStorage.removeItem('stellplay_force_pc');
                    localStorage.setItem('stellplay_force_mobile', 'true');
                } catch (_) {}
                const currentPath = location.pathname;
                const targetPath = currentPath.endsWith('/') 
                    ? currentPath + 'mobile/' 
                    : currentPath.substring(0, currentPath.lastIndexOf('/') + 1) + 'mobile/';
                window.location.href = targetPath;
            };
            if (dom.btnSwitchMobile) dom.btnSwitchMobile.addEventListener('click', handleSwitchToMobile);
            if (dom.topbarBtnSwitchMobile) dom.topbarBtnSwitchMobile.addEventListener('click', handleSwitchToMobile);
        }

        window.addEventListener('pywebviewready', () => {
            try { localStorage.setItem('stellplay_is_desktop_client', 'true'); } catch (_) {}
            if (dom.navItemSwitchMobile) dom.navItemSwitchMobile.style.setProperty('display', 'none', 'important');
            if (dom.topbarBtnSwitchMobile) dom.topbarBtnSwitchMobile.style.setProperty('display', 'none', 'important');
        });

        // 풀플레이어 현재 재생 곡 정보 수정 버튼
        if (dom.btnFullEditSong) {
            dom.btnFullEditSong.addEventListener('click', (e) => {
                e.stopPropagation();
                if (player.currentSong) {
                    openEditSongModal(player.currentSong.id);
                } else {
                    showToast('현재 재생 중인 곡이 없습니다.');
                }
            });
        }

        // 곡 정보 직접 수정 모달 이벤트
        if (dom.btnCloseEditSong) dom.btnCloseEditSong.addEventListener('click', closeEditSongModal);
        if (dom.btnCancelEditSong) dom.btnCancelEditSong.addEventListener('click', closeEditSongModal);
        if (dom.formEditSong) dom.formEditSong.addEventListener('submit', handleSaveSongEdit);
        if (dom.btnResetSongEdit) dom.btnResetSongEdit.addEventListener('click', handleResetSongEdit);
        if (dom.btnDeleteSong) dom.btnDeleteSong.addEventListener('click', handleDeleteSong);

        // 통합 참여 멤버 / 분류 피커 초기화
        initPcUnifiedPicker('add', document.getElementById('input-song-artist'));
        initPcUnifiedPicker('edit', dom.editSongArtist);

        // 모달 배경 클릭 시 닫기
        if (dom.modalEditSong) {
            dom.modalEditSong.addEventListener('click', (e) => {
                if (e.target === dom.modalEditSong) closeEditSongModal();
            });
        }
        if (dom.modalAddSong) {
            dom.modalAddSong.addEventListener('click', (e) => {
                if (e.target === dom.modalAddSong) closeAddSongModal();
            });
        }
        if (dom.modalPlaylist) {
            dom.modalPlaylist.addEventListener('click', (e) => {
                if (e.target === dom.modalPlaylist) closePlaylistModal();
            });
        }

        // 인앱 알약 셀렉터 및 오늘 날짜 퀵 버튼 초기화
        setupPillSelector('add-type-pills', 'select-song-type');
        setupPillSelector('add-mood-pills', 'select-song-mood');
        setupPillSelector('edit-type-pills', 'edit-song-type');
        setupPillSelector('edit-mood-pills', 'edit-song-mood');

        if (dom.btnTodayAdd) {
            dom.btnTodayAdd.addEventListener('click', () => {
                const input = document.getElementById('input-song-published-at');
                if (input) input.value = new Date().toISOString().slice(0, 10);
            });
        }
        if (dom.btnTodayEdit) {
            dom.btnTodayEdit.addEventListener('click', () => {
                const input = document.getElementById('edit-song-published-at');
                if (input) input.value = new Date().toISOString().slice(0, 10);
            });
        }

        // 숨긴 곡 보관함 모달 이벤트
        if (dom.btnSettingsRestoreHidden) {
            dom.btnSettingsRestoreHidden.addEventListener('click', () => openHiddenSongsModal());
        }
        if (dom.btnCloseHiddenSongs) {
            dom.btnCloseHiddenSongs.addEventListener('click', () => closeHiddenSongsModal());
        }
        if (dom.btnCancelHiddenSongs) {
            dom.btnCancelHiddenSongs.addEventListener('click', () => closeHiddenSongsModal());
        }
        if (dom.modalHiddenSongs) {
            dom.modalHiddenSongs.addEventListener('click', (e) => {
                if (e.target === dom.modalHiddenSongs) closeHiddenSongsModal();
            });
        }
        if (dom.btnRestoreAllHidden) {
            dom.btnRestoreAllHidden.addEventListener('click', () => {
                const hiddenIds = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
                if (hiddenIds.length === 0) return;
                if (confirm(`숨겨졌던 ${hiddenIds.length}개 곡을 모두 라이브러리에 복원하시겠습니까?`)) {
                    window.StorageManager.restoreAllHiddenSongs();
                    refreshTrackList();
                    showToast('모든 숨긴 곡이 정상 복원되었습니다.');
                    closeHiddenSongsModal();
                }
            });
        }

        // 플레이리스트 모달 (레거시 안전 처리)
        if (dom.btnClosePlaylistModal) dom.btnClosePlaylistModal.addEventListener('click', () => closePlaylistModal());
        if (dom.formCreatePlaylist) dom.formCreatePlaylist.addEventListener('submit', (e) => handleCreatePlaylist(e));

        // 플레이어 커스텀 이벤트 수신
        let cacheStatsRefreshTimer = null;
        window.addEventListener('stellplay:trackChanged', () => {
            lastPcCurSec = -1;
            lastPcDurSec = -1;
            lastPcSabiRem = null;
            updatePlayerUIState();
            if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open') && state.fullPlayerViewMode === 'video') {
                dockPcPlayer(true);
            } else {
                dockPcPlayer(false);
            }
            if (state.activeView === 'playlists') {
                if (state.currentPlaylistDetailId === 'pl-history') {
                    openPlaylistDetail('pl-history');
                } else if (!state.currentPlaylistDetailId) {
                    renderPlaylistsOverview();
                }
            }
            if (state.activeView === 'settings' && isLocalDesktopServer()) {
                if (cacheStatsRefreshTimer) clearTimeout(cacheStatsRefreshTimer);
                cacheStatsRefreshTimer = setTimeout(() => {
                    refreshPcAudioCacheStats();
                }, 1500);
            }
        });

        window.addEventListener('stellplay:historyUpdated', () => {
            if (state.activeView === 'playlists') {
                if (state.currentPlaylistDetailId === 'pl-history') {
                    openPlaylistDetail('pl-history');
                } else if (!state.currentPlaylistDetailId) {
                    renderPlaylistsOverview();
                }
            }
        });

        window.addEventListener('stellplay:playlistsUpdated', () => {
            const modalSelectPl = document.getElementById('modal-select-playlist');
            if (modalSelectPl && modalSelectPl.classList.contains('open')) {
                renderSelectPlaylistItems();
            }
            if (state.activeView === 'playlists') {
                const detailContainer = document.getElementById('playlist-detail-container');
                const isDetailVisible = detailContainer && detailContainer.style.display !== 'none';
                if (state.currentPlaylistDetailId && isDetailVisible) {
                    const playlists = window.StorageManager.getPlaylists();
                    if (playlists.some(p => p.id === state.currentPlaylistDetailId)) {
                        openPlaylistDetail(state.currentPlaylistDetailId);
                        return;
                    }
                }
                renderPlaylistsOverview();
            }
        });

        window.addEventListener('stellplay:volumeChanged', (e) => {
            if (dom.volumeSlider) dom.volumeSlider.value = e.detail.volume;
            updateMuteIcon();
        });

        window.addEventListener('stellplay:sabiUpdated', (e) => {
            if (player.currentSong?.id === e.detail.songId) {
                updatePlayerUIState();
            }
            refreshTrackList();
        });

        window.addEventListener('stellplay:engineChanged', (e) => {
            const mode = e.detail?.engineMode;
            if (mode) {
                const targetView = mode === 'video' ? 'video' : 'art';
                if (state.fullPlayerViewMode !== targetView) {
                    switchFullPlayerView(targetView);
                }
                const selectEngine = document.getElementById('setting-engine-select');
                if (selectEngine && selectEngine.value !== mode) {
                    selectEngine.value = mode;
                }
            }
        });

        // 제로 광고 스마트 쉴드 (PC Web 영상모드 및 오디오모드 PIP 인터랙티브 오버레이)
        window.addEventListener('stellplay:adShieldState', (e) => {
            const isAd = !!e.detail?.isAd;
            const wrap = document.getElementById('pc-youtube-player-wrap');
            const pcOverlay = document.getElementById('pc-ad-shield-overlay');
            const isLocalNative = !!(window.pywebview || window.__STELLPLAY_DESKTOP__);
            if (wrap) {
                wrap.classList.toggle('ad-interactive', isAd && !isLocalNative);
            }
            if (pcOverlay) {
                const isDocked = wrap && wrap.classList.contains('docked');
                const isPipInteractive = wrap && wrap.classList.contains('ad-interactive');
                const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                pcOverlay.style.display = (isAd && (isDocked || isPipInteractive || isFs)) ? 'flex' : 'none';
            }
        });

        const btnPcSkipAd = document.getElementById('btn-pc-skip-ad');
        if (btnPcSkipAd) {
            btnPcSkipAd.addEventListener('click', (e) => {
                e.stopPropagation();
                if (player && typeof player.skipAd === 'function') {
                    player.skipAd();
                }
            });
        }

        window.addEventListener('stellplay:playStateChanged', () => {
            updatePlayPauseButtons();
        });

        window.addEventListener('stellplay:sabiModeChanged', () => {
            updateSabiButtons();
        });

        window.addEventListener('stellplay:shuffleChanged', () => {
            updateShuffleRepeatButtons();
        });

        window.addEventListener('stellplay:repeatChanged', () => {
            updateShuffleRepeatButtons();
        });

        window.addEventListener('stellplay:queueUpdated', () => {
            pcQueueMutationVersion++;
            renderQueue();
        });

        window.addEventListener('stellplay:timeUpdate', (e) => {
            if (isScrubbingProgress || document.hidden) return;
            const { currentTime, duration, progress, sabiRemaining } = e.detail;

            // 시크바 진행도 (GPU scaleX 합성 전용)
            setPcProgressVisual((progress || 0) / 100);
            const curSec = Math.floor(currentTime || 0);
            if (curSec !== lastPcCurSec && dom.currentTimeText) {
                lastPcCurSec = curSec;
                dom.currentTimeText.textContent = formatTime(curSec);
            }
            const durSec = Math.floor(duration || 0);
            if (durSec > 0 && durSec !== lastPcDurSec && dom.totalDurationText) {
                lastPcDurSec = durSec;
                dom.totalDurationText.textContent = formatTime(durSec);
            }

            // 사비 남은 시간 인디케이터
            if (sabiRemaining !== null && sabiRemaining !== lastPcSabiRem && dom.fullSabiIndicator) {
                lastPcSabiRem = sabiRemaining;
                dom.fullSabiIndicator.textContent = `후렴구 재생 중 (${sabiRemaining}초 남음)`;
            }
        });

        window.addEventListener('stellplay:error', (e) => {
            showToast(e.detail.message);
        });

        // ESC 키 단축키로 홈화면/모달/대기열/재생창 복귀 및 계층적 닫기 (요구사항 6)
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' || e.keyCode === 27) {
                // 1. 활성화된 모달 닫기 (최상위 z-index 모달 우선)
                const modalPcBackup = document.getElementById('modal-pc-backup-clipboard');
                if (modalPcBackup && modalPcBackup.classList.contains('open')) {
                    modalPcBackup.classList.remove('open');
                    return;
                }
                const modalCreatePl = document.getElementById('modal-create-playlist');
                if (modalCreatePl && modalCreatePl.classList.contains('open')) {
                    closeCreateOrRenamePlaylistModal();
                    return;
                }
                const modalSelectPl = document.getElementById('modal-select-playlist');
                if (modalSelectPl && modalSelectPl.classList.contains('open')) {
                    closeSelectPlaylistModal();
                    return;
                }
                const modalPlAdd = document.getElementById('modal-playlist-add-tracks');
                if (modalPlAdd && modalPlAdd.classList.contains('open')) {
                    closePlaylistAddTracksModal();
                    return;
                }
                if (dom.modalMoodDetail && dom.modalMoodDetail.classList.contains('open')) {
                    closeMoodModal();
                    return;
                }
                const modalSabi = document.getElementById('modal-sabi-editor');
                if (modalSabi && modalSabi.classList.contains('open')) {
                    closeSabiEditor();
                    return;
                }
                if (dom.modalAddSong && dom.modalAddSong.classList.contains('open')) {
                    closeAddSongModal();
                    return;
                }
                if (dom.modalEditSong && dom.modalEditSong.classList.contains('open')) {
                    closeEditSongModal();
                    return;
                }
                if (dom.modalPlaylist && dom.modalPlaylist.classList.contains('open')) {
                    closePlaylistModal();
                    return;
                }

                // 2. 대기열 슬라이드 서랍 닫기
                if (dom.queueDrawer && dom.queueDrawer.classList.contains('open')) {
                    closeQueueDrawer();
                    return;
                }

                // 3. 전체화면 플레이어 닫기
                if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open')) {
                    closeFullPlayer();
                    return;
                }

                // 4. 플레이리스트 상세 화면에서 목록으로 복귀
                const detailContainer = document.getElementById('playlist-detail-container');
                if (state.activeView === 'playlists' && detailContainer && detailContainer.style.display !== 'none') {
                    renderPlaylistsOverview();
                    return;
                }

                // 5. 플레이리스트/설정 탭에서 메인 홈 화면으로 복귀
                if (state.activeView !== 'home') {
                    if (dom.navHome) switchNavView('home', dom.navHome);
                    return;
                }

                // 6. 다중 선택 모드 활성화 시 해제
                if (isMultiSelectMode || selectedSongIds.size > 0) {
                    clearSongSelection();
                    return;
                }
            }
        });

        // 상단 좌우 스크롤바 바인딩
        window.syncHomeTopScrollbar = setupTopScrollbar(
            dom.tracksListContainer,
            dom.homeTopScrollbarWrap,
            dom.homeTopScrollbarInner
        );

        const plDetailContainer = document.getElementById('playlist-detail-tracks-list');
        window.syncPlDetailTopScrollbar = setupTopScrollbar(
            plDetailContainer,
            dom.plDetailTopScrollbarWrap,
            dom.plDetailTopScrollbarInner
        );
    }

    // 상단 좌우 스크롤바 헬퍼
    function setupTopScrollbar(container, topWrap, topInner) {
        if (!container || !topWrap || !topInner) return () => {};

        function sync() {
            const scrollWidth = container.scrollWidth;
            const clientWidth = container.clientWidth;
            if (scrollWidth > clientWidth + 2) {
                topWrap.style.display = 'block';
                topInner.style.width = scrollWidth + 'px';
                topWrap.scrollLeft = container.scrollLeft;
            } else {
                topWrap.style.display = 'none';
            }
        }

        let isSyncingTop = false;
        let isSyncingContainer = false;

        topWrap.addEventListener('scroll', () => {
            if (!isSyncingTop) {
                isSyncingContainer = true;
                container.scrollLeft = topWrap.scrollLeft;
                isSyncingContainer = false;
            }
        }, { passive: true });

        container.addEventListener('scroll', () => {
            if (!isSyncingContainer) {
                isSyncingTop = true;
                topWrap.scrollLeft = container.scrollLeft;
                isSyncingTop = false;
            }
        }, { passive: true });

        window.addEventListener('resize', sync);
        if (window.ResizeObserver) {
            try {
                new ResizeObserver(sync).observe(container);
            } catch (_) {}
        }
        setTimeout(sync, 60);
        return sync;
    }

    // ===================================================================
    // 5. 뷰 전환 및 모달 제어
    // ===================================================================
    function switchNavView(viewName, activeBtn) {
        if (dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open')) {
            closeFullPlayer();
        }
        state.activeView = viewName;
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        if (activeBtn) activeBtn.parentElement.classList.add('active');

        const homeView = document.getElementById('view-home');
        const moodView = document.getElementById('view-mood');
        const playlistsView = document.getElementById('view-playlists');
        const settingsView = document.getElementById('view-settings');

        if (homeView) homeView.style.display = (viewName === 'home') ? 'block' : 'none';
        if (moodView) moodView.style.display = (viewName === 'mood') ? 'block' : 'none';
        if (playlistsView) {
            playlistsView.style.display = (viewName === 'playlists') ? 'block' : 'none';
            if (viewName === 'playlists') renderPlaylistsOverview();
        }
        if (settingsView) {
            settingsView.style.display = (viewName === 'settings') ? 'block' : 'none';
            if (viewName === 'settings') loadSettingsView();
        }

        if (viewName === 'home') {
            refreshTrackList();
        }
    }

    function undockPcPlayer() {
        const wrap = document.getElementById('pc-youtube-player-wrap');
        if (!wrap) return;

        // 전체화면 중일 경우 안전하게 전체화면 해제
        if (document.fullscreenElement === wrap || document.webkitFullscreenElement === wrap) {
            try {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                }
            } catch (_) {}
        }

        wrap.classList.remove('docked');
        if (!wrap.classList.contains('ad-interactive')) {
            wrap.style.position = 'fixed';
            wrap.style.top = 'auto';
            wrap.style.left = 'auto';
            wrap.style.bottom = '0';
            wrap.style.right = '0';
            wrap.style.width = '240px';
            wrap.style.height = '135px';
            wrap.style.opacity = '0.001';
            wrap.style.pointerEvents = 'none';
            wrap.style.zIndex = '-9999';
            wrap.style.borderRadius = '0';
        }

        const fsBtn = document.getElementById('btn-video-fullscreen');
        if (fsBtn) {
            fsBtn.style.display = 'none';
            fsBtn.style.pointerEvents = 'none';
        }

        const pcOverlay = document.getElementById('pc-ad-shield-overlay');
        if (pcOverlay && !wrap.classList.contains('ad-interactive')) {
            pcOverlay.style.display = 'none';
        }
    }

    function updatePcDockPosition() {
        const wrap = document.getElementById('pc-youtube-player-wrap');
        const target = document.getElementById('pc-video-dock-target');
        if (!wrap) return;

        // 전체화면 중일 때는 fixed 도킹 좌표 오버라이드 방지
        if (document.fullscreenElement === wrap || document.webkitFullscreenElement === wrap) {
            return;
        }

        const shouldDock = dom.fullPlayerModal &&
                         dom.fullPlayerModal.classList.contains('open') &&
                         state.fullPlayerViewMode === 'video' &&
                         target;

        if (shouldDock) {
            const rect = target.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                wrap.classList.add('docked');
                wrap.style.position = 'fixed';
                wrap.style.top = rect.top + 'px';
                wrap.style.left = rect.left + 'px';
                wrap.style.width = rect.width + 'px';
                wrap.style.height = rect.height + 'px';
                wrap.style.bottom = 'auto';
                wrap.style.right = 'auto';
                wrap.style.opacity = '1';
                wrap.style.pointerEvents = 'auto';
                wrap.style.zIndex = '105';
                wrap.style.borderRadius = 'var(--radius-md, 12px)';

                const fsBtn = document.getElementById('btn-video-fullscreen');
                if (fsBtn) {
                    fsBtn.style.display = 'flex';
                    fsBtn.style.pointerEvents = 'auto';
                }
                return;
            }
        }

        // 도킹 조건이 아니면 완전 언독 및 은폐
        undockPcPlayer();
    }

    function updateFullPlayerQueueToggleBtn() {
        if (!dom.fullPlayerModal) return;
        const isHidden = dom.fullPlayerModal.classList.contains('hide-queue');
        if (dom.btnFullToggleQueue) {
            dom.btnFullToggleQueue.title = isHidden ? '재생목록 표시' : '재생목록 숨기기';
            dom.btnFullToggleQueue.classList.toggle('active', isHidden);
        }
        if (dom.btnToggleQueueDrawer) {
            dom.btnToggleQueueDrawer.classList.toggle('active', !isHidden);
        }
    }

    function openFullPlayer() {
        closeQueueDrawer();
        dom.fullPlayerModal.classList.add('open');
        dom.fullPlayerModal.classList.toggle('playing', !!player.isPlaying);
        document.documentElement.classList.add('full-player-open');
        document.body.classList.add('full-player-open');
        document.body.style.overflow = 'hidden';
        if (pcQueueFullDirty && !dom.fullPlayerModal.classList.contains('hide-queue')) {
            renderQueue(false);
        }
        if (dom.openFullPlayerBtn) {
            dom.openFullPlayerBtn.innerHTML = `
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>
                </svg>`;
            dom.openFullPlayerBtn.title = '전체화면 접기';
            dom.openFullPlayerBtn.classList.add('active');
        }
        if (dom.btnToggleQueueDrawer) {
            updateFullPlayerQueueToggleBtn();
        }

        if (dom.btnViewArt) dom.btnViewArt.classList.toggle('active', state.fullPlayerViewMode === 'art');
        if (dom.btnViewVideo) dom.btnViewVideo.classList.toggle('active', state.fullPlayerViewMode === 'video');
        const artBox = document.getElementById('full-art-box');
        if (state.fullPlayerViewMode === 'video') {
            if (artBox) artBox.style.display = 'none';
            if (dom.fullVideoContainer) {
                dom.fullVideoContainer.classList.add('active');
                dom.fullVideoContainer.style.display = 'block';
            }
            dockPcPlayer(true);
        } else {
            if (dom.fullVideoContainer) {
                dom.fullVideoContainer.classList.remove('active');
                dom.fullVideoContainer.style.display = 'none';
            }
            if (artBox) artBox.style.display = 'flex';
            dockPcPlayer(false);
        }

        // 전체화면 플레이어 오픈 시 큐 패널이 표시되어 있다면 현재 재생 곡으로 자동 스크롤
        if (!dom.fullPlayerModal.classList.contains('hide-queue')) {
            requestAnimationFrame(() => {
                scrollPcQueueToActiveTrack('full', false);
            });
            setTimeout(() => {
                scrollPcQueueToActiveTrack('full', true);
            }, 120);
            setTimeout(() => {
                scrollPcQueueToActiveTrack('full', true);
            }, 360);
        }
    }

    function dockPcPlayer(isDocked) {
        const wrap = document.getElementById('pc-youtube-player-wrap');
        if (!wrap) return;

        const canDock = !!isDocked &&
                        dom.fullPlayerModal &&
                        dom.fullPlayerModal.classList.contains('open') &&
                        state.fullPlayerViewMode === 'video';

        if (canDock) {
            wrap.classList.add('docked');
            const fsBtn = document.getElementById('btn-video-fullscreen');
            if (fsBtn) {
                fsBtn.style.display = 'flex';
                fsBtn.style.pointerEvents = 'auto';
            }
            let start = performance.now();
            function sync() {
                updatePcDockPosition();
                if (performance.now() - start < 450 && dom.fullPlayerModal && dom.fullPlayerModal.classList.contains('open') && state.fullPlayerViewMode === 'video') {
                    requestAnimationFrame(sync);
                }
            }
            requestAnimationFrame(sync);
        } else {
            undockPcPlayer();
        }
    }

    function closeFullPlayer() {
        dom.fullPlayerModal.classList.remove('open');
        document.documentElement.classList.remove('full-player-open');
        document.body.classList.remove('full-player-open');
        document.body.style.overflow = '';
        dockPcPlayer(false);
        if (dom.fullVideoContainer) {
            dom.fullVideoContainer.classList.remove('active');
            dom.fullVideoContainer.style.display = 'none';
        }
        if (dom.openFullPlayerBtn) {
            dom.openFullPlayerBtn.innerHTML = `
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                </svg>`;
            dom.openFullPlayerBtn.title = '전체화면 플레이어';
            dom.openFullPlayerBtn.classList.remove('active');
        }
        if (dom.btnToggleQueueDrawer) {
            dom.btnToggleQueueDrawer.classList.toggle('active', dom.queueDrawer && dom.queueDrawer.classList.contains('open'));
        }
    }

    function toggleFullPlayer() {
        if (dom.fullPlayerModal.classList.contains('open')) {
            closeFullPlayer();
        } else {
            openFullPlayer();
        }
    }

    function switchFullPlayerView(mode) {
        state.fullPlayerViewMode = mode;
        if (dom.btnViewArt) dom.btnViewArt.classList.toggle('active', mode === 'art');
        if (dom.btnViewVideo) dom.btnViewVideo.classList.toggle('active', mode === 'video');

        const artBox = document.getElementById('full-art-box');
        if (mode === 'video') {
            if (artBox) artBox.style.display = 'none';
            if (dom.fullVideoContainer) {
                dom.fullVideoContainer.classList.add('active');
                dom.fullVideoContainer.style.display = 'block';
            }
            player.setEngineMode('video');
            dockPcPlayer(true);
        } else {
            if (dom.fullVideoContainer) {
                dom.fullVideoContainer.classList.remove('active');
                dom.fullVideoContainer.style.display = 'none';
            }
            if (artBox) artBox.style.display = 'flex';
            player.setEngineMode('audio');
            dockPcPlayer(false);
        }
    }

    // ===================================================================
    // 참여 멤버 2단계 선택 & 아티스트명 자동 동기화 헬퍼
    // ===================================================================
    const UNIT_MEMBERS_MAP = {
        everlys: ['yuni', 'huya', 'kanna'],
        universe: ['hina', 'mashiro', 'lize', 'tabi'],
        cliche: ['shibuki', 'rin', 'nana', 'riko'],
        abyss: ['toa', 'rang', 'hiyori', 'mary']
    };

    const UNIT_NAMES_MAP = {
        everlys: '에버리스',
        universe: '유니버스',
        cliche: '클리셰',
        abyss: '어비스'
    };

    const MEMBER_NAMES_MAP = {
        yuni: '아야츠노 유니',
        huya: '사키하네 후야',
        kanna: '아이리 칸나',
        hina: '시라유키 히나',
        mashiro: '네네코 마시로',
        lize: '아카네 리제',
        tabi: '아라하시 타비',
        shibuki: '텐코 시부키',
        rin: '아오쿠모 린',
        nana: '하나코 나나',
        riko: '유즈하 리코',
        toa: '시즈키 토아',
        rang: '코가네 랑',
        hiyori: '하나요 히요리',
        mary: '토키노 메리',
        kangji: '강지'
    };

    const PC_PICKER_UNIT_MAP = {
        everlys: ['yuni', 'huya'],
        mystic: ['kanna', 'yuni'],
        universe: ['hina', 'mashiro', 'lize', 'tabi'],
        cliche: ['shibuki', 'rin', 'nana', 'riko'],
        abyss: ['toa', 'rang', 'hiyori', 'mary']
    };

    const PC_PICKER_STELLIVE_SUBS = [
        { key: 'group', label: '유닛 · 단체' },
        { key: 'g1', label: '1기생' },
        { key: 'g2', label: '2기생' },
        { key: 'g3', label: '3기생' },
        { key: 'g4', label: '4기생' },
        { key: 'kangji', label: '강지' }
    ];

    const pcPickerStates = {};

    function getPcPickerState(prefix) {
        if (!pcPickerStates[prefix]) {
            pcPickerStates[prefix] = {
                activeTab: 'stellive',
                activeSubCat: 'g1',
                isStelliveGroup: false,
                isUnclassified: false,
                units: new Set(),
                members: new Set(),
                customGroupId: null,
                customSubId: null,
                artistInput: null
            };
        }
        return pcPickerStates[prefix];
    }

    function syncPcUnifiedArtist(prefix, artistInput) {
        const st = getPcPickerState(prefix);
        const input = artistInput || st.artistInput;
        if (!input) return;

        if (st.customGroupId) {
            const cg = (state.customGroups || []).find(g => g.id === st.customGroupId);
            if (cg) {
                const sub = st.customSubId ? (cg.subItems || []).find(s => s.id === st.customSubId) : null;
                input.value = sub ? sub.name : cg.name;
            }
            return;
        }
        if (st.isStelliveGroup && st.members.size === 0 && st.units.size === 0) {
            input.value = '스텔라이브 (STELLIVE)';
            return;
        }
        const names = [];
        st.units.forEach(u => {
            const n = UNIT_NAMES_MAP[u] || PC_MEMBER_SHORT_NAMES[u];
            if (n && !names.includes(n)) names.push(n);
        });
        st.members.forEach(m => {
            const n = MEMBER_NAMES_MAP[m];
            if (n && !names.includes(n)) names.push(n);
        });
        if (names.length > 0) {
            input.value = names.join(', ');
        }
    }

    function renderPcUnifiedPicker(prefix) {
        const st = getPcPickerState(prefix);
        const tabsEl = document.getElementById(`${prefix}-picker-tabs`);
        const subPillsEl = document.getElementById(`${prefix}-picker-sub-pills`);
        const gridEl = document.getElementById(`${prefix}-picker-grid`);
        const summaryEl = document.getElementById(`${prefix}-picker-selected-summary`);
        if (!tabsEl || !subPillsEl || !gridEl) return;

        // 1. 크롬 탭 렌더링 (스텔라이브 / 미분류 / 커스텀 그룹)
        tabsEl.innerHTML = '';
        const builtIns = [
            { id: 'stellive', name: '스텔라이브', color: getEffectiveTabColor('stellive') },
            { id: 'unclassified', name: '미분류 (외부)', color: getEffectiveTabColor('unclassified') }
        ];
        const customs = (state.customGroups || []).map(g => ({ id: g.id, name: g.name, color: g.color || '#7c5cfc' }));

        [...builtIns, ...customs].forEach(tab => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `pc-filter-group-tab ${st.activeTab === tab.id ? 'active' : ''}`;
            btn.style.setProperty('--tab-accent', tab.color);
            btn.innerHTML = `<span class="pc-tab-color-dot" style="background:${tab.color};"></span><span>${tab.name}</span>`;
            btn.addEventListener('click', () => {
                st.activeTab = tab.id;
                if (tab.id === 'stellive') {
                    st.isUnclassified = false;
                    st.customGroupId = null;
                    st.customSubId = null;
                } else if (tab.id === 'unclassified') {
                    st.isUnclassified = true;
                    st.isStelliveGroup = false;
                    st.units.clear();
                    st.members.clear();
                    st.customGroupId = null;
                    st.customSubId = null;
                } else {
                    st.isUnclassified = false;
                    st.isStelliveGroup = false;
                    st.units.clear();
                    st.members.clear();
                    st.customGroupId = tab.id;
                    st.customSubId = null;
                    syncPcUnifiedArtist(prefix);
                }
                renderPcUnifiedPicker(prefix);
            });
            tabsEl.appendChild(btn);
        });

        // 2. 하위 기수 / 커스텀 세부 항목 렌더링
        subPillsEl.innerHTML = '';
        gridEl.innerHTML = '';

        if (st.activeTab === 'stellive') {
            subPillsEl.style.display = 'flex';
            PC_PICKER_STELLIVE_SUBS.forEach(sc => {
                const pill = document.createElement('button');
                pill.type = 'button';
                const c = getEffectiveTabColor(sc.key);
                pill.className = `pc-filter-sub-pill ${st.activeSubCat === sc.key ? 'active' : ''}`;
                pill.style.setProperty('--pill-accent', c);
                pill.textContent = sc.label;
                pill.addEventListener('click', () => {
                    st.activeSubCat = sc.key;
                    renderPcUnifiedPicker(prefix);
                });
                subPillsEl.appendChild(pill);
            });

            gridEl.style.display = 'grid';
            gridEl.classList.toggle('cols-2', st.activeSubCat === 'kangji');

            if (st.activeSubCat === 'group') {
                // 스텔라이브 전체 단체 + 유닛 로고 카드
                const groupCards = [
                    { id: '__stellive_group__', name: '스텔라이브 단체', isGroup: true, logo: './assets/icons/logo_circle.png', isUnit: false, color: getEffectiveTabColor('stellive') },
                    { id: 'mystic', name: '미스틱', isUnitCard: true, logo: './assets/icons/members/mystic.png', isUnit: true, color: MEMBER_BUTTON_COLORS.kanna.color },
                    { id: 'everlys', name: '에버리스', isUnitCard: true, logo: './assets/icons/members/everlys.png', isUnit: true, color: MEMBER_BUTTON_COLORS.yuni.color },
                    { id: 'universe', name: '유니버스', isUnitCard: true, logo: './assets/icons/members/universe.png', isUnit: true, color: MEMBER_BUTTON_COLORS.g2.color },
                    { id: 'cliche', name: '클리셰', isUnitCard: true, logo: './assets/icons/members/cliche.png', isUnit: true, color: MEMBER_BUTTON_COLORS.g3.color },
                    { id: 'abyss', name: '어비스', isUnitCard: true, logo: './assets/icons/members/abyss.png', isUnit: true, color: MEMBER_BUTTON_COLORS.g4.color }
                ];
                groupCards.forEach(item => {
                    const isAct = item.isGroup ? st.isStelliveGroup : st.units.has(item.id);
                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = `pc-member-logo-card ${isAct ? 'active' : ''}`;
                    card.style.setProperty('--member-accent', item.color);
                    card.innerHTML = `
                        <div class="pc-member-logo-box ${item.isUnit ? 'is-unit-logo' : ''}">
                            <img class="pc-member-logo-img" src="${item.logo}" alt="${item.name}" loading="lazy">
                        </div>
                        <span class="pc-member-logo-name">${item.name}</span>
                    `;
                    card.addEventListener('click', () => {
                        st.isUnclassified = false;
                        st.customGroupId = null;
                        st.customSubId = null;
                        if (item.isGroup) {
                            st.isStelliveGroup = !st.isStelliveGroup;
                            if (st.isStelliveGroup) {
                                st.units.clear();
                                st.members.clear();
                            }
                        } else {
                            st.isStelliveGroup = false;
                            if (st.units.has(item.id)) {
                                st.units.delete(item.id);
                                (PC_PICKER_UNIT_MAP[item.id] || []).forEach(m => st.members.delete(m));
                            } else {
                                st.units.add(item.id);
                                (PC_PICKER_UNIT_MAP[item.id] || []).forEach(m => st.members.add(m));
                            }
                        }
                        syncPcUnifiedArtist(prefix);
                        renderPcUnifiedPicker(prefix);
                    });
                    gridEl.appendChild(card);
                });
            } else if (st.activeSubCat === 'kangji') {
                const card = document.createElement('button');
                card.type = 'button';
                const isAct = st.members.has('kangji');
                card.className = `pc-member-logo-card ${isAct ? 'active' : ''}`;
                card.style.setProperty('--member-accent', getEffectiveTabColor('kangji'));
                card.innerHTML = `<span class="pc-member-logo-name" style="padding:6px 0; font-size:0.86rem;">강지 (KANGJI)</span>`;
                card.addEventListener('click', () => {
                    st.isUnclassified = false;
                    st.isStelliveGroup = false;
                    st.customGroupId = null;
                    st.customSubId = null;
                    if (st.members.has('kangji')) st.members.delete('kangji');
                    else st.members.add('kangji');
                    syncPcUnifiedArtist(prefix);
                    renderPcUnifiedPicker(prefix);
                });
                gridEl.appendChild(card);
            } else {
                const items = SUB_FILTER_CONFIG[st.activeSubCat] || [];
                items.forEach(item => {
                    const isUnit = UNIT_LOGO_IDS.has(item.id);
                    const isAct = isUnit ? st.units.has(item.id) : st.members.has(item.id);
                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = `pc-member-logo-card ${isAct ? 'active' : ''}`;
                    const themeInfo = MEMBER_BUTTON_COLORS[item.id] || MEMBER_BUTTON_COLORS[st.activeSubCat] || MEMBER_BUTTON_COLORS.all;
                    card.style.setProperty('--member-accent', themeInfo.color);
                    const shortName = PC_MEMBER_SHORT_NAMES[item.id] || item.name;
                    card.innerHTML = `
                        <div class="pc-member-logo-box ${isUnit ? 'is-unit-logo' : ''}">
                            <img class="pc-member-logo-img" src="./assets/icons/members/${item.id}.png" alt="${shortName}" loading="lazy">
                        </div>
                        <span class="pc-member-logo-name">${shortName}</span>
                    `;
                    card.addEventListener('click', () => {
                        st.isUnclassified = false;
                        st.isStelliveGroup = false;
                        st.customGroupId = null;
                        st.customSubId = null;
                        if (isUnit) {
                            if (st.units.has(item.id)) {
                                st.units.delete(item.id);
                                (PC_PICKER_UNIT_MAP[item.id] || []).forEach(m => st.members.delete(m));
                            } else {
                                st.units.add(item.id);
                                (PC_PICKER_UNIT_MAP[item.id] || []).forEach(m => st.members.add(m));
                            }
                        } else {
                            if (st.members.has(item.id)) st.members.delete(item.id);
                            else st.members.add(item.id);
                        }
                        syncPcUnifiedArtist(prefix);
                        renderPcUnifiedPicker(prefix);
                    });
                    gridEl.appendChild(card);
                });
            }
        } else if (st.activeTab === 'unclassified') {
            subPillsEl.style.display = 'none';
            gridEl.style.display = 'block';
            gridEl.classList.remove('cols-2');
            gridEl.innerHTML = `<div class="pc-unified-unclassified-note">외부 아티스트 또는 미분류 곡으로 저장됩니다. 상단 아티스트 입력란에 가수명을 입력해주세요.</div>`;
        } else {
            const cg = (state.customGroups || []).find(g => g.id === st.activeTab);
            subPillsEl.style.display = 'flex';
            gridEl.style.display = 'none';
            gridEl.classList.remove('cols-2');

            if (cg) {
                const subItems = Array.isArray(cg.subItems) ? cg.subItems : [];
                const nonePill = document.createElement('button');
                nonePill.type = 'button';
                nonePill.className = `pc-filter-sub-pill ${!st.customSubId ? 'active' : ''}`;
                nonePill.style.setProperty('--pill-accent', cg.color || '#7c5cfc');
                nonePill.textContent = `${cg.name} (전체)`;
                nonePill.addEventListener('click', () => {
                    st.customSubId = null;
                    syncPcUnifiedArtist(prefix);
                    renderPcUnifiedPicker(prefix);
                });
                subPillsEl.appendChild(nonePill);

                subItems.forEach(sub => {
                    const isAct = st.customSubId === sub.id;
                    const pill = document.createElement('button');
                    pill.type = 'button';
                    const subColor = sub.color || cg.color || '#7c5cfc';
                    pill.className = `pc-filter-sub-pill ${isAct ? 'active' : ''}`;
                    pill.style.setProperty('--pill-accent', subColor);
                    pill.innerHTML = `<span class="pc-tab-color-dot" style="background:${isAct ? '#ffffff' : subColor};"></span><span>${sub.name}</span>`;
                    pill.addEventListener('click', () => {
                        st.customSubId = isAct ? null : sub.id;
                        syncPcUnifiedArtist(prefix);
                        renderPcUnifiedPicker(prefix);
                    });
                    subPillsEl.appendChild(pill);
                });
            }
        }

        // 3. 선택된 멤버/분류 요약 칩 바
        if (summaryEl) {
            summaryEl.innerHTML = '';
            const label = document.createElement('span');
            label.className = 'pc-unified-selected-label';
            label.textContent = '선택됨:';
            summaryEl.appendChild(label);

            let hasChip = false;
            const appendChip = (text, onRemove) => {
                hasChip = true;
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'pc-unified-selected-chip';
                chip.innerHTML = `<span>${text}</span><span>×</span>`;
                chip.addEventListener('click', () => {
                    onRemove();
                    syncPcUnifiedArtist(prefix);
                    renderPcUnifiedPicker(prefix);
                });
                summaryEl.appendChild(chip);
            };

            if (st.customGroupId) {
                const cg = (state.customGroups || []).find(g => g.id === st.customGroupId);
                if (cg) {
                    const sub = st.customSubId ? (cg.subItems || []).find(s => s.id === st.customSubId) : null;
                    appendChip(sub ? `${cg.name} · ${sub.name}` : cg.name, () => {
                        st.customGroupId = null;
                        st.customSubId = null;
                        st.activeTab = 'stellive';
                    });
                }
            } else if (st.isUnclassified) {
                appendChip('미분류 (외부 가수)', () => {
                    st.isUnclassified = false;
                    st.activeTab = 'stellive';
                });
            } else {
                if (st.isStelliveGroup) {
                    appendChip('스텔라이브 단체', () => { st.isStelliveGroup = false; });
                }
                st.units.forEach(u => {
                    appendChip(UNIT_NAMES_MAP[u] || PC_MEMBER_SHORT_NAMES[u] || u, () => {
                        st.units.delete(u);
                        (PC_PICKER_UNIT_MAP[u] || []).forEach(m => st.members.delete(m));
                    });
                });
                st.members.forEach(m => {
                    appendChip(PC_MEMBER_SHORT_NAMES[m] || MEMBER_NAMES_MAP[m] || m, () => {
                        st.members.delete(m);
                    });
                });
            }

            if (!hasChip) {
                const emptySpan = document.createElement('span');
                emptySpan.textContent = '선택된 멤버 없음 (상단 탭/카드를 클릭해 지정)';
                summaryEl.appendChild(emptySpan);
            }
        }
    }

    function initPcUnifiedPicker(prefix, artistInput) {
        const st = getPcPickerState(prefix);
        st.artistInput = artistInput || null;
        renderPcUnifiedPicker(prefix);
    }

    function refreshAllPcUnifiedPickers() {
        if (document.getElementById('add-picker-tabs')) renderPcUnifiedPicker('add');
        if (document.getElementById('edit-picker-tabs')) renderPcUnifiedPicker('edit');
    }

    function setPcUnifiedPickerState(prefix, { isStellive = false, isUnclassified = false, units = [], members = [], customGroupId = null, customSubId = null }, artistInput) {
        const st = getPcPickerState(prefix);
        if (artistInput) st.artistInput = artistInput;
        st.isStelliveGroup = !!isStellive;
        st.isUnclassified = !!isUnclassified;
        st.units = new Set(Array.isArray(units) ? units : []);
        st.members = new Set(Array.isArray(members) ? members : []);
        st.customGroupId = customGroupId || null;
        st.customSubId = customSubId || null;

        if (st.customGroupId && (state.customGroups || []).some(g => g.id === st.customGroupId)) {
            st.activeTab = st.customGroupId;
        } else if (st.isUnclassified) {
            st.activeTab = 'unclassified';
        } else {
            st.activeTab = 'stellive';
            if (st.isStelliveGroup || st.units.size > 0) {
                st.activeSubCat = 'group';
            } else if (st.members.has('kangji')) {
                st.activeSubCat = 'kangji';
            } else {
                const firstM = Array.from(st.members)[0];
                if (['yuni', 'huya', 'kanna'].includes(firstM)) st.activeSubCat = 'g1';
                else if (['hina', 'mashiro', 'lize', 'tabi'].includes(firstM)) st.activeSubCat = 'g2';
                else if (['shibuki', 'rin', 'nana', 'riko'].includes(firstM)) st.activeSubCat = 'g3';
                else if (['toa', 'rang', 'hiyori', 'mary'].includes(firstM)) st.activeSubCat = 'g4';
                else st.activeSubCat = 'g1';
            }
        }
        renderPcUnifiedPicker(prefix);
    }

    function applyDetectedToPcPicker(prefix, detected, artistInput) {
        const valid = (detected || []).filter(Boolean);
        const isGroup = valid.includes('group') || valid.length >= 6;
        const memberOnly = valid.filter(m => m !== 'group');
        if (isGroup) {
            setPcUnifiedPickerState(prefix, { isStellive: true, units: [], members: [] }, artistInput);
            if (artistInput) artistInput.value = '스텔라이브 (STELLIVE)';
        } else if (memberOnly.length > 0) {
            setPcUnifiedPickerState(prefix, { isStellive: false, units: [], members: memberOnly }, artistInput);
            syncPcUnifiedArtist(prefix, artistInput);
        }
    }

    function getPcUnifiedPickerData(prefix) {
        const st = getPcPickerState(prefix);
        if (st.customGroupId) {
            return {
                isStellive: false,
                isUnclassified: false,
                members: [],
                gen: 'custom',
                units: [],
                customGroupId: st.customGroupId,
                customSubId: st.customSubId || null
            };
        }
        if (st.isUnclassified) {
            return {
                isStellive: false,
                isUnclassified: true,
                members: [],
                gen: 'unclassified',
                units: [],
                customGroupId: null,
                customSubId: null
            };
        }
        if (st.isStelliveGroup && st.members.size === 0 && st.units.size === 0) {
            return {
                isStellive: true,
                isUnclassified: false,
                members: ['group'],
                gen: 'group',
                units: [],
                customGroupId: null,
                customSubId: null
            };
        }

        const checkedUnits = Array.from(st.units);
        const memberSet = new Set(st.members);
        checkedUnits.forEach(u => (PC_PICKER_UNIT_MAP[u] || []).forEach(m => memberSet.add(m)));
        let finalMembers = Array.from(memberSet);
        let gen = 'group';

        if (checkedUnits.length === 1 && finalMembers.length === 0) {
            const unit = checkedUnits[0];
            if (unit === 'everlys' || unit === 'mystic') gen = 'g1';
            else if (unit === 'universe') gen = 'g2';
            else if (unit === 'cliche') gen = 'g3';
            else if (unit === 'abyss') gen = 'g4';
            finalMembers = UNIT_MEMBERS_MAP[unit] || ['group'];
        } else if (finalMembers.length > 0) {
            const g1 = ['yuni', 'huya', 'kanna'];
            const g2 = ['hina', 'mashiro', 'lize', 'tabi'];
            const g3 = ['shibuki', 'rin', 'nana', 'riko'];
            const g4 = ['toa', 'rang', 'hiyori', 'mary'];

            if (finalMembers.every(m => g1.includes(m))) gen = 'g1';
            else if (finalMembers.every(m => g2.includes(m))) gen = 'g2';
            else if (finalMembers.every(m => g3.includes(m))) gen = 'g3';
            else if (finalMembers.every(m => g4.includes(m))) gen = 'g4';
            else if (finalMembers.length === 1 && finalMembers[0] === 'kangji') gen = 'kangji';
            else gen = 'group';
        } else {
            finalMembers = ['group'];
            gen = 'group';
        }

        return {
            isStellive: false,
            isUnclassified: false,
            members: finalMembers,
            gen: gen,
            units: checkedUnits,
            customGroupId: null,
            customSubId: null
        };
    }

    // 신곡 추가 모달
    function openAddSongModal() {
        dom.modalAddSong.classList.add('open');
        setPcUnifiedPickerState('add', { isStellive: false, units: [], members: [] }, document.getElementById('input-song-artist'));
        setPillSelectValue('add-type-pills', 'select-song-type', 'cover');
        setPillSelectValue('add-mood-pills', 'select-song-mood', 'none');
        if (dom.selectSongType) {
            dom.selectSongType.onchange = (e) => {
                if (dom.rowStreamTimestamps) {
                    dom.rowStreamTimestamps.style.display = e.target.value === 'stream' ? 'grid' : 'none';
                }
            };
        }
    }
    function closeAddSongModal() {
        dom.modalAddSong.classList.remove('open');
        dom.formAddSong.reset();
        if (dom.rowStreamTimestamps) dom.rowStreamTimestamps.style.display = 'none';
        setPcUnifiedPickerState('add', { isStellive: false, units: [], members: [] }, document.getElementById('input-song-artist'));
    }
    function handleAddSongSubmit(e) {
        e.preventDefault();
        const youtubeUrl = document.getElementById('input-yt-url').value;
        const title = document.getElementById('input-song-title').value;
        const artist = document.getElementById('input-song-artist').value;
        const originalArtist = document.getElementById('input-song-original-artist')?.value?.trim() || '';
        const publishedAt = document.getElementById('input-song-published-at')?.value || '';
        const type = document.getElementById('select-song-type').value;
        const mood = dom.selectSongMood ? dom.selectSongMood.value : 'none';
        const sabiStart = document.getElementById('input-sabi-start').value;
        const sabiEnd = document.getElementById('input-sabi-end').value;
        const streamStart = dom.inputStreamStart ? parseInt(dom.inputStreamStart.value, 10) || 0 : 0;
        const streamEnd = dom.inputStreamEnd ? parseInt(dom.inputStreamEnd.value, 10) || 0 : 0;

        // 참여 멤버 / 분류 선택 데이터 수집
        const memberData = getPcUnifiedPickerData('add');

        try {
            const newSong = window.addCustomSong({
                youtubeUrlOrId: youtubeUrl,
                title: title,
                artist: artist,
                originalArtist: originalArtist,
                publishedAt: publishedAt,
                type: type,
                mood: mood,
                members: memberData.members,
                gen: memberData.gen,
                customGroupId: memberData.customGroupId || undefined,
                customSubId: memberData.customSubId || undefined,
                streamStart: streamStart,
                streamEnd: streamEnd,
                sabiStart: parseInt(sabiStart, 10) || (type === 'stream' ? streamStart + 30 : 45),
                sabiEnd: parseInt(sabiEnd, 10) || (type === 'stream' ? streamStart + 70 : 80)
            });

            closeAddSongModal();
            refreshTrackList();
            showToast(`"${newSong.title}" 곡이 라이브러리에 등록되었습니다!`);
            player.playSong(newSong);
        } catch (err) {
            alert(err.message || '곡 추가 실패');
        }
    }

    // ===================================================================
    // 5.1 인페이지 플레이리스트 탭 제어 (요구사항 14)
    // ===================================================================
    function renderPlaylistsOverview() {
        state.currentPlaylistDetailId = null;
        const overview = document.getElementById('playlists-overview-container') || document.getElementById('playlists-overview-view');
        const detail = document.getElementById('playlist-detail-container') || document.getElementById('playlist-detail-view');
        const grid = document.getElementById('playlists-grid') || document.getElementById('playlists-grid-container');
        if (overview) overview.style.display = 'block';
        if (detail) detail.style.display = 'none';
        if (!grid) return;

        const playlists = window.StorageManager.getPlaylists();
        const allSongs = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(allSongs.map(s => [s.id, s]));

        const countBadge = document.getElementById('tab-playlist-count-text');
        if (countBadge) countBadge.textContent = `${playlists.length}개`;

        if (playlists.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-muted); background: var(--bg-card); border-radius: var(--radius-md); border: 1px dashed var(--border-subtle);">
                    <div style="margin-bottom: 12px; color: var(--text-muted);"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></div>
                    <h3 style="color: var(--text-primary); margin-bottom: 6px;">생성된 플레이리스트가 없습니다</h3>
                    <p style="font-size: 0.9rem;">곡 목록에서 원하는 곡들을 선택하여 플레이리스트에 담거나, 새 플레이리스트를 만들어보세요.</p>
                </div>
            `;
            return;
        }

        let html = '';
        playlists.forEach(pl => {
            const validSongs = (pl.songIds || []).map(id => songMap.get(id)).filter(Boolean);
            const firstSong = validSongs[0];
            const safeName = escapeHtml(pl.name);
            let coverHtml;
            if (firstSong) {
                coverHtml = `<img src="https://img.youtube.com/vi/${firstSong.youtubeId}/mqdefault.jpg" alt="${safeName}" loading="lazy" style="width:100%;height:100%;object-fit:cover;">`;
            } else {
                coverHtml = pl.isHistory
                    ? `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
                    : `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
            }

            const countText = pl.isHistory ? `${validSongs.length}곡 기록 (최근 100곡)` : `${validSongs.length}곡 수록`;

            html += `
                <div class="playlist-card ${pl.isHistory ? 'playlist-card-history' : ''}" data-pl-id="${escapeHtml(pl.id)}">
                    <div class="playlist-card-cover">
                        ${coverHtml}
                        <button class="playlist-card-play-btn" title="플레이리스트 바로 재생" onclick="event.stopPropagation(); playPlAction('${escapeHtml(pl.id)}')">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                        </button>
                    </div>
                    <div class="playlist-card-info">
                        <div class="playlist-card-title">${safeName}</div>
                        <div class="playlist-card-count">${countText}</div>
                    </div>
                </div>
            `;
        });
        grid.innerHTML = html;

        grid.querySelectorAll('.playlist-card').forEach(card => {
            card.addEventListener('click', () => {
                const plId = card.dataset.plId;
                openPlaylistDetail(plId);
            });
        });
    }

    function openPlaylistDetail(playlistId) {
        const playlists = window.StorageManager.getPlaylists();
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl) return;

        state.currentPlaylistDetailId = playlistId;
        const overview = document.getElementById('playlists-overview-container') || document.getElementById('playlists-overview-view');
        const detail = document.getElementById('playlist-detail-container') || document.getElementById('playlist-detail-view');
        if (overview) overview.style.display = 'none';
        if (detail) detail.style.display = 'block';

        const nameEl = document.getElementById('playlist-detail-title') || document.getElementById('playlist-detail-name');
        const countEl = document.getElementById('playlist-detail-sub') || document.getElementById('playlist-detail-count');
        const coverEl = document.getElementById('playlist-detail-cover');
        const trackListEl = document.getElementById('playlist-detail-tracks-list') || document.getElementById('playlist-detail-track-list');

        const btnDelete = document.getElementById('btn-pl-detail-delete');
        const btnAddTracks = document.getElementById('btn-pl-detail-add-tracks');
        const btnRename = document.getElementById('btn-pl-detail-rename');
        const btnClearHistory = document.getElementById('btn-pl-detail-clear-history');

        if (pl.isHistory) {
            if (btnAddTracks) btnAddTracks.style.display = 'none';
            if (btnRename) btnRename.style.display = 'none';
            if (btnDelete) btnDelete.style.display = 'none';
            if (btnClearHistory) btnClearHistory.style.display = 'inline-flex';
        } else {
            if (btnAddTracks) btnAddTracks.style.display = 'inline-flex';
            if (btnRename) btnRename.style.display = 'inline-flex';
            if (btnDelete) btnDelete.style.display = 'inline-flex';
            if (btnClearHistory) btnClearHistory.style.display = 'none';
        }

        const allSongs = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(allSongs.map(s => [s.id, s]));
        const plSongs = (pl.songIds || []).map(id => songMap.get(id)).filter(Boolean);

        if (nameEl) nameEl.textContent = pl.name;
        if (countEl) countEl.textContent = pl.isHistory ? `최근 감상 기록 총 ${plSongs.length}곡 (최대 100곡)` : `총 ${plSongs.length}곡 수록`;

        if (coverEl) {
            if (plSongs.length > 0) {
                coverEl.innerHTML = `<img src="https://img.youtube.com/vi/${plSongs[0].youtubeId}/mqdefault.jpg" alt="${escapeHtml(pl.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius-md);">`;
            } else {
                coverEl.innerHTML = pl.isHistory
                    ? `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
                    : `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
            }
        }

        if (plSongs.length === 0) {
            trackListEl.innerHTML = `
                <div style="padding: 40px; text-align: center; color: var(--text-muted);">
                    ${pl.isHistory ? '최근 감상한 곡 기록이 없습니다. 곡을 재생하면 자동으로 이곳에 최대 100곡까지 기록됩니다.' : '플레이리스트가 비어있습니다. [+ 곡 추가]를 눌러 원하는 곡을 담아보세요!'}
                </div>
            `;
        } else {
            let html = `
                <div class="tracks-table-header">
                    <div>#</div>
                    <div>곡 정보</div>
                    <div>유형</div>
                    <div>사비 구간</div>
                    <div>재생시간</div>
                    <div>관리</div>
                </div>
            `;
            plSongs.forEach((song, idx) => {
                const durationStr = formatTime(song.duration);
                const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
                const sabiStr = song.sabi ? `${formatTime(song.sabi.start)} ~ ${formatTime(song.sabi.end)}` : '전체';

                let plBadgeClass = 'badge-cover';
                let plBadgeText = 'COVER';
                if (song.type === 'original') {
                    plBadgeClass = 'badge-original';
                    plBadgeText = 'ORIGINAL';
                } else if (song.type === 'ost') {
                    plBadgeClass = 'badge-ost';
                    plBadgeText = 'OST';
                } else if (song.type === 'featuring') {
                    plBadgeClass = 'badge-featuring';
                    plBadgeText = 'FEAT';
                } else if (song.type === 'live') {
                    plBadgeClass = 'badge-live';
                    plBadgeText = '3D LIVE';
                } else if (song.type === 'stream') {
                    plBadgeClass = 'badge-stream';
                    plBadgeText = 'LIVE';
                }

                const isPlaying = player.currentSong && player.currentSong.id === song.id;

                html += `
                    <div class="track-row ${isPlaying ? 'playing active' : ''}" data-song-id="${song.id}" data-index="${idx}">
                        <div class="track-col-index">
                            <span class="track-number">${String(idx + 1).padStart(2, '0')}</span>
                        </div>
                        <div class="track-col-info">
                            <div class="track-thumb-box">
                                <img class="track-thumb-img" src="${thumbUrl}" alt="${escapeHtml(song.title)}" loading="lazy">
                                <div class="track-thumb-play-overlay">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                                </div>
                            </div>
                            <div class="track-title-meta">
                                <span class="track-title-text">${escapeHtml(song.title)}</span>
                                <span class="track-artist-text">${escapeHtml(song.artist)}</span>
                            </div>
                        </div>
                        <div>
                            <span class="badge-tag ${plBadgeClass}">${plBadgeText}</span>
                        </div>
                        <div class="track-col-sabi">
                            <span>${sabiStr}</span>
                        </div>
                        <div class="track-col-duration">${durationStr}</div>
                        <div class="track-col-actions">
                            <button class="btn-icon-action btn-remove-from-pl" data-song-id="${song.id}" title="${pl.isHistory ? '감상 기록에서 삭제' : '이 플레이리스트에서 제거'}" style="color: #f87171;">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                            </button>
                            ${!pl.isHistory ? `
                            <div class="playlist-drag-handle" data-index="${idx}" draggable="true" title="핸들을 잡고 드래그하여 순서 변경">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
                                </svg>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                `;
            });
            trackListEl.innerHTML = html;

            trackListEl.querySelectorAll('.track-row').forEach(row => {
                row.addEventListener('click', (e) => {
                    if (e.target.closest('.track-col-actions')) return;
                    const idx = parseInt(row.dataset.index, 10);
                    player.setQueue(plSongs, idx, true);
                });
            });

            trackListEl.querySelectorAll('.btn-remove-from-pl').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const sId = btn.dataset.songId;
                    window.StorageManager.removeSongFromPlaylist(playlistId, sId);
                    showToast(pl.isHistory ? '감상 기록에서 곡이 제거되었습니다.' : '플레이리스트에서 곡이 제거되었습니다.');
                    openPlaylistDetail(playlistId);
                });
            });

            // 플레이리스트 곡 순서 변경 (Drag & Drop 및 가장자리 Edge 연속 자동 스크롤)
            if (!pl.isHistory) {
                let plAutoScrollInterval = null;
                const stopPlAutoScroll = () => {
                    if (plAutoScrollInterval) {
                        clearInterval(plAutoScrollInterval);
                        plAutoScrollInterval = null;
                    }
                };

                trackListEl.querySelectorAll('.track-row').forEach(row => {
                    const handle = row.querySelector('.playlist-drag-handle');
                    if (handle) {
                        handle.setAttribute('draggable', 'true');
                        handle.addEventListener('dragstart', (e) => {
                            const fromSongId = row.dataset.songId;
                            row.classList.add('dragging');
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', fromSongId || '');
                        });
                        handle.addEventListener('dragend', () => {
                            stopPlAutoScroll();
                            trackListEl.querySelectorAll('.track-row').forEach(el => {
                                el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
                            });
                        });
                    }

                    row.addEventListener('dragover', (e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        const rect = row.getBoundingClientRect();
                        const midY = rect.top + rect.height / 2;
                        if (e.clientY < midY) {
                            row.classList.add('drag-over-top');
                            row.classList.remove('drag-over-bottom');
                        } else {
                            row.classList.add('drag-over-bottom');
                            row.classList.remove('drag-over-top');
                        }

                        // Edge 연속 자동 스크롤 (화면 상단/하단 80px 내 유지 시)
                        const edgeThreshold = 80;
                        if (e.clientY < edgeThreshold) {
                            if (!plAutoScrollInterval) {
                                plAutoScrollInterval = setInterval(() => {
                                    window.scrollBy(0, -14);
                                }, 16);
                            }
                        } else if (e.clientY > window.innerHeight - edgeThreshold) {
                            if (!plAutoScrollInterval) {
                                plAutoScrollInterval = setInterval(() => {
                                    window.scrollBy(0, 14);
                                }, 16);
                            }
                        } else {
                            stopPlAutoScroll();
                        }
                    });

                    row.addEventListener('dragleave', (e) => {
                        if (!row.contains(e.relatedTarget)) {
                            row.classList.remove('drag-over-top', 'drag-over-bottom');
                        }
                    });

                    row.addEventListener('drop', (e) => {
                        e.preventDefault();
                        stopPlAutoScroll();
                        const insertAfter = row.classList.contains('drag-over-bottom');
                        row.classList.remove('drag-over-top', 'drag-over-bottom');
                        const fromSongId = e.dataTransfer.getData('text/plain');
                        const toSongId = row.dataset.songId;

                        if (fromSongId && toSongId && fromSongId !== toSongId) {
                            window.StorageManager.reorderPlaylistSongsById(playlistId, fromSongId, toSongId, insertAfter);
                            openPlaylistDetail(playlistId);
                        }
                    });
                });
            }
        }
        if (window.syncPlDetailTopScrollbar) {
            setTimeout(window.syncPlDetailTopScrollbar, 20);
        }
    }

    // 플레이리스트 상세 액션 버튼들
    const btnBackToPlaylists = document.getElementById('btn-back-to-playlists');
    if (btnBackToPlaylists) {
        btnBackToPlaylists.addEventListener('click', () => renderPlaylistsOverview());
    }

    const btnPlDetailPlay = document.getElementById('btn-pl-detail-play-all') || document.getElementById('btn-pl-detail-play');
    if (btnPlDetailPlay) {
        btnPlDetailPlay.addEventListener('click', () => {
            if (state.currentPlaylistDetailId) playPlAction(state.currentPlaylistDetailId);
        });
    }

    const btnPlDetailShuffle = document.getElementById('btn-pl-detail-shuffle');
    if (btnPlDetailShuffle) {
        btnPlDetailShuffle.addEventListener('click', () => {
            if (!state.currentPlaylistDetailId) return;
            const playlists = window.StorageManager.getPlaylists();
            const pl = playlists.find(p => p.id === state.currentPlaylistDetailId);
            if (pl && pl.songIds && pl.songIds.length > 0) {
                const allSongs = window.getAllSongs();
                const songMap = new Map(allSongs.map(s => [s.id, s]));
                const plSongs = (pl.songIds || []).map(id => songMap.get(id)).filter(Boolean);
                const shuffled = [...plSongs];
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                player.setQueue(shuffled, 0, true);
                showToast(`"${pl.name}" ${shuffled.length}곡을 랜덤 재생합니다.`);
            }
        });
    }

    const btnPlDetailAddTracks = document.getElementById('btn-pl-detail-add-tracks');
    if (btnPlDetailAddTracks) {
        btnPlDetailAddTracks.addEventListener('click', () => {
            if (state.currentPlaylistDetailId) {
                openPlaylistAddTracksModal(state.currentPlaylistDetailId);
            }
        });
    }

    const btnPlDetailDelete = document.getElementById('btn-pl-detail-delete');
    if (btnPlDetailDelete) {
        btnPlDetailDelete.addEventListener('click', () => {
            if (state.currentPlaylistDetailId) deletePlAction(state.currentPlaylistDetailId);
        });
    }

    const btnPlDetailClearHistory = document.getElementById('btn-pl-detail-clear-history');
    if (btnPlDetailClearHistory) {
        btnPlDetailClearHistory.addEventListener('click', () => {
            if (confirm('최근 감상 기록을 모두 비우시겠습니까?')) {
                window.StorageManager.clearHistory();
                showToast('최근 감상 기록이 모두 지워졌습니다.');
                openPlaylistDetail('pl-history');
            }
        });
    }

    let createPlModalMode = 'create';
    let createPlModalTargetId = null;

    function openCreateOrRenamePlaylistModal(mode = 'create', targetPlId = null) {
        const modal = document.getElementById('modal-create-playlist');
        const titleEl = document.getElementById('create-pl-modal-title');
        const submitBtn = document.getElementById('btn-submit-create-playlist');
        const input = document.getElementById('input-modal-playlist-name');
        if (!modal || !input) return;

        createPlModalMode = mode;
        createPlModalTargetId = targetPlId;

        if (mode === 'rename' && targetPlId) {
            const playlists = window.StorageManager.getPlaylists(false);
            const targetPl = playlists.find(p => p.id === targetPlId);
            if (!targetPl) return;
            if (titleEl) titleEl.textContent = '플레이리스트 이름 변경';
            if (submitBtn) submitBtn.textContent = '변경하기';
            input.value = targetPl.name || '';
        } else {
            if (titleEl) titleEl.textContent = '새 플레이리스트 만들기';
            if (submitBtn) submitBtn.textContent = '만들기';
            input.value = '';
        }

        modal.classList.add('open');
        setTimeout(() => {
            input.focus();
            if (mode === 'rename') input.select();
        }, 40);
    }

    function closeCreateOrRenamePlaylistModal() {
        const modal = document.getElementById('modal-create-playlist');
        if (modal) modal.classList.remove('open');
        const input = document.getElementById('input-modal-playlist-name');
        if (input) input.value = '';
        createPlModalTargetId = null;
    }

    const modalCreatePlEl = document.getElementById('modal-create-playlist');
    const btnCloseCreatePl = document.getElementById('btn-close-create-playlist');
    const btnCancelCreatePl = document.getElementById('btn-cancel-create-playlist');
    const formModalCreatePl = document.getElementById('form-modal-create-playlist');
    if (btnCloseCreatePl) btnCloseCreatePl.addEventListener('click', closeCreateOrRenamePlaylistModal);
    if (btnCancelCreatePl) btnCancelCreatePl.addEventListener('click', closeCreateOrRenamePlaylistModal);
    if (modalCreatePlEl) {
        modalCreatePlEl.addEventListener('click', (e) => {
            if (e.target === modalCreatePlEl) closeCreateOrRenamePlaylistModal();
        });
    }
    if (formModalCreatePl) {
        formModalCreatePl.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('input-modal-playlist-name');
            const name = input ? input.value.trim() : '';
            if (!name) return;

            if (createPlModalMode === 'rename' && createPlModalTargetId) {
                const targetId = createPlModalTargetId;
                if (window.StorageManager.renamePlaylist(targetId, name)) {
                    showToast(`플레이리스트 이름이 "${name}"(으)로 변경되었습니다.`);
                    closeCreateOrRenamePlaylistModal();
                    openPlaylistDetail(targetId);
                }
            } else {
                window.StorageManager.createPlaylist(name);
                showToast(`플레이리스트 "${name}"가 생성되었습니다.`);
                closeCreateOrRenamePlaylistModal();
                renderPlaylistsOverview();
            }
        });
    }

    const btnPlDetailRename = document.getElementById('btn-pl-detail-rename');
    if (btnPlDetailRename) {
        btnPlDetailRename.addEventListener('click', () => {
            if (state.currentPlaylistDetailId && state.currentPlaylistDetailId !== 'pl-history') {
                openCreateOrRenamePlaylistModal('rename', state.currentPlaylistDetailId);
            }
        });
    }

    const btnCreatePlaylistTrigger = document.getElementById('btn-create-playlist-tab') || document.getElementById('btn-create-playlist-trigger');
    if (btnCreatePlaylistTrigger) {
        btnCreatePlaylistTrigger.addEventListener('click', () => {
            openCreateOrRenamePlaylistModal('create', null);
        });
    }

    window.renderPlaylistsOverview = renderPlaylistsOverview;
    window.openPlaylistDetail = openPlaylistDetail;

    window.playPlAction = function(playlistId) {
        const playlists = window.StorageManager.getPlaylists();
        const pl = playlists.find(p => p.id === playlistId);
        if (pl && pl.songIds && pl.songIds.length > 0) {
            const allSongs = window.getAllSongs();
            const songMap = new Map(allSongs.map(s => [s.id, s]));
            const plSongs = (pl.songIds || []).map(id => songMap.get(id)).filter(Boolean);
            if (plSongs.length > 0) {
                player.setQueue(plSongs, 0, true);
                showToast(`"${pl.name}" (${plSongs.length}곡)을 재생합니다.`);
            }
        } else {
            showToast('플레이리스트가 비어있습니다.');
        }
    };

    window.deletePlAction = function(playlistId) {
        if (playlistId === 'pl-history') {
            showToast('최근 감상 기록은 삭제할 수 없습니다.');
            return;
        }
        if (confirm('해당 플레이리스트를 삭제하시겠습니까?')) {
            state.currentPlaylistDetailId = null;
            window.StorageManager.deletePlaylist(playlistId);
            showToast('플레이리스트가 삭제되었습니다.');
            renderPlaylistsOverview();
        }
    };

    // ===================================================================
    // 5.2.1 재생목록에 곡 추가 탐색 모달 (Playlist Add Tracks Modal)
    // ===================================================================
    let plAddModalTargetId = null;
    let plAddSelectedSongIds = new Set();
    let plAddTypeFilter = 'all';
    let plAddMemberFilter = 'all';
    let plAddSearchQuery = '';

    function openPlaylistAddTracksModal(playlistId) {
        const playlists = window.StorageManager.getPlaylists(false);
        const targetPl = playlists.find(p => p.id === playlistId);
        if (!targetPl) return;

        plAddModalTargetId = playlistId;
        plAddSelectedSongIds = new Set();
        plAddTypeFilter = 'all';
        plAddMemberFilter = 'all';
        plAddSearchQuery = '';

        const modal = document.getElementById('modal-playlist-add-tracks');
        if (!modal) return;

        const titleEl = document.getElementById('pl-add-modal-title');
        const subEl = document.getElementById('pl-add-modal-subtitle');
        if (titleEl) titleEl.textContent = `"${targetPl.name}"에 곡 추가`;
        if (subEl) subEl.textContent = `현재 ${(targetPl.songIds || []).length}곡 수록됨 · 추가할 곡을 선택하세요`;

        const searchInput = document.getElementById('pl-add-search-input');
        const searchClear = document.getElementById('pl-add-search-clear');
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.style.display = 'none';

        document.querySelectorAll('#pl-add-type-filters button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === 'all');
        });
        document.querySelectorAll('#pl-add-member-filters button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.member === 'all');
        });

        renderPlaylistAddTracksList();
        updatePlaylistAddModalActions();
        modal.classList.add('open');
    }

    function closePlaylistAddTracksModal() {
        const modal = document.getElementById('modal-playlist-add-tracks');
        if (modal) modal.classList.remove('open');
        plAddModalTargetId = null;
        plAddSelectedSongIds.clear();
    }

    function getFilteredSongsForAddModal() {
        const allSongs = window.getAllSongs ? window.getAllSongs() : [];
        const q = (plAddSearchQuery || '').trim().toLowerCase();

        return allSongs.filter(song => {
            // 유형 필터 (피처링 & OST 통합 지원)
            if (plAddTypeFilter !== 'all') {
                if (plAddTypeFilter === 'featuring') {
                    if (song.type !== 'featuring' && song.type !== 'ost') return false;
                } else if (song.type !== plAddTypeFilter) {
                    return false;
                }
            }

            // 멤버/기수 필터
            if (plAddMemberFilter !== 'all') {
                const members = song.members || [];
                if (plAddMemberFilter === 'gen-g1') {
                    if (!['kanna', 'yuni', 'huya'].some(m => members.includes(m))) return false;
                } else if (plAddMemberFilter === 'gen-g2') {
                    if (!['hina', 'mashiro', 'lize', 'tabi'].some(m => members.includes(m))) return false;
                } else if (plAddMemberFilter === 'gen-g3') {
                    if (!['shibuki', 'rin', 'nana', 'riko'].some(m => members.includes(m))) return false;
                } else if (plAddMemberFilter === 'gen-g4') {
                    if (!['toa', 'rang', 'hiyori', 'mary'].some(m => members.includes(m))) return false;
                } else {
                    if (!members.includes(plAddMemberFilter)) return false;
                }
            }

            // 검색어 필터
            if (q) {
                const title = (song.title || '').toLowerCase();
                const artist = (song.artist || '').toLowerCase();
                const orig = (song.originalArtist || '').toLowerCase();
                if (!title.includes(q) && !artist.includes(q) && !orig.includes(q)) {
                    return false;
                }
            }

            return true;
        });
    }

    const PL_ADD_PAGE_SIZE = 50;
    let plAddFilteredCache = [];
    let plAddRenderedCount = 0;
    let plAddAlreadySet = new Set();
    let plAddSentinelObserver = null;
    let plAddDelegationBound = false;

    function buildPlAddTrackItemHtml(song, alreadySongIds) {
        const isAlready = alreadySongIds.has(song.id);
        const isChecked = plAddSelectedSongIds.has(song.id);
        const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        const durationStr = formatTime(song.duration);

        return `
            <div class="pl-add-track-item ${isChecked ? 'selected' : ''} ${isAlready ? 'already-added' : ''}" data-song-id="${escapeHtml(song.id)}">
                <input type="checkbox" class="pl-add-checkbox" ${isAlready ? 'disabled checked' : (isChecked ? 'checked' : '')} style="cursor: pointer;">
                <img class="pl-add-thumb" src="${thumbUrl}" alt="${escapeHtml(song.title)}" loading="lazy">
                <div class="pl-add-meta">
                    <div class="pl-add-title">${escapeHtml(song.title)}</div>
                    <div class="pl-add-artist">${escapeHtml(song.artist)}${song.originalArtist ? ' · ' + escapeHtml(song.originalArtist) : ''}</div>
                </div>
                <div style="font-size: 0.78rem; color: var(--text-muted); margin-right: 8px;">${durationStr}</div>
                ${isAlready ? '<span class="badge-already-in-pl">✓ 이미 수록됨</span>' : ''}
            </div>
        `;
    }

    function appendNextPlAddPage() {
        const listEl = document.getElementById('pl-add-tracks-list');
        if (!listEl || plAddRenderedCount >= plAddFilteredCache.length) return;
        const nextEnd = Math.min(plAddRenderedCount + PL_ADD_PAGE_SIZE, plAddFilteredCache.length);
        let chunk = '';
        for (let i = plAddRenderedCount; i < nextEnd; i++) {
            chunk += buildPlAddTrackItemHtml(plAddFilteredCache[i], plAddAlreadySet);
        }
        const sentinel = document.getElementById('pl-add-tracks-sentinel');
        if (sentinel) sentinel.insertAdjacentHTML('beforebegin', chunk);
        else listEl.insertAdjacentHTML('beforeend', chunk);
        plAddRenderedCount = nextEnd;

        if (sentinel) {
            if (plAddRenderedCount >= plAddFilteredCache.length) {
                sentinel.remove();
            } else {
                sentinel.textContent = `${plAddRenderedCount} / ${plAddFilteredCache.length}곡 표시 중 · 스크롤 시 더 불러옴`;
            }
        }
    }

    function renderPlaylistAddTracksList() {
        const listEl = document.getElementById('pl-add-tracks-list');
        if (!listEl || !plAddModalTargetId) return;

        if (plAddSentinelObserver) {
            plAddSentinelObserver.disconnect();
            plAddSentinelObserver = null;
        }

        const playlists = window.StorageManager.getPlaylists(false);
        const targetPl = playlists.find(p => p.id === plAddModalTargetId);
        plAddAlreadySet = new Set(targetPl ? (targetPl.songIds || []) : []);

        plAddFilteredCache = getFilteredSongsForAddModal();

        const filteredCountEl = document.getElementById('pl-add-filtered-count');
        if (filteredCountEl) filteredCountEl.textContent = `(검색 결과 ${plAddFilteredCache.length}곡)`;

        if (plAddFilteredCache.length === 0) {
            plAddRenderedCount = 0;
            listEl.innerHTML = `
                <div style="padding: 40px; text-align: center; color: var(--text-muted);">
                    조건에 일치하는 곡이 없습니다.
                </div>
            `;
            return;
        }

        const initialEnd = Math.min(PL_ADD_PAGE_SIZE, plAddFilteredCache.length);
        let html = '';
        for (let i = 0; i < initialEnd; i++) {
            html += buildPlAddTrackItemHtml(plAddFilteredCache[i], plAddAlreadySet);
        }
        if (plAddFilteredCache.length > initialEnd) {
            html += `<div class="tracks-load-sentinel" id="pl-add-tracks-sentinel">${initialEnd} / ${plAddFilteredCache.length}곡 표시 중 · 스크롤 시 더 불러옴</div>`;
        }
        plAddRenderedCount = initialEnd;
        listEl.innerHTML = html;

        if (!plAddDelegationBound) {
            plAddDelegationBound = true;
            listEl.addEventListener('click', (e) => {
                const row = e.target.closest('.pl-add-track-item');
                if (!row) return;
                const songId = row.dataset.songId;
                if (plAddAlreadySet.has(songId)) return;

                const checkbox = row.querySelector('.pl-add-checkbox');
                if (e.target !== checkbox) {
                    checkbox.checked = !checkbox.checked;
                }

                if (checkbox.checked) {
                    plAddSelectedSongIds.add(songId);
                    row.classList.add('selected');
                } else {
                    plAddSelectedSongIds.delete(songId);
                    row.classList.remove('selected');
                }
                updatePlaylistAddModalActions();
            });
        }

        const sentinel = document.getElementById('pl-add-tracks-sentinel');
        if (sentinel && 'IntersectionObserver' in window) {
            plAddSentinelObserver = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    appendNextPlAddPage();
                }
            }, { root: listEl, rootMargin: '240px 0px' });
            plAddSentinelObserver.observe(sentinel);
        }
    }

    function updatePlaylistAddModalActions() {
        const badge = document.getElementById('pl-add-selected-badge');
        const confirmBtn = document.getElementById('btn-confirm-pl-add-tracks');
        const confirmText = document.getElementById('btn-confirm-pl-add-text');

        const count = plAddSelectedSongIds.size;
        if (badge) badge.textContent = `${count}곡`;
        if (confirmBtn) {
            confirmBtn.disabled = count === 0;
            if (count > 0) {
                confirmBtn.style.opacity = '1';
                confirmBtn.style.pointerEvents = 'auto';
            } else {
                confirmBtn.style.opacity = '0.5';
                confirmBtn.style.pointerEvents = 'none';
            }
        }
        if (confirmText) {
            confirmText.textContent = count > 0 ? `선택한 ${count}곡 추가하기` : '선택한 곡 추가하기';
        }
    }

    // 곡 추가 모달 이벤트 바인딩
    const btnClosePlAddTracks = document.getElementById('btn-close-pl-add-tracks');
    if (btnClosePlAddTracks) btnClosePlAddTracks.addEventListener('click', closePlaylistAddTracksModal);

    const btnCancelPlAddTracks = document.getElementById('btn-cancel-pl-add-tracks');
    if (btnCancelPlAddTracks) btnCancelPlAddTracks.addEventListener('click', closePlaylistAddTracksModal);

    const modalPlAddTracks = document.getElementById('modal-playlist-add-tracks');
    if (modalPlAddTracks) {
        modalPlAddTracks.addEventListener('click', (e) => {
            if (e.target === modalPlAddTracks) closePlaylistAddTracksModal();
        });
    }

    const inputPlAddSearch = document.getElementById('pl-add-search-input');
    const btnPlAddSearchClear = document.getElementById('pl-add-search-clear');
    if (inputPlAddSearch) {
        inputPlAddSearch.addEventListener('input', (e) => {
            plAddSearchQuery = e.target.value;
            if (btnPlAddSearchClear) btnPlAddSearchClear.style.display = plAddSearchQuery ? 'block' : 'none';
            renderPlaylistAddTracksList();
        });
    }
    if (btnPlAddSearchClear) {
        btnPlAddSearchClear.addEventListener('click', () => {
            if (inputPlAddSearch) inputPlAddSearch.value = '';
            plAddSearchQuery = '';
            btnPlAddSearchClear.style.display = 'none';
            renderPlaylistAddTracksList();
        });
    }

    document.querySelectorAll('#pl-add-type-filters button').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#pl-add-type-filters button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            plAddTypeFilter = btn.dataset.type || 'all';
            renderPlaylistAddTracksList();
        });
    });

    document.querySelectorAll('#pl-add-member-filters button').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#pl-add-member-filters button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            plAddMemberFilter = btn.dataset.member || 'all';
            renderPlaylistAddTracksList();
        });
    });

    const btnPlAddSelectAll = document.getElementById('btn-pl-add-select-all');
    if (btnPlAddSelectAll) {
        btnPlAddSelectAll.addEventListener('click', () => {
            if (!plAddModalTargetId) return;
            const playlists = window.StorageManager.getPlaylists(false);
            const targetPl = playlists.find(p => p.id === plAddModalTargetId);
            const alreadySongIds = new Set(targetPl ? (targetPl.songIds || []) : []);
            const filtered = getFilteredSongsForAddModal();

            filtered.forEach(song => {
                if (!alreadySongIds.has(song.id)) {
                    plAddSelectedSongIds.add(song.id);
                }
            });
            renderPlaylistAddTracksList();
            updatePlaylistAddModalActions();
        });
    }

    const btnPlAddDeselectAll = document.getElementById('btn-pl-add-deselect-all');
    if (btnPlAddDeselectAll) {
        btnPlAddDeselectAll.addEventListener('click', () => {
            plAddSelectedSongIds.clear();
            renderPlaylistAddTracksList();
            updatePlaylistAddModalActions();
        });
    }

    const btnConfirmPlAddTracks = document.getElementById('btn-confirm-pl-add-tracks');
    if (btnConfirmPlAddTracks) {
        btnConfirmPlAddTracks.addEventListener('click', () => {
            if (plAddSelectedSongIds.size === 0 || !plAddModalTargetId) return;
            const targetId = plAddModalTargetId;
            const count = plAddSelectedSongIds.size;
            window.StorageManager.addSongsToPlaylist(targetId, Array.from(plAddSelectedSongIds));
            showToast(`선택한 ${count}곡이 플레이리스트에 추가되었습니다!`);
            closePlaylistAddTracksModal();
            openPlaylistDetail(targetId);
        });
    }

    // ===================================================================
    // 5.2 플레이리스트 담기 선택 모달 (Select Playlist Modal)
    // ===================================================================
    let pendingSongIdsForPlaylist = [];

    function renderSelectPlaylistItems() {
        const container = document.getElementById('select-playlist-items');
        const countLabel = document.getElementById('select-playlist-count-label');
        if (!container) return;

        // 항상 최신 플레이리스트 목록 조회 (사용자 생성 플리를 상단에 우선 배치)
        if (window.StorageManager && window.StorageManager._memCache) {
            window.StorageManager._memCache.playlists = null;
        }
        const rawPlaylists = window.StorageManager.getPlaylists(false);
        const defaultIds = new Set(['pl-originals', 'pl-chill']);
        const customPlaylists = rawPlaylists.filter(p => !defaultIds.has(p.id));
        const builtinPlaylists = rawPlaylists.filter(p => defaultIds.has(p.id));
        const playlists = [...customPlaylists, ...builtinPlaylists];

        if (countLabel) {
            countLabel.textContent = `기존 플레이리스트 선택 (${playlists.length}개):`;
        }

        if (playlists.length === 0) {
            container.innerHTML = '<div style="padding: 12px; color: var(--text-muted); font-size: 0.85rem;">기존 플레이리스트가 없습니다. 위에서 새로 만들어보세요!</div>';
            return;
        }

        const allSongs = window.getAllSongs ? window.getAllSongs() : [];
        const validSongIds = new Set(allSongs.map(s => s.id));
        const singleTargetId = pendingSongIdsForPlaylist.length === 1 ? pendingSongIdsForPlaylist[0] : null;

        let html = '';
        playlists.forEach(pl => {
            const validCount = (pl.songIds || []).filter(id => validSongIds.has(id)).length;
            const alreadyHas = singleTargetId ? (pl.songIds || []).includes(singleTargetId) : false;
            html += `
                <div class="select-pl-item" data-pl-id="${escapeHtml(pl.id)}">
                    <div class="select-pl-item-info">
                        <div class="select-pl-item-title">${escapeHtml(pl.name)}${alreadyHas ? '<span class="select-pl-item-badge">✓ 이미 수록됨</span>' : ''}</div>
                        <div style="font-size: 0.78rem; color: var(--text-muted);">${validCount}곡 수록</div>
                    </div>
                    <button type="button" class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem; flex-shrink: 0; white-space: nowrap;">${alreadyHas ? '수록됨' : '이 목록에 담기'}</button>
                </div>
            `;
        });
        container.innerHTML = html;

        container.querySelectorAll('.select-pl-item').forEach(item => {
            item.addEventListener('click', () => {
                const plId = item.dataset.plId;
                const targetPl = playlists.find(p => p.id === plId);
                const plTitle = targetPl ? targetPl.name : '플레이리스트';
                const totalReq = pendingSongIdsForPlaylist.length;
                const addedCount = window.StorageManager.addSongsToPlaylist(plId, pendingSongIdsForPlaylist);

                if (addedCount === 0) {
                    showToast(`이미 "${plTitle}"에 수록되어 있습니다.`);
                } else if (addedCount < totalReq) {
                    showToast(`"${plTitle}"에 ${addedCount}곡 추가되었습니다 (중복 ${totalReq - addedCount}곡 제외).`);
                } else {
                    showToast(`"${plTitle}"에 ${addedCount}곡이 추가되었습니다!`);
                }

                closeSelectPlaylistModal();
                clearSongSelection();
                if (state.activeView === 'playlists') {
                    const detailContainer = document.getElementById('playlist-detail-container');
                    const isDetailVisible = detailContainer && detailContainer.style.display !== 'none';
                    if (state.currentPlaylistDetailId && isDetailVisible) {
                        openPlaylistDetail(state.currentPlaylistDetailId);
                    } else {
                        renderPlaylistsOverview();
                    }
                }
            });
        });
    }

    function openSelectPlaylistModal(songIds) {
        pendingSongIdsForPlaylist = Array.isArray(songIds) ? songIds : [];
        const modal = document.getElementById('modal-select-playlist');
        if (!modal) return;

        renderSelectPlaylistItems();
        modal.classList.add('open');
    }
    window.openSelectPlaylistModal = openSelectPlaylistModal;

    function closeSelectPlaylistModal() {
        const modal = document.getElementById('modal-select-playlist');
        if (modal) modal.classList.remove('open');
        const nameInput = document.getElementById('input-quick-playlist-name');
        if (nameInput) nameInput.value = '';
    }

    const modalSelectPlBackdrop = document.getElementById('modal-select-playlist');
    if (modalSelectPlBackdrop) {
        modalSelectPlBackdrop.addEventListener('click', (e) => {
            if (e.target === modalSelectPlBackdrop) closeSelectPlaylistModal();
        });
    }

    const btnCloseSelectPlaylist = document.getElementById('btn-close-select-playlist');
    if (btnCloseSelectPlaylist) {
        btnCloseSelectPlaylist.addEventListener('click', closeSelectPlaylistModal);
    }

    const formQuickCreatePl = document.getElementById('form-quick-create-playlist');
    if (formQuickCreatePl) {
        formQuickCreatePl.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('input-quick-playlist-name');
            const name = nameInput ? nameInput.value.trim() : '';
            if (!name) return;
            window.StorageManager.createPlaylist(name, pendingSongIdsForPlaylist);
            showToast(`새 플레이리스트 "${name}"에 ${pendingSongIdsForPlaylist.length}곡이 추가되었습니다!`);
            closeSelectPlaylistModal();
            clearSongSelection();
            if (state.activeView === 'playlists') {
                const detailContainer = document.getElementById('playlist-detail-container');
                const isDetailVisible = detailContainer && detailContainer.style.display !== 'none';
                if (state.currentPlaylistDetailId && isDetailVisible) {
                    openPlaylistDetail(state.currentPlaylistDetailId);
                } else {
                    renderPlaylistsOverview();
                }
            }
        });
    }

    // ===================================================================
    // 5.3 시각적 사비(후렴구) 구간 편집 모달 (Sabi Range Editor)
    // ===================================================================
    let currentSabiSong = null;
    let sabiPreviewTimer = null;

    function openSabiEditor(song) {
        currentSabiSong = song;
        const modal = document.getElementById('modal-sabi-editor');
        if (!modal || !song) return;

        const thumb = document.getElementById('sabi-editor-thumb');
        const title = document.getElementById('sabi-editor-title');
        const artist = document.getElementById('sabi-editor-artist');
        const duration = song.duration || 210;

        if (thumb) thumb.src = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        if (title) title.textContent = song.title;
        if (artist) artist.textContent = song.artist;

        const sliderStart = document.getElementById('sabi-slider-start');
        const sliderEnd = document.getElementById('sabi-slider-end');
        const endLabel = document.getElementById('sabi-timeline-end-label');

        const initialSabi = song.sabi || { start: Math.floor(duration * 0.25), end: Math.floor(duration * 0.25) + 35 };
        const sStart = Math.min(initialSabi.start, duration - 10);
        const sEnd = Math.min(initialSabi.end, duration);

        if (sliderStart) {
            sliderStart.max = duration - 5;
            sliderStart.value = sStart;
        }
        if (sliderEnd) {
            sliderEnd.max = duration;
            sliderEnd.value = sEnd;
        }
        if (endLabel) endLabel.textContent = formatTime(duration);

        updateSabiEditorVisuals();
        modal.classList.add('open');
    }

    function updateSabiEditorVisuals() {
        if (!currentSabiSong) return;
        const duration = currentSabiSong.duration || 210;
        const sliderStart = document.getElementById('sabi-slider-start');
        const sliderEnd = document.getElementById('sabi-slider-end');
        let start = parseInt(sliderStart?.value || 45, 10);
        let end = parseInt(sliderEnd?.value || 80, 10);

        if (start >= end) {
            end = Math.min(duration, start + 5);
            if (sliderEnd) sliderEnd.value = end;
        }

        const leftPercent = (start / duration) * 100;
        const widthPercent = Math.max(2, ((end - start) / duration) * 100);

        const region = document.getElementById('sabi-highlight-region');
        if (region) {
            region.style.left = `${leftPercent}%`;
            region.style.width = `${widthPercent}%`;
        }

        const valStart = document.getElementById('sabi-val-start');
        const valEnd = document.getElementById('sabi-val-end');
        const durBadge = document.getElementById('sabi-duration-badge');

        if (valStart) valStart.textContent = formatTime(start);
        if (valEnd) valEnd.textContent = formatTime(end);
        if (durBadge) durBadge.textContent = `구간 길이: ${end - start}초`;
    }

    function closeSabiEditor() {
        const modal = document.getElementById('modal-sabi-editor');
        if (modal) modal.classList.remove('open');
        if (sabiPreviewTimer) {
            clearTimeout(sabiPreviewTimer);
            sabiPreviewTimer = null;
        }
        currentSabiSong = null;
    }

    const sliderSabiStart = document.getElementById('sabi-slider-start');
    if (sliderSabiStart) {
        sliderSabiStart.addEventListener('input', () => updateSabiEditorVisuals());
    }
    const sliderSabiEnd = document.getElementById('sabi-slider-end');
    if (sliderSabiEnd) {
        sliderSabiEnd.addEventListener('input', () => updateSabiEditorVisuals());
    }

    document.querySelectorAll('.btn-chip-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.btn-chip-preset').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const dur = parseInt(btn.dataset.dur, 10) || 35;
            const sliderStart = document.getElementById('sabi-slider-start');
            const sliderEnd = document.getElementById('sabi-slider-end');
            if (!sliderStart || !sliderEnd || !currentSabiSong) return;
            const start = parseInt(sliderStart.value, 10);
            const duration = currentSabiSong.duration || 210;
            const end = Math.min(duration, start + dur);
            sliderEnd.value = end;
            updateSabiEditorVisuals();
        });
    });

    const btnSabiPreview = document.getElementById('btn-sabi-preview');
    if (btnSabiPreview) {
        btnSabiPreview.addEventListener('click', () => {
            if (!currentSabiSong) return;
            const sliderStart = document.getElementById('sabi-slider-start');
            const sliderEnd = document.getElementById('sabi-slider-end');
            const start = parseInt(sliderStart?.value || 45, 10);
            const end = parseInt(sliderEnd?.value || 80, 10);
            const durMs = (end - start) * 1000;

            player.playSong(currentSabiSong);
            player.seekTo(start);
            showToast(`[${currentSabiSong.title}] 사비 구간(${end - start}초)을 미리 듣습니다.`);

            if (sabiPreviewTimer) clearTimeout(sabiPreviewTimer);
            sabiPreviewTimer = setTimeout(() => {
                player.pause();
                showToast('사비 구간 미리듣기가 완료되었습니다.');
            }, durMs);
        });
    }

    const btnSaveSabiEditor = document.getElementById('btn-save-sabi-editor');
    if (btnSaveSabiEditor) {
        btnSaveSabiEditor.addEventListener('click', () => {
            if (!currentSabiSong) return;
            const sliderStart = document.getElementById('sabi-slider-start');
            const sliderEnd = document.getElementById('sabi-slider-end');
            const start = parseInt(sliderStart?.value || 45, 10);
            const end = parseInt(sliderEnd?.value || 80, 10);

            const updatedSabi = { start, end, title: '사용자 맞춤 사비' };
            window.StorageManager.saveCustomSabi(currentSabiSong.id, updatedSabi);
            currentSabiSong.sabi = updatedSabi;

            if (player.currentSong && player.currentSong.id === currentSabiSong.id) {
                player.currentSong.sabi = updatedSabi;
                updatePlayerUIState();
            }

            showToast(`"${currentSabiSong.title}"의 사비 구간이 저장되었습니다!`);
            closeSabiEditor();
            refreshTrackList();
        });
    }

    const btnSabiReset = document.getElementById('btn-sabi-reset');
    if (btnSabiReset) {
        btnSabiReset.addEventListener('click', () => {
            if (!currentSabiSong) return;
            if (window.StorageManager && typeof window.StorageManager.deleteCustomSabi === 'function') {
                window.StorageManager.deleteCustomSabi(currentSabiSong.id);
            }
            const baseCatalog = (typeof window.DEFAULT_SONGS !== 'undefined' && Array.isArray(window.DEFAULT_SONGS))
                ? window.DEFAULT_SONGS.find(s => s.id === currentSabiSong.id)
                : null;
            const defaultSabi = baseCatalog && baseCatalog.sabi ? { ...baseCatalog.sabi } : null;
            currentSabiSong.sabi = defaultSabi;
            if (player.currentSong && player.currentSong.id === currentSabiSong.id) {
                player.currentSong.sabi = defaultSabi;
                updatePlayerUIState();
            }
            showToast('사비 구간이 기본값으로 복원되었습니다.');
            closeSabiEditor();
            refreshTrackList();
        });
    }

    const btnCloseSabiEditor = document.getElementById('btn-close-sabi-editor');
    if (btnCloseSabiEditor) btnCloseSabiEditor.addEventListener('click', closeSabiEditor);
    const btnCancelSabiEditor = document.getElementById('btn-cancel-sabi-editor');
    if (btnCancelSabiEditor) btnCancelSabiEditor.addEventListener('click', closeSabiEditor);

    // ===================================================================
    // 5.4 인페이지 설정 탭 제어 (Settings Tab View)
    // ===================================================================
    let lastPcCrossfadeVal = 5;
    function loadSettingsView() {
        const settings = window.StorageManager.getSettings();
        const rawCf = settings.crossfade !== undefined ? Number(settings.crossfade) : 5;
        const crossfadeVal = (!Number.isFinite(rawCf) || rawCf <= 0) ? 0 : Math.max(3, Math.min(15, Math.round(rawCf)));
        lastPcCrossfadeVal = crossfadeVal;
        const sabiDurVal = settings.sabiDuration !== undefined ? settings.sabiDuration : 35;
        const engineVal = settings.engineMode || settings.engine || 'audio';

        const sliderCrossfade = document.getElementById('setting-crossfade-slider');
        const badgeCrossfade = document.getElementById('setting-crossfade-val');
        if (sliderCrossfade) sliderCrossfade.value = crossfadeVal;
        if (badgeCrossfade) badgeCrossfade.textContent = crossfadeVal === 0 ? '0초 (꺼짐)' : `${crossfadeVal}초`;

        const sliderSabiDur = document.getElementById('setting-sabi-dur-slider');
        const badgeSabiDur = document.getElementById('setting-sabi-dur-val');
        if (sliderSabiDur) sliderSabiDur.value = sabiDurVal;
        if (badgeSabiDur) badgeSabiDur.textContent = `${sabiDurVal}초`;

        const selectEngine = document.getElementById('setting-engine-select');
        if (selectEngine) selectEngine.value = engineVal;

        const isPcDesktopClient = isLocalDesktopServer();
        const ytHostRow = document.getElementById('pc-yt-host-settings-row');
        if (ytHostRow) {
            ytHostRow.style.display = isPcDesktopClient ? 'none' : '';
        }
        const btnPcRestoreToggle = document.getElementById('btn-pc-open-restore');
        if (btnPcRestoreToggle) {
            btnPcRestoreToggle.style.display = isPcDesktopClient ? '' : 'none';
        }

        const ytStdCheck = document.getElementById('setting-yt-standard-host');
        if (ytStdCheck) ytStdCheck.checked = !!settings.ytStandardHost;

        if (typeof renderPcSettingsFilterManager === 'function') {
            renderPcSettingsFilterManager();
        }
        refreshPcAudioCacheStats();
        refreshPcTraySetting();
        refreshPcUpdateInfoUI();
    }

    async function refreshPcAudioCacheStats() {
        const card = document.getElementById('pc-audio-cache-card');
        const statsEl = document.getElementById('pc-audio-cache-stats');
        const isDesktop = isLocalDesktopServer();
        if (card) card.style.display = isDesktop ? '' : 'none';
        if (!isDesktop || !statsEl) return;
        try {
            const r = await fetch(`/api/audio/cache/stats?t=${Date.now()}`, { cache: 'no-store' });
            if (!r.ok) return;
            const d = await r.json();
            if (d && d.ok) {
                const usedMb = (Number(d.bytes || 0) / (1024 * 1024)).toFixed(1);
                const limitMb = Math.round(Number(d.limitBytes || 524288000) / (1024 * 1024));
                const count = Number(d.count || 0);
                statsEl.textContent = `사용 중: ${usedMb} MB / ${limitMb} MB (${count}곡)`;
            }
        } catch (_) {}
    }

    async function refreshPcTraySetting() {
        const chk = document.getElementById('setting-pc-minimize-to-tray');
        if (!chk) return;
        try {
            if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.get_tray_setting === 'function') {
                const res = await window.pywebview.api.get_tray_setting();
                if (res && typeof res.minimizeToTray === 'boolean') {
                    chk.checked = res.minimizeToTray;
                }
            }
        } catch (_) {}
    }

    const btnPcClearAudioCache = document.getElementById('btn-pc-clear-audio-cache');
    if (btnPcClearAudioCache) {
        btnPcClearAudioCache.addEventListener('click', async () => {
            if (!isLocalDesktopServer()) return;
            if (!confirm('저장된 로컬 디스크 오디오 스트리밍 캐시를 모두 비울까요?')) return;
            btnPcClearAudioCache.disabled = true;
            try {
                const r = await fetch('/api/audio/cache/clear', {
                    method: 'POST',
                    headers: getLocalApiHeaders()
                });
                if (r.ok) {
                    const d = await r.json();
                    showToast(`오디오 캐시 ${d.clearedCount || 0}곡을 비웠습니다.`);
                } else {
                    showToast('오디오 캐시 비우기에 실패했습니다.');
                }
            } catch (_) {
                showToast('오디오 캐시 비우기 요청 중 오류가 발생했습니다.');
            } finally {
                btnPcClearAudioCache.disabled = false;
                refreshPcAudioCacheStats();
            }
        });
    }

    const chkPcMinimizeToTray = document.getElementById('setting-pc-minimize-to-tray');
    if (chkPcMinimizeToTray) {
        chkPcMinimizeToTray.addEventListener('change', async () => {
            const enabled = !!chkPcMinimizeToTray.checked;
            try {
                if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.set_tray_setting === 'function') {
                    await window.pywebview.api.set_tray_setting(enabled);
                    showToast(enabled ? '창 닫기 시 시스템 트레이로 최소화됩니다.' : '창 닫기 시 앱이 완전히 종료됩니다.');
                }
            } catch (_) {}
        });
    }

    window.addEventListener('pywebviewready', () => {
        refreshPcTraySetting();
        refreshPcAudioCacheStats();
    });

    window.addEventListener('stellplay:localServerDetected', () => {
        const settingsView = document.getElementById('view-settings');
        if (settingsView && settingsView.style.display !== 'none') {
            loadSettingsView();
        } else {
            const isPcDesktopClient = isLocalDesktopServer();
            const ytHostRow = document.getElementById('pc-yt-host-settings-row');
            if (ytHostRow) ytHostRow.style.display = isPcDesktopClient ? 'none' : '';
            const btnPcRestoreToggle = document.getElementById('btn-pc-open-restore');
            if (btnPcRestoreToggle) btnPcRestoreToggle.style.display = isPcDesktopClient ? '' : 'none';
            refreshPcAudioCacheStats();
            refreshPcTraySetting();
        }
    });

    // ===================================================================
    // 5.4.1 PC 클라이언트 실시간 버전 업데이트 / 패치노트 / 버전 선택 복원 제어
    // ===================================================================
    async function fetchPcUpdateInfoData() {
        if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
            await window.StorageManager.probeLocalServer();
        }
        const isLocal = isLocalDesktopServer();
        if (isLocal) {
            try {
                const r = await fetch(`/api/pc-update/info?t=${Date.now()}`, { cache: 'no-store', headers: getLocalApiHeaders() });
                if (r.ok) {
                    const data = await r.json();
                    if (data && data.success) return data;
                }
            } catch (_) {}
        }
        try {
            const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
            if (r.ok) {
                const v = await r.json();
                const verNum = v.pcOtaVersion || v.otaVersion || CURRENT_PC_OTA_BUILD;
                return {
                    success: true,
                    versionName: v.webVersionName || (v.apk && v.apk.versionName) || CURRENT_PC_VERSION,
                    currentVersion: verNum,
                    bundledVersion: verNum,
                    otaReleaseDate: v.otaReleaseDate || '2026-12-28',
                    hasPrevious: false,
                    previousVersion: -1,
                    history: [{
                        version: verNum,
                        label: `현재 웹 배포 버전 (#${verNum})`,
                        isCurrent: true,
                        type: 'bundled'
                    }]
                };
            }
        } catch (_) {}
        return {
            success: true,
            versionName: CURRENT_PC_VERSION,
            currentVersion: CURRENT_PC_OTA_BUILD,
            bundledVersion: CURRENT_PC_OTA_BUILD,
            hasPrevious: false,
            previousVersion: -1,
            history: [{
                version: CURRENT_PC_OTA_BUILD,
                label: `현재 적용 버전 (#${CURRENT_PC_OTA_BUILD})`,
                isCurrent: true,
                type: 'bundled'
            }]
        };
    }

    async function refreshPcUpdateInfoUI() {
        const verTextEl = document.getElementById('pc-version-info-text');
        const badgeEl = document.getElementById('pc-update-status-badge');
        const info = await fetchPcUpdateInfoData();
        if (verTextEl && info) {
            const modeLabel = isLocalDesktopServer() ? 'StellPlay Desktop' : 'StellPlay Web';
            verTextEl.textContent = `${modeLabel} v${info.versionName || CURRENT_PC_VERSION} (패치 #${info.currentVersion || CURRENT_PC_OTA_BUILD})`;
        }
        if (badgeEl) {
            badgeEl.textContent = '최신 상태';
        }
    }

    // 구버전 사용자용 실행 시 자동 업데이트 확인 및 플로팅 안내 배너
    const pcUpdateBanner = document.getElementById('pc-update-banner');
    const pcUpdateBannerTitle = document.getElementById('pc-update-banner-title');
    const pcUpdateBannerDesc = document.getElementById('pc-update-banner-desc');
    const btnPcBannerApply = document.getElementById('btn-pc-banner-apply');
    const btnPcBannerDismiss = document.getElementById('btn-pc-banner-dismiss');
    let pendingPcRemoteOta = 0;

    async function checkPcUpdateNotificationOnStartup() {
        try {
            if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                await window.StorageManager.probeLocalServer();
            }
            const isLocal = isLocalDesktopServer();
            let localOta = CURRENT_PC_OTA_BUILD;
            if (isLocal) {
                const localInfo = await fetchPcUpdateInfoData();
                if (localInfo && localInfo.currentVersion) {
                    localOta = Math.max(CURRENT_PC_OTA_BUILD, Number(localInfo.currentVersion));
                }
            }

            const remoteUrl = isLocal
                ? `https://raw.githubusercontent.com/BooDLEi/Stellplay-WEB/main/version.json?t=${Date.now()}`
                : `./version.json?t=${Date.now()}`;
            const res = await fetch(remoteUrl, { cache: 'no-store' });
            if (!res.ok) return;
            const remote = await res.json();
            const remoteOta = Number(remote.pcOtaVersion || remote.otaVersion || 0);
            const remoteVerName = remote.webVersionName || (remote.apk && remote.apk.versionName) || remote.apkVersionName || '';
            if (!remoteOta || remoteOta <= localOta) return;

            const badgeEl = document.getElementById('pc-update-status-badge');
            if (badgeEl) {
                badgeEl.textContent = `업데이트 가능 (v${remoteVerName || '신규'})`;
                badgeEl.style.background = 'rgba(245, 158, 11, 0.2)';
                badgeEl.style.color = '#fbbf24';
            }

            const dismissed = localStorage.getItem('stellplay_dismissed_pc_ota');
            if (dismissed === String(remoteOta) || !pcUpdateBanner) return;

            pendingPcRemoteOta = remoteOta;
            if (pcUpdateBannerTitle) {
                pcUpdateBannerTitle.textContent = remoteVerName
                    ? `새로운 업데이트 v${remoteVerName}이 있습니다`
                    : '새로운 업데이트가 있습니다';
            }
            if (pcUpdateBannerDesc) {
                pcUpdateBannerDesc.textContent = `패치 #${remoteOta} 적용 가능 · 눌러서 바로 업데이트`;
            }
            pcUpdateBanner.style.display = 'flex';
        } catch (_) {}
    }

    if (btnPcBannerDismiss && pcUpdateBanner) {
        btnPcBannerDismiss.addEventListener('click', () => {
            if (pendingPcRemoteOta) {
                localStorage.setItem('stellplay_dismissed_pc_ota', String(pendingPcRemoteOta));
            }
            pcUpdateBanner.style.display = 'none';
        });
    }

    if (btnPcBannerApply) {
        btnPcBannerApply.addEventListener('click', async () => {
            const isLocal = isLocalDesktopServer();
            btnPcBannerApply.disabled = true;
            btnPcBannerApply.textContent = '적용 중...';
            if (isLocal) {
                try {
                    const r = await fetch(`/api/pc-update/check?t=${Date.now()}`, { cache: 'no-store', headers: getLocalApiHeaders() });
                    if (r.ok) {
                        const res = await r.json();
                        if (res.status === 'applied') {
                            showToast(`최신 업데이트(v${res.versionName} / #${res.otaVersion})가 적용되었습니다. 새로고침합니다.`);
                            setTimeout(() => window.location.reload(), 900);
                            return;
                        }
                    }
                } catch (_) {}
            }
            try {
                if ('serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map(r => r.unregister()));
                }
                if (window.caches && typeof window.caches.keys === 'function') {
                    const keys = await window.caches.keys();
                    await Promise.all(keys.map(k => window.caches.delete(k)));
                }
            } catch (_) {}
            window.location.reload();
        });
    }

    const btnPcCheckUpdate = document.getElementById('btn-pc-check-update');
    if (btnPcCheckUpdate) {
        btnPcCheckUpdate.addEventListener('click', async () => {
            const badgeEl = document.getElementById('pc-update-status-badge');
            const origText = btnPcCheckUpdate.textContent;
            btnPcCheckUpdate.disabled = true;
            btnPcCheckUpdate.textContent = '확인 중...';
            if (badgeEl) badgeEl.textContent = '업데이트 확인 중...';

            try {
                const isLocal = isLocalDesktopServer();
                if (isLocal) {
                    const r = await fetch(`/api/pc-update/check?t=${Date.now()}`, { cache: 'no-store', headers: getLocalApiHeaders() });
                    if (r.ok) {
                        const res = await r.json();
                        if (res.status === 'applied') {
                            if (badgeEl) {
                                badgeEl.textContent = `패치 #${res.otaVersion} 적용됨`;
                                badgeEl.style.background = 'rgba(16, 185, 129, 0.2)';
                                badgeEl.style.color = '#34d399';
                            }
                            showToast(`최신 업데이트(v${res.versionName} / #${res.otaVersion})가 적용되었습니다. 화면을 새로고침합니다.`);
                            setTimeout(() => window.location.reload(), 1200);
                            return;
                        } else if (res.status === 'up_to_date') {
                            if (badgeEl) badgeEl.textContent = '최신 버전';
                            await refreshPcUpdateInfoUI();
                            showToast(`현재 최신 버전(v${res.versionName || '1.13.0'} / 패치 #${res.currentVersion})입니다.`);
                            return;
                        } else {
                            if (badgeEl) badgeEl.textContent = '오류';
                            showToast(`${res.message || '업데이트 확인 중 오류가 발생했습니다.'}`);
                            return;
                        }
                    }
                }
                // 웹 환경 폴백: 최신 version.json 및 신곡 동기화 확인
                await refreshPcUpdateInfoUI();
                await triggerBackgroundSync(true);
                showToast('최신 버전 및 곡 목록 동기화가 완료되었습니다.');
            } catch (e) {
                showToast('업데이트 서버 연결에 실패했습니다.');
            } finally {
                btnPcCheckUpdate.disabled = false;
                btnPcCheckUpdate.textContent = origText;
            }
        });
    }

    // 패치노트 모달 열기/닫기
    const modalPcPatchnotes = document.getElementById('modal-pc-patchnotes');
    const btnPcOpenPatchnotes = document.getElementById('btn-pc-open-patchnotes');
    const btnClosePcPatchnotes = document.getElementById('btn-close-pc-patchnotes');
    const pcPatchnotesContent = document.getElementById('pc-patchnotes-content');

    function formatPcPatchnotesHtml(txt) {
        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const lines = String(txt || '').replace(/\r\n/g, '\n').split('\n');
        const sections = [];
        let cur = null;
        let curGroup = null;
        const normalizeCat = (raw) => {
            const t = (raw || '').trim();
            if (/신규|추가/.test(t)) return '신규';
            if (/신곡|수정|버그|보안/.test(t)) return '수정';
            if (/개선|변경/.test(t)) return '개선';
            return null;
        };
        for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed || /^[=-]{6,}$/.test(trimmed) || (trimmed.startsWith('StellPlay ') && trimmed.includes('패치노트'))) {
                continue;
            }
            const verMatch = trimmed.match(/^\[(v\s*[^\]]+)\]\s*(?:-\s*(.+))?$/i);
            if (verMatch) {
                cur = { version: verMatch[1].trim(), date: (verMatch[2] || '').trim(), groups: { '신규': [], '개선': [], '수정': [] } };
                curGroup = null;
                sections.push(cur);
                continue;
            }
            if (!cur) continue;
            const catHeadMatch = trimmed.match(/^#\s*(.+)$/);
            if (catHeadMatch) {
                curGroup = normalizeCat(catHeadMatch[1]) || '개선';
                continue;
            }
            const itemMatch = trimmed.match(/^(?:[-•*]|\d+\.)\s*(?:\[([^\]]+)\]\s*)?(.*)$/);
            if (itemMatch) {
                const cat = curGroup || normalizeCat(itemMatch[1]) || '개선';
                const body = (itemMatch[2] || '').trim();
                if (body) cur.groups[cat].push(body);
            } else if (curGroup && cur.groups[curGroup].length > 0) {
                const arr = cur.groups[curGroup];
                arr[arr.length - 1] += ' ' + trimmed;
            }
        }
        if (sections.length === 0) return esc(txt);
        const catMeta = [
            { key: '신규', cls: 'pn-cat-new' },
            { key: '개선', cls: 'pn-cat-improve' },
            { key: '수정', cls: 'pn-cat-fix' }
        ];
        return sections.map((sec, idx) => {
            const groupsHtml = catMeta.map(cm => {
                const list = sec.groups[cm.key];
                if (!list || list.length === 0) return '';
                const itemsHtml = list.map(text => {
                    const colonIdx = text.indexOf(':');
                    let bodyHtml = esc(text);
                    if (colonIdx > 0 && colonIdx <= 28) {
                        bodyHtml = `<strong>${esc(text.slice(0, colonIdx))}</strong>:${esc(text.slice(colonIdx + 1))}`;
                    }
                    return `<li class="pn-group-item">${bodyHtml}</li>`;
                }).join('');
                return `
                    <div class="pn-group">
                        <div class="pn-group-head"><span class="pn-group-pill ${cm.cls}">${cm.key}</span></div>
                        <ul class="pn-group-list">${itemsHtml}</ul>
                    </div>
                `;
            }).join('');
            return `
                <div class="pn-version-card${idx === 0 ? ' is-latest' : ''}">
                    <div class="pn-version-head">
                        <span class="pn-version-badge">${esc(sec.version)}</span>
                        ${sec.date ? `<span class="pn-version-date">${esc(sec.date)}</span>` : ''}
                    </div>
                    ${groupsHtml}
                </div>
            `;
        }).join('');
    }

    async function openPcPatchnotesModal() {
        if (!modalPcPatchnotes) return;
        modalPcPatchnotes.classList.add('open');
        if (pcPatchnotesContent) pcPatchnotesContent.innerHTML = '<div style="color:var(--text-muted); padding:12px 0;">패치노트를 불러오는 중...</div>';

        let notesText = '';
        if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
            await window.StorageManager.probeLocalServer();
        }
        const isLocal = isLocalDesktopServer();
        if (isLocal) {
            try {
                const r = await fetch(`/api/pc-update/patchnotes?t=${Date.now()}`, { cache: 'no-store', headers: getLocalApiHeaders() });
                if (r.ok) {
                    const d = await r.json();
                    if (d && d.text) notesText = d.text;
                }
            } catch (_) {}
        }
        if (!notesText) {
            const noteOrder = isLocal
                ? ['./patchnotes_pc.txt', './patchnotes_web.txt', './patchnotes_android.txt']
                : ['./patchnotes_web.txt', './patchnotes_pc.txt', './patchnotes_android.txt'];
            for (const f of noteOrder) {
                try {
                    const r = await fetch(`${f}?t=${Date.now()}`, { cache: 'no-store' });
                    if (r.ok) {
                        notesText = await r.text();
                        if (notesText && notesText.trim()) break;
                    }
                } catch (_) {}
            }
        }
        if (pcPatchnotesContent) {
            pcPatchnotesContent.innerHTML = notesText
                ? formatPcPatchnotesHtml(notesText)
                : '<div style="color:var(--text-muted);">패치노트 내역을 불러올 수 없습니다.</div>';
        }
    }

    if (btnPcOpenPatchnotes) btnPcOpenPatchnotes.addEventListener('click', openPcPatchnotesModal);
    if (btnClosePcPatchnotes) btnClosePcPatchnotes.addEventListener('click', () => modalPcPatchnotes && modalPcPatchnotes.classList.remove('open'));
    if (modalPcPatchnotes) {
        modalPcPatchnotes.addEventListener('click', (e) => {
            if (e.target === modalPcPatchnotes) modalPcPatchnotes.classList.remove('open');
        });
    }

    // PC 문제(버그) 제보 모달 제어
    const PC_BUG_REPORT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfey5k8roc2GMCDbsX_pXd5yNFjE8FuDF8gIX9f146kLscxxQ/formResponse';
    const modalPcBugReport = document.getElementById('modal-pc-bug-report');
    const btnPcBugReport = document.getElementById('btn-pc-bug-report');
    const btnClosePcBugReport = document.getElementById('btn-close-pc-bug-report');
    const pcBugChipsWrap = document.getElementById('pc-bug-type-chips');
    const inputPcBugTitle = document.getElementById('pc-bug-title');
    const inputPcBugDesc = document.getElementById('pc-bug-desc');
    const pcBugDiagPreview = document.getElementById('pc-bug-diag-preview');
    const btnPcCopyBug = document.getElementById('btn-pc-copy-bug-report');
    const btnPcSubmitBug = document.getElementById('btn-pc-submit-bug-report');
    let pcBugType = '버그/오류';
    let isSubmittingPcBugReport = false;

    function buildPcBugDiagText() {
        const isDesktop = isLocalDesktopServer();
        const themeLabel = document.documentElement.getAttribute('data-theme') === 'light' ? '라이트' : '다크';
        const songTitle = (window.player && window.player.currentSong) ? `${window.player.currentSong.title} (${window.player.currentSong.artist})` : '없음';
        return [
            `- 환경: ${isDesktop ? 'PC Client' : 'PC Web'} (${window.innerWidth}×${window.innerHeight} · ${themeLabel})`,
            `- 버전: v${CURRENT_PC_VERSION} (OTA #${CURRENT_PC_OTA_BUILD})`,
            `- 재생 곡: ${songTitle}`
        ].join('\n');
    }

    if (btnPcBugReport && modalPcBugReport) {
        btnPcBugReport.addEventListener('click', () => {
            if (pcBugDiagPreview) pcBugDiagPreview.textContent = buildPcBugDiagText();
            modalPcBugReport.classList.add('open');
        });
    }
    if (btnClosePcBugReport && modalPcBugReport) {
        btnClosePcBugReport.addEventListener('click', () => modalPcBugReport.classList.remove('open'));
    }
    if (modalPcBugReport) {
        modalPcBugReport.addEventListener('click', (e) => {
            if (e.target === modalPcBugReport) modalPcBugReport.classList.remove('open');
        });
    }
    if (pcBugChipsWrap) {
        pcBugChipsWrap.querySelectorAll('.pc-bug-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                pcBugChipsWrap.querySelectorAll('.pc-bug-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                pcBugType = chip.dataset.bugType || '버그/오류';
            });
        });
    }
    if (btnPcCopyBug) {
        btnPcCopyBug.addEventListener('click', async () => {
            const title = (inputPcBugTitle?.value || '').trim() || '(제목 없음)';
            const desc = (inputPcBugDesc?.value || '').trim() || '(내용 없음)';
            try {
                await navigator.clipboard.writeText(`[${pcBugType}] ${title}\n\n${desc}\n\n[환경 정보]\n${buildPcBugDiagText()}`);
                showToast('제보 내용이 클립보드에 복사되었습니다.');
            } catch (_) {
                showToast('복사에 실패했습니다.');
            }
        });
    }
    if (btnPcSubmitBug) {
        btnPcSubmitBug.addEventListener('click', async () => {
            if (isSubmittingPcBugReport) return;
            const title = (inputPcBugTitle?.value || '').trim();
            const desc = (inputPcBugDesc?.value || '').trim();
            if (!title) { showToast('제목을 입력해주세요.'); if (inputPcBugTitle) inputPcBugTitle.focus(); return; }
            if (!desc) { showToast('발생 상황 및 내용을 입력해주세요.'); if (inputPcBugDesc) inputPcBugDesc.focus(); return; }
            if (navigator.onLine === false) {
                showToast('오프라인 상태에서는 제보를 전송할 수 없습니다. 네트워크 연결 후 다시 시도해주세요.');
                return;
            }

            isSubmittingPcBugReport = true;
            btnPcSubmitBug.disabled = true;
            btnPcSubmitBug.textContent = '전송 중...';
            try {
                const params = new URLSearchParams();
                params.append('entry.911112140', pcBugType);
                params.append('entry.2060842052', title);
                params.append('entry.489259588', `${desc}\n\n[자동 환경 정보]\n${buildPcBugDiagText()}`);
                params.append('fvv', '1');
                params.append('pageHistory', '0');

                await fetch(PC_BUG_REPORT_FORM_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                    body: params.toString()
                });

                if (inputPcBugTitle) inputPcBugTitle.value = '';
                if (inputPcBugDesc) inputPcBugDesc.value = '';
                if (modalPcBugReport) modalPcBugReport.classList.remove('open');
                showToast('문제 제보가 접수되었습니다. 소중한 의견 감사합니다!');
            } catch (_) {
                showToast('제보 전송에 실패했습니다. 네트워크 상태를 확인하거나 내용 복사 후 다시 시도해주세요.');
            } finally {
                isSubmittingPcBugReport = false;
                btnPcSubmitBug.disabled = false;
                btnPcSubmitBug.textContent = '제보 제출';
            }
        });
    }

    // PC 버전 선택 복원 / 롤백 모달
    const modalPcOtaRestore = document.getElementById('modal-pc-ota-restore');
    const btnPcOpenRestore = document.getElementById('btn-pc-open-restore');
    const btnClosePcOtaRestore = document.getElementById('btn-close-pc-ota-restore');
    const btnPcRollbackPrev = document.getElementById('btn-pc-rollback-previous');

    async function executePcRestoreVersion(targetVer, isQuickRollback = false) {
        const isLocal = isLocalDesktopServer();
        if (!isLocal) {
            showToast('버전 백업 복원 기능은 PC 클라이언트(로컬 서버) 환경에서 지원됩니다.');
            return;
        }
        const endpoint = isQuickRollback
            ? `/api/pc-update/rollback?t=${Date.now()}`
            : `/api/pc-update/restore?version=${encodeURIComponent(targetVer)}&t=${Date.now()}`;
        try {
            const r = await fetch(endpoint, { cache: 'no-store', headers: getLocalApiHeaders() });
            if (r.ok) {
                const res = await r.json();
                if (res && res.success) {
                    showToast(`${res.message || '선택한 버전으로 복원되었습니다.'} 잠시 후 새로고침됩니다.`);
                    if (modalPcOtaRestore) modalPcOtaRestore.classList.remove('open');
                    setTimeout(() => window.location.reload(), 1000);
                    return;
                } else {
                    showToast(`${res.message || '복원에 실패했습니다.'}`);
                }
            }
        } catch (e) {
            showToast('복원 요청 중 오류가 발생했습니다.');
        }
    }

    async function openPcOtaRestoreModal() {
        if (!modalPcOtaRestore) return;
        modalPcOtaRestore.classList.add('open');
        const listEl = document.getElementById('pc-ota-versions-list');
        const quickBox = document.getElementById('pc-ota-quick-rollback-box');
        const quickDesc = document.getElementById('pc-ota-quick-rollback-desc');
        if (listEl) listEl.innerHTML = '<div style="font-size:0.8rem; color:var(--text-muted); text-align:center; padding:14px;">버전 기록을 불러오는 중...</div>';

        const info = await fetchPcUpdateInfoData();
        if (quickBox) {
            if (info && info.hasPrevious && info.previousVersion > 0) {
                quickBox.style.display = 'block';
                if (quickDesc) {
                    quickDesc.textContent = `현재 적용된 버전(#${info.currentVersion})에서 직전 버전(#${info.previousVersion})으로 즉시 되돌립니다.`;
                }
            } else {
                quickBox.style.display = 'none';
            }
        }

        const history = (info && Array.isArray(info.history)) ? info.history : [];
        if (!listEl) return;
        if (history.length === 0) {
            listEl.innerHTML = '<div style="font-size:0.8rem; color:var(--text-muted); text-align:center; padding:14px;">저장된 버전 기록이 없습니다.</div>';
            return;
        }

        listEl.innerHTML = '';
        history.forEach(item => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:12px 14px; border-radius:10px; background:var(--bg-surface); border:1px solid ' + (item.isCurrent ? 'rgba(124,92,252,0.5)' : 'var(--border-subtle)') + ';';
            const left = document.createElement('div');
            left.innerHTML = `
                <div style="font-size:0.86rem; font-weight:700; color:var(--text-primary); display:flex; align-items:center; gap:6px;">
                    <span>${item.label || ('버전 #' + item.version)}</span>
                    ${item.isCurrent ? '<span style="font-size:0.68rem; padding:2px 7px; border-radius:999px; background:rgba(124,92,252,0.2); color:#a78bfa;">현재 사용 중</span>' : ''}
                </div>
                <div style="font-size:0.74rem; color:var(--text-muted); margin-top:2px;">
                    ${item.type === 'bundled' ? '클라이언트 기본 번들 스냅샷' : (item.isCurrent ? '현재 활성화된 최신 환경' : '로컬 백업 스냅샷 보존됨')}
                </div>
            `;
            row.appendChild(left);

            if (!item.isCurrent) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn-secondary';
                btn.style.cssText = 'padding:6px 12px; font-size:0.78rem; color:#38bdf8; border-color:rgba(56,189,248,0.4); white-space:nowrap;';
                btn.textContent = '이 버전으로 복원';
                btn.addEventListener('click', () => {
                    if (confirm(`버전 #${item.version} (${item.label}) 상태로 복원하시겠습니까?`)) {
                        executePcRestoreVersion(item.version, false);
                    }
                });
                row.appendChild(btn);
            }
            listEl.appendChild(row);
        });
    }

    if (btnPcOpenRestore) btnPcOpenRestore.addEventListener('click', openPcOtaRestoreModal);
    if (btnClosePcOtaRestore) btnClosePcOtaRestore.addEventListener('click', () => modalPcOtaRestore && modalPcOtaRestore.classList.remove('open'));
    if (modalPcOtaRestore) {
        modalPcOtaRestore.addEventListener('click', (e) => {
            if (e.target === modalPcOtaRestore) modalPcOtaRestore.classList.remove('open');
        });
    }
    if (btnPcRollbackPrev) {
        btnPcRollbackPrev.addEventListener('click', () => {
            if (confirm('직전 버전으로 즉시 롤백하시겠습니까?')) {
                executePcRestoreVersion(null, true);
            }
        });
    }

    // 좌측 사이드바 테마 전환 버튼 이벤트 바인딩
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
        btnThemeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            applyThemeMode(newTheme);
            if (window.StorageManager) {
                window.StorageManager.setSetting('theme', newTheme);
            }
        });
    }

    const sliderCrossfade = document.getElementById('setting-crossfade-slider');
    if (sliderCrossfade) {
        sliderCrossfade.addEventListener('input', (e) => {
            let sec = parseInt(e.target.value, 10);
            if (!Number.isFinite(sec) || sec <= 0) {
                sec = 0;
            } else if (sec < 3) {
                sec = (lastPcCrossfadeVal >= 3) ? 0 : 3;
                e.target.value = String(sec);
            } else {
                sec = Math.min(15, sec);
            }
            lastPcCrossfadeVal = sec;
            const badge = document.getElementById('setting-crossfade-val');
            if (badge) badge.textContent = sec === 0 ? '0초 (꺼짐)' : `${sec}초`;
            player.setCrossfade(sec);
        });
    }

    const sliderSabiDur = document.getElementById('setting-sabi-dur-slider');
    if (sliderSabiDur) {
        sliderSabiDur.addEventListener('input', (e) => {
            const sec = parseInt(e.target.value, 10);
            const badge = document.getElementById('setting-sabi-dur-val');
            if (badge) badge.textContent = `${sec}초`;
            if (player && typeof player.setSabiDuration === 'function') {
                player.setSabiDuration(sec);
            } else if (window.StorageManager) {
                window.StorageManager.setSetting('sabiDuration', sec);
            }
        });
    }

    const selectEngine = document.getElementById('setting-engine-select');
    if (selectEngine) {
        selectEngine.addEventListener('change', (e) => {
            player.setEngineMode(e.target.value);
            showToast(e.target.value === 'audio' ? '재생 엔진이 고음질 오디오로 설정되었습니다.' : '재생 엔진이 유튜브 MV 영상으로 설정되었습니다.');
        });
    }

    const chkYtStandardHost = document.getElementById('setting-yt-standard-host');
    if (chkYtStandardHost) {
        chkYtStandardHost.addEventListener('change', (e) => {
            const enabled = !!e.target.checked;
            window.StorageManager.setSetting('ytStandardHost', enabled);
            showToast(enabled
                ? '표준 YouTube 호스트가 활성화되었습니다. 새로고침 시 반영됩니다.'
                : '저광고 임베드 호스트(youtube-nocookie)로 전환되었습니다. 새로고침 시 반영됩니다.');
        });
    }

    const btnSettingsSync = document.getElementById('btn-settings-sync-now');
    if (btnSettingsSync) {
        btnSettingsSync.addEventListener('click', () => {
            triggerBackgroundSync(true);
        });
    }

    // --- PC/모바일 호환 JSON 백업 & 복원 (stellplay-backup-v1) ---
    function applyPcBackupRestore(parsed) {
        if (!window.StorageManager || typeof window.StorageManager.importBackupData !== 'function') {
            showToast('백업 복원 모듈을 찾을 수 없습니다.');
            return false;
        }
        const res = window.StorageManager.importBackupData(parsed);
        if (!res || !res.ok) {
            showToast((res && res.error) || '유효하지 않은 백업 데이터입니다.');
            return false;
        }
        if (typeof window.StorageManager.migrateSongIds === 'function' && typeof window.getAllSongs === 'function') {
            try { window.StorageManager.migrateSongIds(window.getAllSongs()); } catch (_) {}
        }
        state.customGroups = loadCustomGroups();
        state.tabColorOverrides = loadTabColorOverrides();
        const restoredSettings = window.StorageManager.getSettings();
        applyThemeMode(restoredSettings.theme || 'dark');
        if (restoredSettings.crossfade !== undefined && typeof player.setCrossfade === 'function') {
            player.setCrossfade(restoredSettings.crossfade);
        }
        if (restoredSettings.sabiDuration !== undefined && typeof player.setSabiDuration === 'function') {
            player.setSabiDuration(Number(restoredSettings.sabiDuration));
        }
        if (restoredSettings.engineMode && typeof player.setEngineMode === 'function') {
            player.setEngineMode(restoredSettings.engineMode);
        }
        refreshTrackList();
        if (typeof renderPlaylistsOverview === 'function') renderPlaylistsOverview();
        loadSettingsView();
        const c = res.counts || {};
        showToast(`백업 복원 완료 (즐겨찾기 ${c.favorites ?? 0}, 플리 ${c.playlists ?? 0}, 사비 ${c.customSabis ?? 0})`);
        return true;
    }

    const btnBackupExportFile = document.getElementById('btn-pc-backup-export-file');
    const btnBackupImportFile = document.getElementById('btn-pc-backup-import-file');
    const inputBackupFile = document.getElementById('input-pc-backup-file');
    const btnBackupClipModal = document.getElementById('btn-pc-backup-clipboard-modal');
    const modalPcBackup = document.getElementById('modal-pc-backup-clipboard');
    const btnClosePcBackup = document.getElementById('btn-close-pc-backup-modal');
    const btnCancelPcBackup = document.getElementById('btn-cancel-pc-backup-modal');
    const txtPcBackupExport = document.getElementById('pc-backup-export-text');
    const txtPcBackupImport = document.getElementById('pc-backup-import-text');
    const btnPcBackupCopy = document.getElementById('btn-pc-backup-copy');
    const btnPcBackupPasteRestore = document.getElementById('btn-pc-backup-paste-restore');

    if (btnBackupExportFile) {
        btnBackupExportFile.addEventListener('click', async () => {
            if (!window.StorageManager || typeof window.StorageManager.exportBackupData !== 'function') return;
            const payload = window.StorageManager.exportBackupData();
            const jsonStr = JSON.stringify(payload, null, 2);
            const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const filename = `stellplay-backup-${stamp}.json`;

            if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.save_backup_file === 'function') {
                try {
                    const res = await window.pywebview.api.save_backup_file(filename, jsonStr);
                    if (res && res.ok) {
                        showToast(`백업 파일 저장 완료: ${res.path || filename}`);
                    } else if (res && res.cancelled) {
                        return;
                    } else {
                        showToast((res && res.error) || '백업 파일 저장에 실패했습니다.');
                    }
                } catch (_) {
                    showToast('백업 파일 저장 중 오류가 발생했습니다.');
                }
                return;
            }

            const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast('백업 JSON 파일이 저장되었습니다.');
        });
    }
    if (btnBackupImportFile && inputBackupFile) {
        btnBackupImportFile.addEventListener('click', () => {
            inputBackupFile.value = '';
            inputBackupFile.click();
        });
        inputBackupFile.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result || ''));
                    applyPcBackupRestore(parsed);
                } catch (_) {
                    showToast('JSON 형식이 올바르지 않습니다.');
                }
            };
            reader.onerror = () => showToast('파일을 읽을 수 없습니다.');
            reader.readAsText(file, 'utf-8');
        });
    }
    if (btnBackupClipModal && modalPcBackup) {
        btnBackupClipModal.addEventListener('click', () => {
            if (txtPcBackupExport && window.StorageManager && typeof window.StorageManager.exportBackupData === 'function') {
                txtPcBackupExport.value = JSON.stringify(window.StorageManager.exportBackupData(), null, 2);
            }
            if (txtPcBackupImport) txtPcBackupImport.value = '';
            modalPcBackup.classList.add('open');
        });
    }
    if (btnClosePcBackup && modalPcBackup) {
        btnClosePcBackup.addEventListener('click', () => modalPcBackup.classList.remove('open'));
    }
    if (btnCancelPcBackup && modalPcBackup) {
        btnCancelPcBackup.addEventListener('click', () => modalPcBackup.classList.remove('open'));
    }
    if (modalPcBackup) {
        modalPcBackup.addEventListener('click', (e) => {
            if (e.target === modalPcBackup) modalPcBackup.classList.remove('open');
        });
    }
    if (btnPcBackupCopy && txtPcBackupExport) {
        btnPcBackupCopy.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(txtPcBackupExport.value);
                showToast('백업 텍스트가 클립보드에 복사되었습니다.');
            } catch (_) {
                txtPcBackupExport.select();
                try { document.execCommand('copy'); showToast('백업 텍스트가 복사되었습니다.'); } catch (__) { showToast('복사에 실패했습니다.'); }
            }
        });
    }
    if (btnPcBackupPasteRestore && txtPcBackupImport) {
        btnPcBackupPasteRestore.addEventListener('click', () => {
            const raw = txtPcBackupImport.value.trim();
            if (!raw) {
                showToast('복원할 백업 텍스트를 붙여넣어 주세요.');
                return;
            }
            try {
                const parsed = JSON.parse(raw);
                if (applyPcBackupRestore(parsed) && modalPcBackup) {
                    modalPcBackup.classList.remove('open');
                }
            } catch (_) {
                showToast('JSON 형식이 올바르지 않습니다. 전체 백업 텍스트를 붙여넣어 주세요.');
            }
        });
    }

    const btnSettingsClearCache = document.getElementById('btn-settings-clear-cache');
    if (btnSettingsClearCache) {
        btnSettingsClearCache.addEventListener('click', () => {
            if (confirm('재생 설정 및 임시 캐시를 초기화하시겠습니까?\n(즐겨찾기·플레이리스트·커스텀 곡·사비 데이터는 안전하게 유지됩니다.)')) {
                const KEYS_TO_RESET = [
                    'stellplay_settings',
                    'stellplay_last_state',
                    'stellplay_last_sync',
                    'stellplay_auto_songs',
                    'stellplay_auto_detected_songs',
                    'stellplay_dismissed_pc_ota',
                    'stellplay_force_pc',
                    'stellplay_force_mobile'
                ];
                KEYS_TO_RESET.forEach(k => {
                    try { localStorage.removeItem(k); } catch (_) {}
                });
                alert('재생 설정 및 임시 캐시 초기화가 완료되었습니다. 페이지를 새로고침합니다.');
                window.location.reload();
            }
        });
    }

    // ===================================================================
    // 인앱 커스텀 알약 선택기 헬퍼 (Custom Pill Selector)
    // ===================================================================
    function setupPillSelector(containerId, hiddenInputId) {
        const container = document.getElementById(containerId);
        const hidden = document.getElementById(hiddenInputId);
        if (!container || !hidden) return;

        container.querySelectorAll('.form-pill-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                container.querySelectorAll('.form-pill-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                hidden.value = btn.dataset.value;
            });
        });
    }

    function setPillSelectValue(containerId, hiddenInputId, value) {
        const container = document.getElementById(containerId);
        const hidden = document.getElementById(hiddenInputId);
        if (!container) return;
        const targetVal = value || 'none';
        if (hidden) hidden.value = targetVal;
        container.querySelectorAll('.form-pill-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.value === targetVal);
        });
    }

    // ===================================================================
    // 숨긴 곡 보관함 및 선택 복원 모달 (Hidden Songs Modal)
    // ===================================================================
    function openHiddenSongsModal() {
        const hiddenIds = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
        if (!hiddenIds || hiddenIds.length === 0) {
            showToast('현재 숨겨진 곡이 없습니다.');
            return;
        }
        renderHiddenSongsList();
        if (dom.modalHiddenSongs) dom.modalHiddenSongs.classList.add('open');
    }

    function closeHiddenSongsModal() {
        if (dom.modalHiddenSongs) dom.modalHiddenSongs.classList.remove('open');
    }

    function renderHiddenSongsList() {
        const hiddenIds = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
        if (dom.hiddenSongsCount) {
            dom.hiddenSongsCount.textContent = `숨긴 곡 ${hiddenIds.length}곡`;
        }
        if (!dom.hiddenSongsList) return;
        dom.hiddenSongsList.innerHTML = '';

        if (hiddenIds.length === 0) {
            dom.hiddenSongsList.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.85rem;">숨겨진 곡이 없습니다.</div>';
            return;
        }

        const allSongs = window.getAllSongs ? window.getAllSongs() : (window.DEFAULT_SONGS || []);
        const songMap = new Map(allSongs.map(s => [s.id, s]));

        const frag = document.createDocumentFragment();
        hiddenIds.forEach(id => {
            const song = songMap.get(id) || { id, title: '알 수 없는 곡', artist: '스텔라이브' };
            const item = document.createElement('div');
            item.className = 'hidden-song-item';
            const thumbUrl = song.youtubeId ? `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg` : '';

            item.innerHTML = `
                <div class="hidden-song-left">
                    ${thumbUrl ? `<img class="hidden-song-thumb" src="${thumbUrl}" alt="" loading="lazy">` : ''}
                    <div class="hidden-song-meta">
                        <div class="hidden-song-title">${escapeHtml(song.title)}</div>
                        <div class="hidden-song-artist">${escapeHtml(song.artist)}</div>
                    </div>
                </div>
                <button type="button" class="btn-restore-single" data-id="${id}" title="이 곡 복원">복원</button>
            `;

            const btnRestore = item.querySelector('.btn-restore-single');
            btnRestore.addEventListener('click', () => {
                window.StorageManager.unhideSong(id);
                showToast(`'${song.title}' 곡이 복원되었습니다.`);
                refreshTrackList();
                const curLeft = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
                if (curLeft.length === 0) {
                    closeHiddenSongsModal();
                } else {
                    renderHiddenSongsList();
                }
            });

            frag.appendChild(item);
        });
        dom.hiddenSongsList.appendChild(frag);
    }

    // ===================================================================
    // 5.1 곡 정보 직접 수정 (Metadata Editor)
    // ===================================================================
    function openEditSongModal(songId) {
        const song = window.getSongById ? window.getSongById(songId) : null;
        if (!song) {
            showToast('곡 정보를 찾을 수 없습니다.');
            return;
        }

        dom.editSongId.value = song.id;
        dom.editSongTitle.value = song.title || '';
        dom.editSongArtist.value = song.artist || '';
        dom.editSongOriginalArtist.value = song.originalArtist || '';
        
        let sType = song.type || 'cover';
        if (sType === 'ost') sType = 'featuring';
        dom.editSongType.value = sType;
        setPillSelectValue('edit-type-pills', 'edit-song-type', sType);

        let sMood = song.mood;
        if (!sMood || sMood === 'none') {
            if (typeof detectSongMood === 'function') {
                sMood = detectSongMood(song);
            }
        }
        if (!sMood) sMood = 'none';
        if (dom.editSongMood) dom.editSongMood.value = sMood;
        setPillSelectValue('edit-mood-pills', 'edit-song-mood', sMood);

        dom.editSabiStart.value = song.sabi?.start ?? 45;
        dom.editSabiEnd.value = song.sabi?.end ?? 80;
        if (dom.editSongPublishedAt) {
            dom.editSongPublishedAt.value = song.publishedAt || song.releaseDate || '';
        }

        // 참여 멤버 / 분류 상태 판별
        const isStelliveGroup = (song.members && song.members.length === 1 && song.members[0] === 'group' && (!song.gen || song.gen === 'group')) ||
                               (song.artist && song.artist.includes('스텔라이브') && (!song.members || song.members.length === 0 || (song.members.length === 1 && song.members[0] === 'group')));

        let detectedUnits = [];
        if ((song.artist && song.artist.includes('미스틱')) || (song.members && song.members.includes('kanna') && song.members.includes('yuni') && song.members.length <= 3)) detectedUnits.push('mystic');
        if ((song.artist && song.artist.includes('에버리스')) || (song.members && song.members.includes('yuni') && song.members.includes('huya') && song.members.length <= 3)) detectedUnits.push('everlys');
        if (song.artist && song.artist.includes('유니버스')) detectedUnits.push('universe');
        if (song.artist && song.artist.includes('클리셰')) detectedUnits.push('cliche');
        if (song.artist && song.artist.includes('어비스')) detectedUnits.push('abyss');

        const activeMembers = (song.members || []).filter(m => m !== 'group');
        const hasKangji = typeof isKangjiSong === 'function' ? isKangjiSong(song) : false;
        if (hasKangji && !activeMembers.includes('kangji') && song.gen === 'kangji') activeMembers.push('kangji');

        const isUnclassified = !song.customGroupId && song.gen === 'unclassified' && activeMembers.length === 0 && !isStelliveGroup;

        setPcUnifiedPickerState('edit', {
            isStellive: isStelliveGroup && detectedUnits.length === 0 && activeMembers.length === 0,
            isUnclassified: isUnclassified,
            units: detectedUnits,
            members: activeMembers,
            customGroupId: song.customGroupId || null,
            customSubId: song.customSubId || null
        }, dom.editSongArtist);

        // 기존 저장된 아티스트명 텍스트 필드에 보존
        dom.editSongArtist.value = song.artist || '';

        dom.modalEditSong.classList.add('open');
    }

    function closeEditSongModal() {
        dom.modalEditSong.classList.remove('open');
        dom.formEditSong.reset();
        setPcUnifiedPickerState('edit', { isStellive: false, units: [], members: [] }, dom.editSongArtist);
    }

    function handleSaveSongEdit(e) {
        e.preventDefault();
        const songId = dom.editSongId.value;
        if (!songId) return;

        const memberData = getPcUnifiedPickerData('edit');
        const updatedTitle = dom.editSongTitle.value.trim();
        const updatedArtist = dom.editSongArtist.value.trim();
        const updatedOriginal = dom.editSongOriginalArtist.value.trim();
        const updatedType = dom.editSongType.value;
        const updatedMood = dom.editSongMood ? dom.editSongMood.value : 'none';
        const updatedMembers = memberData.members;
        const updatedGen = memberData.gen;
        const sStart = parseInt(dom.editSabiStart.value, 10);
        const sEnd = parseInt(dom.editSabiEnd.value, 10);
        const updatedPublishedAt = dom.editSongPublishedAt ? dom.editSongPublishedAt.value.trim() : '';

        if (!updatedTitle) {
            showToast('곡 제목을 입력해주세요.');
            return;
        }

        const overrideData = {
            title: updatedTitle,
            artist: updatedArtist,
            originalArtist: updatedOriginal,
            type: updatedType,
            mood: updatedMood,
            members: updatedMembers,
            gen: updatedGen,
            customGroupId: memberData.customGroupId || null,
            customSubId: memberData.customSubId || null,
            publishedAt: updatedPublishedAt,
            releaseDate: updatedPublishedAt,
            sabi: {
                start: isNaN(sStart) ? 45 : sStart,
                end: isNaN(sEnd) ? 80 : sEnd,
                title: '맞춤 후렴구'
            }
        };

        window.StorageManager.saveSongOverride(songId, overrideData);

        // 현재 재생 중인 곡이면 즉시 메타데이터 및 UI 갱신
        if (player.currentSong && player.currentSong.id === songId) {
            Object.assign(player.currentSong, overrideData);
            updatePlayerUIState();
        }

        // 대기열 내 트랙 실시간 갱신
        if (player.queue) {
            player.queue.forEach(qSong => {
                if (qSong.id === songId) {
                    Object.assign(qSong, overrideData);
                }
            });
            renderQueue(false);
        }

        // 열려있는 플레이리스트 상세 뷰 실시간 갱신
        if (state.activeView === 'playlists' && state.currentPlaylistDetailId) {
            openPlaylistDetail(state.currentPlaylistDetailId);
        }

        closeEditSongModal();
        refreshTrackList();
        showToast(`"${updatedTitle}" 곡 정보가 저장되었습니다.`);
    }

    function handleDeleteSong() {
        const songId = dom.editSongId.value;
        if (!songId) return;
        const song = window.getSongById ? window.getSongById(songId) : null;
        const title = song ? song.title : '이 곡';

        if (confirm(`[${title}] 곡을 라이브러리에서 숨기시겠습니까?\n(설정 탭의 '숨긴 곡 보관함'에서 언제든 다시 복원할 수 있습니다)`)) {
            window.StorageManager.hideSong(songId);

            // 대기열에서 제거
            if (player.queue) {
                const wasCurrent = player.currentSong && player.currentSong.id === songId;
                player.queue = player.queue.filter(s => s.id !== songId);
                if (wasCurrent) {
                    if (player.queue.length > 0) {
                        player.playTrack(Math.min(player.currentIndex, player.queue.length - 1));
                    } else {
                        player.stop();
                    }
                }
                renderQueue(false);
            }

            closeEditSongModal();
            refreshTrackList();
            if (state.activeView === 'playlists' && state.currentPlaylistDetailId) {
                openPlaylistDetail(state.currentPlaylistDetailId);
            }
            showToast(`[${title}] 곡이 라이브러리에서 숨김 처리되었습니다.`);
        }
    }

    async function handleResetSongEdit(btnEl) {
        const songId = dom.editSongId.value;
        if (!songId) return;

        const targetBtn = (btnEl && btnEl.tagName === 'BUTTON') ? btnEl : document.getElementById('btn-redetect-song');
        const origText = targetBtn ? targetBtn.textContent : '';
        if (targetBtn) {
            targetBtn.disabled = true;
            targetBtn.textContent = '재감지 중...';
        }

        try {
            window.StorageManager.resetSongOverride(songId);

            const allBefore = window.getAllSongs ? window.getAllSongs() : [];
            const curSong = allBefore.find(s => s.id === songId) || {};
            const ytId = curSong.youtubeId || songId.replace(/^(auto|stel|custom|live|ost)-/, '');
            const baseSong = (window.DEFAULT_SONGS || []).find(s => s.id === songId || (ytId && s.youtubeId === ytId));

            let ytRawTitle = '';
            let ytAuthor = '';
            if (ytId && ytId.length >= 8) {
                try {
                    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}&format=json`;
                    const r = await fetch(oembedUrl, { signal: AbortSignal.timeout(3500) });
                    if (r.ok) {
                        const oData = await r.json();
                        ytRawTitle = oData.title || '';
                        ytAuthor = oData.author_name || '';
                    }
                } catch (_) {}
            }

            const rawCandidate = (baseSong && baseSong.rawTitle) || ytRawTitle || curSong.rawTitle || (baseSong && baseSong.title) || curSong.title || '';
            const baseTitleCandidate = (baseSong && baseSong.title) || ytRawTitle || curSong.rawTitle || curSong.title || '';
            const redetectedTitle = cleanAndKoreanizeTitle(baseTitleCandidate, rawCandidate) || baseTitleCandidate;

            let redetectedMembers = (baseSong && Array.isArray(baseSong.members) && baseSong.members.length > 0)
                ? [...baseSong.members]
                : detectMembersFromText(`${rawCandidate} ${ytAuthor} ${curSong.artist || ''}`);
            if (!redetectedMembers || redetectedMembers.length === 0) {
                redetectedMembers = curSong.members || ['group'];
            }

            let redetectedArtist = (baseSong && baseSong.artist) || '';
            let redetectedGen = (baseSong && baseSong.gen) || 'group';
            if (!redetectedArtist) {
                if (redetectedMembers.length === 1 && redetectedMembers[0] !== 'group') {
                    const mObj = window.MEMBERS ? window.MEMBERS[redetectedMembers[0]] : null;
                    redetectedArtist = mObj ? mObj.name : (MEMBER_NAMES_MAP[redetectedMembers[0]] || redetectedMembers[0]);
                    redetectedGen = mObj ? mObj.gen : 'group';
                } else if (redetectedMembers.length > 1) {
                    const names = redetectedMembers.filter(m => m !== 'group').map(m => MEMBER_NAMES_MAP[m] || m);
                    redetectedArtist = names.length > 0 ? names.join(', ') : '스텔라이브';
                } else {
                    redetectedArtist = curSong.artist || '스텔라이브';
                }
            }

            let redetectedOrig = (baseSong && baseSong.originalArtist) || '';
            if (!redetectedOrig && rawCandidate) {
                const origMatch = rawCandidate.match(/(?:원곡|Covered from|Original)\s*[:：]?\s*([^)/\]]+)/i) ||
                                  rawCandidate.match(/\(([^)]+)\)/) ||
                                  rawCandidate.match(/（([^）]+)）/);
                if (origMatch && origMatch[1]) {
                    const cand = origMatch[1].trim();
                    if (!detectMembersFromText(cand).length && !/cover|mv|타상연화|혁명도중|체인지|제육감/i.test(cand)) {
                        redetectedOrig = cand;
                    }
                }
            }
            if (!redetectedOrig) redetectedOrig = curSong.originalArtist || '커버곡';

            const redetectedType = (baseSong && baseSong.type) || curSong.type || 'cover';
            const redetectedMood = (baseSong && baseSong.mood && baseSong.mood !== 'none')
                ? baseSong.mood
                : (detectSongMood({ title: redetectedTitle, artist: redetectedArtist, originalArtist: redetectedOrig }) || 'bright');
            const redetectedPub = (baseSong && (baseSong.publishedAt || baseSong.releaseDate)) || curSong.publishedAt || curSong.releaseDate || '';
            const redetectedSabi = (baseSong && baseSong.sabi) || curSong.sabi || { start: 45, end: 80, title: '하이라이트' };

            // 모달 입력 폼에 즉시 반영
            if (dom.editSongTitle) dom.editSongTitle.value = redetectedTitle;
            if (dom.editSongArtist) dom.editSongArtist.value = redetectedArtist;
            if (dom.editSongOriginalArtist) dom.editSongOriginalArtist.value = redetectedOrig;
            const uiType = (redetectedType === 'ost') ? 'featuring' : redetectedType;
            if (dom.editSongType) dom.editSongType.value = uiType;
            setPillSelectValue('edit-type-pills', 'edit-song-type', uiType);
            if (dom.editSongMood) dom.editSongMood.value = redetectedMood;
            setPillSelectValue('edit-mood-pills', 'edit-song-mood', redetectedMood);
            if (dom.editSongPublishedAt) dom.editSongPublishedAt.value = redetectedPub;
            if (dom.editSabiStart) dom.editSabiStart.value = redetectedSabi.start ?? 45;
            if (dom.editSabiEnd) dom.editSabiEnd.value = redetectedSabi.end ?? 80;

            const isStelliveGroup = redetectedMembers.length === 1 && redetectedMembers[0] === 'group';
            const activeMembers = redetectedMembers.filter(m => m !== 'group');
            setPcUnifiedPickerState('edit', {
                isStellive: isStelliveGroup,
                units: [],
                members: activeMembers
            }, dom.editSongArtist);
            if (dom.editSongArtist) dom.editSongArtist.value = redetectedArtist;

            if (!baseSong && window.StorageManager) {
                window.StorageManager.saveSongOverride(songId, {
                    title: redetectedTitle,
                    artist: redetectedArtist,
                    originalArtist: redetectedOrig,
                    type: redetectedType,
                    mood: redetectedMood,
                    members: redetectedMembers,
                    gen: redetectedGen,
                    publishedAt: redetectedPub,
                    releaseDate: redetectedPub,
                    sabi: redetectedSabi
                });
            }

            const freshSong = {
                ...(baseSong || curSong),
                id: songId,
                title: redetectedTitle,
                artist: redetectedArtist,
                originalArtist: redetectedOrig,
                type: redetectedType,
                mood: redetectedMood,
                members: redetectedMembers,
                gen: redetectedGen,
                publishedAt: redetectedPub,
                sabi: redetectedSabi
            };

            if (player.currentSong && player.currentSong.id === songId) {
                player.currentSong = { ...freshSong };
                updatePlayerUIState();
            }
            if (player.queue) {
                player.queue.forEach(qSong => {
                    if (qSong.id === songId) {
                        Object.assign(qSong, freshSong);
                    }
                });
                renderQueue(false);
            }

            refreshTrackList();
            if (state.activeView === 'playlists' && state.currentPlaylistDetailId) {
                openPlaylistDetail(state.currentPlaylistDetailId);
            }
            showToast(`[${redetectedTitle}] 표준 양식으로 곡 정보가 재감지 및 복원되었습니다.`);
        } catch (err) {
            console.warn('Redetect error:', err);
            showToast('곡 정보 재감지 중 오류가 발생했습니다.');
        } finally {
            if (targetBtn) {
                targetBtn.disabled = false;
                targetBtn.textContent = origText;
            }
        }
    }

    const btnRedetectSongPc = document.getElementById('btn-redetect-song');
    if (btnRedetectSongPc) {
        btnRedetectSongPc.addEventListener('click', () => handleResetSongEdit(btnRedetectSongPc));
    }

    // ===================================================================
    // 5.2 백그라운드 신곡 자동 감지/동기화 (Zero-Lag Auto-Detect)
    // ===================================================================
    let isSyncing = false;
    async function triggerBackgroundSync(isManual = false) {
        if (isSyncing) return;

        // 자동 동기화 시 쿨다운 검사: 15분 주기 (단, 등록된 자동 탐색 곡이 없을 때는 무조건 실행)
        if (!isManual) {
            const autoSongs = window.StorageManager ? window.StorageManager.getAutoDetectedSongs() : [];
            const lastSync = window.StorageManager ? window.StorageManager.getLastSyncTime() : 0;
            const cooldownMs = 15 * 60 * 1000; // 15분
            if (autoSongs.length > 0 && (Date.now() - lastSync < cooldownMs)) {
                return;
            }
        }

        isSyncing = true;
        if (dom.btnSyncNewSongs) {
            dom.btnSyncNewSongs.classList.add('syncing');
            dom.btnSyncNewSongs.disabled = true;
        }

        if (isManual) {
            showToast('최신 스텔라이브 공식 신곡을 탐색 중입니다...');
        }

        try {
            let data = null;
            if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                await window.StorageManager.probeLocalServer();
            }
            const isLocal = isLocalDesktopServer();
            const customChannelsPayload = [];
            (state.customGroups || []).forEach(g => {
                if (Array.isArray(g.channels) && g.channels.length > 0) {
                    g.channels.forEach(chUrl => {
                        if (chUrl) {
                            customChannelsPayload.push({
                                groupId: g.id,
                                groupName: g.name || '커스텀',
                                channelUrl: chUrl
                            });
                        }
                    });
                }
            });

            if (isLocal) {
                // 로컬 PC 앱 환경: 파이썬 백엔드 API 호출 시도 (커스텀 유튜브 채널 포함, 타임아웃 20초)
                try {
                    const res = customChannelsPayload.length > 0
                        ? await fetch('/api/sync-new-songs', {
                            method: 'POST',
                            headers: getLocalApiHeaders({ 'Content-Type': 'application/json' }),
                            body: JSON.stringify({ customChannels: customChannelsPayload }),
                            signal: AbortSignal.timeout(22000)
                        })
                        : await fetch('/api/sync-new-songs', { headers: getLocalApiHeaders(), signal: AbortSignal.timeout(12000) });
                    if (res.ok) {
                        const parsed = await res.json();
                        if (parsed && parsed.success && Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
                            data = parsed;
                        }
                    }
                } catch (apiErr) {
                    console.warn('[Sync API Error, attempting songs-latest.json fallback]', apiErr);
                }
            }

            // 웹(GitHub Pages) 환경 또는 로컬 API 폴백: songs-latest.json 조회
            if (!data) {
                const endpoints = [
                    `./songs-latest.json?t=${Date.now()}`,
                    `songs-latest.json?t=${Date.now()}`,
                    `/songs-latest.json?t=${Date.now()}`
                ];
                for (const ep of endpoints) {
                    try {
                        const res = await fetch(ep, { signal: AbortSignal.timeout(4000) });
                        if (res.ok) {
                            const parsed = await res.json();
                            if (parsed && parsed.success && Array.isArray(parsed.tracks)) {
                                data = parsed;
                                break;
                            }
                        }
                    } catch (e) {}
                }
            }

            if (!data || !data.success || !Array.isArray(data.tracks)) {
                throw new Error('신곡 데이터를 가져올 수 없습니다.');
            }

            if (data.success && Array.isArray(data.tracks)) {
                const currentSongs = window.getAllSongs ? window.getAllSongs() : [];
                const existingYtIds = new Set(currentSongs.map(s => s.youtubeId).filter(Boolean));
                currentSongs.forEach(s => {
                    if (s.id) {
                        existingYtIds.add(s.id);
                        existingYtIds.add(s.id.replace(/^(auto|stel)-/, ''));
                    }
                });
                if (window.DEFAULT_SONGS) {
                    window.DEFAULT_SONGS.forEach(s => {
                        if (s.youtubeId) existingYtIds.add(s.youtubeId);
                        if (s.id) {
                            existingYtIds.add(s.id);
                            existingYtIds.add(s.id.replace(/^(auto|stel)-/, ''));
                        }
                    });
                }

                const newTracks = [];
                for (const t of data.tracks) {
                    const ytId = t.id;
                    if (!existingYtIds.has(ytId) && !existingYtIds.has(`auto-${ytId}`) && !existingYtIds.has(`stel-${ytId}`)) {
                        const dur = parseInt(t.duration, 10) || 0;
                        if (dur > 600) continue; // 10분 초과 롱폼 방송은 음악 단일 트랙이 아니므로 제외
                        const rawTitleLower = (t.title || '').toLowerCase() + ' ' + (t.rawTitle || '').toLowerCase();
                        const nonSongKeywords = [
                            'hot clip', 'hotclip', 'hot-clip', 'stellar hot', 'stella hot', 'stellive hot',
                            '핫클립', '[클립]', '(클립)', 'clip]', '[clip',
                            '주년', '기념 방송', '기념방송', '다시보기', '풀영상', '풀버전', '잡담', '공지', '안내',
                            '하이라이트', 'highlight', '비하인드', 'behind', 'q&a', 'qna', 'vlog', '브이로그',
                            'asmr', '라디오', '전야제', '콘서트', '신규 의상', '신의상', '수영복', '여름 휴가',
                            '여름휴가', '의상 공개', '티저', 'teaser', 'trailer', '트레일러'
                        ];
                        if (nonSongKeywords.some(kw => rawTitleLower.includes(kw))) continue;

                        const cleanedTitle = cleanAndKoreanizeTitle(t.title || '', t.rawTitle || t.title || '');
                        const textToAnalyze = `${t.title || ''} ${t.rawTitle || ''} ${t.uploader || ''} ${t.channelTitle || ''}`;
                        let detected = detectMembersFromText(textToAnalyze);
                        if (detected.length === 0 && t.defaultMember && t.defaultMember !== 'group') {
                            detected = [t.defaultMember];
                        }
                        if (detected.length === 0) {
                            detected = t.customGroupId ? [] : ['group'];
                        }

                        let artistName = t.customGroupId ? (t.customGroupName || t.uploader || t.channelTitle || '커스텀 아티스트') : '스텔라이브';
                        let genKey = t.customGroupId ? 'custom' : 'group';
                        if (!t.customGroupId) {
                            if (detected.length === 1 && detected[0] !== 'group') {
                                const memberObj = window.MEMBERS ? window.MEMBERS[detected[0]] : null;
                                artistName = memberObj ? memberObj.name : detected[0];
                                genKey = memberObj ? memberObj.gen : 'group';
                            } else if (detected.length > 1) {
                                const memberNames = detected
                                    .filter(m => m !== 'group')
                                    .map(m => (window.MEMBERS && window.MEMBERS[m]) ? window.MEMBERS[m].name : m);
                                artistName = memberNames.length > 0 ? memberNames.join(', ') : '스텔라이브';
                                const gens = new Set(detected.map(m => (window.MEMBERS && window.MEMBERS[m]) ? window.MEMBERS[m].gen : null).filter(Boolean));
                                genKey = (gens.size === 1) ? Array.from(gens)[0] : 'group';
                            }
                        }

                        const finalDur = dur > 0 ? dur : 200;
                        const sStart = Math.floor(finalDur * 0.25);
                        const sEnd = Math.min(finalDur - 5, sStart + 35);
                        const publishedAt = t.publishedAt || (t.upload_date ? `${t.upload_date.slice(0,4)}-${t.upload_date.slice(4,6)}-${t.upload_date.slice(6,8)}` : new Date().toISOString().split('T')[0]);

                        const isLive = (t.defaultType === 'live') ||
                            /(?:방구석\s*뮤지컬|3D\s*Live|4K\s*3D|3D\s*Cover|3D\s*라이브)/i.test(`${t.title || ''} ${t.rawTitle || ''}`) ||
                            (artistName.includes('마시로') && /(?:뮤지컬|지킬|웃는남자|킹키부츠)/i.test(`${t.title || ''} ${t.rawTitle || ''}`));

                        const isCoverMarked = /(?<![a-zA-Z])(?:cover|covered|utattemita)(?![a-zA-Z])|커버|불러보았다|歌ってみた|うたってみた/i.test(`${t.title || ''} ${t.rawTitle || ''}`);
                        const isOst = !isLive && ((t.defaultType === 'ost') ||
                            (t.id && t.id.startsWith('ost-')) ||
                            (!isCoverMarked && /(?<![a-zA-Z])(?:OST|O\.S\.T)(?![a-zA-Z])/i.test(`${t.title || ''} ${t.rawTitle || ''}`)));
                        const trackType = isLive ? 'live' : (isOst ? 'ost' : (t.defaultType || 'cover'));
                        const origArtistText = isLive ? '3D 라이브' : (isOst ? '공식 OST' : (t.defaultType === 'original' ? '오리지널' : '커버곡'));

                        const trackMood = t.mood || (typeof detectSongMood === 'function' ? detectSongMood({
                            title: cleanedTitle,
                            artist: artistName,
                            originalArtist: origArtistText,
                            members: detected,
                            type: trackType,
                            youtubeId: ytId
                        }) : null) || 'bright';

                        newTracks.push({
                            id: `auto-${ytId}`,
                            title: cleanedTitle,
                            artist: artistName,
                            originalArtist: origArtistText,
                            type: trackType,
                            mood: trackMood,
                            members: detected,
                            gen: genKey,
                            youtubeId: ytId,
                            duration: dur,
                            publishedAt: publishedAt,
                            addedAt: Date.now(),
                            sabi: {
                                start: sStart,
                                end: sEnd,
                                title: '하이라이트'
                            },
                            isAutoAdded: true,
                            ...(t.customGroupId ? { customGroupId: t.customGroupId } : {})
                        });
                        existingYtIds.add(ytId);
                    }
                }

                if (newTracks.length > 0) {
                    window.StorageManager.addAutoDetectedSongs(newTracks);
                    refreshTrackList();
                    showToast(`새로운 공식 신곡 ${newTracks.length}곡이 등록되었습니다.`);
                } else if (isManual) {
                    showToast('현재 모든 공식 신곡이 최신 상태입니다.');
                }

                window.StorageManager.setLastSyncTime();
            }
        } catch (err) {
            console.warn('[Sync] Auto-detection error:', err);
            if (isManual) {
                showToast('신곡 탐색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
            }
        } finally {
            isSyncing = false;
            if (dom.btnSyncNewSongs) {
                dom.btnSyncNewSongs.classList.remove('syncing');
                dom.btnSyncNewSongs.disabled = false;
            }
        }
    }

    // ===================================================================
    // 6. 유틸리티 함수 (시간 포맷, 토스트)
    // ===================================================================
    function formatTime(seconds) {
        if (!seconds || isNaN(seconds) || seconds < 0) return '00:00';
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<span>${message}</span>`;
        dom.toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-10px)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
    window.showToast = showToast;

    // ===================================================================
    // 5.5 PC v1.13.0: 커스텀 정렬 드롭다운 · 분류/필터 모달 · 커스텀 탭 관리 · 우클릭 컨텍스트 메뉴
    // ===================================================================
    const SORT_LABELS = {
        latest: '최신 발매순',
        oldest: '오래된순',
        title: '곡명 가나다순'
    };

    function initPcSortDropdown() {
        const wrap = dom.pcSortDropdownWrap;
        const btn = dom.pcSortDropdownBtn;
        const menu = dom.pcSortDropdownMenu;
        const label = dom.pcSortDropdownLabel;
        if (!wrap || !btn || !menu) return;

        const closeMenu = () => {
            wrap.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
        };

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const willOpen = !wrap.classList.contains('open');
            closeTrackContextMenu();
            wrap.classList.toggle('open', willOpen);
            btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });

        menu.querySelectorAll('.pc-sort-option').forEach(opt => {
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                const val = opt.dataset.sort || 'latest';
                state.sortOrder = val;
                if (dom.sortOrderSelect) dom.sortOrderSelect.value = val;
                if (label) label.textContent = SORT_LABELS[val] || '최신 발매순';
                menu.querySelectorAll('.pc-sort-option').forEach(o => {
                    const isAct = o.dataset.sort === val;
                    o.classList.toggle('active', isAct);
                    o.setAttribute('aria-selected', isAct ? 'true' : 'false');
                });
                closeMenu();
                refreshTrackList();
            });
        });

        document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) closeMenu();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMenu();
        });
    }

    function openPcFilterModal() {
        if (!dom.modalPcFilter) return;
        closeTrackContextMenu();
        renderPcFilterGroupTabs();
        syncPcFilterUI();
        dom.modalPcFilter.classList.add('open');
    }

    function closePcFilterModal() {
        if (dom.modalPcFilter) dom.modalPcFilter.classList.remove('open');
    }

    function resetPcFilters() {
        state.selectedGroupTab = 'all';
        state.selectedCustomSub = null;
        state.selectedMajor = 'all';
        state.selectedSub = null;
        state.currentFilterMember = 'all';
        state.selectedTypes.clear();
        state.currentFilterType = 'all';
        state.selectedMoods.clear();
        applyMemberTheme('all');
        renderPcFilterGroupTabs();
        syncPcFilterUI();
        refreshTrackList();
    }

    function renderPcFilterGroupTabs() {
        const container = dom.pcFilterGroupTabs;
        if (!container) return;
        container.innerHTML = '';

        const builtIns = [
            { id: 'all', name: '전체', color: getEffectiveTabColor('all'), isBuiltin: true },
            { id: 'stellive', name: '스텔라이브', color: getEffectiveTabColor('stellive'), isBuiltin: true },
            { id: 'unclassified', name: '미분류', color: getEffectiveTabColor('unclassified'), isBuiltin: true }
        ];

        const customList = (state.customGroups || []).map(g => ({
            ...g,
            color: g.color || '#7c5cfc',
            isBuiltin: false
        }));

        [...builtIns, ...customList].forEach(tab => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `pc-filter-group-tab ${state.selectedGroupTab === tab.id ? 'active' : ''}`;
            btn.dataset.groupTab = tab.id;
            btn.style.setProperty('--tab-accent', tab.color);

            const dot = document.createElement('span');
            dot.className = 'pc-tab-color-dot';
            dot.style.background = tab.color;
            btn.appendChild(dot);

            const txt = document.createElement('span');
            txt.textContent = tab.name;
            btn.appendChild(txt);

            if (!tab.isBuiltin) {
                const editBtn = document.createElement('span');
                editBtn.className = 'pc-tab-mini-btn edit';
                editBtn.title = '탭 수정';
                editBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openPcCustomGroupModal(tab);
                });
                btn.appendChild(editBtn);

                const delBtn = document.createElement('span');
                delBtn.className = 'pc-tab-mini-btn del';
                delBtn.title = '탭 삭제';
                delBtn.textContent = '×';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`"${tab.name}" 분류 탭을 삭제하시겠습니까?`)) {
                        state.customGroups = (state.customGroups || []).filter(g => g.id !== tab.id);
                        saveCustomGroups(state.customGroups);
                        if (state.selectedGroupTab === tab.id) {
                            state.selectedGroupTab = 'all';
                            state.selectedCustomSub = null;
                        }
                        renderPcFilterGroupTabs();
                        syncPcFilterUI();
                        renderPcSettingsFilterManager();
                        if (typeof refreshAllPcUnifiedPickers === 'function') refreshAllPcUnifiedPickers();
                        refreshTrackList();
                        showToast(`"${tab.name}" 탭이 삭제되었습니다.`);
                    }
                });
                btn.appendChild(delBtn);
            }

            btn.addEventListener('click', () => {
                state.selectedGroupTab = tab.id;
                state.selectedCustomSub = null;
                if (tab.id !== 'stellive') {
                    state.selectedMajor = 'all';
                    state.selectedSub = null;
                }
                if (tab.color) {
                    applyThemeColor(tab.color, `${tab.color}55`);
                } else {
                    applyMemberTheme('all');
                }
                renderPcFilterGroupTabs();
                syncPcFilterUI();
                refreshTrackList();
            });

            container.appendChild(btn);
        });
    }

    function renderPcFilterMemberGrid(majorKey) {
        const grid = dom.pcFilterMemberGrid;
        if (!grid) return;
        const items = SUB_FILTER_CONFIG[majorKey] || [];
        grid.innerHTML = '';

        if (items.length === 0) {
            grid.style.display = 'none';
            return;
        }

        grid.style.display = 'grid';
        grid.classList.toggle('cols-2', majorKey === 'group');

        items.forEach(item => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `pc-member-logo-card ${state.selectedSub === item.id ? 'active' : ''}`;
            card.dataset.sub = item.id;

            const themeInfo = MEMBER_BUTTON_COLORS[item.id] || MEMBER_BUTTON_COLORS[majorKey] || MEMBER_BUTTON_COLORS.all;
            card.style.setProperty('--member-accent', themeInfo.color);

            const shortName = PC_MEMBER_SHORT_NAMES[item.id] || item.name;
            if (majorKey === 'group') {
                card.innerHTML = `<span class="pc-member-logo-name" style="padding:4px 0; font-size:0.84rem;">${shortName}</span>`;
            } else {
                const isUnit = UNIT_LOGO_IDS.has(item.id);
                card.innerHTML = `
                    <div class="pc-member-logo-box ${isUnit ? 'is-unit-logo' : ''}">
                        <img class="pc-member-logo-img" src="./assets/icons/members/${item.id}.png" alt="${shortName}" loading="lazy">
                    </div>
                    <span class="pc-member-logo-name">${shortName}</span>
                `;
            }

            card.addEventListener('click', () => {
                if (state.selectedSub === item.id) {
                    state.selectedSub = null;
                    applyThemeColor(getEffectiveTabColor(majorKey), `${getEffectiveTabColor(majorKey)}55`);
                } else {
                    state.selectedSub = item.id;
                    if (MEMBER_BUTTON_COLORS[item.id]) {
                        applyMemberTheme(item.id);
                    }
                }
                syncPcFilterUI();
                refreshTrackList();
            });

            grid.appendChild(card);
        });
    }

    function renderPcFilterCustomSubPanel(group) {
        const panel = dom.pcFilterCustomPanel;
        const subRow = dom.pcFilterCustomSub;
        if (!panel || !subRow) return;
        const subItems = Array.isArray(group?.subItems) ? group.subItems : [];
        if (subItems.length === 0) {
            panel.style.display = 'none';
            subRow.innerHTML = '';
            return;
        }
        panel.style.display = 'flex';
        subRow.innerHTML = '';

        const allPill = document.createElement('button');
        allPill.type = 'button';
        allPill.className = `pc-filter-sub-pill ${!state.selectedCustomSub ? 'active' : ''}`;
        allPill.style.setProperty('--pill-accent', group.color || '#7c5cfc');
        allPill.textContent = '전체';
        allPill.addEventListener('click', () => {
            state.selectedCustomSub = null;
            syncPcFilterUI();
            refreshTrackList();
        });
        subRow.appendChild(allPill);

        subItems.forEach(sub => {
            const pill = document.createElement('button');
            pill.type = 'button';
            const isAct = state.selectedCustomSub === sub.id;
            const subColor = sub.color || group.color || '#7c5cfc';
            pill.className = `pc-filter-sub-pill ${isAct ? 'active' : ''}`;
            pill.style.setProperty('--pill-accent', subColor);
            pill.innerHTML = `<span class="pc-tab-color-dot" style="background:${isAct ? '#ffffff' : subColor};"></span><span>${sub.name}</span>`;
            pill.addEventListener('click', () => {
                state.selectedCustomSub = isAct ? null : sub.id;
                if (!isAct) applyThemeColor(subColor, `${subColor}55`);
                syncPcFilterUI();
                refreshTrackList();
            });
            subRow.appendChild(pill);
        });
    }

    function syncPcFilterUI() {
        const groupTab = state.selectedGroupTab || 'all';
        if (dom.pcFilterStellivePanel) {
            if (groupTab === 'stellive') {
                dom.pcFilterStellivePanel.style.display = 'flex';
                if (dom.pcFilterStelliveSub) {
                    dom.pcFilterStelliveSub.querySelectorAll('.pc-filter-sub-pill').forEach(pill => {
                        const subCat = pill.dataset.subCat;
                        const pillColor = getEffectiveTabColor(subCat);
                        pill.style.setProperty('--pill-accent', pillColor);
                        pill.classList.toggle('active', (state.selectedMajor || 'all') === subCat);
                    });
                }
                renderPcFilterMemberGrid(state.selectedMajor);
            } else {
                dom.pcFilterStellivePanel.style.display = 'none';
                if (dom.pcFilterMemberGrid) dom.pcFilterMemberGrid.style.display = 'none';
            }
        }

        if (dom.pcFilterCustomPanel) {
            if (groupTab !== 'all' && groupTab !== 'stellive' && groupTab !== 'unclassified') {
                const customGroup = (state.customGroups || []).find(g => g.id === groupTab);
                renderPcFilterCustomSubPanel(customGroup);
            } else {
                dom.pcFilterCustomPanel.style.display = 'none';
            }
        }

        if (dom.pcFilterTypePills) {
            const hasTypes = state.selectedTypes && state.selectedTypes.size > 0;
            dom.pcFilterTypePills.querySelectorAll('.type-filter-btn').forEach(b => {
                if (b.dataset.type === 'all') {
                    b.classList.toggle('active', !hasTypes);
                } else {
                    b.classList.toggle('active', hasTypes && state.selectedTypes.has(b.dataset.type));
                }
            });
        }

        if (dom.pcFilterMoodPills) {
            dom.pcFilterMoodPills.querySelectorAll('.pc-filter-mood-pill').forEach(b => {
                b.classList.toggle('active', state.selectedMoods.has(b.dataset.mood));
            });
        }

        const count = getFilteredSongs().length;
        updatePcFilterSummaryAndCount(count);
    }

    function updatePcFilterSummaryAndCount(count) {
        const totalCount = typeof count === 'number' ? count : getFilteredSongs().length;
        if (dom.pcBtnFilterApply) {
            dom.pcBtnFilterApply.textContent = `${totalCount}곡 보기`;
        }

        const chips = [];
        let activeCount = 0;

        if (state.selectedGroupTab && state.selectedGroupTab !== 'all') {
            activeCount++;
            let groupLabel = '';
            if (state.selectedGroupTab === 'stellive') {
                const genLabels = { group: '유닛/단체/듀엣', g1: '1기생', g2: '2기생', g3: '3기생', g4: '4기생', kangji: '강지' };
                if (state.selectedSub) {
                    groupLabel = PC_MEMBER_SHORT_NAMES[state.selectedSub] || state.selectedSub;
                } else if (state.selectedMajor && state.selectedMajor !== 'all') {
                    groupLabel = genLabels[state.selectedMajor] || state.selectedMajor;
                } else {
                    groupLabel = '스텔라이브';
                }
            } else if (state.selectedGroupTab === 'unclassified') {
                groupLabel = '미분류';
            } else {
                const cg = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
                if (cg) {
                    const sub = state.selectedCustomSub ? (cg.subItems || []).find(s => s.id === state.selectedCustomSub) : null;
                    groupLabel = sub ? `${cg.name} · ${sub.name}` : cg.name;
                }
            }
            if (groupLabel) {
                chips.push({
                    label: groupLabel,
                    onClear: () => {
                        state.selectedGroupTab = 'all';
                        state.selectedCustomSub = null;
                        state.selectedMajor = 'all';
                        state.selectedSub = null;
                        applyMemberTheme('all');
                        renderPcFilterGroupTabs();
                        syncPcFilterUI();
                        refreshTrackList();
                    }
                });
            }
        }

        if (state.selectedTypes && state.selectedTypes.size > 0) {
            activeCount++;
            const typeNames = { original: '오리지널', cover: '커버', featuring: 'OST·피처링', live: 'LIVE' };
            Array.from(state.selectedTypes).forEach(t => {
                chips.push({
                    label: typeNames[t] || t,
                    onClear: () => {
                        state.selectedTypes.delete(t);
                        if (state.selectedTypes.size === 0) {
                            state.currentFilterType = 'all';
                        }
                        syncPcFilterUI();
                        refreshTrackList();
                    }
                });
            });
        }

        if (state.selectedMoods && state.selectedMoods.size > 0) {
            activeCount++;
            const moodKey = Array.from(state.selectedMoods)[0];
            chips.push({
                label: MOOD_PRESETS[moodKey]?.title || moodKey,
                onClear: () => {
                    state.selectedMoods.clear();
                    syncPcFilterUI();
                    refreshTrackList();
                }
            });
        }

        if (dom.btnOpenPcFilter) {
            dom.btnOpenPcFilter.classList.toggle('has-filter', activeCount > 0);
        }
        if (dom.pcFilterActiveBadge) {
            if (activeCount > 0) {
                dom.pcFilterActiveBadge.textContent = String(activeCount);
                dom.pcFilterActiveBadge.style.display = 'inline-flex';
            } else {
                dom.pcFilterActiveBadge.style.display = 'none';
            }
        }
        if (dom.pcActiveFiltersRow) {
            dom.pcActiveFiltersRow.innerHTML = '';
            if (chips.length > 0) {
                dom.pcActiveFiltersRow.style.display = 'flex';
                chips.forEach(ch => {
                    const chipBtn = document.createElement('button');
                    chipBtn.type = 'button';
                    chipBtn.className = 'pc-active-filter-chip';
                    chipBtn.title = '클릭하여 해당 필터 해제';
                    chipBtn.innerHTML = `<span>${ch.label}</span><span class="pc-chip-x">✕</span>`;
                    chipBtn.addEventListener('click', ch.onClear);
                    dom.pcActiveFiltersRow.appendChild(chipBtn);
                });
                if (chips.length >= 2) {
                    const clearAllBtn = document.createElement('button');
                    clearAllBtn.type = 'button';
                    clearAllBtn.className = 'pc-active-filter-clear-all';
                    clearAllBtn.textContent = '전체 해제';
                    clearAllBtn.addEventListener('click', () => {
                        resetPcFilters();
                        showToast('분류 및 필터가 초기화되었습니다.');
                    });
                    dom.pcActiveFiltersRow.appendChild(clearAllBtn);
                }
            } else {
                dom.pcActiveFiltersRow.style.display = 'none';
            }
        }
    }

    function initPcFilterModal() {
        if (dom.btnOpenPcFilter) {
            dom.btnOpenPcFilter.addEventListener('click', openPcFilterModal);
        }
        if (dom.btnClosePcFilter) {
            dom.btnClosePcFilter.addEventListener('click', closePcFilterModal);
        }
        if (dom.pcBtnFilterApply) {
            dom.pcBtnFilterApply.addEventListener('click', closePcFilterModal);
        }
        if (dom.pcBtnFilterReset) {
            dom.pcBtnFilterReset.addEventListener('click', () => {
                resetPcFilters();
                showToast('분류 및 필터가 초기화되었습니다.');
            });
        }
        if (dom.modalPcFilter) {
            dom.modalPcFilter.addEventListener('click', (e) => {
                if (e.target === dom.modalPcFilter) closePcFilterModal();
            });
        }
        if (dom.pcBtnAddCustomGroup) {
            dom.pcBtnAddCustomGroup.addEventListener('click', () => openPcCustomGroupModal(null));
        }

        if (dom.pcFilterStelliveSub) {
            dom.pcFilterStelliveSub.querySelectorAll('.pc-filter-sub-pill').forEach(pill => {
                pill.addEventListener('click', () => {
                    const subCat = pill.dataset.subCat || 'all';
                    state.selectedMajor = subCat;
                    state.selectedSub = null;
                    const c = getEffectiveTabColor(subCat);
                    applyThemeColor(c, `${c}55`);
                    syncPcFilterUI();
                    refreshTrackList();
                });
            });
        }

        if (dom.pcFilterMoodPills) {
            dom.pcFilterMoodPills.querySelectorAll('.pc-filter-mood-pill').forEach(pill => {
                pill.addEventListener('click', () => {
                    const mood = pill.dataset.mood;
                    if (!mood) return;
                    if (state.selectedMoods.has(mood)) {
                        state.selectedMoods.clear();
                    } else {
                        state.selectedMoods.clear();
                        state.selectedMoods.add(mood);
                    }
                    syncPcFilterUI();
                    refreshTrackList();
                });
            });
        }

        renderPcFilterGroupTabs();
        syncPcFilterUI();
    }

    // 커스텀 아티스트/그룹 탭 추가·수정 모달
    let pcPendingCustomSubs = [];

    function renderPcCustomSubList() {
        const listEl = document.getElementById('pc-custom-sub-list');
        if (!listEl) return;
        listEl.innerHTML = '';
        pcPendingCustomSubs.forEach((sub, idx) => {
            const item = document.createElement('span');
            item.className = 'pc-custom-sub-item';
            item.innerHTML = `<span class="pc-tab-color-dot" style="background:${sub.color || '#38bdf8'};"></span><span>${sub.name}</span><button type="button" title="제거">×</button>`;
            item.querySelector('button').addEventListener('click', () => {
                pcPendingCustomSubs.splice(idx, 1);
                renderPcCustomSubList();
            });
            listEl.appendChild(item);
        });
    }

    function normalizeCustomChannelsList(raw) {
        if (!raw) return [];
        const items = String(raw).split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
        const out = [];
        const seen = new Set();
        items.forEach(item => {
            let url = '';
            if (/^https?:\/\/(www\.)?(youtube\.com|m\.youtube\.com)\//i.test(item)) {
                url = item.replace(/^http:\/\//i, 'https://');
            } else if (/^@[A-Za-z0-9._-]+$/.test(item)) {
                url = `https://www.youtube.com/${item}`;
            } else if (/^UC[A-Za-z0-9_-]{20,}$/.test(item)) {
                url = `https://www.youtube.com/channel/${item}`;
            } else if (/^(www\.)?youtube\.com\//i.test(item)) {
                url = `https://${item}`;
            }
            if (url && !seen.has(url)) {
                seen.add(url);
                out.push(url);
            }
        });
        return out;
    }

    function openPcCustomGroupModal(editGroup = null) {
        const modal = dom.modalPcCustomGroup;
        if (!modal) return;
        const titleEl = document.getElementById('pc-custom-group-modal-title');
        const submitBtn = document.getElementById('btn-submit-pc-custom-group');
        const editIdEl = document.getElementById('pc-custom-group-edit-id');
        const nameEl = document.getElementById('pc-custom-group-name');
        const kwEl = document.getElementById('pc-custom-group-keywords');
        const chEl = document.getElementById('pc-custom-group-channels');
        const colorEl = document.getElementById('pc-custom-group-color');
        const hexEl = document.getElementById('pc-custom-group-color-hex');
        const subNameEl = document.getElementById('pc-custom-sub-name');

        const activeColor = (editGroup && editGroup.color) ? editGroup.color : '#7c5cfc';
        if (editIdEl) editIdEl.value = editGroup ? editGroup.id : '';
        if (nameEl) nameEl.value = editGroup ? editGroup.name : '';
        if (kwEl) kwEl.value = (editGroup && Array.isArray(editGroup.keywords)) ? editGroup.keywords.join(', ') : '';
        if (chEl) chEl.value = (editGroup && Array.isArray(editGroup.channels)) ? editGroup.channels.join('\n') : '';
        if (colorEl) colorEl.value = activeColor;
        if (hexEl) hexEl.textContent = activeColor.toUpperCase();
        if (subNameEl) subNameEl.value = '';
        if (titleEl) titleEl.textContent = editGroup ? '분류 탭 수정' : '새 아티스트 / 그룹 탭 추가';
        if (submitBtn) submitBtn.textContent = editGroup ? '변경 저장' : '탭 추가';

        pcPendingCustomSubs = (editGroup && Array.isArray(editGroup.subItems))
            ? editGroup.subItems.map(s => ({ ...s }))
            : [];
        renderPcCustomSubList();

        const swatchesEl = document.getElementById('pc-custom-group-swatches');
        if (swatchesEl) {
            swatchesEl.querySelectorAll('.pc-color-swatch').forEach(sw => {
                sw.classList.toggle('active', sw.dataset.color.toLowerCase() === activeColor.toLowerCase());
            });
        }

        modal.classList.add('open');
        setTimeout(() => nameEl && nameEl.focus(), 60);
    }

    function closePcCustomGroupModal() {
        if (dom.modalPcCustomGroup) dom.modalPcCustomGroup.classList.remove('open');
    }

    function initPcCustomGroupModal() {
        const swatchesEl = document.getElementById('pc-custom-group-swatches');
        const colorEl = document.getElementById('pc-custom-group-color');
        const hexEl = document.getElementById('pc-custom-group-color-hex');

        if (swatchesEl && swatchesEl.children.length === 0) {
            CUSTOM_GROUP_PALETTE.forEach(hex => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pc-color-swatch';
                btn.dataset.color = hex;
                btn.style.background = hex;
                btn.title = hex;
                btn.addEventListener('click', () => {
                    if (colorEl) colorEl.value = hex;
                    if (hexEl) hexEl.textContent = hex.toUpperCase();
                    swatchesEl.querySelectorAll('.pc-color-swatch').forEach(s => s.classList.toggle('active', s === btn));
                });
                swatchesEl.appendChild(btn);
            });
        }

        if (colorEl) {
            colorEl.addEventListener('input', () => {
                const v = colorEl.value || '#7c5cfc';
                if (hexEl) hexEl.textContent = v.toUpperCase();
                if (swatchesEl) {
                    swatchesEl.querySelectorAll('.pc-color-swatch').forEach(s => {
                        s.classList.toggle('active', s.dataset.color.toLowerCase() === v.toLowerCase());
                    });
                }
            });
        }

        const btnAddSub = document.getElementById('pc-btn-add-custom-sub');
        const subNameEl = document.getElementById('pc-custom-sub-name');
        const subColorEl = document.getElementById('pc-custom-sub-color');
        const addSubAction = () => {
            const n = subNameEl ? subNameEl.value.trim() : '';
            if (!n) return;
            pcPendingCustomSubs.push({
                id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: n,
                color: subColorEl ? subColorEl.value : '#38bdf8'
            });
            if (subNameEl) subNameEl.value = '';
            renderPcCustomSubList();
        };
        if (btnAddSub) btnAddSub.addEventListener('click', addSubAction);
        if (subNameEl) {
            subNameEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubAction();
                }
            });
        }

        const btnClose = document.getElementById('btn-close-pc-custom-group');
        const btnCancel = document.getElementById('btn-cancel-pc-custom-group');
        if (btnClose) btnClose.addEventListener('click', closePcCustomGroupModal);
        if (btnCancel) btnCancel.addEventListener('click', closePcCustomGroupModal);
        if (dom.modalPcCustomGroup) {
            dom.modalPcCustomGroup.addEventListener('click', (e) => {
                if (e.target === dom.modalPcCustomGroup) closePcCustomGroupModal();
            });
        }

        if (dom.formPcCustomGroup) {
            dom.formPcCustomGroup.addEventListener('submit', (e) => {
                e.preventDefault();
                const editId = document.getElementById('pc-custom-group-edit-id')?.value || '';
                const name = document.getElementById('pc-custom-group-name')?.value.trim() || '';
                if (!name) return;
                const color = document.getElementById('pc-custom-group-color')?.value || '#7c5cfc';
                const kwRaw = document.getElementById('pc-custom-group-keywords')?.value || '';
                const keywords = kwRaw.split(',').map(k => k.trim()).filter(Boolean);
                const chRaw = document.getElementById('pc-custom-group-channels')?.value || '';
                const channels = normalizeCustomChannelsList(chRaw);

                if (editId) {
                    const target = (state.customGroups || []).find(g => g.id === editId);
                    if (target) {
                        target.name = name;
                        target.color = color;
                        target.keywords = keywords;
                        target.channels = channels;
                        target.subItems = pcPendingCustomSubs.map(s => ({ ...s }));
                    }
                    showToast(`"${name}" 분류 탭이 수정되었습니다.`);
                } else {
                    const newGroup = {
                        id: `cg-${Date.now()}`,
                        name,
                        color,
                        keywords,
                        channels,
                        subItems: pcPendingCustomSubs.map(s => ({ ...s }))
                    };
                    state.customGroups = [...(state.customGroups || []), newGroup];
                    state.selectedGroupTab = newGroup.id;
                    state.selectedCustomSub = null;
                    showToast(`"${name}" 분류 탭이 추가되었습니다.`);
                }

                saveCustomGroups(state.customGroups);
                closePcCustomGroupModal();
                renderPcFilterGroupTabs();
                syncPcFilterUI();
                renderPcSettingsFilterManager();
                if (typeof refreshAllPcUnifiedPickers === 'function') refreshAllPcUnifiedPickers();
                refreshTrackList();
            });
        }

        const btnSettingsAdd = document.getElementById('pc-settings-add-custom-group');
        if (btnSettingsAdd) {
            btnSettingsAdd.addEventListener('click', () => openPcCustomGroupModal(null));
        }

        const btnResetColors = document.getElementById('pc-btn-reset-builtin-colors');
        if (btnResetColors) {
            btnResetColors.addEventListener('click', () => {
                state.tabColorOverrides = {};
                saveTabColorOverrides({});
                renderPcSettingsFilterManager();
                renderPcFilterGroupTabs();
                syncPcFilterUI();
                showToast('기본 탭 및 기수 색상이 복원되었습니다.');
            });
        }
    }

    function renderPcSettingsFilterManager() {
        const listEl = document.getElementById('pc-settings-custom-groups-list');
        const builtinEl = document.getElementById('pc-settings-builtin-colors');

        if (listEl) {
            listEl.innerHTML = '';
            const groups = state.customGroups || [];
            if (groups.length === 0) {
                listEl.innerHTML = '<div style="font-size:0.82rem; color:var(--text-muted); padding:10px 4px;">추가된 커스텀 탭이 없습니다. 우측의 새 탭 추가 버튼으로 다른 가수나 그룹 탭을 만들어보세요.</div>';
            } else {
                groups.forEach(g => {
                    const row = document.createElement('div');
                    row.className = 'pc-settings-group-row';
                    const subNames = Array.isArray(g.subItems) && g.subItems.length > 0
                        ? `하위 메뉴: ${g.subItems.map(s => s.name).join(', ')}`
                        : (Array.isArray(g.keywords) && g.keywords.length > 0 ? `키워드: ${g.keywords.join(', ')}` : '탭 이름 자동 매칭');
                    const chBadge = (Array.isArray(g.channels) && g.channels.length > 0) ? ` · 채널 ${g.channels.length}개` : '';

                    row.innerHTML = `
                        <div class="pc-settings-group-left">
                            <span class="pc-settings-group-dot" style="background:${g.color || '#7c5cfc'};"></span>
                            <div>
                                <div class="pc-settings-group-name">${g.name}</div>
                                <div class="pc-settings-group-meta">${subNames}${chBadge}</div>
                            </div>
                        </div>
                        <div class="pc-settings-group-actions">
                            <button type="button" class="btn-secondary btn-edit-cg" style="padding:5px 11px; font-size:0.76rem;">수정</button>
                            <button type="button" class="btn-secondary btn-del-cg" style="padding:5px 11px; font-size:0.76rem; color:#f87171; border-color:rgba(248,113,113,0.3);">삭제</button>
                        </div>
                    `;
                    row.querySelector('.btn-edit-cg').addEventListener('click', () => openPcCustomGroupModal(g));
                    row.querySelector('.btn-del-cg').addEventListener('click', () => {
                        if (confirm(`"${g.name}" 분류 탭을 삭제하시겠습니까?`)) {
                            state.customGroups = (state.customGroups || []).filter(item => item.id !== g.id);
                            saveCustomGroups(state.customGroups);
                            if (state.selectedGroupTab === g.id) {
                                state.selectedGroupTab = 'all';
                                state.selectedCustomSub = null;
                            }
                            renderPcSettingsFilterManager();
                            renderPcFilterGroupTabs();
                            syncPcFilterUI();
                            refreshTrackList();
                            showToast(`"${g.name}" 탭이 삭제되었습니다.`);
                        }
                    });
                    listEl.appendChild(row);
                });
            }
        }

        if (builtinEl) {
            builtinEl.innerHTML = '';
            BUILTIN_COLOR_LABELS.forEach(item => {
                const chip = document.createElement('label');
                chip.className = 'pc-builtin-color-chip';
                const currentColor = getEffectiveTabColor(item.key);
                chip.innerHTML = `<input type="color" value="${currentColor}"><span>${item.label}</span>`;
                const inp = chip.querySelector('input[type="color"]');
                inp.addEventListener('input', () => {
                    state.tabColorOverrides = { ...(state.tabColorOverrides || {}), [item.key]: inp.value };
                    saveTabColorOverrides(state.tabColorOverrides);
                    renderPcFilterGroupTabs();
                    syncPcFilterUI();
                });
                builtinEl.appendChild(chip);
            });
        }
    }

    // PC 트랙 우클릭 & 점 3개 통합 컨텍스트 메뉴 + 웹 전역 기본 우클릭 차단
    let activeContextMenuSong = null;

    function openTrackContextMenu(song, x, y) {
        const menu = dom.pcContextMenu;
        if (!menu || !song) return;
        activeContextMenuSong = song;

        const thumbEl = document.getElementById('pc-ctx-thumb');
        const titleEl = document.getElementById('pc-ctx-title');
        const artistEl = document.getElementById('pc-ctx-artist');

        if (thumbEl) thumbEl.src = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        if (titleEl) titleEl.textContent = song.title || '';
        if (artistEl) artistEl.textContent = song.artist || '';

        menu.classList.add('open');
        const menuW = menu.offsetWidth || 236;
        const menuH = menu.offsetHeight || 310;
        const clampedX = Math.max(12, Math.min(x, window.innerWidth - menuW - 12));
        const clampedY = Math.max(12, Math.min(y, window.innerHeight - menuH - 12));
        menu.style.left = `${clampedX}px`;
        menu.style.top = `${clampedY}px`;
    }

    function closeTrackContextMenu() {
        if (dom.pcContextMenu) dom.pcContextMenu.classList.remove('open');
        activeContextMenuSong = null;
    }

    function initPcContextMenu() {
        const menu = dom.pcContextMenu;
        if (!menu) return;

        // 전역 브라우저 기본 우클릭 메뉴 차단 + 트랙 행 우클릭 시 커스텀 곡 메뉴 즉시 오픈
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const row = e.target.closest('.track-row');
            if (row && row.dataset.songId) {
                const songId = row.dataset.songId;
                const song = currentRenderedSongs.find(s => s.id === songId) ||
                    (window.getSongById ? window.getSongById(songId) : null);
                if (song) {
                    openTrackContextMenu(song, e.clientX, e.clientY);
                    return;
                }
            }
            closeTrackContextMenu();
        });

        document.addEventListener('click', (e) => {
            if (menu.classList.contains('open') && !menu.contains(e.target) && !e.target.closest('.btn-track-more')) {
                closeTrackContextMenu();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeTrackContextMenu();
                closePcFilterModal();
                closePcCustomGroupModal();
            }
        });

        window.addEventListener('scroll', closeTrackContextMenu, { passive: true });
        window.addEventListener('resize', closeTrackContextMenu, { passive: true });

        const bindAction = (id, handler) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                const targetSong = activeContextMenuSong;
                closeTrackContextMenu();
                if (targetSong) handler(targetSong);
            });
        };

        bindAction('pc-ctx-play-next', (song) => {
            player.addToQueueNext(song);
            showToast(`[${song.title}] 다음 곡으로 재생 대기열에 추가되었습니다.`);
        });

        bindAction('pc-ctx-add-end', (song) => {
            if (typeof player.addToQueueEnd === 'function') {
                player.addToQueueEnd(song);
            } else {
                player.addToQueueNext(song);
            }
            showToast(`[${song.title}] 대기열 맨 끝에 추가되었습니다.`);
        });

        bindAction('pc-ctx-station', (song) => {
            startMusicStation(song);
            showToast(`[${song.title}] 기반 뮤직 스테이션을 시작합니다.`);
        });

        bindAction('pc-ctx-playlist', (song) => {
            openSelectPlaylistModal([song.id]);
        });

        bindAction('pc-ctx-sabi', (song) => {
            openSabiEditor(song);
        });

        bindAction('pc-ctx-edit', (song) => {
            openEditSongModal(song.id);
        });

        bindAction('pc-ctx-hide', (song) => {
            if (confirm(`[${song.title}] 곡을 라이브러리에서 숨기시겠습니까?\n(설정 탭의 '숨긴 곡 보관함'에서 언제든 다시 복원할 수 있습니다)`)) {
                window.StorageManager.hideSong(song.id);
                if (player.queue) {
                    const wasCurrent = player.currentSong && player.currentSong.id === song.id;
                    player.queue = player.queue.filter(s => s.id !== song.id);
                    if (wasCurrent) {
                        if (player.queue.length > 0) {
                            player.playTrack(Math.min(player.currentIndex, player.queue.length - 1));
                        } else {
                            player.stop();
                        }
                    }
                    renderQueue(false);
                }
                refreshTrackList();
                if (state.activeView === 'playlists' && state.currentPlaylistDetailId) {
                    openPlaylistDetail(state.currentPlaylistDetailId);
                }
                showToast(`[${song.title}] 곡이 라이브러리에서 숨김 처리되었습니다.`);
            }
        });
    }

    // 초기 실행
    initApp();
});
