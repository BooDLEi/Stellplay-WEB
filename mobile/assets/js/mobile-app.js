/**
 * StellPlay Mobile - 앱 컨트롤러 (App Controller v2.0)
 * - 4행 텍스트 전용 멤버 & 기수 컬렉션 필터 (화면 짤림 방지 반응형 랩핑)
 * - 실시간 재생목록(대기열) 슬라이드 시트 & 핸들(☰) 전용 터치/마우스 드래그 순서 재배치
 * - 트랙 옵션 메뉴(⋮) 바텀시트: 곡 수정, 곡 삭제/숨김, 오프라인 다운로드, 보관함
 * - 모바일 전용 곡 추가 / 곡 정보 수정 모달
 * - 신곡 자동 탐색 & 숨긴 곡 전체 복원 기능 연동
 * - 오프라인 Blob 음원 및 독립형 재생 연동
 * - 뷰 전환 (홈, 사비, 오프라인, 보관함, 설정)
 */

document.addEventListener('DOMContentLoaded', async () => {
    const CURRENT_APP_VERSION = '1.14.3';
    const CURRENT_OTA_BUILD = 2026122807;

    function isAndroidNativeApp() {
        return typeof window.AndroidBridge !== 'undefined' &&
            typeof window.AndroidBridge.downloadTrack === 'function';
    }
    document.documentElement.classList.toggle('is-mobile-web', !isAndroidNativeApp());

    let _lastMobileThemeSig = '';
    let lastMobileCurSec = -1;
    let lastMobileDurSec = -1;
    function setMobileMiniProgress(pct) {
        if (!dom || !dom.miniProgressFill) return;
        const ratio = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
        dom.miniProgressFill.style.transform = `scaleX(${ratio})`;
    }

    let lastFastInteractionTime = 0;
    let lastFastInteractionX = 0;
    let lastFastInteractionY = 0;
    let lastTrackActionsOpenTime = 0;
    let lastGlobalScrollTime = 0;

    window.addEventListener('scroll', () => {
        lastGlobalScrollTime = Date.now();
    }, { passive: true, capture: true });

    function markFastInteraction(x, y) {
        lastFastInteractionTime = Date.now();
        lastFastInteractionX = x || 0;
        lastFastInteractionY = y || 0;
    }

    // 캡처링 단계에서 빠른 터치 처리 후 뒤따르는 지연 합성 클릭(Ghost Click) 원천 차단
    document.addEventListener('click', (e) => {
        if (e.isTrusted && Date.now() - lastFastInteractionTime < 480) {
            const dx = Math.abs(e.clientX - lastFastInteractionX);
            const dy = Math.abs(e.clientY - lastFastInteractionY);
            if (dx < 35 && dy < 35) {
                e.preventDefault();
                e.stopPropagation();
            }
        }
    }, true);

    function bindFastControl(btn, actionFn) {
        if (!btn) return;
        let lastActionTime = 0;
        btn.addEventListener('touchstart', (e) => {
            lastActionTime = Date.now();
            if (e.touches && e.touches.length > 0) {
                markFastInteraction(e.touches[0].clientX, e.touches[0].clientY);
            }
            actionFn(e);
        }, { passive: true });
        btn.addEventListener('click', (e) => {
            if (Date.now() - lastActionTime < 500) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            actionFn(e);
        });
    }

    const player = new window.MobilePlayer();
    window.player = player;

    function loadCustomGroups() {
        try {
            const raw = localStorage.getItem('stellplay_custom_artist_groups');
            const parsed = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter(g => g && g.id && g.name)
                .map(g => ({
                    id: String(g.id),
                    name: String(g.name),
                    color: (typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color)) ? g.color : '#7c5cfc',
                    keywords: Array.isArray(g.keywords) && g.keywords.length > 0 ? g.keywords : [String(g.name)],
                    subItems: Array.isArray(g.subItems)
                        ? g.subItems.filter(s => s && s.id && s.name).map(s => ({
                            id: String(s.id),
                            name: String(s.name),
                            color: (typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color)) ? s.color : '#38bdf8',
                            keywords: Array.isArray(s.keywords) && s.keywords.length > 0 ? s.keywords : [String(s.name)]
                        }))
                        : []
                }));
        } catch (_) {
            return [];
        }
    }

    function saveCustomGroups(groups) {
        try {
            localStorage.setItem('stellplay_custom_artist_groups', JSON.stringify(groups || []));
        } catch (_) {}
    }

    function loadTabColorOverrides() {
        try {
            const raw = localStorage.getItem('stellplay_tab_color_overrides');
            const parsed = raw ? JSON.parse(raw) : {};
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    function saveTabColorOverrides(map) {
        try {
            localStorage.setItem('stellplay_tab_color_overrides', JSON.stringify(map || {}));
        } catch (_) {}
    }

    // 모바일 상태
    const state = {
        activeView: 'view-home',
        selectedGroupTab: 'all', // 'all' | 'stellive' | 'unclassified' | 'custom-...'
        selectedMember: 'all',
        selectedMajor: 'all',
        selectedSub: null,
        selectedCustomSub: null,
        selectedMoods: new Set(),
        customGroups: loadCustomGroups(),
        tabColorOverrides: loadTabColorOverrides(),
        sortOrder: 'latest',
        selectedType: 'all',
        selectedTypes: new Set(),
        searchQuery: '',
        downloadingIds: new Set(),
        offlineSongIds: new Set(),
        cachedSongIds: new Set(),
        favorites: window.StorageManager ? window.StorageManager.getFavorites() : JSON.parse(localStorage.getItem('stellplay_m_favs') || '[]'),
        selectedActionSong: null,
        isSyncing: false,
        selectedSongIds: new Set(),
        isMultiSelectHome: false,
        offlineSelectedSongIds: new Set(),
        isOfflineSelectMode: false,
        isQueueSelectMode: false,
        queueSelectedIndices: new Set(),
        selectedOfflineTypes: new Set(),
        activePlaylistDetailId: null,
        isPlaylistSelectMode: false,
        playlistSelectedSongIds: new Set(),
        playlistViewMode: localStorage.getItem('stellplay_playlist_view_mode') || 'list',
        isSearchOpen: false,
        homeTracksDirty: false,
        playlistsDirty: false
    };
    window.state = state;

    // DOM 캐싱
    const dom = {
        // 헤더 & 계층형 멤버 필터
        mobileHeader: document.getElementById('m-mobile-header') || document.querySelector('.mobile-header'),
        searchInput: document.getElementById('m-search-input'),
        searchClear: document.getElementById('m-search-clear'),
        searchClose: document.getElementById('m-search-close'),
        searchDrawer: document.getElementById('m-home-search-drawer'),
        searchBarWrap: document.querySelector('.search-bar-wrap'),
        membersContainer: document.getElementById('m-members-filter-container') || document.getElementById('m-members-grid'),
        membersGrid: document.getElementById('m-members-grid') || document.getElementById('m-members-filter-container'),
        majorBtns: document.querySelectorAll('.member-major-btn'),
        membersSubRow: document.getElementById('m-members-sub-row'),
        memberBtns: document.querySelectorAll('.member-text-btn'),
        networkBadge: document.getElementById('network-badge'),
        headerSabiBtn: document.getElementById('m-header-sabi-btn'),
        headerSabiText: document.getElementById('m-header-sabi-text'),
        btnSwitchPc: document.getElementById('m-btn-switch-pc'),
        sortSelect: document.getElementById('m-sort-select'),
        sortDropdownWrap: document.getElementById('m-sort-dropdown-wrap'),
        sortDropdownBtn: document.getElementById('m-sort-dropdown-btn'),
        sortDropdownLabel: document.getElementById('m-sort-dropdown-label'),
        sortDropdownMenu: document.getElementById('m-sort-dropdown-menu'),
        btnRandomPlayFiltered: document.getElementById('btn-random-play-filtered'),
        offlineSortDropdownWrap: document.getElementById('m-offline-sort-dropdown-wrap'),
        offlineSortDropdownBtn: document.getElementById('m-offline-sort-dropdown-btn'),
        offlineSortDropdownLabel: document.getElementById('m-offline-sort-dropdown-label'),
        offlineSortDropdownMenu: document.getElementById('m-offline-sort-dropdown-menu'),
        btnRandomPlayOffline: document.getElementById('btn-random-play-offline'),

        // 뷰
        viewSections: document.querySelectorAll('.view-section'),
        typePills: document.querySelectorAll('#m-home-type-pills .type-pill'),
        trackCountHome: document.getElementById('m-track-count'),
        trackListHome: document.getElementById('m-track-list-home'),
        trackCountSabi: document.getElementById('m-sabi-count'),
        trackListSabi: document.getElementById('m-track-list-sabi'),
        btnPlaySabiAll: document.getElementById('btn-play-sabi-all'),

        // 홈 / 오프라인 퀵 액션 바 & 필터 시트 & 멀티선택
        homeMetaRow: document.getElementById('m-home-meta-row'),
        offlineMetaRow: document.getElementById('m-offline-meta-row'),
        filterSheetTotalCount: document.getElementById('m-filter-sheet-total-count'),
        btnOpenFilterModal: document.getElementById('btn-open-filter-modal'),
        filterActiveBadge: document.getElementById('m-filter-active-badge'),
        activeFilterSummary: document.getElementById('m-active-filter-summary'),
        activeFilterSummaryText: document.getElementById('m-active-filter-summary-text'),
        btnOpenFilterModalOffline: document.getElementById('btn-open-filter-modal-offline'),
        filterActiveBadgeOffline: document.getElementById('m-filter-active-badge-offline'),
        activeFilterSummaryOffline: document.getElementById('m-active-filter-summary-offline'),
        activeFilterSummaryTextOffline: document.getElementById('m-active-filter-summary-text-offline'),
        filterSheet: document.getElementById('m-modal-filter-sheet'),
        filterBackdrop: document.getElementById('m-filter-backdrop'),
        btnCloseFilterSheet: document.getElementById('m-btn-close-filter-sheet'),
        filterGroupTabsWrap: document.getElementById('m-filter-group-tabs-wrap'),
        filterGroupTabs: document.getElementById('m-filter-group-tabs'),
        btnAddCustomGroup: document.getElementById('m-btn-add-custom-group'),
        filterStellivePanel: document.getElementById('m-filter-stellive-panel'),
        filterStelliveSub: document.getElementById('m-filter-stellive-sub'),
        filterCustomPanel: document.getElementById('m-filter-custom-panel'),
        filterCustomSub: document.getElementById('m-filter-custom-sub'),
        filterMoodPills: document.querySelectorAll('#m-filter-mood-pills .filter-mood-pill'),
        btnFilterReset: document.getElementById('m-btn-filter-reset'),
        btnFilterApply: document.getElementById('m-btn-filter-apply'),
        modalCustomGroup: document.getElementById('m-modal-custom-group'),
        formCustomGroup: document.getElementById('m-form-custom-group'),
        customGroupModalTitle: document.getElementById('m-custom-group-modal-title'),
        customGroupEditId: document.getElementById('m-custom-group-edit-id'),
        inputCustomGroupName: document.getElementById('m-custom-group-name'),
        customGroupSwatches: document.getElementById('m-custom-group-swatches'),
        inputCustomGroupColor: document.getElementById('m-custom-group-color'),
        btnCustomGroupColor: document.getElementById('m-custom-group-color-btn'),
        customGroupColorDot: document.getElementById('m-custom-group-color-dot'),
        customGroupColorHex: document.getElementById('m-custom-group-color-hex'),
        inputCustomGroupKeywords: document.getElementById('m-custom-group-keywords'),
        customSubList: document.getElementById('m-custom-sub-list'),
        inputCustomSubName: document.getElementById('m-custom-sub-name'),
        inputCustomSubColor: document.getElementById('m-custom-sub-color'),
        btnCustomSubColor: document.getElementById('m-custom-sub-color-btn'),
        btnAddCustomSub: document.getElementById('m-btn-add-custom-sub'),
        btnSubmitCustomGroup: document.getElementById('m-btn-submit-custom-group'),
        btnCloseCustomGroup: document.getElementById('m-btn-close-custom-group'),
        btnCancelCustomGroup: document.getElementById('m-btn-cancel-custom-group'),
        settingsAddCustomGroup: document.getElementById('m-settings-add-custom-group'),
        settingsCustomGroupsList: document.getElementById('m-settings-custom-groups-list'),
        settingsBuiltinColors: document.getElementById('m-settings-builtin-colors'),
        btnResetBuiltinColors: document.getElementById('m-btn-reset-builtin-colors'),
        btnOpenQueueHome: document.getElementById('btn-open-queue-home'),
        btnQueueHomeText: document.getElementById('btn-queue-home-text'),
        btnOpenMoodHome: document.getElementById('btn-open-mood-home'),
        btnOpenAddSongHome: document.getElementById('btn-open-add-song-home'),
        btnSyncSongsHome: document.getElementById('btn-sync-songs-home'),
        btnToggleSearchHome: document.getElementById('btn-toggle-search-home'),
        btnToggleMultiselectHome: document.getElementById('btn-toggle-multiselect-home'),
        multiselectBar: document.getElementById('m-multiselect-bar'),
        multiselectCount: document.getElementById('m-multiselect-count'),
        btnMultiselectAll: document.getElementById('btn-multiselect-all'),
        btnMultiselectPlay: document.getElementById('btn-multiselect-play'),
        btnMultiselectAddPlaylist: document.getElementById('btn-multiselect-add-playlist'),
        btnMultiselectCreatePlaylist: document.getElementById('btn-multiselect-create-playlist'),
        btnMultiselectAddQueue: document.getElementById('btn-multiselect-add-queue'),
        btnMultiselectHide: document.getElementById('btn-multiselect-hide'),
        btnMultiselectDownload: document.getElementById('btn-multiselect-download'),
        btnMultiselectCancel: document.getElementById('btn-multiselect-cancel'),

        // 오프라인
        offlineStatsCount: document.getElementById('offline-stats-count'),
        offlineStatsSize: document.getElementById('offline-stats-size'),
        offlineGaugeDevice: document.getElementById('offline-gauge-device'),
        offlineGaugeApp: document.getElementById('offline-gauge-app'),
        offlineStorageSub: document.getElementById('offline-storage-sub'),
        offlineTrackCount: document.getElementById('offline-track-count'),
        trackListOffline: document.getElementById('m-track-list-offline'),
        btnOfflinePlayAll: document.getElementById('btn-offline-play-all'),
        btnOfflineSelectMode: document.getElementById('btn-offline-select-mode'),
        btnOfflineClearAll: document.getElementById('btn-offline-clear-all'),
        offlineDeleteBar: document.getElementById('m-offline-delete-bar'),
        offlineDeleteCount: document.getElementById('m-offline-delete-count'),
        btnOfflineDeleteSelectAll: document.getElementById('btn-offline-delete-select-all'),
        btnOfflineDeleteConfirm: document.getElementById('btn-offline-delete-confirm'),
        btnOfflineDeleteCancel: document.getElementById('btn-offline-delete-cancel'),
        tabBadgeOffline: document.getElementById('tab-badge-offline'),

        // 재생목록 탭 (Playlists)
        playlistsListContainer: document.getElementById('m-playlists-list-container'),
        playlistDetailContainer: document.getElementById('m-playlist-detail-container'),
        cardPlaylistFavorites: document.getElementById('card-playlist-favorites'),
        btnPlayFavPlaylist: document.getElementById('btn-play-fav-playlist'),
        favPlaylistCount: document.getElementById('fav-playlist-count'),
        playlistsGrid: document.getElementById('m-playlists-grid'),
        playlistsCustomCount: document.getElementById('playlists-custom-count'),
        btnPlaylistDetailBack: document.getElementById('btn-playlist-detail-back'),
        btnPlaylistDetailPlayAll: document.getElementById('btn-playlist-detail-play-all'),
        btnPlaylistDetailDelete: document.getElementById('btn-playlist-detail-delete'),
        btnPlaylistDetailClearHistory: document.getElementById('btn-playlist-detail-clear-history'),
        btnPlaylistDetailAddTracks: document.getElementById('btn-playlist-detail-add-tracks'),
        btnPlaylistDetailDownload: document.getElementById('btn-playlist-detail-download'),
        playlistSelectBar: document.getElementById('m-playlist-select-bar'),
        playlistSelectCount: document.getElementById('m-playlist-select-count'),
        btnPlaylistSelectAll: document.getElementById('btn-playlist-select-all'),
        btnPlaylistSelectRemove: document.getElementById('btn-playlist-select-remove'),
        btnPlaylistSelectAddQueue: document.getElementById('btn-playlist-select-add-queue'),
        btnPlaylistSelectDownload: document.getElementById('btn-playlist-select-download'),
        btnPlaylistSelectCreatePlaylist: document.getElementById('btn-playlist-select-create-playlist'),
        btnPlaylistSelectCancel: document.getElementById('btn-playlist-select-cancel'),
        detailPlaylistTitle: document.getElementById('detail-playlist-title'),
        detailPlaylistCount: document.getElementById('detail-playlist-count'),
        detailPlaylistIcon: document.getElementById('detail-playlist-icon'),
        detailPlaylistTracks: document.getElementById('m-playlist-detail-tracks'),
        btnCreatePlaylistTop: document.getElementById('btn-create-playlist'),

        // 재생목록 모달
        modalSelectPlaylist: document.getElementById('m-modal-select-playlist'),
        modalPlaylistList: document.getElementById('m-modal-playlist-list'),
        btnCloseSelectPlaylist: document.getElementById('m-btn-close-select-playlist'),
        inputNewPlaylistQuick: document.getElementById('m-input-new-playlist-quick'),
        btnCreateAndAddPlaylist: document.getElementById('m-btn-create-and-add-playlist'),

        modalCreatePlaylist: document.getElementById('m-modal-create-playlist'),
        formCreatePlaylist: document.getElementById('m-form-create-playlist'),
        inputCreatePlaylistName: document.getElementById('m-input-create-playlist-name'),
        btnCloseCreatePlaylist: document.getElementById('m-btn-close-create-playlist'),
        btnCancelCreatePlaylist: document.getElementById('m-btn-cancel-create-playlist'),

        // 대기열 저장
        btnSaveQueuePlaylist: document.getElementById('m-btn-save-queue-playlist'),

        // 보관함 & 설정
        favTrackCount: document.getElementById('fav-track-count'),
        trackListFav: document.getElementById('m-track-list-fav'),
        settingsStorageInfo: document.getElementById('settings-storage-info'),
        btnClearCacheSettings: document.getElementById('btn-clear-cache-settings'),
        btnToggleDataSaverSettings: document.getElementById('btn-toggle-datasaver-settings'),
        dataSaverStatus: document.getElementById('m-datasaver-status'),
        cacheSizeBadge: document.getElementById('m-cache-size-badge'),
        crossfadeBadge: document.getElementById('m-crossfade-current-badge'),
        crossfadeSlider: document.getElementById('m-crossfade-slider'),
        crossfadeToggle: document.getElementById('m-crossfade-toggle'),
        crossfadeToggleSwitch: document.getElementById('m-crossfade-toggle-switch'),
        crossfadeToggleKnob: document.getElementById('m-crossfade-toggle-knob'),
        crossfadeSliderWrap: document.getElementById('m-crossfade-slider-wrap'),
        btnThemeDark: document.getElementById('m-btn-theme-dark'),
        btnThemeLight: document.getElementById('m-btn-theme-light'),
        btnTopTheme: document.getElementById('m-btn-top-theme'),
        topThemeIcon: document.getElementById('m-top-theme-icon'),
        qualityBtns: document.querySelectorAll('.quality-opt-btn'),
        btnSyncSongsSettings: document.getElementById('btn-sync-songs-settings'),
        btnRestoreHiddenSettings: document.getElementById('btn-restore-hidden-settings'),

        // 앱 업데이트 및 실시간 버전 관리
        cardAppUpdate: document.getElementById('m-card-app-update'),
        appVersionBadge: document.getElementById('m-app-version-badge'),
        otaVersionText: document.getElementById('m-ota-version-text'),
        btnCheckAppUpdate: document.getElementById('btn-check-app-update'),
        iconUpdateRefresh: document.getElementById('icon-update-refresh'),
        btnOpenPatchnotes: document.getElementById('btn-open-patchnotes'),
        btnResetAppUpdate: document.getElementById('btn-reset-app-update'),

        modalPatchnotes: document.getElementById('m-modal-patchnotes'),
        backdropPatchnotes: document.getElementById('m-backdrop-patchnotes'),
        btnClosePatchnotes: document.getElementById('m-btn-close-patchnotes'),
        btnConfirmPatchnotes: document.getElementById('m-btn-confirm-patchnotes'),
        patchnotesBody: document.getElementById('m-patchnotes-body'),

        modalOtaRestore: document.getElementById('m-modal-ota-restore'),
        backdropOtaRestore: document.getElementById('m-backdrop-ota-restore'),
        btnCloseOtaRestore: document.getElementById('m-btn-close-ota-restore'),
        btnQuickRollbackOta: document.getElementById('btn-quick-rollback-ota'),
        btnQuickRollbackText: document.getElementById('btn-quick-rollback-text'),
        otaVersionsList: document.getElementById('m-ota-versions-list'),
        apkUpdateBanner: document.getElementById('m-apk-update-banner'),
        apkBannerTitle: document.getElementById('m-apk-banner-title'),
        apkUpdateChangelog: document.getElementById('m-apk-update-changelog'),
        btnDownloadApk: document.getElementById('btn-download-apk'),
        apkManualBox: document.getElementById('m-apk-manual-box'),
        apkManualBadge: document.getElementById('m-apk-manual-badge'),
        btnManualDownloadApk: document.getElementById('btn-manual-download-apk'),
        modalApkBadge: document.getElementById('m-modal-apk-badge'),
        btnModalDownloadApk: document.getElementById('btn-modal-download-apk'),
        apkProgressWrap: document.getElementById('m-apk-progress-wrap'),
        apkProgressBar: document.getElementById('m-apk-progress-bar'),
        apkProgressText: document.getElementById('m-apk-progress-text'),
        liveUpdateToast: document.getElementById('m-live-update-toast'),
        liveUpdateDesc: document.getElementById('m-live-update-desc'),
        btnReloadLiveUpdate: document.getElementById('m-btn-reload-live-update'),
        btnDismissLiveUpdate: document.getElementById('m-btn-dismiss-live-update'),

        // 하단 탭
        tabBtns: document.querySelectorAll('.tab-btn'),

        // 미니 플레이어
        miniPlayer: document.getElementById('m-mini-player'),
        miniThumbImg: document.getElementById('mini-thumb-img'),
        miniTitle: document.getElementById('mini-title'),
        miniArtist: document.getElementById('mini-artist'),
        miniPlayBtn: document.getElementById('mini-play-btn'),
        miniNextBtn: document.getElementById('mini-next-btn'),
        miniQueueBtn: document.getElementById('mini-queue-btn'),
        miniProgressFill: document.getElementById('mini-progress-fill'),
        miniLeftContent: document.getElementById('mini-left-content'),

        // 전체화면 시트
        fullscreenSheet: document.getElementById('m-fullscreen-sheet'),
        sheetCloseBtn: document.getElementById('sheet-close-btn'),
        sheetQueueBtn: document.getElementById('sheet-queue-btn'),
        sheetMenuBtn: document.getElementById('sheet-menu-btn'),
        sheetDownloadBtn: document.getElementById('sheet-download-btn'),
        sheetVinylDisc: document.getElementById('sheet-vinyl-disc'),
        sheetAlbumImg: document.getElementById('sheet-album-img'),
        vinylContainer: document.querySelector('.vinyl-album-container'),
        sheetSongTitle: document.getElementById('sheet-song-title'),
        sheetSongArtist: document.getElementById('sheet-song-artist'),
        sheetSeekSlider: document.getElementById('sheet-seek-slider'),
        sheetCurrentTime: document.getElementById('sheet-current-time'),
        sheetTotalDuration: document.getElementById('sheet-total-duration'),
        sheetShuffleBtn: document.getElementById('sheet-shuffle-btn'),
        sheetPrevBtn: document.getElementById('sheet-prev-btn'),
        sheetPlayBtn: document.getElementById('sheet-play-btn'),
        sheetNextBtn: document.getElementById('sheet-next-btn'),
        sheetRepeatBtn: document.getElementById('sheet-repeat-btn'),
        sheetSabiBtn: document.getElementById('sheet-sabi-btn'),
        sheetModeBadge: document.getElementById('sheet-mode-badge'),
        btnViewArt: document.getElementById('m-btn-view-art'),
        btnViewVideo: document.getElementById('m-btn-view-video'),
        sheetArtBox: document.getElementById('m-sheet-art-box'),
        sheetVideoBox: document.getElementById('m-sheet-video-box'),
        videoDockTarget: document.getElementById('m-video-dock-target'),
        adFloatingBanner: document.getElementById('m-ad-floating-banner'),
        btnOpenAdSkip: document.getElementById('m-btn-open-ad-skip'),

        // 대기열 시트
        queueSheet: document.getElementById('m-queue-sheet'),
        queueBackdrop: document.getElementById('m-queue-backdrop'),
        queueTopZone: document.getElementById('m-queue-top-zone'),
        queueSheetHandle: document.getElementById('m-queue-sheet-handle'),
        queueCount: document.getElementById('m-queue-count'),
        queueList: document.getElementById('m-queue-list'),
        btnShuffleQueue: document.getElementById('m-btn-shuffle-queue'),
        btnClearQueue: document.getElementById('m-btn-clear-queue'),
        btnCloseQueue: document.getElementById('m-btn-close-queue'),

        // PC 서버 연동 설정
        pcServerInput: document.getElementById('m-pc-server-input'),
        pcServerSaveBtn: document.getElementById('m-pc-server-save-btn'),
        pcServerBadge: document.getElementById('m-pc-server-badge'),

        // 트랙 액션 바텀시트
        sheetTrackActions: document.getElementById('m-sheet-track-actions'),
        actionsBackdrop: document.getElementById('m-actions-backdrop'),
        actionTrackThumb: document.getElementById('m-action-track-thumb'),
        actionTrackTitle: document.getElementById('m-action-track-title'),
        actionTrackArtist: document.getElementById('m-action-track-artist'),
        btnCloseActions: document.getElementById('m-btn-close-actions'),
        actPlayNext: document.getElementById('m-act-play-next'),
        actStation: document.getElementById('m-act-station'),
        actEdit: document.getElementById('m-act-edit'),
        actPlaylist: document.getElementById('m-act-playlist') || document.getElementById('m-act-fav'),
        actSabi: document.getElementById('m-act-sabi'),
        actDownload: document.getElementById('m-act-download'),
        actDownloadText: document.getElementById('m-act-download-text'),
        actFav: document.getElementById('m-act-fav'),
        actFavText: document.getElementById('m-act-fav-text'),
        actDelete: document.getElementById('m-act-delete'),
        actDeleteText: document.getElementById('m-act-delete-text'),

        // 곡 추가 모달
        modalAddSong: document.getElementById('m-modal-add-song'),
        btnCloseAddModal: document.getElementById('m-btn-close-add-modal'),
        btnCancelAdd: document.getElementById('m-btn-cancel-add'),
        btnAutoFetchAdd: document.getElementById('m-btn-auto-fetch-add'),
        formAddSong: document.getElementById('m-form-add-song'),
        addYoutube: document.getElementById('m-add-youtube'),
        addTitle: document.getElementById('m-add-title'),
        addArtist: document.getElementById('m-add-artist'),
        addType: document.getElementById('m-add-type'),
        addMood: document.getElementById('m-add-mood'),
        addPublishedAt: document.getElementById('m-add-published-at'),
        btnTodayAdd: document.getElementById('m-btn-today-add'),
        addMember: document.getElementById('m-add-member'),
        addSabiStart: document.getElementById('m-add-sabi-start'),
        addSabiEnd: document.getElementById('m-add-sabi-end'),

        // 곡 수정 모달
        modalEditSong: document.getElementById('m-modal-edit-song'),
        btnCloseEditModal: document.getElementById('m-btn-close-edit-modal'),
        btnCancelEdit: document.getElementById('m-btn-cancel-edit'),
        formEditSong: document.getElementById('m-form-edit-song'),
        editSongId: document.getElementById('m-edit-song-id'),
        editTitle: document.getElementById('m-edit-title'),
        editArtist: document.getElementById('m-edit-artist'),
        editOriginalArtist: document.getElementById('m-edit-original-artist'),
        editType: document.getElementById('m-edit-type'),
        editMood: document.getElementById('m-edit-mood'),
        editPublishedAt: document.getElementById('m-edit-published-at'),
        btnTodayEdit: document.getElementById('m-btn-today-edit'),
        editMember: document.getElementById('m-edit-member'),
        editSabiStart: document.getElementById('m-edit-sabi-start'),
        editSabiEnd: document.getElementById('m-edit-sabi-end'),
        btnResetSongEdit: document.getElementById('m-btn-reset-song-edit'),

        // 숨겨진 곡 모달
        modalHiddenSongs: document.getElementById('m-modal-hidden-songs'),
        hiddenSongsList: document.getElementById('m-hidden-songs-list'),
        hiddenSongsCount: document.getElementById('m-hidden-songs-count'),
        btnRestoreAllHidden: document.getElementById('m-btn-restore-all-hidden'),
        btnCloseHiddenModal: document.getElementById('m-btn-close-hidden-modal'),

        // 사비 에디터 모달
        modalSabiEditor: document.getElementById('m-modal-sabi-editor'),
        btnCloseSabiEditor: document.getElementById('m-btn-close-sabi-editor'),
        btnCancelSabiEditor: document.getElementById('m-btn-cancel-sabi-editor'),
        btnSaveSabiEditor: document.getElementById('m-btn-save-sabi-editor'),
        sabiThumb: document.getElementById('m-sabi-thumb'),
        sabiTitle: document.getElementById('m-sabi-title'),
        sabiArtist: document.getElementById('m-sabi-artist'),
        sabiDurationBadge: document.getElementById('m-sabi-duration-badge'),
        sabiHighlightBar: document.getElementById('m-sabi-highlight-bar'),
        sabiPlayhead: document.getElementById('m-sabi-playhead'),
        sabiTimeMin: document.getElementById('m-sabi-time-min'),
        sabiTimeMax: document.getElementById('m-sabi-time-max'),
        sabiStartLabel: document.getElementById('m-sabi-start-label'),
        sabiEndLabel: document.getElementById('m-sabi-end-label'),
        sabiStartSlider: document.getElementById('m-sabi-start-slider'),
        sabiEndSlider: document.getElementById('m-sabi-end-slider'),
        btnSabiStartSub1: document.getElementById('btn-sabi-start-sub1'),
        btnSabiStartAdd1: document.getElementById('btn-sabi-start-add1'),
        btnSabiStartAdd5: document.getElementById('btn-sabi-start-add5'),
        btnSabiEndSub5: document.getElementById('btn-sabi-end-sub5'),
        btnSabiEndSub1: document.getElementById('btn-sabi-end-sub1'),
        btnSabiEndAdd1: document.getElementById('btn-sabi-end-add1'),
        btnSabiPreviewToggle: document.getElementById('btn-sabi-preview-toggle'),
        // 분위기 추천 & 모달
        moodCardsList: document.getElementById('m-mood-cards-list'),
        modalMoodPicker: document.getElementById('m-modal-mood-picker'),
        btnCloseMoodPicker: document.getElementById('m-btn-close-mood-picker'),
        modalMoodDetail: document.getElementById('m-modal-mood-detail'),
        moodModalIcon: document.getElementById('m-mood-modal-icon'),
        moodModalTitle: document.getElementById('m-mood-modal-title'),
        moodModalSub: document.getElementById('m-mood-modal-sub'),
        moodTrackList: document.getElementById('m-mood-track-list'),
        btnMoodPlayAll: document.getElementById('btn-mood-play-all'),
        btnMoodRefresh: document.getElementById('btn-mood-refresh'),
        btnMoodSavePlaylist: document.getElementById('btn-mood-save-playlist'),
        btnCloseMoodModal: document.getElementById('m-btn-close-mood-modal'),
        btnTogglePlaylistView: document.getElementById('btn-toggle-playlist-view'),
        videoTouchShield: document.getElementById('m-video-touch-shield'),

        toastContainer: document.getElementById('toast-container')
    };

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // 앱 내 커스텀 선택 알림창 (시스템 'http://localhost' 얼럿 완전 대체)
    function showAppConfirmModal(options) {
        const {
            title = '알림',
            message = '',
            confirmText = '확인',
            cancelText = '취소',
            isDestructive = false,
            onConfirm = null,
            onCancel = null
        } = typeof options === 'string' ? { message: options } : (options || {});

        let modal = document.getElementById('m-modal-confirm');
        if (!modal) {
            modal = document.createElement('div');
            modal.className = 'mobile-modal';
            modal.id = 'm-modal-confirm';
            modal.innerHTML = `
                <div class="modal-backdrop" id="m-confirm-backdrop"></div>
                <div class="modal-content" style="max-width:320px; width:88%; text-align:center; padding:22px 20px 18px; border-radius:20px;">
                    <div style="font-size:1.05rem; font-weight:700; margin-bottom:10px;" id="m-confirm-title">알림</div>
                    <div id="m-confirm-message" style="font-size:0.88rem; line-height:1.55; color:var(--text-secondary); margin-bottom:20px; white-space:pre-line; word-break:keep-all;"></div>
                    <div style="display:flex; gap:10px; width:100%;">
                        <button type="button" id="m-btn-confirm-cancel" style="flex:1; padding:10px; border-radius:12px; border:1px solid var(--border-glass); background:rgba(255,255,255,0.06); color:var(--text-primary); font-size:0.85rem; font-weight:600; cursor:pointer;">취소</button>
                        <button type="button" id="m-btn-confirm-ok" style="flex:1; padding:10px; border-radius:12px; border:none; background:var(--theme-color); color:#fff; font-size:0.85rem; font-weight:700; cursor:pointer;">확인</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const titleEl = modal.querySelector('#m-confirm-title');
        const msgEl = modal.querySelector('#m-confirm-message');
        const btnCancel = modal.querySelector('#m-btn-confirm-cancel');
        const btnOk = modal.querySelector('#m-btn-confirm-ok');
        const backdrop = modal.querySelector('#m-confirm-backdrop');

        if (titleEl) titleEl.textContent = title;
        if (msgEl) msgEl.textContent = message;
        if (btnCancel) btnCancel.textContent = cancelText;
        if (btnOk) {
            btnOk.textContent = confirmText;
            btnOk.style.background = isDestructive ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'var(--theme-color)';
        }

        const closeModal = () => {
            modal.classList.remove('open');
            btnOk.onclick = null;
            btnCancel.onclick = null;
            backdrop.onclick = null;
        };

        btnOk.onclick = () => {
            closeModal();
            if (typeof onConfirm === 'function') onConfirm();
        };
        btnCancel.onclick = () => {
            closeModal();
            if (typeof onCancel === 'function') onCancel();
        };
        backdrop.onclick = () => {
            closeModal();
            if (typeof onCancel === 'function') onCancel();
        };

        modal.classList.add('open');
    }
    window.showAppConfirmModal = showAppConfirmModal;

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

    function hexToRgba(hex, alpha = 0.45) {
        if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return `rgba(124, 92, 252, ${alpha})`;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function getContrastInk(hex) {
        if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return '#ffffff';
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        const yiq = (r * 299 + g * 587 + b * 114) / 1000;
        return yiq >= 158 ? '#0f172a' : '#ffffff';
    }

    function applyCustomAccentTheme(hex) {
        if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) {
            applyMemberTheme('all');
            return;
        }
        const root = document.documentElement;
        const isLight = root.getAttribute('data-theme') === 'light';
        const sig = `${isLight}|${hex}`;
        if (_lastMobileThemeSig === sig) return;
        _lastMobileThemeSig = sig;
        const glow = hexToRgba(hex, 0.38);
        root.style.setProperty('--theme-color', hex);
        root.style.setProperty('--theme-glow', glow);
        root.style.setProperty('--theme-ink', getContrastInk(hex));
        root.style.setProperty('--theme-tint', hexToRgba(hex, isLight ? 0.14 : 0.18));
        root.style.setProperty('--theme-border', hexToRgba(hex, isLight ? 0.36 : 0.44));
        root.style.setProperty('--theme-gradient', `linear-gradient(135deg, ${hex}, #5c85c9)`);
        root.style.setProperty('--theme-gradient-subtle', isLight ? `linear-gradient(135deg, ${glow}, rgba(0,0,0,0.02))` : `linear-gradient(135deg, ${glow}, rgba(255,255,255,0.02))`);
    }

    function applyMemberTheme(memberKey) {
        const resolvedKey = (memberKey === 'stellive-all' || memberKey === 'full-group' || memberKey === 'unit')
            ? 'group'
            : memberKey;
        const overrideHex = state && state.tabColorOverrides ? state.tabColorOverrides[resolvedKey] : null;
        if (overrideHex && /^#[0-9a-f]{6}$/i.test(overrideHex)) {
            applyCustomAccentTheme(overrideHex);
            return;
        }
        const theme = MEMBER_BUTTON_COLORS[resolvedKey] || MEMBER_BUTTON_COLORS.all;
        const root = document.documentElement;
        const isLight = root.getAttribute('data-theme') === 'light';
        const sig = `${isLight}|${theme.color}|${theme.glow}`;
        if (_lastMobileThemeSig === sig) return;
        _lastMobileThemeSig = sig;
        root.style.setProperty('--theme-color', theme.color);
        root.style.setProperty('--theme-glow', theme.glow);
        root.style.setProperty('--theme-ink', getContrastInk(theme.color));
        root.style.setProperty('--theme-tint', hexToRgba(theme.color, isLight ? 0.14 : 0.18));
        root.style.setProperty('--theme-border', hexToRgba(theme.color, isLight ? 0.36 : 0.44));
        root.style.setProperty('--theme-gradient', `linear-gradient(135deg, ${theme.color}, #5c85c9)`);
        root.style.setProperty('--theme-gradient-subtle', isLight ? `linear-gradient(135deg, ${theme.glow}, rgba(0,0,0,0.02))` : `linear-gradient(135deg, ${theme.glow}, rgba(255,255,255,0.02))`);
    }

    // 화면 테마 설정 (라이트 / 다크 모드)
    function applyMobileTheme(theme) {
        if (!theme) return;
        state.theme = theme;
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
            document.documentElement.setAttribute('data-theme', 'dark');
        }
        if (dom.btnThemeDark) dom.btnThemeDark.classList.toggle('active', theme === 'dark');
        if (dom.btnThemeLight) dom.btnThemeLight.classList.toggle('active', theme === 'light');
        if (dom.btnTopTheme) {
            dom.btnTopTheme.setAttribute('title', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
            dom.btnTopTheme.setAttribute('aria-checked', theme === 'light' ? 'true' : 'false');
        }
        if (state && state.selectedGroupTab && state.selectedGroupTab !== 'stellive') {
            if (state.selectedGroupTab === 'all' || state.selectedGroupTab === 'unclassified') {
                const ov = state.tabColorOverrides && state.tabColorOverrides[state.selectedGroupTab];
                if (ov) applyCustomAccentTheme(ov);
                else applyMemberTheme('all');
            } else {
                const cg = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
                const subObj = (cg && state.selectedCustomSub && Array.isArray(cg.subItems))
                    ? cg.subItems.find(s => s.id === state.selectedCustomSub)
                    : null;
                const customHex = (subObj && subObj.color) || (cg && cg.color);
                if (customHex) applyCustomAccentTheme(customHex);
                else applyMemberTheme('all');
            }
        } else {
            const currentMember = (state && (state.selectedSub || state.selectedMajor)) || 'all';
            applyMemberTheme(currentMember);
        }
        if (window.StorageManager && typeof window.StorageManager.setSetting === 'function') {
            window.StorageManager.setSetting('theme', theme);
        } else {
            localStorage.setItem('stellplay_theme', theme);
        }
    }

    // OS 백그라운드 재생 보호 진단 및 원탭 안내 UI (APK 전용)
    let bgHealthSessionClosed = false;
    function refreshBackgroundHealthUI() {
        const homeBanner = document.getElementById('m-bg-health-home-banner');
        const settingsCard = document.getElementById('m-card-bg-health');
        const isNativeEnv = typeof window.AndroidBridge !== 'undefined';
        if (!isNativeEnv || typeof window.AndroidBridge.getBackgroundHealthStatus !== 'function') {
            if (homeBanner) homeBanner.style.display = 'none';
            if (settingsCard) settingsCard.style.display = 'none';
            return;
        }
        try {
            const status = JSON.parse(window.AndroidBridge.getBackgroundHealthStatus() || '{}');
            const batteryOk = !!status.batteryUnrestricted;
            const notifOk = !!status.notificationsEnabled;
            if (batteryOk && notifOk) {
                if (homeBanner) homeBanner.style.display = 'none';
                if (settingsCard) settingsCard.style.display = 'none';
                return;
            }

            const missing = [];
            if (!batteryOk) missing.push('배터리 최적화 해제');
            if (!notifOk) missing.push('알림 권한');
            const missingText = missing.join(' · ');

            if (settingsCard) {
                settingsCard.style.display = 'flex';
                const badge = document.getElementById('m-bg-health-settings-badge');
                const desc = document.getElementById('m-bg-health-settings-desc');
                const btnBattery = document.getElementById('btn-bg-health-battery');
                const btnNotif = document.getElementById('btn-bg-health-notif');
                if (badge) badge.textContent = `${missing.length}개 필요`;
                if (desc) desc.textContent = `잠금화면/백그라운드에서 음악이 끊기지 않도록 '${missingText}' 설정을 허용해 주세요.`;
                if (btnBattery) btnBattery.style.display = batteryOk ? 'none' : 'flex';
                if (btnNotif) btnNotif.style.display = notifOk ? 'none' : 'flex';
            }

            const dismissedForever = localStorage.getItem('stellplay_dismiss_bg_health') === '1';
            if (homeBanner) {
                if (bgHealthSessionClosed || dismissedForever) {
                    homeBanner.style.display = 'none';
                } else {
                    homeBanner.style.display = 'flex';
                    const homeDesc = document.getElementById('m-bg-health-home-desc');
                    if (homeDesc) homeDesc.textContent = `백그라운드 재생이 꺼질 수 있어요 (${missingText} 미허용).`;
                }
            }
        } catch (_) {}
    }
    window.refreshBackgroundHealthUI = refreshBackgroundHealthUI;

    function initBackgroundHealthUI() {
        const isNativeEnv = typeof window.AndroidBridge !== 'undefined';
        if (!isNativeEnv || typeof window.AndroidBridge.getBackgroundHealthStatus !== 'function') return;

        const openMissing = () => {
            try {
                const status = JSON.parse(window.AndroidBridge.getBackgroundHealthStatus() || '{}');
                if (!status.batteryUnrestricted && typeof window.AndroidBridge.requestIgnoreBatteryOptimizations === 'function') {
                    window.AndroidBridge.requestIgnoreBatteryOptimizations();
                } else if (!status.notificationsEnabled && typeof window.AndroidBridge.openNotificationSettings === 'function') {
                    window.AndroidBridge.openNotificationSettings();
                }
            } catch (_) {}
        };

        const btnHomeFix = document.getElementById('btn-bg-health-home-fix');
        const btnHomeClose = document.getElementById('btn-bg-health-home-close');
        const btnHomeNever = document.getElementById('btn-bg-health-home-never');
        const btnBattery = document.getElementById('btn-bg-health-battery');
        const btnNotif = document.getElementById('btn-bg-health-notif');
        const homeBanner = document.getElementById('m-bg-health-home-banner');

        if (btnHomeFix) btnHomeFix.addEventListener('click', openMissing);
        if (btnHomeClose) btnHomeClose.addEventListener('click', () => {
            bgHealthSessionClosed = true;
            if (homeBanner) homeBanner.style.display = 'none';
        });
        if (btnHomeNever) btnHomeNever.addEventListener('click', () => {
            try { localStorage.setItem('stellplay_dismiss_bg_health', '1'); } catch (_) {}
            if (homeBanner) homeBanner.style.display = 'none';
        });
        if (btnBattery) btnBattery.addEventListener('click', () => {
            if (typeof window.AndroidBridge.requestIgnoreBatteryOptimizations === 'function') {
                window.AndroidBridge.requestIgnoreBatteryOptimizations();
            }
        });
        if (btnNotif) btnNotif.addEventListener('click', () => {
            if (typeof window.AndroidBridge.openNotificationSettings === 'function') {
                window.AndroidBridge.openNotificationSettings();
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) refreshBackgroundHealthUI();
        });
        refreshBackgroundHealthUI();
    }

    // 네이티브 엔진 상태 표시 갱신 (전역/상위 스코프 단일 정의)
    function refreshNativeEngineStatus() {
        const isNativeEnv = typeof window.AndroidBridge !== 'undefined';
        if (!isNativeEnv || typeof window.AndroidBridge?.getNativeEngineStatus !== 'function') return;
        try {
            const otaBox = document.getElementById('m-ota-info-text');
            if (!otaBox) return;
            let el = document.getElementById('m-native-engine-status');
            if (!el) {
                el = document.createElement('div');
                el.id = 'm-native-engine-status';
                el.style.cssText = 'font-size:0.72rem; color:var(--text-muted); margin-top:4px; word-break:break-all;';
                otaBox.appendChild(el);
            }
            el.textContent = `네이티브 엔진: ${window.AndroidBridge.getNativeEngineStatus()}`;
        } catch (_) {}
    }
    window.refreshNativeEngineStatus = refreshNativeEngineStatus;

    // ===================================================================
    // 실시간 웹 에셋(OTA) & APK 인앱 업데이트 관리 UI
    // ===================================================================
    function initUpdateManagerUI() {
        const isNative = typeof window.AndroidBridge !== 'undefined';
        let latestApkDownloadUrl = '';
        let activeUpdateNotice = null;
        let autoReloadAfterOtaDownload = false;

        const DEFAULT_MANUAL_APK_BTN_HTML =
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
            '<span>최신 APK 직접 다운로드 &amp; 설치</span>';

        function resetApkInstallButtons(completed = false) {
            if (dom.btnDownloadApk) {
                dom.btnDownloadApk.disabled = false;
                dom.btnDownloadApk.textContent = completed ? '설치 화면 다시 열기' : '최신 APK 원클릭 설치';
            }
            if (dom.btnManualDownloadApk) {
                dom.btnManualDownloadApk.disabled = false;
                if (completed) {
                    dom.btnManualDownloadApk.textContent = '설치 화면 다시 열기';
                } else {
                    dom.btnManualDownloadApk.innerHTML = DEFAULT_MANUAL_APK_BTN_HTML;
                }
            }
        }

        function showMobileUpdateBanner(type, versionKey, titleText, descText, btnText) {
            if (!dom.liveUpdateToast) return;
            activeUpdateNotice = { type, versionKey };
            const titleEl = dom.liveUpdateToast.querySelector('div[style*="font-weight:700"]');
            if (titleEl) titleEl.textContent = titleText;
            if (dom.liveUpdateDesc) dom.liveUpdateDesc.textContent = descText;
            if (dom.btnReloadLiveUpdate) dom.btnReloadLiveUpdate.textContent = btnText || '지금 적용';
            dom.liveUpdateToast.style.display = 'block';
        }

        function refreshUpdateDisplay() {
            if (isNative && typeof window.AndroidBridge.getLiveUpdateInfo === 'function') {
                try {
                    const infoStr = window.AndroidBridge.getLiveUpdateInfo();
                    const info = JSON.parse(infoStr);
                    const nativeVer = info.installedApkName || CURRENT_APP_VERSION;
                    const otaVer = Number(info.currentOtaVersion || CURRENT_OTA_BUILD);
                    const isLive = !!info.hasLiveAssets;
                    const isUpToLatest = isLive || (otaVer >= CURRENT_OTA_BUILD);
                    const displayAppVer = isUpToLatest ? CURRENT_APP_VERSION : nativeVer;

                    if (dom.appVersionBadge) {
                        dom.appVersionBadge.textContent = `v${displayAppVer}`;
                    }
                    if (dom.otaVersionText) {
                        dom.otaVersionText.textContent = isLive
                            ? `v${displayAppVer} (#${otaVer} · 실시간 패치 적용됨 / 앱 엔진 v${nativeVer})`
                            : `v${displayAppVer} (#${otaVer} · 기본 번들 · 앱 엔진 v${nativeVer})`;
                        dom.otaVersionText.style.color = isLive ? '#38bdf8' : 'var(--color-green)';
                    }
                    refreshNativeEngineStatus();

                    // 새 APK versionCode가 감지되면 네이티브 업데이트 배너 자동 노출
                    const hasNewerApk = !!info.isNewerApkAvailable && Number(info.latestApkCode || 0) > Number(info.installedApkCode || 0);
                    if (dom.apkUpdateBanner) {
                        if (hasNewerApk) {
                            dom.apkUpdateBanner.style.display = 'flex';
                            const bannerTitle = document.getElementById('m-apk-banner-title');
                            if (bannerTitle) {
                                bannerTitle.textContent = `새 앱 버전 v${info.latestApkName || ''} 업데이트 가능 (현재 v${nativeVer})`;
                            }
                            const changelogEl = document.getElementById('m-apk-update-changelog');
                            if (changelogEl) {
                                changelogEl.textContent = info.latestApkChangelog || '최신 네이티브 엔진 및 버그 수정이 포함되었습니다.';
                            }
                        } else {
                            dom.apkUpdateBanner.style.display = 'none';
                        }
                    }
                    latestApkDownloadUrl = info.latestApkUrl || '';

                    // 수동 버전 탐색 및 원할 때 직접 설치할 수 있는 APK 다운로드 섹션
                    if (dom.apkManualBox) {
                        dom.apkManualBox.style.display = 'flex';
                        const displayApkVer = info.latestApkName || nativeVer;
                        if (dom.apkManualBadge) dom.apkManualBadge.textContent = `v${displayApkVer}`;
                        if (dom.modalApkBadge) dom.modalApkBadge.textContent = `v${displayApkVer}`;
                    }
                    if (info.latestApkUrl) {
                        latestApkDownloadUrl = info.latestApkUrl;
                    }
                } catch (e) {
                    console.warn('Failed parsing update info:', e);
                }
            } else {
                // 웹 브라우저 접속 모드
                if (dom.appVersionBadge) dom.appVersionBadge.textContent = 'Web Live';
                if (dom.otaVersionText) dom.otaVersionText.textContent = '웹 브라우저 접속 (항상 최신)';
            }
        }

        async function checkRemoteUpdateNotice() {
            try {
                let localOta = CURRENT_OTA_BUILD;
                let installedApkCode = 0;
                if (isNative && typeof window.AndroidBridge.getLiveUpdateInfo === 'function') {
                    const info = JSON.parse(window.AndroidBridge.getLiveUpdateInfo() || '{}');
                    localOta = Math.max(CURRENT_OTA_BUILD, Number(info.currentOtaVersion || 0));
                    installedApkCode = Number(info.installedApkCode || 0);
                }

                const url = isNative
                    ? `https://raw.githubusercontent.com/BooDLEi/Stellplay-WEB/main/mobile/version.json?t=${Date.now()}`
                    : `./version.json?t=${Date.now()}`;
                const res = await fetch(url, { cache: 'no-store' });
                if (!res.ok) return;
                const remote = await res.json();
                const remoteOta = Number(remote.otaVersion || 0);
                const remoteApkCode = Number(remote.apk?.versionCode || 0);
                const remoteApkName = remote.apk?.versionName || '';
                const remoteApkUrl = remote.apk?.url || '';
                const remoteVerName = remote.webVersionName || remoteApkName || '';
                const dismissedKey = localStorage.getItem('stellplay_dismissed_mobile_update') || '';

                if (remoteApkUrl) {
                    latestApkDownloadUrl = remoteApkUrl;
                }

                if (remoteOta > localOta && dismissedKey !== `ota:${remoteOta}`) {
                    showMobileUpdateBanner(
                        isNative ? 'ota-trigger' : 'ota-reload',
                        `ota:${remoteOta}`,
                        remoteVerName ? `새로운 업데이트 v${remoteVerName}이 있습니다` : '새로운 업데이트가 있습니다',
                        `패치 #${remoteOta} 적용 가능 · 눌러서 바로 적용`,
                        '지금 적용'
                    );
                } else if (isNative && remoteApkCode > installedApkCode && dismissedKey !== `apk:${remoteApkCode}`) {
                    showMobileUpdateBanner(
                        'apk-install',
                        `apk:${remoteApkCode}`,
                        `새 앱 v${remoteApkName} 업데이트 가능`,
                        `네이티브 엔진 업데이트 · 눌러서 바로 설치`,
                        'APK 설치'
                    );
                }
            } catch (_) {}
        }

        refreshUpdateDisplay();
        setTimeout(checkRemoteUpdateNotice, 2500);

        // 업데이트 수동 확인 버튼
        if (dom.btnCheckAppUpdate) {
            dom.btnCheckAppUpdate.addEventListener('click', () => {
                if (isNative && typeof window.AndroidBridge.checkForUpdatesManual === 'function') {
                    if (dom.iconUpdateRefresh) dom.iconUpdateRefresh.classList.add('spin-animation');
                    showToast('업데이트 서버를 확인하는 중입니다...');
                    window.AndroidBridge.checkForUpdatesManual();
                    setTimeout(() => {
                        if (dom.iconUpdateRefresh) dom.iconUpdateRefresh.classList.remove('spin-animation');
                    }, 4000);
                } else {
                    fetch('./version.json?t=' + Date.now())
                        .then(r => r.json())
                        .then(v => {
                            showToast(`웹 버전은 항상 최신 상태입니다 (빌드 #${v.otaVersion})`);
                        })
                        .catch(() => showToast('버전 정보를 확인할 수 없습니다.'));
                }
            });
        }

        // 패치노트 모달 제어
        function openPatchNotesModal() {
            if (!dom.modalPatchnotes) return;
            if (dom.patchnotesBody) dom.patchnotesBody.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-muted);">패치노트를 불러오는 중...</div>';
            dom.modalPatchnotes.classList.add('open');

            function renderNotes(txt) {
                if (!dom.patchnotesBody) return;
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
                        cur = {
                            version: verMatch[1].trim(),
                            date: (verMatch[2] || '').trim(),
                            groups: { '신규': [], '개선': [], '수정': [] }
                        };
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

                if (sections.length === 0) {
                    dom.patchnotesBody.textContent = txt;
                    return;
                }

                const catMeta = [
                    { key: '신규', cls: 'pn-cat-new' },
                    { key: '개선', cls: 'pn-cat-improve' },
                    { key: '수정', cls: 'pn-cat-fix' }
                ];

                dom.patchnotesBody.innerHTML = sections.map((sec, idx) => {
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

            if (isNative && typeof window.AndroidBridge.getPatchNotes === 'function') {
                try {
                    const notes = window.AndroidBridge.getPatchNotes();
                    if (notes && notes.trim()) {
                        renderNotes(notes);
                        return;
                    }
                } catch (e) {}
            }

            fetch('./patchnotes_android.txt?t=' + Date.now())
                .then(r => r.ok ? r.text() : Promise.reject())
                .then(renderNotes)
                .catch(() => {
                    fetch('./patchnotes_web.txt?t=' + Date.now())
                        .then(r => r.text())
                        .then(renderNotes)
                        .catch(() => {
                            if (dom.patchnotesBody) dom.patchnotesBody.textContent = '패치노트를 불러오지 못했습니다. 네트워크 연결을 확인해주세요.';
                        });
                });
        }

        function closePatchNotesModal() {
            if (dom.modalPatchnotes) dom.modalPatchnotes.classList.remove('open');
        }

        if (dom.btnOpenPatchnotes) dom.btnOpenPatchnotes.addEventListener('click', openPatchNotesModal);
        if (dom.btnClosePatchnotes) dom.btnClosePatchnotes.addEventListener('click', closePatchNotesModal);
        if (dom.btnConfirmPatchnotes) dom.btnConfirmPatchnotes.addEventListener('click', closePatchNotesModal);
        if (dom.backdropPatchnotes) dom.backdropPatchnotes.addEventListener('click', closePatchNotesModal);

        // 문제(버그) 제보 모달 제어
        const BUG_REPORT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfey5k8roc2GMCDbsX_pXd5yNFjE8FuDF8gIX9f146kLscxxQ/formResponse';
        const modalBugReport = document.getElementById('m-modal-bug-report');
        const backdropBugReport = document.getElementById('m-backdrop-bug-report');
        const btnOpenBugReport = document.getElementById('btn-open-bug-report');
        const btnCloseBugReport = document.getElementById('m-btn-close-bug-report');
        const bugTypeChipsWrap = document.getElementById('m-bug-type-chips');
        const inputBugTitle = document.getElementById('m-bug-title');
        const inputBugDesc = document.getElementById('m-bug-desc');
        const bugDiagPreview = document.getElementById('m-bug-diag-preview');
        const btnCopyBugReport = document.getElementById('m-btn-copy-bug-report');
        const btnSubmitBugReport = document.getElementById('m-btn-submit-bug-report');
        let selectedBugType = '버그/오류';
        let isSubmittingBugReport = false;

        function buildBugDiagnosticsText() {
            const envLabel = isNative ? 'Android APK' : 'Mobile Web';
            const themeLabel = (state.theme || document.documentElement.getAttribute('data-theme') || 'dark') === 'light' ? '라이트' : '다크';
            const songLabel = (player && player.currentSong) ? `${player.currentSong.title} (${player.currentSong.artist})` : '없음';
            return [
                `- 버전: v${CURRENT_APP_VERSION} (OTA #${CURRENT_OTA_BUILD})`,
                `- 환경: ${envLabel} · ${window.innerWidth}×${window.innerHeight} · ${themeLabel}`,
                `- 현재 화면: ${state.activeView || 'view-settings'}`,
                `- 재생 곡: ${songLabel}`
            ].join('\n');
        }

        function openBugReportModal() {
            if (!modalBugReport) return;
            if (bugDiagPreview) bugDiagPreview.textContent = buildBugDiagnosticsText();
            modalBugReport.classList.add('open');
        }

        function closeBugReportModal() {
            if (modalBugReport) modalBugReport.classList.remove('open');
        }

        if (btnOpenBugReport) btnOpenBugReport.addEventListener('click', openBugReportModal);
        if (btnCloseBugReport) btnCloseBugReport.addEventListener('click', closeBugReportModal);
        if (backdropBugReport) backdropBugReport.addEventListener('click', closeBugReportModal);
        if (bugTypeChipsWrap) {
            bugTypeChipsWrap.querySelectorAll('.m-bug-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    bugTypeChipsWrap.querySelectorAll('.m-bug-chip').forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    selectedBugType = chip.dataset.bugType || '버그/오류';
                });
            });
        }
        if (btnCopyBugReport) {
            btnCopyBugReport.addEventListener('click', async () => {
                const title = (inputBugTitle?.value || '').trim() || '(제목 없음)';
                const desc = (inputBugDesc?.value || '').trim() || '(내용 없음)';
                const fullText = `[${selectedBugType}] ${title}\n\n${desc}\n\n[자동 환경 정보]\n${buildBugDiagnosticsText()}`;
                try {
                    await navigator.clipboard.writeText(fullText);
                    showToast('제보 내용이 클립보드에 복사되었습니다.');
                } catch (_) {
                    showToast('복사에 실패했습니다.');
                }
            });
        }
        if (btnSubmitBugReport) {
            btnSubmitBugReport.addEventListener('click', async () => {
                if (isSubmittingBugReport) return;
                const title = (inputBugTitle?.value || '').trim();
                const desc = (inputBugDesc?.value || '').trim();
                if (!title) {
                    showToast('제목을 입력해주세요.');
                    if (inputBugTitle) inputBugTitle.focus();
                    return;
                }
                if (!desc) {
                    showToast('발생 상황 및 내용을 입력해주세요.');
                    if (inputBugDesc) inputBugDesc.focus();
                    return;
                }
                if (navigator.onLine === false) {
                    showToast('오프라인 상태에서는 제보를 전송할 수 없습니다. 네트워크 연결 후 다시 시도해주세요.');
                    return;
                }

                isSubmittingBugReport = true;
                btnSubmitBugReport.disabled = true;
                btnSubmitBugReport.textContent = '전송 중...';
                try {
                    const params = new URLSearchParams();
                    params.append('entry.911112140', selectedBugType);
                    params.append('entry.2060842052', title);
                    params.append('entry.489259588', `${desc}\n\n[자동 환경 정보]\n${buildBugDiagnosticsText()}`);
                    params.append('fvv', '1');
                    params.append('pageHistory', '0');

                    await fetch(BUG_REPORT_FORM_URL, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                        body: params.toString()
                    });

                    if (inputBugTitle) inputBugTitle.value = '';
                    if (inputBugDesc) inputBugDesc.value = '';
                    closeBugReportModal();
                    showToast('문제 제보가 접수되었습니다. 소중한 의견 감사합니다!');
                } catch (_) {
                    showToast('제보 전송에 실패했습니다. 네트워크 상태를 확인하거나 내용 복사 후 다시 시도해주세요.');
                } finally {
                    isSubmittingBugReport = false;
                    btnSubmitBugReport.disabled = false;
                    btnSubmitBugReport.textContent = '제보 제출';
                }
            });
        }

        // 버전 선택 복원 및 직전 버전 롤백 모달 제어
        function openOtaRestoreModal() {
            if (!dom.modalOtaRestore) return;
            dom.modalOtaRestore.classList.add('open');
            renderOtaRestoreList();
        }

        function closeOtaRestoreModal() {
            if (dom.modalOtaRestore) dom.modalOtaRestore.classList.remove('open');
        }

        function renderOtaRestoreList() {
            if (!dom.otaVersionsList) return;
            dom.otaVersionsList.innerHTML = '<div style="text-align:center; padding:12px; color:var(--text-muted); font-size:0.75rem;">버전 기록 확인 중...</div>';

            let historyData = null;
            if (isNative && typeof window.AndroidBridge.getOtaVersionHistory === 'function') {
                try {
                    historyData = JSON.parse(window.AndroidBridge.getOtaVersionHistory());
                } catch (e) {
                    console.warn('Failed parsing OTA history:', e);
                }
            }

            if (!historyData || !historyData.history || historyData.history.length === 0) {
                const curVer = CURRENT_OTA_BUILD;
                historyData = {
                    currentVersion: curVer,
                    bundledVersion: 2026102201,
                    hasPrevious: true,
                    previousVersion: 2026102202,
                    history: [
                        { version: curVer, label: `현재 적용 버전 (#${curVer})`, isCurrent: true, type: 'live' },
                        { version: 2026102202, label: '이전 패치 (#2026102202)', isCurrent: false, type: 'backup' },
                        { version: 2026102201, label: '이전 패치 (#2026102201)', isCurrent: false, type: 'backup' },
                        { version: 2026102200, label: '기본 번들 버전 (#2026102200)', isCurrent: false, type: 'bundled' }
                    ]
                };
            }

            // 직전 버전 빠른 롤백 버튼
            if (dom.btnQuickRollbackOta) {
                if (historyData.hasPrevious && historyData.previousVersion > 0) {
                    dom.btnQuickRollbackOta.style.display = 'flex';
                    if (dom.btnQuickRollbackText) {
                        dom.btnQuickRollbackText.textContent = `직전 버전(#${historyData.previousVersion})으로 즉시 롤백`;
                    }
                    dom.btnQuickRollbackOta.onclick = () => {
                        showAppConfirmModal({
                            title: '직전 버전 롤백',
                            message: `직전 패치 버전(#${historyData.previousVersion})으로 즉시 롤백하시겠습니까?`,
                            confirmText: '롤백 및 새로고침',
                            isDestructive: false,
                            onConfirm: () => {
                                if (isNative && typeof window.AndroidBridge.rollbackToPreviousOta === 'function') {
                                    window.AndroidBridge.rollbackToPreviousOta();
                                } else {
                                    showToast(`버전 #${historyData.previousVersion}으로 롤백되었습니다.`);
                                    setTimeout(() => window.location.reload(true), 500);
                                }
                            }
                        });
                    };
                } else {
                    dom.btnQuickRollbackOta.style.display = 'none';
                }
            }

            // 버전 목록 렌더링
            dom.otaVersionsList.innerHTML = '';
            historyData.history.forEach(item => {
                const row = document.createElement('div');
                row.style.display = 'flex';
                row.style.alignItems = 'center';
                row.style.justifyContent = 'space-between';
                row.style.padding = '10px 12px';
                row.style.borderRadius = '10px';
                row.style.background = item.isCurrent ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.04)';
                row.style.border = item.isCurrent ? '1px solid rgba(99,102,241,0.3)' : '1px solid var(--border-glass)';

                const left = document.createElement('div');
                left.style.minWidth = '0';
                left.style.flex = '1';

                const title = document.createElement('div');
                title.style.fontWeight = '700';
                title.style.fontSize = '0.8rem';
                title.style.color = item.isCurrent ? '#a5b4fc' : 'var(--text-primary)';
                title.textContent = item.label || `버전 #${item.version}`;
                left.appendChild(title);

                const desc = document.createElement('div');
                desc.style.fontSize = '0.7rem';
                desc.style.color = 'var(--text-muted)';
                desc.style.marginTop = '2px';
                desc.textContent = item.type === 'bundled' ? '앱 설치 초기 상태 (무인터넷 보장)' : (item.isCurrent ? '현재 실행 중인 실시간 패치' : '이전 다운로드 보관본');
                left.appendChild(desc);

                row.appendChild(left);

                if (item.isCurrent) {
                    const badge = document.createElement('span');
                    badge.style.fontSize = '0.7rem';
                    badge.style.fontWeight = '700';
                    badge.style.padding = '3px 8px';
                    badge.style.borderRadius = '6px';
                    badge.style.background = 'rgba(16,185,129,0.15)';
                    badge.style.color = '#10b981';
                    badge.textContent = '현재 사용 중';
                    row.appendChild(badge);
                } else {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.style.padding = '6px 12px';
                    btn.style.borderRadius = '8px';
                    btn.style.border = '1px solid var(--border-glass)';
                    btn.style.background = 'rgba(255,255,255,0.06)';
                    btn.style.color = 'var(--text-primary)';
                    btn.style.fontWeight = '600';
                    btn.style.fontSize = '0.75rem';
                    btn.style.cursor = 'pointer';
                    btn.textContent = item.type === 'bundled' ? '번들 복원' : '이 버전 복원';
                    btn.onclick = () => {
                        showAppConfirmModal({
                            title: '버전 복원',
                            message: `선택하신 ${item.label} 상태로 복원하시겠습니까?`,
                            confirmText: '복원 및 새로고침',
                            isDestructive: false,
                            onConfirm: () => {
                                if (isNative && typeof window.AndroidBridge.restoreToOtaVersion === 'function') {
                                    window.AndroidBridge.restoreToOtaVersion(item.version);
                                } else {
                                    showToast(`${item.label}으로 복원되었습니다.`);
                                    setTimeout(() => window.location.reload(true), 500);
                                }
                            }
                        });
                    };
                    row.appendChild(btn);
                }

                dom.otaVersionsList.appendChild(row);
            });
        }

        if (dom.btnResetAppUpdate) {
            dom.btnResetAppUpdate.addEventListener('click', openOtaRestoreModal);
        }
        if (dom.btnCloseOtaRestore) dom.btnCloseOtaRestore.addEventListener('click', closeOtaRestoreModal);
        if (dom.backdropOtaRestore) dom.backdropOtaRestore.addEventListener('click', closeOtaRestoreModal);

        // APK 원클릭 다운로드 및 설치 버튼
        function startApkInstallation() {
            const dlUrl = latestApkDownloadUrl || 'https://github.com/BooDLEi/Stellplay-WEB/releases/latest/download/StellPlay-Mobile.apk';
            if (isNative && typeof window.AndroidBridge.downloadAndInstallApk === 'function') {
                if (dom.apkProgressBar) dom.apkProgressBar.style.width = '0%';
                if (dom.apkProgressText) dom.apkProgressText.textContent = '0%';
                if (dom.apkProgressWrap) dom.apkProgressWrap.style.display = 'flex';
                if (dom.btnDownloadApk) {
                    dom.btnDownloadApk.disabled = true;
                    dom.btnDownloadApk.textContent = 'APK 다운로드 중...';
                }
                if (dom.btnManualDownloadApk) {
                    dom.btnManualDownloadApk.disabled = true;
                    dom.btnManualDownloadApk.textContent = 'APK 다운로드 중...';
                }
                showToast('최신 APK 파일 다운로드를 시작합니다...');
                window.AndroidBridge.downloadAndInstallApk(dlUrl);
            } else {
                window.open('https://github.com/BooDLEi/Stellplay-WEB/releases/latest', '_blank');
            }
        }

        function openApkInExternalBrowser() {
            const dlUrl = latestApkDownloadUrl || 'https://github.com/BooDLEi/Stellplay-WEB/releases/latest/download/StellPlay-Mobile.apk';
            if (isNative && typeof window.AndroidBridge.openExternalUrl === 'function') {
                showToast('외부 브라우저로 APK 다운로드를 엽니다...');
                window.AndroidBridge.openExternalUrl(dlUrl);
            } else {
                window.open(dlUrl, '_blank', 'noopener,noreferrer');
            }
        }

        if (dom.btnDownloadApk) {
            dom.btnDownloadApk.addEventListener('click', startApkInstallation);
        }
        if (dom.btnManualDownloadApk) {
            dom.btnManualDownloadApk.addEventListener('click', startApkInstallation);
        }
        if (dom.btnModalDownloadApk) {
            dom.btnModalDownloadApk.addEventListener('click', () => {
                closeOtaRestoreModal();
                startApkInstallation();
            });
        }
        const btnDownloadApkBrowser = document.getElementById('btn-download-apk-browser');
        const btnManualDownloadApkBrowser = document.getElementById('btn-manual-download-apk-browser');
        const btnModalDownloadApkBrowser = document.getElementById('btn-modal-download-apk-browser');
        if (btnDownloadApkBrowser) btnDownloadApkBrowser.addEventListener('click', openApkInExternalBrowser);
        if (btnManualDownloadApkBrowser) btnManualDownloadApkBrowser.addEventListener('click', openApkInExternalBrowser);
        if (btnModalDownloadApkBrowser) {
            btnModalDownloadApkBrowser.addEventListener('click', () => {
                closeOtaRestoreModal();
                openApkInExternalBrowser();
            });
        }

        // 사용자 데이터 JSON 백업 / 복원 바인딩
        const btnExportBackupJson = document.getElementById('btn-export-backup-json');
        const btnImportBackupJson = document.getElementById('btn-import-backup-json');
        const inputImportBackupJson = document.getElementById('m-input-import-backup-json');

        if (btnExportBackupJson) {
            btnExportBackupJson.addEventListener('click', () => {
                if (!window.StorageManager || typeof window.StorageManager.exportBackupData !== 'function') {
                    showToast('백업 모듈을 불러올 수 없습니다.');
                    return;
                }
                const payload = window.StorageManager.exportBackupData();
                const jsonStr = JSON.stringify(payload, null, 2);
                const now = new Date();
                const y = now.getFullYear();
                const m = String(now.getMonth() + 1).padStart(2, '0');
                const d = String(now.getDate()).padStart(2, '0');
                const filename = `stellplay-backup-${y}${m}${d}.json`;

                if (isNative && typeof window.AndroidBridge.saveBackupJsonToDownloads === 'function') {
                    try {
                        const resStr = window.AndroidBridge.saveBackupJsonToDownloads(filename, jsonStr);
                        const res = JSON.parse(resStr || '{}');
                        if (res.ok) {
                            showToast(`백업 저장 완료: ${res.path || ('Download/StellPlay/' + filename)}`);
                            return;
                        }
                        showToast(res.error || '백업 파일 저장에 실패했습니다.');
                        return;
                    } catch (e) {
                        showToast('네이티브 백업 저장 중 오류가 발생했습니다.');
                        return;
                    }
                }

                try {
                    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    showToast(`백업 파일 다운로드: ${filename}`);
                } catch (e) {
                    showToast('백업 다운로드에 실패했습니다.');
                }
            });
        }

        if (btnImportBackupJson && inputImportBackupJson) {
            btnImportBackupJson.addEventListener('click', () => {
                inputImportBackupJson.value = '';
                inputImportBackupJson.click();
            });
            inputImportBackupJson.addEventListener('change', async (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                try {
                    const text = await file.text();
                    const parsed = JSON.parse(text);
                    if (!parsed || parsed.schema !== 'stellplay-backup-v1' || !parsed.data || typeof parsed.data !== 'object') {
                        showToast('유효한 StellPlay 백업 JSON 파일이 아닙니다.');
                        return;
                    }
                    const d = parsed.data;
                    const favCount = Array.isArray(d.favorites) ? d.favorites.length : 0;
                    const plCount = Array.isArray(d.playlists) ? d.playlists.length : 0;
                    const sabiCount = (d.customSabis && typeof d.customSabis === 'object') ? Object.keys(d.customSabis).length : 0;
                    const dateStr = parsed.exportedAt ? String(parsed.exportedAt).slice(0, 10) : '알 수 없음';
                    const ok = confirm(
                        `[${dateStr}] 백업 파일로 현재 데이터를 덮어쓸까요?\n` +
                        `즐겨찾기 ${favCount}곡 · 재생목록 ${plCount}개 · 커스텀 사비 ${sabiCount}곡`
                    );
                    if (!ok) return;

                    const result = window.StorageManager.importBackupData(parsed);
                    if (!result || !result.ok) {
                        showToast((result && result.error) || '백업 복원에 실패했습니다.');
                        return;
                    }
                    if (typeof window.StorageManager.migrateSongIds === 'function') {
                        try {
                            window.StorageManager.migrateSongIds(window.getAllSongs ? window.getAllSongs() : []);
                        } catch (_) {}
                    }
                    showToast('백업 복원 완료! 앱 상태를 새로고침합니다...');
                    setTimeout(() => window.location.reload(), 600);
                } catch (_) {
                    showToast('JSON 파일을 읽거나 파싱하는 데 실패했습니다.');
                }
            });
        }

        // 텍스트 복사 / 붙여넣기 백업·복원 모달 바인딩 (구버전 APK 데이터 구출 겸용)
        const btnExportBackupText = document.getElementById('btn-export-backup-text');
        const btnImportBackupText = document.getElementById('btn-import-backup-text');
        const modalBackupExport = document.getElementById('m-modal-backup-text-export');
        const modalBackupImport = document.getElementById('m-modal-backup-text-import');
        const textareaBackupExport = document.getElementById('m-textarea-backup-export');
        const textareaBackupImport = document.getElementById('m-textarea-backup-import');
        const btnCopyBackupText = document.getElementById('m-btn-copy-backup-text');
        const btnApplyBackupText = document.getElementById('m-btn-apply-backup-text');

        const closeBackupExportModal = () => {
            if (modalBackupExport) modalBackupExport.classList.remove('open');
            syncNativeUiLayer();
        };
        const closeBackupImportModal = () => {
            if (modalBackupImport) modalBackupImport.classList.remove('open');
            syncNativeUiLayer();
        };

        if (btnExportBackupText && modalBackupExport && textareaBackupExport) {
            btnExportBackupText.addEventListener('click', () => {
                if (!window.StorageManager || typeof window.StorageManager.exportBackupData !== 'function') {
                    showToast('백업 모듈을 불러올 수 없습니다.');
                    return;
                }
                try {
                    textareaBackupExport.value = JSON.stringify(window.StorageManager.exportBackupData(), null, 2);
                } catch (_) {
                    showToast('백업 텍스트 생성에 실패했습니다.');
                    return;
                }
                modalBackupExport.classList.add('open');
                syncNativeUiLayer();
            });
        }
        if (btnCopyBackupText && textareaBackupExport) {
            btnCopyBackupText.addEventListener('click', async () => {
                const txt = textareaBackupExport.value || '';
                if (!txt) return;
                let copied = false;
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    try {
                        await navigator.clipboard.writeText(txt);
                        copied = true;
                    } catch (_) {}
                }
                if (!copied) {
                    try {
                        textareaBackupExport.focus();
                        textareaBackupExport.select();
                        textareaBackupExport.setSelectionRange(0, txt.length);
                        copied = document.execCommand('copy');
                    } catch (_) {}
                }
                showToast(copied ? '백업 JSON 전체가 클립보드에 복사되었습니다.' : '자동 복사에 실패했습니다. 텍스트를 길게 눌러 복사해주세요.');
            });
        }
        ['m-btn-close-backup-export', 'm-btn-cancel-backup-export', 'm-backdrop-backup-export'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', closeBackupExportModal);
        });

        if (btnImportBackupText && modalBackupImport && textareaBackupImport) {
            btnImportBackupText.addEventListener('click', () => {
                textareaBackupImport.value = '';
                modalBackupImport.classList.add('open');
                syncNativeUiLayer();
            });
        }
        if (btnApplyBackupText && textareaBackupImport) {
            btnApplyBackupText.addEventListener('click', () => {
                const raw = (textareaBackupImport.value || '').trim();
                if (!raw) {
                    showToast('백업 JSON 텍스트를 붙여넣어 주세요.');
                    return;
                }
                try {
                    const parsed = JSON.parse(raw);
                    if (!parsed || parsed.schema !== 'stellplay-backup-v1' || !parsed.data || typeof parsed.data !== 'object') {
                        showToast('유효한 StellPlay 백업 JSON 형식이 아닙니다.');
                        return;
                    }
                    const d = parsed.data;
                    const favCount = Array.isArray(d.favorites) ? d.favorites.length : 0;
                    const plCount = Array.isArray(d.playlists) ? d.playlists.length : 0;
                    const sabiCount = (d.customSabis && typeof d.customSabis === 'object') ? Object.keys(d.customSabis).length : 0;
                    const dateStr = parsed.exportedAt ? String(parsed.exportedAt).slice(0, 10) : '알 수 없음';
                    const ok = confirm(
                        `[${dateStr}] 백업 텍스트로 현재 데이터를 덮어쓸까요?\n` +
                        `즐겨찾기 ${favCount}곡 · 재생목록 ${plCount}개 · 커스텀 사비 ${sabiCount}곡`
                    );
                    if (!ok) return;

                    const result = window.StorageManager.importBackupData(parsed);
                    if (!result || !result.ok) {
                        showToast((result && result.error) || '백업 복원에 실패했습니다.');
                        return;
                    }
                    if (typeof window.StorageManager.migrateSongIds === 'function') {
                        try {
                            window.StorageManager.migrateSongIds(window.getAllSongs ? window.getAllSongs() : []);
                        } catch (_) {}
                    }
                    closeBackupImportModal();
                    showToast('백업 복원 완료! 앱 상태를 새로고침합니다...');
                    setTimeout(() => window.location.reload(), 600);
                } catch (_) {
                    showToast('JSON 텍스트 파싱에 실패했습니다. 빠진 글자가 없는지 확인해주세요.');
                }
            });
        }
        ['m-btn-close-backup-import', 'm-btn-cancel-backup-import', 'm-backdrop-backup-import'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', closeBackupImportModal);
        });

        // 플로팅 배너 - 지금 적용 버튼 (1탭 자동 다운로드 -> 즉시 적용)
        if (dom.btnReloadLiveUpdate) {
            dom.btnReloadLiveUpdate.addEventListener('click', async () => {
                if (activeUpdateNotice && activeUpdateNotice.type === 'apk-install') {
                    if (dom.liveUpdateToast) dom.liveUpdateToast.style.display = 'none';
                    startApkInstallation();
                    return;
                }
                if (activeUpdateNotice && activeUpdateNotice.type === 'ota-trigger') {
                    if (isNative && typeof window.AndroidBridge.checkForUpdatesManual === 'function') {
                        autoReloadAfterOtaDownload = true;
                        dom.btnReloadLiveUpdate.disabled = true;
                        dom.btnReloadLiveUpdate.textContent = '받는 중...';
                        if (dom.liveUpdateDesc) dom.liveUpdateDesc.textContent = '최신 패치를 내려받는 중입니다...';
                        showToast('최신 패치를 내려받는 중입니다...');
                        window.AndroidBridge.checkForUpdatesManual();
                        return;
                    }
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
                window.location.reload(true);
            });
        }

        // 플로팅 배너 - 닫기 버튼
        if (dom.btnDismissLiveUpdate) {
            dom.btnDismissLiveUpdate.addEventListener('click', () => {
                autoReloadAfterOtaDownload = false;
                if (dom.btnReloadLiveUpdate) {
                    dom.btnReloadLiveUpdate.disabled = false;
                    dom.btnReloadLiveUpdate.textContent = '지금 적용';
                }
                if (activeUpdateNotice && activeUpdateNotice.versionKey) {
                    localStorage.setItem('stellplay_dismissed_mobile_update', activeUpdateNotice.versionKey);
                }
                if (dom.liveUpdateToast) dom.liveUpdateToast.style.display = 'none';
            });
        }

        // 네이티브 콜백 수신
        window.onLiveUpdateStatus = function(data) {
            if (dom.iconUpdateRefresh) dom.iconUpdateRefresh.classList.remove('spin-animation');
            if (!data) return;

            if (autoReloadAfterOtaDownload) {
                autoReloadAfterOtaDownload = false;
                if (dom.btnReloadLiveUpdate) {
                    dom.btnReloadLiveUpdate.disabled = false;
                    dom.btnReloadLiveUpdate.textContent = '지금 적용';
                }
                if (data.status === 'up_to_date' && dom.liveUpdateToast) {
                    dom.liveUpdateToast.style.display = 'none';
                }
            }

            refreshNativeEngineStatus();
            refreshUpdateDisplay();

            if (data.status === 'up_to_date') {
                if (data.isNewerApkAvailable && !data.nativeUpdateRequired) {
                    showToast(`최신 패치 v${CURRENT_APP_VERSION} (#${data.otaVersion}) 적용됨`);
                } else {
                    showToast(`현재 최신 버전입니다 (v${CURRENT_APP_VERSION} / #${data.otaVersion})`);
                }
            } else if (data.status === 'error') {
                showToast('' + (data.message || '업데이트 확인에 실패했습니다.'));
            }
        };

        window.onLiveUpdateApplied = function(data) {
            refreshNativeEngineStatus();
            refreshUpdateDisplay();
            if (autoReloadAfterOtaDownload) {
                autoReloadAfterOtaDownload = false;
                if (dom.btnReloadLiveUpdate) {
                    dom.btnReloadLiveUpdate.disabled = false;
                    dom.btnReloadLiveUpdate.textContent = '지금 적용';
                }
                if (dom.liveUpdateToast) dom.liveUpdateToast.style.display = 'none';
                showToast(`패치 #${data.otaVersion} 다운로드 완료! 바로 적용합니다...`);
                setTimeout(() => window.location.reload(true), 450);
                return;
            }
            showMobileUpdateBanner(
                'ota-reload',
                `ota:${data.otaVersion}`,
                '새로운 업데이트 다운로드 완료',
                `신곡 및 UI 패치 #${data.otaVersion} 다운로드 완료`,
                '지금 적용'
            );
            showToast(`새로운 업데이트가 다운로드되었습니다 (패치 #${data.otaVersion})`);
        };

        window.onApkDownloadProgress = function(percent) {
            if (dom.apkProgressBar) dom.apkProgressBar.style.width = percent + '%';
            if (dom.apkProgressText) dom.apkProgressText.textContent = percent + '%';
            if (dom.btnDownloadApk && dom.btnDownloadApk.disabled) {
                dom.btnDownloadApk.textContent = `APK 다운로드 중... ${percent}%`;
            }
            if (dom.btnManualDownloadApk && dom.btnManualDownloadApk.disabled) {
                dom.btnManualDownloadApk.textContent = `APK 다운로드 중... ${percent}%`;
            }
        };

        window.onApkDownloadComplete = function() {
            if (dom.apkProgressBar) dom.apkProgressBar.style.width = '100%';
            if (dom.apkProgressText) dom.apkProgressText.textContent = '100% (설치 화면 실행)';
            resetApkInstallButtons(true);
            showToast('APK 다운로드가 완료되어 설치 창이 열립니다.');
        };

        window.onApkDownloadError = function(errMsg) {
            if (dom.apkProgressWrap) dom.apkProgressWrap.style.display = 'none';
            resetApkInstallButtons(false);
            showToast('APK 다운로드 실패: ' + errMsg);
        };
    }

    // ===================================================================
    // 1. 초기화 (Init)
    // ===================================================================
    async function init() {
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

        // 화면 테마 모드 복원 (다크 / 라이트)
        const savedTheme = (window.StorageManager && typeof window.StorageManager.getSettings === 'function')
            ? (window.StorageManager.getSettings().theme || 'dark')
            : (localStorage.getItem('stellplay_theme') || 'dark');
        applyMobileTheme(savedTheme);

        if (isAndroidNativeApp()) {
            await refreshOfflineCacheState();
        }
        initMemberButtons();
        syncSabiUI();
        renderHomeTracks();
        if (isAndroidNativeApp()) {
            renderOfflineTracks();
        }
        renderPlaylists();
        updateQueueBadge();
        initPcServerSettings();
        bindEvents();
        updateNetworkStatus();
        if (isAndroidNativeApp()) {
            updateSettingsCacheInfo();
        }
        syncCrossfadeSettingsUI();

        // PWA 서비스 워커 등록 (Android WebView 및 localhost 개발 환경 제외)
        if ('serviceWorker' in navigator) {
            const isLocalDev = ['localhost', '127.0.0.1'].includes(window.location.hostname);
            if (window.AndroidBridge || isLocalDev) {
                navigator.serviceWorker.getRegistrations().then((regs) => {
                    regs.forEach((r) => r.unregister());
                }).catch(() => {});
            } else {
                navigator.serviceWorker.register('./sw.js').catch(() => {});
            }
        }

        // 유튜브뮤직 방식: 이전 재생 이력이 있으면 마지막 재생 곡 및 대기열/셔플 상태 복원 후 자동 재생
        // 최초 앱 실행이거나 재생 이력이 없을 때는 어떤 곡도 선택/재생되지 않은 순수 대기 상태 유지
        const hasPlayedBefore = localStorage.getItem('stellplay_has_played_before') === '1';
        const savedShuffle = localStorage.getItem('stellplay_saved_shuffle');
        if (player) {
            if (savedShuffle !== null) {
                player.isShuffle = (savedShuffle === '1');
            }
            if (dom.sheetShuffleBtn) {
                dom.sheetShuffleBtn.classList.toggle('active', !!player.isShuffle);
                dom.sheetShuffleBtn.style.color = player.isShuffle ? 'var(--theme-color)' : 'var(--text-muted)';
            }
            updateSheetRepeatUI(player.repeatMode);
        }

        if (hasPlayedBefore && player) {
            const savedQueueStr = localStorage.getItem('stellplay_saved_queue');
            const savedIndex = parseInt(localStorage.getItem('stellplay_saved_index') || '0', 10);
            if (savedQueueStr) {
                try {
                    const savedQueue = JSON.parse(savedQueueStr);
                    if (Array.isArray(savedQueue) && savedQueue.length > 0) {
                        const targetIdx = (savedIndex >= 0 && savedIndex < savedQueue.length) ? savedIndex : 0;
                        const targetSong = savedQueue[targetIdx];
                        player.queue = savedQueue;
                        player.queueIndex = targetIdx;
                        player.currentSong = targetSong;
                        player.isPlaying = false;
                        player._hasStartedPlayback = false;
                        updateQueueBadge();
                        renderMobileQueue(false);
                        // 앱 실행 시 자동 재생하지 않고 마지막 재생 곡 UI만 일시정지(대기) 상태로 복원
                        updatePlayerUI(targetSong, state.offlineSongIds.has(targetSong.id));
                        updatePlayButtonUI(false);
                    }
                } catch (e) {
                    console.warn('[Auto-restore error]', e);
                }
            }
        }

        // 백그라운드 재생 중인 네이티브 서비스 상태 최우선 동기화 (현재 재생 중인 곡이 첫 곡으로 덮이지 않도록 우선 적용)
        const syncedNative = (player && typeof player.syncFromNative === 'function')
            ? !!player.syncFromNative(true)
            : false;

        if (!syncedNative && (!player || !player.currentSong)) {
            // 최초 실행: 아무 노래도 재생되지 않은 준비 상태 (하단 재생바는 항상 표시)
            if (player) {
                player.currentSong = null;
                player.queue = [];
                player.queueIndex = 0;
            }
            if (dom.miniPlayer) {
                dom.miniPlayer.style.display = 'flex';
            }
            if (dom.miniTitle) dom.miniTitle.textContent = '재생할 곡을 선택하세요';
            if (dom.miniArtist) dom.miniArtist.textContent = '스텔라이브 (Stellive)';
            updatePlayButtonUI(false);
        } else if (syncedNative) {
            updateQueueBadge();
        }

        // 앱 실행 3초 후 백그라운드 신곡 자동 동기화 (초기 로딩 0초 지연 보장, 15분 주기)
        setTimeout(() => {
            syncNewSongs(false);
        }, 3000);

        // 실시간 무설치 업데이트(OTA) 및 APK 업데이트 관리 초기화
        initUpdateManagerUI();
        // OS 백그라운드 재생 보호 진단 및 원탭 안내 초기화
        initBackgroundHealthUI();
    }

    // 태블릿 및 폴더블 대화면 판별 헬퍼 (일반 스마트폰 가로모드 오인 방지: min-width: 650px & min-height: 550px)
    function isTabletLayout() {
        return window.innerWidth >= 650 && window.innerHeight >= 550;
    }
    window.isTabletLayout = isTabletLayout;

    // 모바일 뷰포트 및 렌더링 엔진(Blink) 100% 레이아웃 복구 헬퍼 (전체화면 종료/회전 시 쏠림 방지)
    function resetMobileViewport() {
        try {
            const vp = document.querySelector('meta[name="viewport"]');
            if (vp) {
                vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
            }
            window.scrollTo(0, 0);
            if (document.documentElement) {
                document.documentElement.style.width = '100%';
                document.documentElement.style.height = '100%';
            }
            if (document.body) {
                document.body.style.width = '100%';
                document.body.style.height = '100%';
            }

            // Blink 렌더링 엔진의 레이아웃 캐시 무효화 강제 트리거
            const prevZoom = document.body ? document.body.style.zoom : '';
            if (document.body) document.body.style.zoom = '99.9%';
            setTimeout(() => {
                if (document.body) document.body.style.zoom = prevZoom || '';
                window.dispatchEvent(new Event('resize'));
            }, 50);
            setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
            }, 180);
            setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
            }, 350);
        } catch (e) {
            console.warn('resetMobileViewport error:', e);
        }
    }
    window.resetMobileViewport = resetMobileViewport;

    // 갤럭시 Z 폴드 등 화면 접기/펼침(Configuration 변경) 및 화면 회전 시 UI 리렌더링 및 네이티브 재생상태 동기화
    window.onFoldConfigurationChanged = function() {
        resetMobileViewport();
        renderAllViews();
        if (player && typeof player.syncFromNative === 'function') {
            player.syncFromNative(true);
        }
    };

    function initPcServerSettings() {
        const savedIp = localStorage.getItem('stellplay_pc_server') || '';
        if (dom.pcServerInput) dom.pcServerInput.value = savedIp;
        updatePcServerBadge(savedIp);

        if (dom.pcServerSaveBtn) {
            dom.pcServerSaveBtn.addEventListener('click', async () => {
                const val = (dom.pcServerInput?.value || '').trim().replace(/\/+$/, '');
                if (!val) {
                    localStorage.removeItem('stellplay_pc_server');
                    updatePcServerBadge('');
                    showToast('PC 서버 연동이 해제되었습니다.');
                    return;
                }
                const formatted = val.startsWith('http://') || val.startsWith('https://') ? val : `http://${val}`;
                localStorage.setItem('stellplay_pc_server', formatted);
                if (dom.pcServerInput) dom.pcServerInput.value = formatted;
                updatePcServerBadge(formatted);
                showToast('PC 서버 IP가 저장되었습니다. 연결 상태를 확인 중...');

                try {
                    const res = await fetch(`${formatted}/api/songs`, { signal: AbortSignal.timeout(3000) });
                    if (res.ok) {
                        showToast('PC 서버와 정상 연결되었습니다! (고음질 스트리밍 & 다운로드 활성화)');
                    } else {
                        showToast('PC 서버 응답 확인 필요 (PC에서 서버가 켜져 있는지 확인)');
                    }
                } catch (e) {
                    showToast('ℹIP 저장 완료 (같은 Wi-Fi 공유기에 연결되어 있는지 확인해주세요)');
                }
            });
        }
    }

    function updatePcServerBadge(serverUrl) {
        if (!dom.pcServerBadge) return;
        if (serverUrl) {
            dom.pcServerBadge.textContent = '연동 활성 (Wi-Fi 스트리밍)';
            dom.pcServerBadge.style.background = 'rgba(56, 189, 248, 0.15)';
            dom.pcServerBadge.style.color = '#38bdf8';
            dom.pcServerBadge.style.border = '1px solid rgba(56, 189, 248, 0.3)';
        } else {
            dom.pcServerBadge.textContent = '미연동 (직접 재생)';
            dom.pcServerBadge.style.background = 'rgba(255, 255, 255, 0.08)';
            dom.pcServerBadge.style.color = 'var(--text-muted)';
            dom.pcServerBadge.style.border = 'none';
        }
    }

    async function refreshOfflineCacheState() {
        if (!isAndroidNativeApp()) return;
        try {
            if (window.AndroidBridge && typeof window.AndroidBridge.getOfflineSongIdsJson === 'function') {
                try {
                    const rawOffline = window.AndroidBridge.getOfflineSongIdsJson();
                    const offlineArr = JSON.parse(rawOffline);
                    if (Array.isArray(offlineArr)) {
                        state.offlineSongIds = new Set(offlineArr);
                    }
                } catch (e) {}
            }
            if (window.OfflineDB && typeof window.OfflineDB.syncNativeOfflineTracks === 'function' && window.getAllSongs) {
                await window.OfflineDB.syncNativeOfflineTracks(window.getAllSongs());
            }
            const tracks = await window.OfflineDB.getAllTracks();
            if (!state.offlineSongIds || state.offlineSongIds.size === 0) {
                state.offlineSongIds = new Set(tracks.map(t => t.id));
            } else {
                tracks.forEach(t => state.offlineSongIds.add(t.id));
            }

            // 네이티브 오디오 캐시 동기화
            state.cachedSongIds = new Set();
            if (window.AndroidBridge && typeof window.AndroidBridge.getCachedSongIdsJson === 'function') {
                try {
                    const raw = window.AndroidBridge.getCachedSongIdsJson();
                    const arr = JSON.parse(raw);
                    if (Array.isArray(arr)) {
                        arr.forEach(id => state.cachedSongIds.add(id));
                    }
                } catch (e) {}
            }

            const stats = await window.OfflineDB.getStorageStats();

            if (dom.offlineStatsCount) dom.offlineStatsCount.textContent = '';
            if (dom.offlineTrackCount) dom.offlineTrackCount.textContent = '';
            if (dom.settingsStorageInfo) dom.settingsStorageInfo.textContent = stats.formattedSize;
            await updateOfflineStorageGauge(stats);
            updateSettingsCacheInfo();

            if (dom.tabBadgeOffline) {
                dom.tabBadgeOffline.style.display = 'none';
            }
        } catch (e) {}
    }

    function formatStorageBytes(bytes) {
        const b = Number(bytes) || 0;
        if (b >= 1024 * 1024 * 1024) return `${(b / (1024 * 1024 * 1024)).toFixed(1)} GB`;
        return `${(b / (1024 * 1024)).toFixed(1)} MB`;
    }

    async function updateOfflineStorageGauge(statsObj) {
        try {
            const stats = statsObj || (window.OfflineDB ? await window.OfflineDB.getStorageStats() : { totalSize: 0, formattedSize: '0.0 MB', count: 0 });
            let appBytes = Number(stats.totalSize) || 0;
            let totalBytes = 0;
            let usedBytes = 0;
            let availableBytes = 0;
            let storageScope = 'app';

            if (window.AndroidBridge) {
                if (typeof window.AndroidBridge.getDeviceStorageInfoJson === 'function') {
                    try {
                        const info = JSON.parse(window.AndroidBridge.getDeviceStorageInfoJson() || '{}');
                        if (info.totalBytes > 0) {
                            totalBytes = Number(info.totalBytes);
                            usedBytes = Number(info.usedBytes || 0);
                            availableBytes = info.availableBytes >= 0
                                ? Number(info.availableBytes)
                                : Math.max(0, totalBytes - usedBytes);
                            storageScope = info.scope || 'device';
                        }
                        if (info.offlineBytes >= 0) appBytes = Number(info.offlineBytes);
                    } catch (_) {}
                }
            } else if (navigator.storage && typeof navigator.storage.estimate === 'function') {
                try {
                    const est = await navigator.storage.estimate();
                    if (est && est.quota > 0) {
                        totalBytes = Number(est.quota);
                        usedBytes = Number(est.usage || appBytes);
                        availableBytes = Math.max(0, totalBytes - usedBytes);
                        storageScope = 'web';
                    }
                } catch (_) {}
            }

            const appFormatted = formatStorageBytes(appBytes);
            let devicePct = 0;
            let appPct = 0;

            if (totalBytes > 0 && storageScope === 'device') {
                devicePct = Math.min(100, Math.max(0, (usedBytes / totalBytes) * 100));
                appPct = Math.min(100, Math.max(appBytes > 0 ? 2 : 0, (appBytes / totalBytes) * 100));
                if (dom.offlineStatsSize) {
                    dom.offlineStatsSize.textContent = `여유 ${formatStorageBytes(availableBytes)} / ${formatStorageBytes(totalBytes)}`;
                }
                if (dom.offlineStorageSub) {
                    dom.offlineStorageSub.textContent = `사용 ${formatStorageBytes(usedBytes)} · 오프라인 ${appFormatted} (${stats.count || 0}곡)`;
                }
            } else if (totalBytes > 0 && storageScope === 'web') {
                devicePct = Math.min(100, Math.max(0, (usedBytes / totalBytes) * 100));
                appPct = Math.min(100, Math.max(appBytes > 0 ? 2 : 0, (appBytes / totalBytes) * 100));
                if (dom.offlineStatsSize) {
                    dom.offlineStatsSize.textContent = `${appFormatted} 사용 중`;
                }
                if (dom.offlineStorageSub) {
                    dom.offlineStorageSub.textContent = `웹 여유 ${formatStorageBytes(availableBytes)} · ${stats.count || 0}곡`;
                }
            } else {
                const softCap = 2 * 1024 * 1024 * 1024;
                appPct = Math.min(100, Math.max(appBytes > 0 ? 2 : 0, (appBytes / softCap) * 100));
                if (dom.offlineStatsSize) {
                    dom.offlineStatsSize.textContent = `${appFormatted} 사용 중`;
                }
                if (dom.offlineStorageSub) {
                    dom.offlineStorageSub.textContent = window.AndroidBridge
                        ? `APK 업데이트 시 기기 여유 공간 표시 · ${stats.count || 0}곡`
                        : `오프라인 음원 ${stats.count || 0}곡 저장됨`;
                }
            }

            if (dom.offlineGaugeDevice) dom.offlineGaugeDevice.style.width = `${devicePct.toFixed(1)}%`;
            if (dom.offlineGaugeApp) dom.offlineGaugeApp.style.width = `${appPct.toFixed(1)}%`;
        } catch (_) {}
    }

    function updateNetworkStatus() {
        if (!dom.networkBadge) return;
        const isOnline = navigator.onLine;
        if (isOnline) {
            dom.networkBadge.innerHTML = '<span style="width:6px; height:6px; border-radius:50%; background:#10b981;"></span><span>ONLINE</span>';
            dom.networkBadge.style.color = '#10b981';
        } else {
            dom.networkBadge.innerHTML = '<span style="width:6px; height:6px; border-radius:50%; background:#ef4444;"></span><span>OFFLINE</span>';
            dom.networkBadge.style.color = '#ef4444';
        }
    }

    function updateQueueBadge() {
        const count = player.queue ? player.queue.length : 0;
        if (dom.btnQueueHomeText) {
            dom.btnQueueHomeText.textContent = `대기열 (${count})`;
        }
        if (dom.queueCount) {
            dom.queueCount.textContent = `${count}곡`;
        }
    }

    // ===================================================================
    // 2. 계층형 2줄 멤버 필터 초기화 (대분류 & 소분류)
    // ===================================================================
    const SUB_FILTER_CONFIG = {
        all: [
            { id: 'stellive-all', name: '스텔라이브 전체', btnClass: 'btn-gradient-stellive' }
        ],
        group: [
            { id: 'full-group', name: '단체곡', btnClass: 'btn-white' },
            { id: 'unit', name: '유닛 & 듀엣곡', btnClass: 'btn-gradient-stellive' }
        ],
        kangji: [
            { id: 'kangji', name: '강지', btnClass: 'btn-kangji' }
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

    const STELLIVE_SUB_LABELS = {
        all: '스텔라이브 전체',
        group: '유닛/단체/듀엣',
        g1: '1기생',
        g2: '2기생',
        g3: '3기생',
        g4: '4기생',
        kangji: '강지'
    };

    const FILTER_TYPE_LABELS = {
        original: '오리지널',
        cover: '커버',
        featuring: 'OST & 피처링',
        live: 'LIVE'
    };

    const FILTER_MOOD_LABELS = {
        upbeat: '파워풀',
        chill: '감성힐링',
        bright: '청량상쾌',
        groovy: '그루비',
        cute: '큐트'
    };

    const TAB_COLOR_PRESETS = [
        '#7c5cfc', '#ec4899', '#ef4444', '#f59e0b', '#10b981',
        '#06b6d4', '#3b82f6', '#8b5cf6', '#f43f5e', '#84cc16'
    ];

    const BUILTIN_COLOR_ITEMS = [
        { id: 'stellive', label: '스텔라이브', defaultColor: '#7c5cfc' },
        { id: 'unclassified', label: '미분류', defaultColor: '#64748b' },
        { id: 'group', label: '유닛/단체', defaultColor: '#7c5cfc' },
        { id: 'g1', label: '1기생', defaultColor: '#968ee6' },
        { id: 'g2', label: '2기생', defaultColor: '#7467cf' },
        { id: 'g3', label: '3기생', defaultColor: '#38aba8' },
        { id: 'g4', label: '4기생', defaultColor: '#cc5c94' },
        { id: 'kangji', label: '강지', defaultColor: '#8e76c9' }
    ];

    let customGroupDraftSubs = [];

    function getSubItemLabel(subId) {
        for (const list of Object.values(SUB_FILTER_CONFIG)) {
            const found = list.find(i => i.id === subId);
            if (found) return found.name;
        }
        return subId || '';
    }

    function openFilterSheet() {
        renderFilterGroupTabs();
        syncFilterSheetUI();
        if (dom.filterSheet) dom.filterSheet.classList.add('open');
    }

    function closeFilterSheet() {
        if (dom.filterSheet) dom.filterSheet.classList.remove('open');
    }

    const CP_PRESETS = [
        '#7c5cfc', '#968ee6', '#7467cf', '#8e76c9', '#8b5bb5',
        '#4a67a8', '#5c85c9', '#68a8cc', '#38aba8', '#89b55c',
        '#ccb056', '#d9c87a', '#a6744c', '#cf6666', '#cc5c94',
        '#cf6d9c', '#d98bb2', '#dfa8c6', '#94a3b8', '#64748b'
    ];

    let activeColorPickerOpts = null;
    let activeColorPickerHex = '#7c5cfc';
    let colorPickerBound = false;

    function hexToHsl(hex) {
        const clean = /^#?[0-9a-f]{6}$/i.test(hex || '') ? hex.replace('#', '') : '7c5cfc';
        const r = parseInt(clean.slice(0, 2), 16) / 255;
        const g = parseInt(clean.slice(2, 4), 16) / 255;
        const b = parseInt(clean.slice(4, 6), 16) / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0, l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function hslToHex(h, s, l) {
        const hh = ((Number(h) % 360) + 360) % 360;
        const ss = Math.max(0, Math.min(100, Number(s))) / 100;
        const ll = Math.max(0, Math.min(100, Number(l))) / 100;
        const a = ss * Math.min(ll, 1 - ll);
        const f = (n) => {
            const k = (n + hh / 30) % 12;
            const c = ll - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * c).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }

    function closeInAppColorPicker() {
        const modal = document.getElementById('m-modal-inapp-color-picker');
        if (modal) modal.classList.remove('open');
        activeColorPickerOpts = null;
    }

    function updateInAppColorPickerUI(hex, syncSliders = true) {
        const norm = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex.toLowerCase() : '#7c5cfc';
        activeColorPickerHex = norm;
        const preview = document.getElementById('m-cp-preview-swatch');
        const hexInput = document.getElementById('m-cp-hex-input');
        const presetsEl = document.getElementById('m-cp-presets');
        const hueEl = document.getElementById('m-cp-hue');
        const satEl = document.getElementById('m-cp-sat');
        const litEl = document.getElementById('m-cp-lit');
        if (preview) preview.style.background = norm;
        if (hexInput && document.activeElement !== hexInput) hexInput.value = norm.toUpperCase();
        if (presetsEl) {
            presetsEl.querySelectorAll('.m-cp-swatch-btn').forEach(b => {
                b.classList.toggle('active', (b.dataset.hex || '').toLowerCase() === norm);
            });
        }
        const hsl = hexToHsl(norm);
        const curH = syncSliders ? hsl.h : (hueEl ? Number(hueEl.value) : hsl.h);
        const curS = syncSliders ? Math.max(15, Math.min(100, hsl.s)) : (satEl ? Number(satEl.value) : hsl.s);
        const curL = syncSliders ? Math.max(25, Math.min(85, hsl.l)) : (litEl ? Number(litEl.value) : hsl.l);
        if (syncSliders) {
            if (hueEl) hueEl.value = String(curH);
            if (satEl) satEl.value = String(curS);
            if (litEl) litEl.value = String(curL);
        }
        if (satEl) {
            satEl.style.background = `linear-gradient(90deg, ${hslToHex(curH, 15, curL)}, ${hslToHex(curH, 100, curL)})`;
        }
        if (litEl) {
            litEl.style.background = `linear-gradient(90deg, ${hslToHex(curH, curS, 25)}, ${hslToHex(curH, curS, 55)}, ${hslToHex(curH, curS, 85)})`;
        }
    }

    function ensureInAppColorPickerBound() {
        if (colorPickerBound) return;
        colorPickerBound = true;
        const modal = document.getElementById('m-modal-inapp-color-picker');
        const presetsEl = document.getElementById('m-cp-presets');
        const hueEl = document.getElementById('m-cp-hue');
        const satEl = document.getElementById('m-cp-sat');
        const litEl = document.getElementById('m-cp-lit');
        const hexInput = document.getElementById('m-cp-hex-input');
        const btnDefault = document.getElementById('m-cp-btn-default');
        const btnClose = document.getElementById('m-btn-close-color-picker');
        const btnCancel = document.getElementById('m-cp-btn-cancel');
        const btnApply = document.getElementById('m-cp-btn-apply');

        if (presetsEl) {
            presetsEl.innerHTML = '';
            CP_PRESETS.forEach(pHex => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'm-cp-swatch-btn';
                b.dataset.hex = pHex;
                b.style.background = pHex;
                b.title = pHex.toUpperCase();
                b.addEventListener('click', () => updateInAppColorPickerUI(pHex, true));
                presetsEl.appendChild(b);
            });
        }
        const onSliderChange = () => {
            if (!hueEl || !satEl || !litEl) return;
            const nextHex = hslToHex(hueEl.value, satEl.value, litEl.value);
            updateInAppColorPickerUI(nextHex, false);
        };
        if (hueEl) hueEl.addEventListener('input', onSliderChange);
        if (satEl) satEl.addEventListener('input', onSliderChange);
        if (litEl) litEl.addEventListener('input', onSliderChange);
        if (hexInput) {
            hexInput.addEventListener('input', (e) => {
                let v = (e.target.value || '').trim();
                if (!v.startsWith('#')) v = '#' + v;
                if (/^#[0-9a-f]{6}$/i.test(v)) {
                    updateInAppColorPickerUI(v, true);
                }
            });
        }
        if (btnDefault) {
            btnDefault.addEventListener('click', () => {
                if (activeColorPickerOpts && activeColorPickerOpts.defaultHex) {
                    updateInAppColorPickerUI(activeColorPickerOpts.defaultHex, true);
                }
            });
        }
        if (btnClose) btnClose.addEventListener('click', closeInAppColorPicker);
        if (btnCancel) btnCancel.addEventListener('click', closeInAppColorPicker);
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal || e.target.classList.contains('modal-backdrop')) {
                    closeInAppColorPicker();
                }
            });
        }
        if (btnApply) {
            btnApply.addEventListener('click', () => {
                const cb = activeColorPickerOpts && activeColorPickerOpts.onSelect;
                const chosen = activeColorPickerHex;
                closeInAppColorPicker();
                if (typeof cb === 'function') cb(chosen);
            });
        }
    }

    function openInAppColorPicker(opts = {}) {
        ensureInAppColorPickerBound();
        activeColorPickerOpts = opts;
        const modal = document.getElementById('m-modal-inapp-color-picker');
        const titleEl = document.getElementById('m-color-picker-title');
        const btnDefault = document.getElementById('m-cp-btn-default');
        if (titleEl) titleEl.textContent = opts.title || '색상 설정';
        if (btnDefault) btnDefault.style.display = opts.defaultHex ? 'inline-flex' : 'none';
        updateInAppColorPickerUI(opts.initialHex || opts.defaultHex || '#7c5cfc', true);
        if (modal) modal.classList.add('open');
    }

    function renderCustomGroupSwatches(selectedHex) {
        if (dom.customGroupColorDot) {
            dom.customGroupColorDot.style.background = selectedHex || '#7c5cfc';
        }
        if (!dom.customGroupSwatches) return;
        const norm = (selectedHex || '#7c5cfc').toLowerCase();
        dom.customGroupSwatches.innerHTML = '';
        TAB_COLOR_PRESETS.forEach(hex => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `m-color-swatch ${hex.toLowerCase() === norm ? 'active' : ''}`;
            btn.style.background = hex;
            btn.title = hex;
            btn.addEventListener('click', () => {
                if (dom.inputCustomGroupColor) dom.inputCustomGroupColor.value = hex;
                if (dom.customGroupColorHex) dom.customGroupColorHex.textContent = hex.toUpperCase();
                renderCustomGroupSwatches(hex);
            });
            dom.customGroupSwatches.appendChild(btn);
        });
    }

    function renderCustomGroupDraftSubs() {
        if (!dom.customSubList) return;
        dom.customSubList.innerHTML = '';
        if (customGroupDraftSubs.length === 0) return;

        customGroupDraftSubs.forEach((sub, idx) => {
            const row = document.createElement('div');
            row.className = 'm-custom-sub-item';
            const subHex = sub.color || '#38bdf8';
            row.innerHTML = `
                <button type="button" class="m-sub-color-item-btn" title="하위 메뉴 색상 변경" style="background:${escapeHtml(subHex)};"></button>
                <span class="m-custom-sub-item-name">${escapeHtml(sub.name)}</span>
                <button type="button" class="m-custom-sub-del" aria-label="${escapeHtml(sub.name)} 삭제">✕</button>
            `;
            row.querySelector('.m-sub-color-item-btn').addEventListener('click', () => {
                openInAppColorPicker({
                    title: `'${sub.name}' 색상 설정`,
                    initialHex: customGroupDraftSubs[idx].color || '#38bdf8',
                    defaultHex: '#38bdf8',
                    onSelect: (hex) => {
                        customGroupDraftSubs[idx].color = hex;
                        renderCustomGroupDraftSubs();
                    }
                });
            });
            row.querySelector('.m-custom-sub-del').addEventListener('click', () => {
                customGroupDraftSubs.splice(idx, 1);
                renderCustomGroupDraftSubs();
            });
            dom.customSubList.appendChild(row);
        });
    }

    function normalizeCustomChannelsList(raw) {
        if (!raw) return [];
        const items = String(raw).split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
        const out = [];
        const seen = new Set();
        items.forEach(item => {
            let url = '';
            if (/^https?:\/\/(www\.|m\.)?youtube\.com\//i.test(item)) {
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

    function openCustomGroupModal(editId = null) {
        const existing = editId ? (state.customGroups || []).find(g => g.id === editId) : null;
        if (dom.customGroupEditId) dom.customGroupEditId.value = existing ? existing.id : '';
        if (dom.customGroupModalTitle) {
            dom.customGroupModalTitle.textContent = existing ? '아티스트 / 그룹 탭 수정' : '새 아티스트 / 그룹 탭 추가';
        }
        if (dom.btnSubmitCustomGroup) {
            dom.btnSubmitCustomGroup.textContent = existing ? '저장 완료' : '탭 추가';
        }
        if (dom.inputCustomGroupName) dom.inputCustomGroupName.value = existing ? existing.name : '';
        const colorHex = (existing && existing.color) ? existing.color : '#7c5cfc';
        if (dom.inputCustomGroupColor) dom.inputCustomGroupColor.value = colorHex;
        if (dom.customGroupColorHex) dom.customGroupColorHex.textContent = colorHex.toUpperCase();
        renderCustomGroupSwatches(colorHex);

        if (dom.inputCustomGroupKeywords) {
            const kws = existing && Array.isArray(existing.keywords) ? existing.keywords : [];
            const isDefaultOnly = existing && kws.length === 1 && kws[0] === existing.name;
            dom.inputCustomGroupKeywords.value = isDefaultOnly ? '' : kws.join(', ');
        }
        const channelsEl = document.getElementById('m-custom-group-channels');
        if (channelsEl) {
            channelsEl.value = (existing && Array.isArray(existing.channels)) ? existing.channels.join('\n') : '';
        }

        customGroupDraftSubs = existing && Array.isArray(existing.subItems)
            ? existing.subItems.map(s => ({ ...s, keywords: [...(s.keywords || [s.name])] }))
            : [];
        if (dom.inputCustomSubName) dom.inputCustomSubName.value = '';
        const initSubColor = TAB_COLOR_PRESETS[(customGroupDraftSubs.length + 5) % TAB_COLOR_PRESETS.length];
        if (dom.inputCustomSubColor) dom.inputCustomSubColor.value = initSubColor;
        if (dom.btnCustomSubColor) dom.btnCustomSubColor.style.background = initSubColor;
        renderCustomGroupDraftSubs();

        if (dom.modalCustomGroup) dom.modalCustomGroup.classList.add('open');
        setTimeout(() => {
            try { dom.inputCustomGroupName?.focus(); } catch (_) {}
        }, 60);
    }

    function closeCustomGroupModal() {
        if (dom.modalCustomGroup) dom.modalCustomGroup.classList.remove('open');
    }

    function deleteCustomGroupWithConfirm(tab) {
        if (!tab) return;
        showAppConfirmModal({
            title: '탭 삭제',
            message: `'${tab.name}' 분류 탭과 하위 메뉴를 삭제하시겠습니까?`,
            confirmText: '삭제',
            isDestructive: true,
            onConfirm: () => {
                state.customGroups = (state.customGroups || []).filter(g => g.id !== tab.id);
                saveCustomGroups(state.customGroups);
                if (state.selectedGroupTab === tab.id) {
                    state.selectedGroupTab = 'all';
                    state.selectedCustomSub = null;
                    applyMemberTheme('all');
                }
                renderFilterGroupTabs();
                syncFilterSheetUI();
                renderSettingsFilterManager();
                renderAllViews();
                showToast(`'${tab.name}' 탭이 삭제되었습니다.`);
            }
        });
    }

    function renderSettingsFilterManager() {
        if (dom.settingsCustomGroupsList) {
            dom.settingsCustomGroupsList.innerHTML = '';
            const groups = state.customGroups || [];
            if (groups.length === 0) {
                dom.settingsCustomGroupsList.innerHTML = '<div class="m-settings-empty-note">등록된 사용자 분류 탭이 없습니다. 우측 상단 [새 탭] 버튼으로 추가해보세요.</div>';
            } else {
                groups.forEach(grp => {
                    const row = document.createElement('div');
                    row.className = 'm-settings-group-row';
                    const chCount = Array.isArray(grp.channels) ? grp.channels.length : 0;
                    const chBadgeHtml = chCount > 0
                        ? `<span class="m-settings-sub-badge"><span class="m-settings-group-dot" style="width:6px; height:6px; background:#38bdf8;"></span>채널 ${chCount}개</span>`
                        : '';
                    const subBadgesHtml = (grp.subItems && grp.subItems.length > 0) || chBadgeHtml
                        ? `<div class="m-settings-sub-badges">${(grp.subItems || []).map(s => `<span class="m-settings-sub-badge"><span class="m-settings-group-dot" style="width:6px; height:6px; background:${escapeHtml(s.color || '#38bdf8')};"></span>${escapeHtml(s.name)}</span>`).join('')}${chBadgeHtml}</div>`
                        : '';
                    row.innerHTML = `
                        <div class="m-settings-group-top">
                            <div class="m-settings-group-info">
                                <span class="m-settings-group-dot" style="background:${escapeHtml(grp.color || '#7c5cfc')};"></span>
                                <span class="m-settings-group-name">${escapeHtml(grp.name)}</span>
                            </div>
                            <div class="m-settings-group-btns">
                                <button type="button" class="m-settings-group-btn btn-edit-grp">수정</button>
                                <button type="button" class="m-settings-group-btn danger btn-del-grp">삭제</button>
                            </div>
                        </div>
                        ${subBadgesHtml}
                    `;
                    row.querySelector('.btn-edit-grp').addEventListener('click', () => openCustomGroupModal(grp.id));
                    row.querySelector('.btn-del-grp').addEventListener('click', () => deleteCustomGroupWithConfirm(grp));
                    dom.settingsCustomGroupsList.appendChild(row);
                });
            }
        }

        if (dom.settingsBuiltinColors) {
            dom.settingsBuiltinColors.innerHTML = '';
            BUILTIN_COLOR_ITEMS.forEach(item => {
                const curColor = (state.tabColorOverrides && state.tabColorOverrides[item.id]) || item.defaultColor;
                const chipBtn = document.createElement('button');
                chipBtn.type = 'button';
                chipBtn.className = 'm-builtin-color-chip';
                chipBtn.dataset.builtinKey = item.id;
                chipBtn.innerHTML = `<span class="m-builtin-color-dot" style="background:${escapeHtml(curColor)};"></span><span>${escapeHtml(item.label)}</span>`;
                chipBtn.addEventListener('click', () => {
                    const currentHex = (state.tabColorOverrides && state.tabColorOverrides[item.id]) || item.defaultColor;
                    openInAppColorPicker({
                        title: `${item.label} 탭 색상 설정`,
                        initialHex: currentHex,
                        defaultHex: item.defaultColor,
                        onSelect: (hex) => {
                            state.tabColorOverrides = { ...(state.tabColorOverrides || {}), [item.id]: hex };
                            saveTabColorOverrides(state.tabColorOverrides);
                            renderFilterGroupTabs();
                            syncFilterSheetUI();
                            renderSettingsFilterManager();
                            if (state.selectedGroupTab === item.id || (state.selectedGroupTab === 'stellive' && state.selectedMajor === item.id)) {
                                applyCustomAccentTheme(hex);
                            }
                            showToast(`'${item.label}' 색상이 적용되었습니다.`);
                        }
                    });
                });
                dom.settingsBuiltinColors.appendChild(chipBtn);
            });
        }
    }

    function selectGroupTab(tabId) {
        state.selectedGroupTab = tabId || 'all';
        state.selectedCustomSub = null;
        if (state.selectedGroupTab === 'stellive') {
            applyMemberTheme(state.selectedSub || state.selectedMajor || 'stellive');
        } else if (state.selectedGroupTab === 'all' || state.selectedGroupTab === 'unclassified') {
            state.selectedMajor = 'all';
            state.selectedSub = null;
            state.selectedMember = 'all';
            const ov = state.tabColorOverrides && state.tabColorOverrides[state.selectedGroupTab];
            if (ov) applyCustomAccentTheme(ov);
            else applyMemberTheme('all');
        } else {
            state.selectedMajor = 'all';
            state.selectedSub = null;
            state.selectedMember = 'all';
            const cg = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
            if (cg && cg.color) applyCustomAccentTheme(cg.color);
            else applyMemberTheme('all');
        }
        renderFilterGroupTabs();
        syncFilterSheetUI();
        requestAnimationFrame(() => renderAllViews());
    }

    function renderFilterGroupTabs() {
        if (!dom.filterGroupTabs) return;
        dom.filterGroupTabs.innerHTML = '';

        const builtInTabs = [
            { id: 'all', name: '전체', isBuiltIn: true, color: state.tabColorOverrides?.all || null },
            { id: 'stellive', name: '스텔라이브', isBuiltIn: true, isStellive: true, color: state.tabColorOverrides?.stellive || null },
            { id: 'unclassified', name: '미분류', isBuiltIn: true, color: state.tabColorOverrides?.unclassified || null }
        ];
        const allTabs = [...builtInTabs, ...(state.customGroups || []).map(g => ({ ...g, isBuiltIn: false }))];

        allTabs.forEach(tab => {
            const isActive = state.selectedGroupTab === tab.id;
            const tabEl = document.createElement('div');
            const hasColor = !!(tab.color && /^#[0-9a-f]{6}$/i.test(tab.color));
            tabEl.className = `filter-group-tab ${tab.isStellive ? 'is-stellive' : ''} ${hasColor ? 'has-custom-color' : ''} ${isActive ? 'active' : ''}`;
            tabEl.dataset.groupTab = tab.id;
            tabEl.setAttribute('role', 'tab');
            tabEl.setAttribute('aria-selected', isActive ? 'true' : 'false');
            if (hasColor) {
                tabEl.style.setProperty('--tab-accent', tab.color);
            }

            if (hasColor && !tab.isBuiltIn) {
                const dot = document.createElement('span');
                dot.className = 'filter-group-tab-dot';
                tabEl.appendChild(dot);
            }

            const labelSpan = document.createElement('span');
            labelSpan.className = 'filter-group-tab-name';
            labelSpan.textContent = tab.name;
            tabEl.appendChild(labelSpan);

            if (!tab.isBuiltIn) {
                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'filter-group-tab-edit';
                editBtn.title = `'${tab.name}' 탭 수정`;
                editBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openCustomGroupModal(tab.id);
                });
                tabEl.appendChild(editBtn);

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'filter-group-tab-del';
                delBtn.title = `'${tab.name}' 탭 삭제`;
                delBtn.textContent = '×';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteCustomGroupWithConfirm(tab);
                });
                tabEl.appendChild(delBtn);
            }

            tabEl.addEventListener('click', () => {
                selectGroupTab(tab.id);
            });
            dom.filterGroupTabs.appendChild(tabEl);
        });
    }

    function renderFilterCustomSubPanel() {
        if (!dom.filterCustomPanel || !dom.filterCustomSub) return;
        if (state.selectedGroupTab === 'stellive') {
            dom.filterCustomPanel.style.display = 'none';
            dom.filterCustomSub.innerHTML = '';
            return;
        }

        dom.filterCustomPanel.style.display = 'flex';
        dom.filterCustomSub.innerHTML = '';

        if (state.selectedGroupTab === 'all' || state.selectedGroupTab === 'unclassified') {
            const label = state.selectedGroupTab === 'unclassified' ? '미분류' : '전체 곡';
            const ovColor = state.tabColorOverrides && state.tabColorOverrides[state.selectedGroupTab];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `filter-sub-pill active${ovColor ? ' has-custom-color' : ''}`;
            btn.textContent = label;
            if (ovColor) btn.style.setProperty('--pill-accent', ovColor);
            dom.filterCustomSub.appendChild(btn);
            return;
        }

        const customGrp = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
        const subs = (customGrp && Array.isArray(customGrp.subItems)) ? customGrp.subItems : [];
        if (!customGrp) {
            dom.filterCustomPanel.style.display = 'none';
            return;
        }

        const allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = `filter-sub-pill ${!state.selectedCustomSub ? 'active' : ''}`;
        allBtn.textContent = subs.length === 0 ? customGrp.name : '전체';
        if (customGrp.color) {
            allBtn.classList.add('has-custom-color');
            allBtn.style.setProperty('--pill-accent', customGrp.color);
        }
        allBtn.addEventListener('click', () => {
            state.selectedCustomSub = null;
            if (customGrp.color) applyCustomAccentTheme(customGrp.color);
            syncFilterSheetUI();
            requestAnimationFrame(() => renderAllViews());
        });
        dom.filterCustomSub.appendChild(allBtn);

        subs.forEach(sub => {
            const isAct = state.selectedCustomSub === sub.id;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `filter-sub-pill has-custom-color ${isAct ? 'active' : ''}`;
            btn.style.setProperty('--pill-accent', sub.color || customGrp.color || '#38bdf8');
            btn.innerHTML = `<span class="filter-sub-pill-dot"></span>${escapeHtml(sub.name)}`;
            btn.addEventListener('click', () => {
                if (state.selectedCustomSub === sub.id) {
                    state.selectedCustomSub = null;
                    if (customGrp.color) applyCustomAccentTheme(customGrp.color);
                } else {
                    state.selectedCustomSub = sub.id;
                    if (sub.color) applyCustomAccentTheme(sub.color);
                }
                syncFilterSheetUI();
                requestAnimationFrame(() => renderAllViews());
            });
            dom.filterCustomSub.appendChild(btn);
        });
    }

    function syncFilterSheetUI() {
        const isStellive = state.selectedGroupTab === 'stellive';
        if (dom.filterGroupTabsWrap) {
            dom.filterGroupTabsWrap.classList.add('has-sub-panel');
        }
        if (dom.filterStellivePanel) {
            dom.filterStellivePanel.style.display = isStellive ? 'flex' : 'none';
        }
        if (dom.filterStelliveSub) {
            dom.filterStelliveSub.querySelectorAll('.filter-sub-pill').forEach(btn => {
                const cat = btn.dataset.subCat || 'all';
                btn.classList.toggle('active', cat === (state.selectedMajor || 'all'));
                const ovColor = state.tabColorOverrides && state.tabColorOverrides[cat];
                if (ovColor && /^#[0-9a-f]{6}$/i.test(ovColor)) {
                    btn.classList.add('has-custom-color');
                    btn.style.setProperty('--pill-accent', ovColor);
                } else {
                    btn.classList.remove('has-custom-color');
                    btn.style.removeProperty('--pill-accent');
                }
            });
        }
        renderSubFilterRow();
        renderFilterCustomSubPanel();

        // 음원 유형 버튼 동기화
        if (dom.typePills) {
            const hasTypes = state.selectedTypes && state.selectedTypes.size > 0;
            dom.typePills.forEach(p => {
                if (p.dataset.type === 'all') {
                    p.classList.toggle('active', !hasTypes);
                } else {
                    p.classList.toggle('active', hasTypes && state.selectedTypes.has(p.dataset.type));
                }
            });
        }

        // 분위기 버튼 동기화
        if (dom.filterMoodPills) {
            dom.filterMoodPills.forEach(p => {
                p.classList.toggle('active', state.selectedMoods && state.selectedMoods.has(p.dataset.mood));
            });
        }

        updateFilterSummaryAndCount();
    }

    function updateFilterSummaryAndCount() {
        const filtered = getFilteredSongs();
        const isOfflineView = state.activeView === 'view-offline';
        const offlineFiltered = (state.allOfflineSongs && state.allOfflineSongs.length > 0)
            ? filterSongList(state.allOfflineSongs, true)
            : (isOfflineView ? (state.currentOfflineSongs || []) : []);
        const activeTotal = isOfflineView ? offlineFiltered.length : filtered.length;

        if (dom.btnFilterApply) {
            dom.btnFilterApply.textContent = `${activeTotal}곡 보기`;
        }
        if (dom.filterSheetTotalCount) {
            dom.filterSheetTotalCount.textContent = `총 ${activeTotal}곡`;
        }

        const parts = [];
        let activeCount = 0;

        if (state.selectedGroupTab && state.selectedGroupTab !== 'all') {
            activeCount++;
            if (state.selectedGroupTab === 'stellive') {
                if (state.selectedSub && state.selectedSub !== 'stellive-all') {
                    parts.push(getSubItemLabel(state.selectedSub));
                } else if (state.selectedMajor && state.selectedMajor !== 'all') {
                    parts.push(STELLIVE_SUB_LABELS[state.selectedMajor] || state.selectedMajor);
                } else {
                    parts.push('스텔라이브');
                }
            } else if (state.selectedGroupTab === 'unclassified') {
                parts.push('미분류');
            } else {
                const cg = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
                if (cg) {
                    const activeSub = state.selectedCustomSub ? (cg.subItems || []).find(s => s.id === state.selectedCustomSub) : null;
                    parts.push(activeSub ? `${cg.name} · ${activeSub.name}` : cg.name);
                }
            }
        }

        if (state.selectedTypes && state.selectedTypes.size > 0) {
            activeCount += state.selectedTypes.size;
            state.selectedTypes.forEach(t => parts.push(FILTER_TYPE_LABELS[t] || t));
        }

        if (state.selectedMoods && state.selectedMoods.size > 0) {
            activeCount += state.selectedMoods.size;
            state.selectedMoods.forEach(m => parts.push(FILTER_MOOD_LABELS[m] || m));
        }

        const summaryLabel = parts.length > 0
            ? (parts.slice(0, 2).join(' · ') + (parts.length > 2 ? ` +${parts.length - 2}` : ''))
            : '';

        const syncToolbarFilterState = (badgeEl, triggerBtnEl, summaryBtnEl, summaryTextEl, metaRowEl) => {
            if (badgeEl) {
                if (activeCount > 0) {
                    badgeEl.textContent = String(activeCount);
                    badgeEl.style.display = 'inline-flex';
                } else {
                    badgeEl.style.display = 'none';
                }
            }
            if (triggerBtnEl) {
                triggerBtnEl.classList.toggle('has-active-filter', activeCount > 0);
            }
            if (summaryBtnEl && summaryTextEl) {
                if (summaryLabel) {
                    summaryTextEl.textContent = summaryLabel;
                    summaryBtnEl.style.display = 'inline-flex';
                } else {
                    summaryBtnEl.style.display = 'none';
                }
            }
            if (metaRowEl) {
                metaRowEl.style.display = summaryLabel ? 'flex' : 'none';
            }
        };

        syncToolbarFilterState(dom.filterActiveBadge, dom.btnOpenFilterModal, dom.activeFilterSummary, dom.activeFilterSummaryText, dom.homeMetaRow);
        syncToolbarFilterState(dom.filterActiveBadgeOffline, dom.btnOpenFilterModalOffline, dom.activeFilterSummaryOffline, dom.activeFilterSummaryTextOffline, dom.offlineMetaRow);
    }

    function resetAllFilters() {
        state.selectedGroupTab = 'all';
        state.selectedMajor = 'all';
        state.selectedSub = null;
        state.selectedCustomSub = null;
        state.selectedMember = 'all';
        state.selectedType = 'all';
        if (state.selectedTypes) state.selectedTypes.clear();
        if (state.selectedMoods) state.selectedMoods.clear();
        applyMemberTheme('all');
        renderFilterGroupTabs();
        syncFilterSheetUI();
        renderAllViews();
    }

    function initMemberButtons() {
        renderFilterGroupTabs();
        renderSettingsFilterManager();
        if (dom.filterStelliveSub) {
            dom.filterStelliveSub.querySelectorAll('.filter-sub-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectMajorFilter(btn.dataset.subCat || 'all');
                });
            });
        }
        syncFilterSheetUI();
    }

    function selectMajorFilter(majorKey) {
        state.selectedGroupTab = 'stellive';
        state.selectedMajor = majorKey;
        state.selectedSub = null;
        state.selectedMember = majorKey;

        applyMemberTheme(majorKey === 'all' ? 'group' : majorKey);
        syncFilterSheetUI();
        requestAnimationFrame(() => {
            renderAllViews();
        });
    }

    const MEMBER_LOGO_MAP = {
        mystic: './assets/icons/members/mystic.png',
        everlys: './assets/icons/members/everlys.png',
        universe: './assets/icons/members/universe.png',
        cliche: './assets/icons/members/cliche.png',
        abyss: './assets/icons/members/abyss.png',
        yuni: './assets/icons/members/yuni.png',
        huya: './assets/icons/members/huya.png',
        kanna: './assets/icons/members/kanna.png',
        hina: './assets/icons/members/hina.png',
        mashiro: './assets/icons/members/mashiro.png',
        lize: './assets/icons/members/lize.png',
        tabi: './assets/icons/members/tabi.png',
        shibuki: './assets/icons/members/shibuki.png',
        rin: './assets/icons/members/rin.png',
        nana: './assets/icons/members/nana.png',
        riko: './assets/icons/members/riko.png',
        toa: './assets/icons/members/toa.png',
        rang: './assets/icons/members/rang.png',
        hiyori: './assets/icons/members/hiyori.png',
        mary: './assets/icons/members/mary.png'
    };

    const UNIT_LOGO_IDS = new Set(['mystic', 'everlys', 'universe', 'cliche', 'abyss']);

    function renderSubFilterRow() {
        if (!dom.membersSubRow) return;
        const items = (state.selectedGroupTab === 'stellive') ? (SUB_FILTER_CONFIG[state.selectedMajor] || []) : [];
        dom.membersSubRow.innerHTML = '';

        if (items.length === 0) {
            dom.membersSubRow.classList.remove('has-items', 'sub-grid-5', 'sub-grid-2', 'sub-grid-1');
            dom.membersSubRow.style.display = 'none';
            return;
        }

        const isSingleItem = items.length === 1;
        const isFiveTileGrid = items.length >= 4;
        const isTwoTileGrid = items.length >= 2 && items.length <= 3;
        dom.membersSubRow.classList.add('has-items');
        dom.membersSubRow.classList.toggle('sub-grid-5', isFiveTileGrid);
        dom.membersSubRow.classList.toggle('sub-grid-2', isTwoTileGrid);
        dom.membersSubRow.classList.toggle('sub-grid-1', isSingleItem);
        dom.membersSubRow.style.display = 'grid';

        items.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const logoUrl = MEMBER_LOGO_MAP[item.id] || '';
            const isUnitLogo = UNIT_LOGO_IDS.has(item.id);
            const isItemActive = (state.selectedSub === item.id) || (isSingleItem && !state.selectedSub);
            btn.className = `member-sub-btn ${item.btnClass || 'btn-white'} ${logoUrl ? 'has-logo' : ''} ${isUnitLogo ? 'is-unit-logo' : ''} ${isItemActive ? 'active' : ''}`;
            btn.dataset.sub = item.id;
            if (logoUrl) {
                btn.innerHTML = `<span class="member-sub-logo-box"><img class="member-sub-logo" src="${logoUrl}" alt="" loading="eager" decoding="async"></span><span class="member-sub-label">${escapeHtml(item.name)}</span>`;
            } else {
                btn.innerHTML = `<span class="member-sub-label">${escapeHtml(item.name)}</span>`;
            }

            btn.addEventListener('click', () => {
                if (isSingleItem) {
                    state.selectedSub = item.id;
                    btn.classList.add('active');
                    applyMemberTheme(item.id === 'stellive-all' ? 'group' : item.id);
                } else if (state.selectedSub === item.id) {
                    state.selectedSub = null;
                    btn.classList.remove('active');
                    applyMemberTheme(state.selectedMajor || 'group');
                } else {
                    state.selectedSub = item.id;
                    dom.membersSubRow.querySelectorAll('.member-sub-btn').forEach(b => {
                        b.classList.toggle('active', b.dataset.sub === item.id);
                    });
                    applyMemberTheme(item.id);
                }
                updateFilterSummaryAndCount();
                requestAnimationFrame(() => {
                    renderAllViews();
                });
            });

            dom.membersSubRow.appendChild(btn);
        });
    }

    // ===================================================================
    // 3. 트랙 행 렌더러 생성
    // ===================================================================
    function createTrackRowElement(song, songsArray, index) {
        const row = document.createElement('div');
        row.className = 'm-track-row';
        row.dataset.songId = song.id;

        const isPlaying = player.currentSong && player.currentSong.id === song.id;
        if (isPlaying) row.classList.add('playing');

        const nativeOfflineEnabled = isAndroidNativeApp();
        const isDownloaded = nativeOfflineEnabled && (state.offlineSongIds.has(song.id) || (song.youtubeId && state.offlineSongIds.has(song.youtubeId)));
        const isDownloading = nativeOfflineEnabled && state.downloadingIds.has(song.id);
        const isCached = nativeOfflineEnabled && !isDownloaded && (
            (state.cachedSongIds && (state.cachedSongIds.has(song.youtubeId) || state.cachedSongIds.has(song.id)))
        );

        let statusBadge = '';
        if (isDownloaded) {
            statusBadge = '<span class="m-track-status-badge offline">OFFLINE</span>';
        } else if (isCached) {
            statusBadge = '<span class="m-track-status-badge cache">CACHE</span>';
        }

        const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
        const isSelected = state.isMultiSelectHome ? state.selectedSongIds.has(song.id) : (state.isOfflineSelectMode ? state.offlineSelectedSongIds.has(song.id) : (state.isPlaylistSelectMode ? state.playlistSelectedSongIds.has(song.id) : false));

        let typeBadge = '';
        if (song.type === 'original') typeBadge = '<span class="m-track-type-badge original">ORIGINAL</span>';
        else if (song.type === 'cover') typeBadge = '<span class="m-track-type-badge cover">COVER</span>';
        else if (song.type === 'live') typeBadge = '<span class="m-track-type-badge live">3D LIVE</span>';
        else if (song.type === 'ost') typeBadge = '<span class="m-track-type-badge ost">OST</span>';
        else if (song.type === 'featuring') typeBadge = '<span class="m-track-type-badge feat">FEAT</span>';

        row.innerHTML = `
            <div class="m-track-select-box">
                <div class="m-custom-checkbox ${isSelected ? 'checked' : ''}" data-id="${song.id}">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
            </div>
            <div class="m-track-left">
                <div class="m-track-thumb-wrap">
                    <img class="m-track-thumb" src="${thumbUrl}" alt="" width="44" height="44" loading="lazy" decoding="async">
                    <div class="m-track-playing-indicator">
                        <span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span>
                    </div>
                </div>
                <div class="m-track-meta">
                    <div class="m-track-title-row">
                        <span class="m-track-title">${escapeHtml(song.title)}</span>
                        ${typeBadge}
                    </div>
                    <div class="m-track-sub-row">
                        <span class="m-track-artist">${escapeHtml(song.artist)}</span>
                        ${statusBadge}
                    </div>
                </div>
            </div>
            <div class="m-track-actions">
                <button class="m-btn-action m-btn-track-menu" data-id="${song.id}" title="추가 옵션">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
                    </svg>
                </button>
            </div>
        `;

        row.dataset.index = index;
        return row;
    }

    // ===================================================================
    // 3단 URL 전용 선행 프리페치 (터치 즉시 + 상위 3곡 저부하 워밍업)
    // ===================================================================
    const prefetchedUrlIds = new Set();
    let lastTouchPrefetchTime = 0;
    let lastTouchPrefetchId = '';
    let touchPrefetchCount = 0;
    const MAX_TOUCH_PREFETCH_SESSION = 80;
    let warmupPrefetchCount = 0;
    const MAX_WARMUP_PREFETCH_SESSION = 18;
    let topWarmupTimer = null;
    let homeInitialWarmupDone = false;

    function isTrackReadyLocally(song) {
        if (!song) return true;
        if (state.offlineSongIds && (state.offlineSongIds.has(song.id) || (song.youtubeId && state.offlineSongIds.has(song.youtubeId)))) {
            return true;
        }
        if (state.cachedSongIds && ((song.youtubeId && state.cachedSongIds.has(song.youtubeId)) || state.cachedSongIds.has(song.id))) {
            return true;
        }
        return false;
    }

    function requestTouchPrefetch(song) {
        if (!song || !song.youtubeId) return;
        if (!window.AndroidBridge || typeof window.AndroidBridge.prefetchTrackUrl !== 'function') return;
        const ytId = song.youtubeId;
        if (!/^[a-zA-Z0-9_-]{11}$/.test(ytId)) return;
        if (isTrackReadyLocally(song)) return;
        if (Date.now() - lastGlobalScrollTime < 150) return;
        if (ytId === lastTouchPrefetchId || prefetchedUrlIds.has(ytId)) return;
        const now = Date.now();
        if (now - lastTouchPrefetchTime < 300) return;
        if (touchPrefetchCount >= MAX_TOUCH_PREFETCH_SESSION) return;

        lastTouchPrefetchTime = now;
        lastTouchPrefetchId = ytId;
        touchPrefetchCount++;
        prefetchedUrlIds.add(ytId);
        try {
            window.AndroidBridge.prefetchTrackUrl(ytId);
        } catch (_) {}
    }

    function scheduleTopTracksWarmup(tracks) {
        if (!Array.isArray(tracks) || tracks.length === 0) return;
        if (!window.AndroidBridge || typeof window.AndroidBridge.prefetchTrackUrl !== 'function') return;
        if (warmupPrefetchCount >= MAX_WARMUP_PREFETCH_SESSION) return;

        const isWifi = typeof window.AndroidBridge.isWifiConnected === 'function'
            ? !!window.AndroidBridge.isWifiConnected()
            : true;
        const limit = isWifi ? 3 : 2;
        const candidates = [];
        for (let i = 0; i < Math.min(tracks.length, 8) && candidates.length < limit; i++) {
            const s = tracks[i];
            if (!s || !s.youtubeId || !/^[a-zA-Z0-9_-]{11}$/.test(s.youtubeId)) continue;
            if (isTrackReadyLocally(s)) continue;
            if (prefetchedUrlIds.has(s.youtubeId)) continue;
            candidates.push(s.youtubeId);
        }
        if (candidates.length === 0) return;

        if (topWarmupTimer) {
            clearTimeout(topWarmupTimer);
            topWarmupTimer = null;
        }

        let idx = 0;
        const runNext = () => {
            topWarmupTimer = null;
            if (idx >= candidates.length || warmupPrefetchCount >= MAX_WARMUP_PREFETCH_SESSION) return;
            const ytId = candidates[idx++];
            if (!prefetchedUrlIds.has(ytId)) {
                prefetchedUrlIds.add(ytId);
                warmupPrefetchCount++;
                try {
                    window.AndroidBridge.prefetchTrackUrl(ytId);
                } catch (_) {}
            }
            if (idx < candidates.length && warmupPrefetchCount < MAX_WARMUP_PREFETCH_SESSION) {
                topWarmupTimer = setTimeout(runNext, 500);
            }
        };
        const initialDelay = isWifi ? 900 : 1600;
        topWarmupTimer = setTimeout(runNext, initialDelay);
    }

    // ===================================================================
    // 트랙 컨테이너 레벨 이벤트 위임 (개별 리스너 1,650개 -> 컨테이너 1개로 압축)
    // ===================================================================
    function handleTrackContainerClick(e, getSongsFn) {
        const row = e.target.closest('.m-track-row');
        if (!row) return;
        const songId = row.dataset.songId;
        if (!songId) return;

        const songs = typeof getSongsFn === 'function' ? getSongsFn() : (getSongsFn || state.currentHomeSongs || []);
        const song = (songs && songs.find(s => s.id === songId)) || (window.getAllSongs && window.getAllSongs().find(s => s.id === songId));
        if (!song) return;

        // 1. 체크박스 클릭
        const chk = e.target.closest('.m-custom-checkbox') || e.target.closest('.m-track-select-box');
        if (chk) {
            e.stopPropagation();
            if (state.isMultiSelectHome) {
                toggleSongSelection(song.id);
            } else if (state.isOfflineSelectMode) {
                toggleOfflineSongSelection(song.id);
            } else if (state.isPlaylistSelectMode) {
                togglePlaylistSongSelection(song.id);
            }
            return;
        }

        // 2. 오프라인 다운로드 버튼 클릭
        const dlBtn = e.target.closest('.btn-track-download');
        if (dlBtn) {
            e.stopPropagation();
            handleDownloadToggle(song);
            return;
        }

        // 3. 대기열 다음 곡으로 재생 버튼 (▶|)
        const playNextBtn = e.target.closest('.btn-play-next');
        if (playNextBtn) {
            e.stopPropagation();
            if (player && typeof player.addToQueueNext === 'function') {
                player.addToQueueNext(song);
                showToast(`'${song.title}' 곡을 다음 재생 대기열에 추가했습니다.`);
            }
            return;
        }

        // 재생목록에 추가 버튼 (+) - 하위 호환
        const addPl = e.target.closest('.btn-add-to-playlist');
        if (addPl) {
            e.stopPropagation();
            openAddToPlaylistModal([song.id]);
            return;
        }

        // 4. 추가 메뉴 버튼 (⋮)
        const menuBtn = e.target.closest('.m-btn-track-menu');
        if (menuBtn) {
            e.stopPropagation();
            openTrackActions(song);
            return;
        }

        // 5. 재생목록 상세 화면 내 제거 버튼
        const rmBtn = e.target.closest('.btn-remove-from-playlist');
        if (rmBtn) {
            e.stopPropagation();
            const plId = state.activePlaylistDetailId;
            if (plId) {
                const isFav = (plId === 'pl-favorites' || plId === 'card-playlist-favorites');
                StorageManager.removeSongFromPlaylist(isFav ? 'pl-favorites' : plId, song.id);
                showToast(`'${song.title}' 곡이 재생목록에서 제거되었습니다.`);
                openPlaylistDetail(plId);
                renderPlaylists();
            }
            return;
        }

        // 6. 트랙 행 본체 클릭 (.m-track-left 또는 기타 비액션 영역)
        if (!e.target.closest('.m-track-actions')) {
            if (state.isMultiSelectHome) {
                toggleSongSelection(song.id);
                return;
            }
            if (state.isOfflineSelectMode) {
                toggleOfflineSongSelection(song.id);
                return;
            }
            if (state.isPlaylistSelectMode) {
                togglePlaylistSongSelection(song.id);
                return;
            }

            // 오프라인 보관함에서는 온라인 추천 스테이션 생성이나 대기열 자동 열기를 하지 않고 오프라인 곡만 즉시 재생
            const isOfflineContext = (state.activeView === 'view-offline') || !!(e.target && e.target.closest('#m-track-list-offline'));
            const isSearching = !!(state.searchQuery && state.searchQuery.trim().length > 0);
            if (!isOfflineContext && (isSearching || (songs && songs.length === 1 && !state.activePlaylistDetailId))) {
                const stationQueue = buildMusicStationQueue(song);
                player.setQueue(stationQueue, 0, true);
                return;
            }

            const songsList = (songs && songs.length > 0) ? songs : [song];
            const idx = songsList.findIndex(s => s.id === song.id);
            player.setQueue(songsList, idx >= 0 ? idx : 0, true);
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
        const all = (catalog && catalog.length > 0) ? catalog : (window.getAllSongs ? window.getAllSongs() : (DEFAULT_SONGS || []));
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

    const STELLIVE_ALL_MEMBER_IDS = new Set([
        'kanna', 'yuni', 'huya', 'hina', 'mashiro', 'lize', 'tabi',
        'shibuki', 'rin', 'nana', 'riko', 'toa', 'rang', 'hiyori', 'mary',
        'kangji', 'group', 'mystic', 'everlys', 'universe', 'cliche', 'abyss'
    ]);

    const KANGJI_YOUTUBE_IDS = new Set([
        '2jSW47-0smE', // at the end
        'eEnEH7IpQtc', // 어젯밤도
        'm5XU_4r1yV0', // いーあるふぁんくらぶ (하나 둘 팬클럽) - 마시로 x 강지
        'hGzklPRul4w'  // セカイ (세카이) - 스텔라이브 단체곡 (강지 참여)
    ]);

    function isKangjiSong(s) {
        if (!s) return false;
        if (s.youtubeId && KANGJI_YOUTUBE_IDS.has(s.youtubeId)) return true;
        if (Array.isArray(s.members) && s.members.includes('kangji')) return true;
        const txt = `${s.artist || ''} ${s.title || ''}`.toLowerCase();
        return txt.includes('강지') || txt.includes('kangji') || txt.includes('gangji');
    }

    function isStelliveSong(s) {
        if (!s) return false;
        if (isStelliveWholeGroupSong(s) || isKangjiSong(s)) return true;
        if (s.gen && ['group', 'g1', 'g2', 'g3', 'g4'].includes(s.gen)) return true;
        if (Array.isArray(s.members) && s.members.some(m => STELLIVE_ALL_MEMBER_IDS.has(m))) return true;
        const artist = (s.artist || '').toLowerCase();
        return artist.includes('스텔라이브') || artist.includes('stellive') ||
            artist.includes('유니버스') || artist.includes('클리셰') || artist.includes('어비스') ||
            artist.includes('에버리스') || artist.includes('미스틱');
    }

    function matchesCustomSub(s, subObj) {
        if (!s || !subObj) return false;
        if (s.customSubId && s.customSubId === subObj.id) return true;
        const haystack = `${s.artist || ''} ${s.title || ''} ${s.originalArtist || ''} ${(s.members || []).join(' ')}`.toLowerCase();
        const kws = (Array.isArray(subObj.keywords) && subObj.keywords.length > 0)
            ? subObj.keywords
            : [subObj.name];
        return kws.some(k => k && haystack.includes(String(k).trim().toLowerCase()));
    }

    function matchesCustomGroup(s, groupObj) {
        if (!s || !groupObj) return false;
        if (s.customGroupId && s.customGroupId === groupObj.id) return true;
        if (Array.isArray(groupObj.subItems) && groupObj.subItems.some(sub => matchesCustomSub(s, sub))) return true;
        const haystack = `${s.artist || ''} ${s.title || ''} ${s.originalArtist || ''} ${(s.members || []).join(' ')}`.toLowerCase();
        const kws = (Array.isArray(groupObj.keywords) && groupObj.keywords.length > 0)
            ? groupObj.keywords
            : [groupObj.name];
        return kws.some(k => k && haystack.includes(String(k).trim().toLowerCase()));
    }

    function matchesSongMood(s, moodKey) {
        if (!s || !moodKey) return false;
        return detectSongMood(s) === moodKey;
    }

    // ===================================================================
    // 4. 각 뷰별 목록 렌더러 및 공통 필터
    // ===================================================================
    function filterSongList(list, applyType = true, customTypeSet = null, options = {}) {
        if (!list || !Array.isArray(list)) return [];
        let res = [...list];

        // 0. 해시태그(#) 및 쇼츠(Shorts) 영상 원천 제외
        res = res.filter(s => {
            const title = s.title || '';
            if (title.includes('#')) return false;
            const tl = title.toLowerCase();
            if (tl.includes('shorts') || tl.includes('#shorts') || tl.includes('chal') || tl.includes('틱톡')) return false;
            if (s.duration && s.duration > 0 && s.duration < 65) return false;
            return true;
        });

        // 1. 최상위 아티스트/그룹 탭 + 스텔라이브 2단/3단 필터 (오프라인 탭 전용 호출 시 홈 필터 무시)
        if (!options.ignoreHomeFilters && state.selectedGroupTab && state.selectedGroupTab !== 'all') {
            if (state.selectedGroupTab !== 'stellive' && state.selectedGroupTab !== 'unclassified') {
                const existsCustom = (state.customGroups || []).some(g => g.id === state.selectedGroupTab);
                if (!existsCustom) {
                    state.selectedGroupTab = 'all';
                    state.selectedCustomSub = null;
                }
            }
        }
        if (!options.ignoreHomeFilters && state.selectedGroupTab && state.selectedGroupTab !== 'all') {
            if (state.selectedGroupTab === 'unclassified') {
                res = res.filter(s => {
                    if (isStelliveSong(s)) return false;
                    if ((state.customGroups || []).some(g => matchesCustomGroup(s, g))) return false;
                    return true;
                });
            } else if (state.selectedGroupTab === 'stellive') {
                res = res.filter(s => isStelliveSong(s));
                if (state.selectedMajor && state.selectedMajor !== 'all') {
                    if (state.selectedSub) {
                        const sub = state.selectedSub;
                        if (sub === 'mystic') {
                            res = res.filter(s => s.members && s.members.includes('kanna') && s.members.includes('yuni') && s.members.length <= 3);
                        } else if (sub === 'everlys') {
                            res = res.filter(s => s.members && s.members.includes('yuni') && s.members.includes('huya') && s.members.length <= 3);
                        } else if (sub === 'universe') {
                            res = res.filter(s => !isStelliveWholeGroupSong(s) && ((s.gen === 'g2' && (s.artist && (s.artist.includes('유니버스') || s.artist.includes('Universe')))) ||
                                (s.members && ['hina', 'mashiro', 'lize', 'tabi'].every(m => s.members.includes(m)))));
                        } else if (sub === 'cliche') {
                            res = res.filter(s => (s.gen === 'g3' && (s.artist && (s.artist.includes('클리셰') || s.artist.includes('Cliché') || s.artist.includes('Cliche')))) ||
                                (s.members && ['shibuki', 'rin', 'nana', 'riko'].every(m => s.members.includes(m))));
                        } else if (sub === 'abyss') {
                            res = res.filter(s => (s.gen === 'g4' && (s.artist && (s.artist.includes('어비스') || s.artist.includes('Abyss') || s.artist.includes('abyss')))) ||
                                (s.members && ['toa', 'rang', 'hiyori', 'mary'].every(m => s.members.includes(m))));
                        } else if (sub === 'full-group') {
                            res = res.filter(s => isStelliveWholeGroupSong(s));
                        } else if (sub === 'unit') {
                            res = res.filter(s => {
                                if (isStelliveWholeGroupSong(s)) return false;
                                const hasOtherStelliveMember = Array.isArray(s.members) && s.members.some(m => m !== 'kangji' && m !== 'group');
                                if (isKangjiSong(s) && !hasOtherStelliveMember) return false;
                                const isMultiArtist = s.artist && (s.artist.includes('&') || s.artist.includes('x') || s.artist.includes('X') || s.artist.includes('feat') || s.artist.includes('Feat') || s.artist.includes('유니버스') || s.artist.includes('클리셰') || s.artist.includes('어비스'));
                                const isMultiMember = s.members && s.members.filter(m => m !== 'group').length >= 2;
                                return isMultiArtist || isMultiMember || s.gen === 'group';
                            });
                        } else if (sub === 'kangji') {
                            res = res.filter(s => isKangjiSong(s));
                        } else if (sub !== 'stellive-all') {
                            res = res.filter(s => s.members && s.members.includes(sub));
                        }
                    } else if (state.selectedMajor === 'group') {
                        // 유닛/단체/듀엣 (강지 단독/외부 피처링 제외, 스텔라이브 멤버 참여 듀엣·단체곡은 포함)
                        res = res.filter(s => {
                            const hasOtherStelliveMember = Array.isArray(s.members) && s.members.some(m => m !== 'kangji' && m !== 'group');
                            if (isKangjiSong(s) && !isStelliveWholeGroupSong(s) && !hasOtherStelliveMember) return false;
                            return isStelliveWholeGroupSong(s) || s.gen === 'group' ||
                                (s.members && s.members.filter(m => m !== 'group').length >= 2) ||
                                (s.artist && (s.artist.includes('스텔라이브') || s.artist.includes('유니버스') || s.artist.includes('클리셰') || s.artist.includes('어비스') || s.artist.includes('&') || s.artist.includes('x') || s.artist.includes('X')));
                        });
                    } else if (state.selectedMajor === 'g1') {
                        res = res.filter(s => (s.members && s.members.some(m => ['kanna', 'yuni', 'huya'].includes(m))) || s.gen === 'g1');
                    } else if (state.selectedMajor === 'g2') {
                        res = res.filter(s => (s.members && s.members.some(m => ['hina', 'mashiro', 'lize', 'tabi'].includes(m))) || s.gen === 'g2');
                    } else if (state.selectedMajor === 'g3') {
                        res = res.filter(s => (s.members && s.members.some(m => ['shibuki', 'rin', 'nana', 'riko'].includes(m))) || s.gen === 'g3');
                    } else if (state.selectedMajor === 'g4') {
                        res = res.filter(s => (s.members && s.members.some(m => ['toa', 'rang', 'hiyori', 'mary'].includes(m))) || s.gen === 'g4');
                    } else if (state.selectedMajor === 'kangji') {
                        res = res.filter(s => isKangjiSong(s));
                    }
                }
            } else {
                const customGrp = (state.customGroups || []).find(g => g.id === state.selectedGroupTab);
                if (customGrp) {
                    res = res.filter(s => matchesCustomGroup(s, customGrp));
                    if (state.selectedCustomSub && Array.isArray(customGrp.subItems)) {
                        const subObj = customGrp.subItems.find(sub => sub.id === state.selectedCustomSub);
                        if (subObj) {
                            res = res.filter(s => matchesCustomSub(s, subObj));
                        }
                    }
                }
            }
        }

        // 2. 타입 필터 (다중 토글 카테고리 지원)
        const typeSet = customTypeSet || state.selectedTypes;
        if (applyType && typeSet && typeSet.size > 0) {
            res = res.filter(s => {
                for (const t of typeSet) {
                    if (t === 'featuring' && (s.type === 'featuring' || s.type === 'ost')) return true;
                    if (t === 'ost' && s.type === 'ost') return true;
                    if (s.type === t) return true;
                }
                return false;
            });
        } else if (applyType && !customTypeSet && state.selectedType && state.selectedType !== 'all' && state.selectedType !== 'custom') {
            if (state.selectedType === 'featuring') {
                res = res.filter(s => s.type === 'featuring' || s.type === 'ost');
            } else if (state.selectedType === 'ost') {
                res = res.filter(s => s.type === 'ost');
            } else {
                res = res.filter(s => s.type === state.selectedType);
            }
        }

        // 2.5. 분위기 필터 (5개 분위기 다중 토글)
        if (!options.ignoreHomeFilters && state.selectedMoods && state.selectedMoods.size > 0) {
            res = res.filter(s => {
                for (const mk of state.selectedMoods) {
                    if (matchesSongMood(s, mk)) return true;
                }
                return false;
            });
        }

        // 3. 검색 쿼리 (홈 검색 드로어 전용 - 사전 계산된 _searchText 활용)
        if (!options.ignoreHomeFilters && state.searchQuery && !customTypeSet) {
            const q = state.searchQuery.toLowerCase();
            res = res.filter(s => {
                if (s._searchText) return s._searchText.includes(q);
                return (s.title && s.title.toLowerCase().includes(q)) ||
                    (s.artist && s.artist.toLowerCase().includes(q)) ||
                    (s.originalArtist && s.originalArtist.toLowerCase().includes(q));
            });
        }

        // 4. 정렬 (최신순 / 오래된순 / 곡명순 - 유튜브 업로드일자 publishedAt 우선, 타임스탬프 캐싱으로 O(1) 초고속 정렬)
        const sortOrder = state.sortOrder || 'latest';
        if (sortOrder === 'latest') {
            res.sort((a, b) => {
                const timeA = a._time !== undefined ? a._time : (a._time = (a.publishedAt || a.releaseDate) ? new Date(a.publishedAt || a.releaseDate).getTime() : (a.addedAt || (a._catalogIndex !== undefined ? a._catalogIndex : 0)));
                const timeB = b._time !== undefined ? b._time : (b._time = (b.publishedAt || b.releaseDate) ? new Date(b.publishedAt || b.releaseDate).getTime() : (b.addedAt || (b._catalogIndex !== undefined ? b._catalogIndex : 0)));
                if (timeA !== timeB) return timeB - timeA;
                return (a._catalogIndex || 0) - (b._catalogIndex || 0);
            });
        } else if (sortOrder === 'oldest') {
            res.sort((a, b) => {
                const timeA = a._time !== undefined ? a._time : (a._time = (a.publishedAt || a.releaseDate) ? new Date(a.publishedAt || a.releaseDate).getTime() : (a.addedAt || (a._catalogIndex !== undefined ? a._catalogIndex : 0)));
                const timeB = b._time !== undefined ? b._time : (b._time = (b.publishedAt || b.releaseDate) ? new Date(b.publishedAt || b.releaseDate).getTime() : (b.addedAt || (b._catalogIndex !== undefined ? b._catalogIndex : 0)));
                if (timeA !== timeB) return timeA - timeB;
                return (a._catalogIndex || 0) - (b._catalogIndex || 0);
            });
        } else if (sortOrder === 'title') {
            res.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ko'));
        }

        return res;
    }

    function getFilteredSongs() {
        const all = window.getAllSongs ? window.getAllSongs() : [];
        return filterSongList(all, true);
    }

    const HOME_PAGE_SIZE = 50;
    let mHomeRenderedCount = 0;
    let mHomeObserver = null;
    let mHomeScrollBound = false;

    function updateMobileHomeSentinelUI() {
        const sentinel = document.getElementById('m-home-tracks-sentinel');
        if (!sentinel) return;
        const total = (state.currentHomeSongs || []).length;
        if (mHomeRenderedCount >= total) {
            sentinel.remove();
            return;
        }
        sentinel.innerHTML = `
            <span>${mHomeRenderedCount} / ${total}곡 표시 중</span>
            <button type="button" class="m-tracks-load-more-btn" id="m-btn-load-more-home">50곡 더 보기</button>
        `;
        const btn = document.getElementById('m-btn-load-more-home');
        if (btn) btn.addEventListener('click', () => appendNextMobileHomePage());
    }

    function appendNextMobileHomePage() {
        const songs = state.currentHomeSongs || [];
        if (!dom.trackListHome || mHomeRenderedCount >= songs.length) return;
        const nextEnd = Math.min(mHomeRenderedCount + HOME_PAGE_SIZE, songs.length);
        const frag = document.createDocumentFragment();
        for (let i = mHomeRenderedCount; i < nextEnd; i++) {
            frag.appendChild(createTrackRowElement(songs[i], songs, i));
        }
        const sentinel = document.getElementById('m-home-tracks-sentinel');
        if (sentinel && sentinel.parentNode === dom.trackListHome) {
            dom.trackListHome.insertBefore(frag, sentinel);
        } else {
            dom.trackListHome.appendChild(frag);
        }
        mHomeRenderedCount = nextEnd;
        updateMobileHomeSentinelUI();
    }

    function setupMobileHomePaginationObserver() {
        if (mHomeObserver) {
            mHomeObserver.disconnect();
            mHomeObserver = null;
        }
        const sentinel = document.getElementById('m-home-tracks-sentinel');
        const songs = state.currentHomeSongs || [];
        if (!sentinel || mHomeRenderedCount >= songs.length) return;

        if ('IntersectionObserver' in window) {
            mHomeObserver = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    appendNextMobileHomePage();
                }
            }, { rootMargin: '420px 0px' });
            mHomeObserver.observe(sentinel);
        } else if (!mHomeScrollBound) {
            mHomeScrollBound = true;
            let mScrollRafPending = false;
            const checkNearBottom = () => {
                if (mScrollRafPending) return;
                mScrollRafPending = true;
                requestAnimationFrame(() => {
                    mScrollRafPending = false;
                    if (state.activeView !== 'view-home' || mHomeRenderedCount >= (state.currentHomeSongs || []).length) return;
                    const s = document.getElementById('m-home-tracks-sentinel');
                    if (!s) return;
                    if (s.getBoundingClientRect().top <= window.innerHeight + 420) {
                        appendNextMobileHomePage();
                    }
                });
            };
            window.addEventListener('scroll', checkNearBottom, { passive: true });
            const homeViewEl = document.getElementById('view-home');
            if (homeViewEl) homeViewEl.addEventListener('scroll', checkNearBottom, { passive: true });
            const mainArea = document.querySelector('.mobile-main-content');
            if (mainArea) mainArea.addEventListener('scroll', checkNearBottom, { passive: true });
        }
    }

    function renderHomeTracks() {
        state.homeTracksDirty = false;
        if (mHomeObserver) {
            mHomeObserver.disconnect();
            mHomeObserver = null;
        }
        const songs = getFilteredSongs();
        state.currentHomeSongs = songs;
        if (dom.trackCountHome) dom.trackCountHome.textContent = `총 ${songs.length}곡`;
        updateFilterSummaryAndCount();
        dom.trackListHome.innerHTML = '';

        if (songs.length === 0) {
            mHomeRenderedCount = 0;
            dom.trackListHome.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted);">조건에 맞는 곡이 없습니다.</div>';
            return;
        }

        const initialEnd = Math.min(HOME_PAGE_SIZE, songs.length);
        const frag = document.createDocumentFragment();
        for (let i = 0; i < initialEnd; i++) {
            frag.appendChild(createTrackRowElement(songs[i], songs, i));
        }
        if (songs.length > initialEnd) {
            const sentinel = document.createElement('div');
            sentinel.className = 'm-tracks-sentinel';
            sentinel.id = 'm-home-tracks-sentinel';
            frag.appendChild(sentinel);
        }
        mHomeRenderedCount = initialEnd;
        dom.trackListHome.appendChild(frag);
        updateMobileHomeSentinelUI();
        setupMobileHomePaginationObserver();
        if (!homeInitialWarmupDone && songs.length > 0) {
            homeInitialWarmupDone = true;
            scheduleTopTracksWarmup(songs);
        }
    }

    async function renderOfflineTracks() {
        if (!isAndroidNativeApp()) return;
        if (!dom.trackListOffline) return;
        const records = await window.OfflineDB.getAllTracks();
        const allCatalog = window.getAllSongs ? window.getAllSongs() : [];
        const catalogMap = new Map(allCatalog.map(s => [s.id, s]));
        const allOfflineSongs = records.map(r => catalogMap.get(r.song.id) || r.song);
        state.allOfflineSongs = allOfflineSongs;

        // 홈과 동일한 통합 필터·정렬 기준을 오프라인 곡에 적용
        const filteredSongs = filterSongList(allOfflineSongs, true);
        state.currentOfflineSongs = filteredSongs;
        if (dom.offlineTrackCount) dom.offlineTrackCount.textContent = '';
        updateFilterSummaryAndCount();
        updateOfflineStorageGauge();
        dom.trackListOffline.innerHTML = '';

        if (allOfflineSongs.length === 0) {
            state.currentOfflineSongs = [];
            dom.trackListOffline.innerHTML = `
                <div style="text-align:center; padding:40px 20px; color:var(--text-muted);">
                    <div style="margin-bottom:8px; opacity:0.65;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></div>
                    <div style="font-weight:700; margin-bottom:4px; color:var(--text-primary);">오프라인 보관함이 비어있습니다</div>
                    <div style="font-size:0.8rem;">곡 우측의 ⋮ 메뉴나 플레이어 상단의 다운로드 버튼을 눌러 오프라인에서도 자유롭게 감상해보세요!</div>
                </div>
            `;
            return;
        }

        if (filteredSongs.length === 0) {
            dom.trackListOffline.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted);">선택된 필터 조건에 맞는 오프라인 곡이 없습니다.</div>';
            return;
        }

        state.currentOfflineSongs = filteredSongs;
        const frag = document.createDocumentFragment();
        filteredSongs.forEach((song, idx) => {
            frag.appendChild(createTrackRowElement(song, filteredSongs, idx));
        });
        dom.trackListOffline.appendChild(frag);
    }

    // ===================================================================
    // 4.1 재생목록 탭 (Playlists) & 상세 화면 렌더러
    // ===================================================================
    function syncPlaylistViewToggleIcon() {
        const isGallery = state.playlistViewMode === 'gallery';
        if (dom.playlistsGrid) {
            dom.playlistsGrid.classList.toggle('gallery-mode', isGallery);
        }
        if (dom.btnTogglePlaylistView) {
            if (isGallery) {
                // 현재 갤러리 모드일 때 -> 리스트 보기 아이콘 버튼 표시
                dom.btnTogglePlaylistView.title = '리스트 보기로 전환';
                dom.btnTogglePlaylistView.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
                        <circle cx="4" cy="6" r="1.5" fill="currentColor"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="4" cy="18" r="1.5" fill="currentColor"/>
                    </svg>
                `;
            } else {
                // 현재 리스트 모드일 때 -> 갤러리 보기 아이콘 버튼 표시
                dom.btnTogglePlaylistView.title = '갤러리 보기로 전환';
                dom.btnTogglePlaylistView.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                        <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                        <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                        <rect x="14" y="14" width="7" height="7" rx="1.5"/>
                    </svg>
                `;
            }
        }
    }

    function renderPlaylists() {
        state.playlistsDirty = false;
        if (!dom.playlistsGrid) return;
        syncPlaylistViewToggleIcon();

        const all = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(all.map(s => [s.id, s]));

        // 커스텀 플레이리스트 목록
        const playlists = StorageManager.getPlaylists().filter(p => p.id !== 'pl-favorites');
        if (dom.playlistsCustomCount) {
            dom.playlistsCustomCount.textContent = `${playlists.length}개`;
        }

        dom.playlistsGrid.innerHTML = '';
        if (playlists.length === 0) {
            dom.playlistsGrid.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:30px 10px; color:var(--text-muted); background:rgba(255,255,255,0.02); border-radius:12px; border:1px dashed var(--border-glass);">
                    <div style="margin-bottom:6px; opacity:0.65;"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1.5" fill="currentColor"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="4" cy="18" r="1.5" fill="currentColor"/></svg></div>
                    <div style="font-size:0.85rem; font-weight:700; color:var(--text-primary); margin-bottom:4px;">생성된 재생목록이 없습니다</div>
                    <div style="font-size:0.75rem;">상단의 '+ 새 목록' 버튼 또는 홈 화면에서 곡을 선택하여 나만의 재생목록을 만들어보세요!</div>
                </div>
            `;
            return;
        }

        const isGallery = state.playlistViewMode === 'gallery';

        playlists.forEach(pl => {
            const count = pl.songIds ? pl.songIds.length : 0;
            const icon = pl.isHistory ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
            const countText = pl.isHistory ? `${count}곡 기록` : `${count}곡 수록됨`;
            const thumbs = [];
            if (Array.isArray(pl.songIds)) {
                for (let i = 0; i < pl.songIds.length && thumbs.length < 4; i++) {
                    const s = songMap.get(pl.songIds[i]);
                    if (s && s.youtubeId) {
                        thumbs.push(`https://i.ytimg.com/vi/${encodeURIComponent(s.youtubeId)}/mqdefault.jpg`);
                    }
                }
            }

            if (isGallery) {
                const card = document.createElement('div');
                card.className = `playlist-gallery-card ${pl.isHistory ? 'playlist-card-history' : ''}`;
                let coverHtml = '';
                if (thumbs.length >= 4) {
                    coverHtml = `<div class="playlist-cover-collage">${thumbs.map(u => `<img src="${u}" alt="" loading="lazy">`).join('')}</div>`;
                } else if (thumbs.length >= 1) {
                    coverHtml = `<img src="${thumbs[0]}" alt="" loading="lazy">`;
                } else {
                    coverHtml = `<span class="playlist-gallery-empty-icon">${icon}</span>`;
                }

                card.innerHTML = `
                    <div class="playlist-gallery-cover">
                        ${coverHtml}
                        <button type="button" class="playlist-gallery-play-btn" title="전체 재생">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                        </button>
                    </div>
                    <div class="playlist-gallery-meta">
                        <div class="playlist-card-title">${escapeHtml(pl.name)}</div>
                        <div class="playlist-card-sub">${countText}</div>
                    </div>
                `;

                card.addEventListener('click', () => {
                    openPlaylistDetail(pl.id);
                });
                card.querySelector('.playlist-gallery-play-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    playPlaylistAll(pl.id);
                });

                dom.playlistsGrid.appendChild(card);
            } else {
                const card = document.createElement('div');
                card.className = `playlist-card ${pl.isHistory ? 'playlist-card-history' : ''}`;
                const listCountText = pl.isHistory ? `${count}곡 기록 (최근 100곡)` : `${count}곡 수록됨`;
                const iconBoxHtml = thumbs.length > 0
                    ? `<img src="${thumbs[0]}" alt="" loading="lazy" style="width:100%; height:100%; object-fit:cover;">`
                    : `${icon}`;

                card.innerHTML = `
                    <div class="playlist-card-left" style="flex:1;">
                        <div class="playlist-card-icon">${iconBoxHtml}</div>
                        <div class="playlist-card-meta">
                            <div class="playlist-card-title">${escapeHtml(pl.name)}</div>
                            <div class="playlist-card-sub">${listCountText}</div>
                        </div>
                    </div>
                    <button class="playlist-card-play-btn" title="전체 재생">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                    </button>
                `;

                card.querySelector('.playlist-card-left').addEventListener('click', () => {
                    openPlaylistDetail(pl.id);
                });

                card.querySelector('.playlist-card-play-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    playPlaylistAll(pl.id);
                });

                dom.playlistsGrid.appendChild(card);
            }
        });
    }

    // 재사용 가능한 순수 트랙 필터링 함수 (재생목록 내부 검색·필터링용)
    function filterTrackList(tracks, { query = '', member = 'all', type = 'all', mood = 'all' } = {}) {
        if (!Array.isArray(tracks) || tracks.length === 0) return [];
        const q = String(query || '').trim().toLowerCase();
        return tracks.filter(s => {
            if (!s) return false;
            if (member && member !== 'all') {
                const members = Array.isArray(s.members) ? s.members : [];
                const memberName = (typeof MEMBER_NAMES_MAP === 'object' && MEMBER_NAMES_MAP[member]) ? MEMBER_NAMES_MAP[member] : '';
                const matchedMember = members.includes(member)
                    || (memberName && s.artist && s.artist.includes(memberName));
                if (!matchedMember) return false;
            }
            if (type && type !== 'all' && s.type !== type) {
                return false;
            }
            if (mood && mood !== 'all' && typeof matchesSongMood === 'function' && !matchesSongMood(s, mood)) {
                return false;
            }
            if (q) {
                if (s._searchText) {
                    if (!s._searchText.includes(q)) return false;
                } else {
                    const hay = `${s.title || ''} ${s.artist || ''} ${s.originalArtist || ''}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
            }
            return true;
        });
    }

    function ensurePlaylistFilterState() {
        if (!state.playlistFilter) {
            state.playlistFilter = { open: false, query: '', member: 'all', type: 'all', mood: 'all' };
        }
        return state.playlistFilter;
    }

    function resetPlaylistFilterState() {
        state.playlistFilter = { open: false, query: '', member: 'all', type: 'all', mood: 'all' };
        const inp = document.getElementById('m-playlist-search-input');
        const clr = document.getElementById('m-playlist-search-clear');
        const panel = document.getElementById('m-playlist-filter-panel');
        const toggle = document.getElementById('btn-toggle-playlist-filter');
        const badge = document.getElementById('m-playlist-filter-badge');
        const actions = document.getElementById('m-playlist-filtered-actions');
        if (inp) inp.value = '';
        if (clr) clr.style.display = 'none';
        if (panel) panel.style.display = 'none';
        if (toggle) {
            toggle.classList.remove('active');
            toggle.setAttribute('aria-expanded', 'false');
        }
        if (badge) badge.style.display = 'none';
        if (actions) actions.style.display = 'none';
        document.querySelectorAll('#m-playlist-filter-types .playlist-filter-chip').forEach(b => {
            b.classList.toggle('active', b.dataset.type === 'all');
        });
        document.querySelectorAll('#m-playlist-filter-moods .playlist-filter-chip').forEach(b => {
            b.classList.toggle('active', b.dataset.mood === 'all');
        });
    }

    function renderPlaylistFilterMemberChips(allTracks) {
        const container = document.getElementById('m-playlist-filter-members');
        if (!container) return;
        const f = ensurePlaylistFilterState();
        const found = new Set();
        (allTracks || []).forEach(s => {
            if (Array.isArray(s.members)) {
                s.members.forEach(m => { if (m && m !== 'group') found.add(m); });
            }
        });
        const memberKeys = Array.from(found);
        const chips = [{ id: 'all', label: '전체' }];
        memberKeys.forEach(m => {
            const fullName = (typeof MEMBER_NAMES_MAP === 'object' && MEMBER_NAMES_MAP[m]) ? MEMBER_NAMES_MAP[m] : m;
            const shortLabel = fullName.includes(' ') ? fullName.split(' ').pop() : fullName;
            chips.push({ id: m, label: shortLabel });
        });
        container.innerHTML = chips.map(c =>
            `<button type="button" class="playlist-filter-chip${f.member === c.id ? ' active' : ''}" data-member="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
        ).join('');
    }

    let playlistFilterControlsBound = false;
    function bindPlaylistFilterControlsOnce() {
        if (playlistFilterControlsBound) return;
        playlistFilterControlsBound = true;

        const inp = document.getElementById('m-playlist-search-input');
        const clr = document.getElementById('m-playlist-search-clear');
        const toggle = document.getElementById('btn-toggle-playlist-filter');
        const panel = document.getElementById('m-playlist-filter-panel');
        const membersWrap = document.getElementById('m-playlist-filter-members');
        const typesWrap = document.getElementById('m-playlist-filter-types');
        const moodsWrap = document.getElementById('m-playlist-filter-moods');
        const btnPlayFiltered = document.getElementById('btn-playlist-play-filtered');
        const btnQueueFiltered = document.getElementById('btn-playlist-queue-filtered');
        const btnReset = document.getElementById('btn-playlist-reset-filter');

        const rerender = () => {
            if (state.activePlaylistDetailId) openPlaylistDetail(state.activePlaylistDetailId);
        };

        if (inp) {
            inp.addEventListener('input', () => {
                const f = ensurePlaylistFilterState();
                f.query = inp.value || '';
                if (clr) clr.style.display = f.query ? 'inline-block' : 'none';
                rerender();
            });
        }
        if (clr && inp) {
            clr.addEventListener('click', () => {
                const f = ensurePlaylistFilterState();
                f.query = '';
                inp.value = '';
                clr.style.display = 'none';
                rerender();
            });
        }
        if (toggle && panel) {
            toggle.addEventListener('click', () => {
                const f = ensurePlaylistFilterState();
                f.open = !f.open;
                panel.style.display = f.open ? 'flex' : 'none';
                toggle.classList.toggle('active', f.open);
                toggle.setAttribute('aria-expanded', f.open ? 'true' : 'false');
            });
        }
        if (membersWrap) {
            membersWrap.addEventListener('click', (e) => {
                const btn = e.target.closest('.playlist-filter-chip');
                if (!btn) return;
                const f = ensurePlaylistFilterState();
                f.member = btn.dataset.member || 'all';
                membersWrap.querySelectorAll('.playlist-filter-chip').forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
                rerender();
            });
        }
        if (typesWrap) {
            typesWrap.addEventListener('click', (e) => {
                const btn = e.target.closest('.playlist-filter-chip');
                if (!btn) return;
                const f = ensurePlaylistFilterState();
                f.type = btn.dataset.type || 'all';
                typesWrap.querySelectorAll('.playlist-filter-chip').forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
                rerender();
            });
        }
        if (moodsWrap) {
            moodsWrap.addEventListener('click', (e) => {
                const btn = e.target.closest('.playlist-filter-chip');
                if (!btn) return;
                const f = ensurePlaylistFilterState();
                f.mood = btn.dataset.mood || 'all';
                moodsWrap.querySelectorAll('.playlist-filter-chip').forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
                rerender();
            });
        }
        if (btnPlayFiltered) {
            btnPlayFiltered.addEventListener('click', () => {
                const list = state.currentPlaylistTracks || [];
                if (list.length === 0) {
                    showToast('재생할 필터 결과가 없습니다.');
                    return;
                }
                player.setQueue(list, 0, true);
                showToast(`필터 결과 ${list.length}곡 재생을 시작합니다.`);
            });
        }
        if (btnQueueFiltered) {
            btnQueueFiltered.addEventListener('click', () => {
                const list = state.currentPlaylistTracks || [];
                if (list.length === 0) {
                    showToast('추가할 필터 결과가 없습니다.');
                    return;
                }
                if (!player.queue || player.queue.length === 0) {
                    player.setQueue(list, 0, true);
                } else {
                    list.forEach(s => player.queue.push(s));
                    if (typeof player._saveState === 'function') {
                        try { player._saveState(); } catch (_) {}
                    }
                    player._lastSyncedQueueSig = (typeof player._computeQueueSig === 'function')
                        ? player._computeQueueSig(player.queue, player.queueIndex)
                        : null;
                    if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                        try { window.AndroidBridge.syncQueue(JSON.stringify(player.queue), player.queueIndex); } catch (_) {}
                    }
                    updateQueueBadge();
                    renderMobileQueue(false);
                }
                showToast(`필터 결과 ${list.length}곡을 대기열에 추가했습니다.`);
            });
        }
        if (btnReset) {
            btnReset.addEventListener('click', () => {
                resetPlaylistFilterState();
                rerender();
            });
        }
    }

    function openPlaylistDetail(playlistId) {
        bindPlaylistFilterControlsOnce();
        if (state.activePlaylistDetailId !== playlistId) {
            resetPlaylistFilterState();
        }
        state.activePlaylistDetailId = playlistId;
        const all = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(all.map(s => [s.id, s]));

        let playlistName = '';
        let songIds = [];
        let isFavList = false;
        let isHistory = false;

        if (playlistId === 'pl-favorites' || playlistId === 'card-playlist-favorites') {
            playlistName = '좋아요한 곡';
            songIds = StorageManager.getFavorites();
            isFavList = true;
        } else {
            const playlists = StorageManager.getPlaylists();
            const pl = playlists.find(p => p.id === playlistId);
            if (!pl) return;
            playlistName = pl.name;
            songIds = pl.songIds || [];
            isHistory = !!pl.isHistory;
        }

        if (dom.detailPlaylistTitle) dom.detailPlaylistTitle.textContent = playlistName;
        if (dom.detailPlaylistCount) {
            dom.detailPlaylistCount.textContent = isHistory ? `최근 감상 기록 총 ${songIds.length}곡 (최대 100곡)` : `${songIds.length}곡 수록됨`;
        }
        if (dom.detailPlaylistIcon) {
            dom.detailPlaylistIcon.innerHTML = isFavList ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' : (isHistory ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>');
        }

        if (dom.btnPlaylistDetailDelete) {
            dom.btnPlaylistDetailDelete.style.display = (isFavList || isHistory) ? 'none' : 'flex';
        }
        if (dom.btnPlaylistDetailClearHistory) {
            dom.btnPlaylistDetailClearHistory.style.display = isHistory ? 'flex' : 'none';
        }
        if (dom.btnPlaylistDetailAddTracks) {
            dom.btnPlaylistDetailAddTracks.style.display = (isFavList || isHistory) ? 'none' : 'flex';
        }

        const allTracks = songIds.map(id => songMap.get(id)).filter(Boolean);
        state.currentPlaylistAllTracks = allTracks;
        renderPlaylistFilterMemberChips(allTracks);
        const pf = ensurePlaylistFilterState();
        const activeChipCount = (pf.member !== 'all' ? 1 : 0) + (pf.type !== 'all' ? 1 : 0) + (pf.mood !== 'all' ? 1 : 0);
        const isFilterActive = activeChipCount > 0 || !!(pf.query && pf.query.trim());
        const tracks = filterTrackList(allTracks, pf);

        const pfBadge = document.getElementById('m-playlist-filter-badge');
        if (pfBadge) {
            pfBadge.style.display = activeChipCount > 0 ? 'inline-flex' : 'none';
            pfBadge.textContent = String(activeChipCount);
        }
        const pfActions = document.getElementById('m-playlist-filtered-actions');
        const pfCount = document.getElementById('m-playlist-filtered-count');
        if (pfActions) pfActions.style.display = (allTracks.length > 0 && isFilterActive) ? 'flex' : 'none';
        if (pfCount) pfCount.textContent = `${tracks.length} / ${allTracks.length}곡 일치`;

        dom.detailPlaylistTracks.innerHTML = '';

        if (allTracks.length === 0) {
            const emptyMsg = isHistory ? '최근 감상한 곡 기록이 없습니다.<br>곡을 재생하면 자동으로 이곳에 최대 100곡까지 기록됩니다.' : '재생목록이 비어있습니다.<br>상단 [+ 곡 추가] 또는 홈 화면에서 곡을 추가해보세요!';
            dom.detailPlaylistTracks.innerHTML = `
                <div style="text-align:center; padding:40px 20px; color:var(--text-muted);">
                    <div style="margin-bottom:8px; opacity:0.65;">${isFavList ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' : (isHistory ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>')}</div>
                    <div style="font-weight:700; color:var(--text-primary); margin-bottom:4px;">${isHistory ? '감상 기록이 없습니다' : '재생목록이 비어있습니다'}</div>
                    <div style="font-size:0.8rem; line-height:1.4;">${emptyMsg}</div>
                </div>
            `;
        } else if (tracks.length === 0) {
            state.currentPlaylistTracks = [];
            dom.detailPlaylistTracks.innerHTML = `
                <div style="text-align:center; padding:36px 20px; color:var(--text-muted); font-size:0.82rem;">
                    검색/필터 조건에 맞는 곡이 이 재생목록에 없습니다.
                </div>
            `;
        } else {
            state.currentPlaylistTracks = tracks;
            const frag = document.createDocumentFragment();
            tracks.forEach((song, idx) => {
                const row = createTrackRowElement(song, tracks, idx);
                const actionsDiv = row.querySelector('.m-track-actions');
                if (actionsDiv && !isHistory && !isFilterActive) {
                    const dragHandle = document.createElement('div');
                    dragHandle.className = 'm-queue-handle m-playlist-handle';
                    dragHandle.setAttribute('draggable', 'true');
                    dragHandle.title = '핸들을 눌러 드래그하여 순서 변경';
                    dragHandle.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
                    actionsDiv.appendChild(dragHandle);

                        // 마우스 드래그 (HTML5)
                        dragHandle.addEventListener('dragstart', (e) => {
                            row.classList.add('dragging');
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                        });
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
                            if (e.clientY < 90) window.scrollBy(0, -12);
                            else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 12);
                        });
                        row.addEventListener('dragleave', () => {
                            row.classList.remove('drag-over-top', 'drag-over-bottom');
                        });
                        row.addEventListener('drop', (e) => {
                            e.preventDefault();
                            row.classList.remove('drag-over-top', 'drag-over-bottom');
                            const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
                            const toIdx = idx;
                            if (!isNaN(fromIdx) && !isNaN(toIdx) && fromIdx !== toIdx) {
                                StorageManager.reorderPlaylistSongs(playlistId, fromIdx, toIdx);
                                openPlaylistDetail(playlistId);
                            }
                        });
                        dragHandle.addEventListener('dragend', () => {
                            dom.detailPlaylistTracks.querySelectorAll('.m-track-row').forEach(el => {
                                el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
                            });
                        });

                        // 모바일 터치 드래그앤드롭 & 엣지 연속 자동 스크롤
                        let currentTargetRow = null;
                        let autoScrollInterval = null;
                        let lastTouchX = 0;
                        let lastTouchY = 0;

                        function updateTargetFromPoint(x, y) {
                            const elem = document.elementFromPoint(x, y);
                            if (!elem) return;
                            const targetRow = elem.closest('.m-track-row');
                            dom.detailPlaylistTracks.querySelectorAll('.m-track-row').forEach(el => {
                                if (el !== targetRow) el.classList.remove('drag-over-top', 'drag-over-bottom');
                            });
                            if (targetRow && targetRow !== row) {
                                currentTargetRow = targetRow;
                                const rect = targetRow.getBoundingClientRect();
                                const midY = rect.top + rect.height / 2;
                                if (y < midY) {
                                    targetRow.classList.add('drag-over-top');
                                    targetRow.classList.remove('drag-over-bottom');
                                } else {
                                    targetRow.classList.add('drag-over-bottom');
                                    targetRow.classList.remove('drag-over-top');
                                }
                            } else {
                                currentTargetRow = null;
                            }
                        }

                        function startAutoScroll() {
                            if (autoScrollInterval) return;
                            autoScrollInterval = setInterval(() => {
                                const edgeThreshold = 100;
                                let scrollDelta = 0;
                                if (lastTouchY < edgeThreshold) {
                                    const ratio = 1 - Math.max(0, lastTouchY) / edgeThreshold;
                                    scrollDelta = -Math.round(ratio * 16 + 6);
                                } else if (lastTouchY > window.innerHeight - edgeThreshold) {
                                    const ratio = 1 - Math.max(0, window.innerHeight - lastTouchY) / edgeThreshold;
                                    scrollDelta = Math.round(ratio * 16 + 6);
                                }

                                if (scrollDelta !== 0) {
                                    window.scrollBy(0, scrollDelta);
                                    if (document.scrollingElement) {
                                        document.scrollingElement.scrollTop += scrollDelta;
                                    }
                                    if (lastTouchX && lastTouchY) {
                                        updateTargetFromPoint(lastTouchX, lastTouchY);
                                    }
                                }
                            }, 16);
                        }

                        function stopAutoScroll() {
                            if (autoScrollInterval) {
                                clearInterval(autoScrollInterval);
                                autoScrollInterval = null;
                            }
                        }

                        dragHandle.addEventListener('touchstart', (e) => {
                            e.stopPropagation();
                            row.classList.add('dragging');
                            const touch = e.touches[0];
                            lastTouchX = touch.clientX;
                            lastTouchY = touch.clientY;
                            startAutoScroll();
                        }, { passive: false });

                        dragHandle.addEventListener('touchmove', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const touch = e.touches[0];
                            lastTouchX = touch.clientX;
                            lastTouchY = touch.clientY;
                            updateTargetFromPoint(lastTouchX, lastTouchY);
                        }, { passive: false });

                        const finishDrag = (e) => {
                            if (e) e.stopPropagation();
                            stopAutoScroll();
                            row.classList.remove('dragging');
                            if (currentTargetRow) {
                                const fromIndex = idx;
                                const toIndex = parseInt(currentTargetRow.dataset.index, 10);
                                currentTargetRow.classList.remove('drag-over-top', 'drag-over-bottom');
                                if (!isNaN(toIndex) && fromIndex !== toIndex) {
                                    StorageManager.reorderPlaylistSongs(playlistId, fromIndex, toIndex);
                                    openPlaylistDetail(playlistId);
                                }
                            }
                            dom.detailPlaylistTracks.querySelectorAll('.m-track-row').forEach(el => {
                                el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
                            });
                            currentTargetRow = null;
                        };

                        dragHandle.addEventListener('touchend', finishDrag);
                        dragHandle.addEventListener('touchcancel', finishDrag);
                }
                frag.appendChild(row);
            });
            dom.detailPlaylistTracks.appendChild(frag);
        }

        if (dom.playlistsListContainer) dom.playlistsListContainer.style.display = 'none';
        if (dom.playlistDetailContainer) dom.playlistDetailContainer.style.display = 'block';
        syncNativeUiLayer();
        if (tracks.length > 0) {
            scheduleTopTracksWarmup(tracks);
        }
    }
    window.openPlaylistDetail = openPlaylistDetail;

    function closePlaylistDetail() {
        togglePlaylistSelectMode(false);
        resetPlaylistFilterState();
        state.activePlaylistDetailId = null;
        if (dom.playlistsListContainer) dom.playlistsListContainer.style.display = 'block';
        if (dom.playlistDetailContainer) dom.playlistDetailContainer.style.display = 'none';
        renderPlaylists();
        syncNativeUiLayer();
    }

    function playPlaylistAll(playlistId) {
        const all = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(all.map(s => [s.id, s]));

        let songIds = [];
        if (playlistId === 'pl-favorites' || playlistId === 'card-playlist-favorites') {
            songIds = StorageManager.getFavorites();
        } else {
            const playlists = StorageManager.getPlaylists();
            const pl = playlists.find(p => p.id === playlistId);
            if (pl) songIds = pl.songIds || [];
        }

        const tracks = songIds.map(id => songMap.get(id)).filter(Boolean);
        if (tracks.length === 0) {
            showToast('재생할 곡이 없습니다.');
            return;
        }

        player.setQueue(tracks, 0, true);
        showToast(`${tracks.length}곡 전체 재생을 시작합니다.`);
    }

    function deletePlaylistConfirm(playlistId) {
        if (playlistId === 'pl-history') {
            showToast('최근 감상 기록은 삭제할 수 없습니다.');
            return;
        }
        const playlists = StorageManager.getPlaylists();
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl) return;

        showAppConfirmModal({
            title: '재생목록 삭제',
            message: `'${pl.name}' 재생목록을 완전히 삭제하시겠습니까?`,
            confirmText: '삭제',
            isDestructive: true,
            onConfirm: () => {
                StorageManager.deletePlaylist(playlistId);
                showToast(`'${pl.name}' 재생목록이 삭제되었습니다.`);
                closePlaylistDetail();
            }
        });
    }

    // ===================================================================
    // 4.1.1 모바일 재생목록 곡 추가 탐색 모달
    // ===================================================================
    let mPlAddTargetId = null;
    let mPlAddSelectedSongIds = new Set();
    let mPlAddTypeFilter = 'all';
    let mPlAddMemberFilter = 'all';
    let mPlAddSearchQuery = '';

    function openMobilePlaylistAddTracksModal(playlistId) {
        const playlists = StorageManager.getPlaylists(false);
        const targetPl = playlists.find(p => p.id === playlistId);
        if (!targetPl) return;

        mPlAddTargetId = playlistId;
        mPlAddSelectedSongIds.clear();
        mPlAddTypeFilter = 'all';
        mPlAddMemberFilter = 'all';
        mPlAddSearchQuery = '';

        const modal = document.getElementById('m-modal-playlist-add-tracks');
        if (!modal) return;

        const titleEl = document.getElementById('m-pl-add-title');
        const subEl = document.getElementById('m-pl-add-subtitle');
        if (titleEl) titleEl.textContent = `'${targetPl.name}'에 곡 추가`;
        if (subEl) subEl.textContent = `현재 ${(targetPl.songIds || []).length}곡 수록됨 · 추가할 곡을 선택하세요`;

        const searchInput = document.getElementById('m-pl-add-search-input');
        const searchClear = document.getElementById('m-pl-add-search-clear');
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.style.display = 'none';

        document.querySelectorAll('#m-pl-add-type-filters button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === 'all');
        });
        document.querySelectorAll('#m-pl-add-member-filters button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.member === 'all');
        });

        renderMobilePlaylistAddTracksList();
        updateMobilePlaylistAddModalActions();
        modal.classList.add('open');
    }

    function closeMobilePlaylistAddTracksModal() {
        const modal = document.getElementById('m-modal-playlist-add-tracks');
        if (modal) modal.classList.remove('open');
        mPlAddTargetId = null;
        mPlAddSelectedSongIds.clear();
    }

    function getMobileFilteredSongsForAddModal() {
        const allSongs = window.getAllSongs ? window.getAllSongs() : [];
        const q = (mPlAddSearchQuery || '').trim().toLowerCase();

        return allSongs.filter(song => {
            // 유형 필터
            if (mPlAddTypeFilter !== 'all' && song.type !== mPlAddTypeFilter) {
                return false;
            }

            // 멤버/기수 필터
            if (mPlAddMemberFilter !== 'all') {
                const members = song.members || [];
                if (mPlAddMemberFilter === 'gen-g1') {
                    if (!['kanna', 'yuni', 'huya'].some(m => members.includes(m))) return false;
                } else if (mPlAddMemberFilter === 'gen-g2') {
                    if (!['hina', 'mashiro', 'lize', 'tabi'].some(m => members.includes(m))) return false;
                } else if (mPlAddMemberFilter === 'gen-g3') {
                    if (!['shibuki', 'rin', 'nana', 'riko'].some(m => members.includes(m))) return false;
                } else if (mPlAddMemberFilter === 'gen-g4') {
                    if (!['toa', 'rang', 'hiyori', 'mary'].some(m => members.includes(m))) return false;
                } else {
                    if (!members.includes(mPlAddMemberFilter)) return false;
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

    const M_PL_ADD_PAGE_SIZE = 50;
    let mPlAddFilteredCache = [];
    let mPlAddRenderedCount = 0;
    let mPlAddAlreadySet = new Set();
    let mPlAddObserver = null;
    let mPlAddDelegationBound = false;

    function buildMobilePlAddItemHtml(song, alreadySongIds) {
        const isAlready = alreadySongIds.has(song.id);
        const isChecked = mPlAddSelectedSongIds.has(song.id);
        const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;

        return `
            <div class="m-pl-add-track-item ${isChecked ? 'selected' : ''} ${isAlready ? 'already-added' : ''}" data-song-id="${song.id}">
                <input type="checkbox" class="m-pl-add-cb" ${isAlready ? 'disabled checked' : (isChecked ? 'checked' : '')} style="cursor: pointer; pointer-events: none;">
                <img class="m-pl-add-thumb" src="${thumbUrl}" alt="" loading="lazy">
                <div class="m-pl-add-meta">
                    <div class="m-pl-add-title">${escapeHtml(song.title)}</div>
                    <div class="m-pl-add-artist">${escapeHtml(song.artist)}</div>
                </div>
                ${isAlready ? '<span class="m-badge-already-in-pl">✓수록됨</span>' : ''}
            </div>
        `;
    }

    function appendNextMobilePlAddPage() {
        const listEl = document.getElementById('m-pl-add-tracks-list');
        if (!listEl || mPlAddRenderedCount >= mPlAddFilteredCache.length) return;
        const nextEnd = Math.min(mPlAddRenderedCount + M_PL_ADD_PAGE_SIZE, mPlAddFilteredCache.length);
        let chunk = '';
        for (let i = mPlAddRenderedCount; i < nextEnd; i++) {
            chunk += buildMobilePlAddItemHtml(mPlAddFilteredCache[i], mPlAddAlreadySet);
        }
        const sentinel = document.getElementById('m-pl-add-tracks-sentinel');
        if (sentinel) sentinel.insertAdjacentHTML('beforebegin', chunk);
        else listEl.insertAdjacentHTML('beforeend', chunk);
        mPlAddRenderedCount = nextEnd;

        if (sentinel) {
            if (mPlAddRenderedCount >= mPlAddFilteredCache.length) {
                sentinel.remove();
            } else {
                sentinel.textContent = `${mPlAddRenderedCount} / ${mPlAddFilteredCache.length}곡 표시 중 · 스크롤 시 더 불러옴`;
            }
        }
    }

    function renderMobilePlaylistAddTracksList() {
        const listEl = document.getElementById('m-pl-add-tracks-list');
        if (!listEl || !mPlAddTargetId) return;

        if (mPlAddObserver) {
            mPlAddObserver.disconnect();
            mPlAddObserver = null;
        }

        const playlists = StorageManager.getPlaylists(false);
        const targetPl = playlists.find(p => p.id === mPlAddTargetId);
        mPlAddAlreadySet = new Set(targetPl ? (targetPl.songIds || []) : []);

        mPlAddFilteredCache = getMobileFilteredSongsForAddModal();

        const filteredCountEl = document.getElementById('m-pl-add-filtered-count');
        if (filteredCountEl) filteredCountEl.textContent = `(${mPlAddFilteredCache.length}곡)`;

        if (mPlAddFilteredCache.length === 0) {
            mPlAddRenderedCount = 0;
            listEl.innerHTML = `
                <div style="padding: 30px; text-align: center; color: var(--text-muted); font-size: 0.82rem;">
                    일치하는 곡이 없습니다.
                </div>
            `;
            return;
        }

        const initialEnd = Math.min(M_PL_ADD_PAGE_SIZE, mPlAddFilteredCache.length);
        let html = '';
        for (let i = 0; i < initialEnd; i++) {
            html += buildMobilePlAddItemHtml(mPlAddFilteredCache[i], mPlAddAlreadySet);
        }
        if (mPlAddFilteredCache.length > initialEnd) {
            html += `<div class="m-tracks-sentinel" id="m-pl-add-tracks-sentinel">${initialEnd} / ${mPlAddFilteredCache.length}곡 표시 중 · 스크롤 시 더 불러옴</div>`;
        }
        mPlAddRenderedCount = initialEnd;
        listEl.innerHTML = html;

        if (!mPlAddDelegationBound) {
            mPlAddDelegationBound = true;
            listEl.addEventListener('click', (e) => {
                const row = e.target.closest('.m-pl-add-track-item');
                if (!row) return;
                const songId = row.dataset.songId;
                if (mPlAddAlreadySet.has(songId)) return;

                const cb = row.querySelector('.m-pl-add-cb');
                if (mPlAddSelectedSongIds.has(songId)) {
                    mPlAddSelectedSongIds.delete(songId);
                    row.classList.remove('selected');
                    if (cb) cb.checked = false;
                } else {
                    mPlAddSelectedSongIds.add(songId);
                    row.classList.add('selected');
                    if (cb) cb.checked = true;
                }
                updateMobilePlaylistAddModalActions();
            });
        }

        const sentinel = document.getElementById('m-pl-add-tracks-sentinel');
        if (sentinel && 'IntersectionObserver' in window) {
            mPlAddObserver = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    appendNextMobilePlAddPage();
                }
            }, { root: listEl, rootMargin: '200px 0px' });
            mPlAddObserver.observe(sentinel);
        }
    }

    function updateMobilePlaylistAddModalActions() {
        const badge = document.getElementById('m-pl-add-selected-badge');
        const confirmBtn = document.getElementById('m-btn-confirm-pl-add');
        const confirmText = document.getElementById('m-btn-confirm-pl-add-text');

        const count = mPlAddSelectedSongIds.size;
        if (badge) badge.textContent = `${count}곡`;
        if (confirmBtn) {
            confirmBtn.disabled = count === 0;
            confirmBtn.style.opacity = count > 0 ? '1' : '0.5';
            confirmBtn.style.pointerEvents = count > 0 ? 'auto' : 'none';
        }
        if (confirmText) {
            confirmText.textContent = count > 0 ? `선택한 ${count}곡 추가` : '선택한 곡 추가';
        }
    }

    // ===================================================================
    // 4.2 재생목록 추가 모달 & 새 재생목록 생성
    // ===================================================================
    let pendingAddToPlaylistSongIds = [];
    let pendingCreatePlaylistSongIds = [];

    function openAddToPlaylistModal(songIds) {
        if (!Array.isArray(songIds) || songIds.length === 0) return;
        pendingAddToPlaylistSongIds = songIds;

        const countText = songIds.length === 1 ? '선택한 1곡' : `선택한 ${songIds.length}곡`;
        const targetText = document.getElementById('m-select-playlist-target-text');
        if (targetText) targetText.textContent = `${countText}을(를) 추가할 재생목록을 선택해주세요.`;

        const listWrap = dom.modalPlaylistList;
        listWrap.innerHTML = '';

        // 커스텀 플레이리스트 목록 (최근 감상 기록 제외)
        const playlists = StorageManager.getPlaylists(false).filter(p => p.id !== 'pl-favorites');
        if (playlists.length === 0) {
            listWrap.innerHTML = '<div style="text-align:center; padding:16px; color:var(--text-muted); font-size:0.85rem;">생성된 재생목록이 없습니다.<br>아래에서 새 재생목록을 만들어 추가해보세요!</div>';
        }
        playlists.forEach(pl => {
            const item = document.createElement('div');
            item.className = 'modal-playlist-item';
            item.innerHTML = `
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="display:inline-flex; align-items:center; opacity:0.75;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></span>
                    <span class="modal-playlist-item-name">${escapeHtml(pl.name)}</span>
                </div>
                <span class="modal-playlist-item-count">${pl.songIds ? pl.songIds.length : 0}곡</span>
            `;
            item.addEventListener('click', () => {
                const added = StorageManager.addSongsToPlaylist(pl.id, pendingAddToPlaylistSongIds);
                showToast(`'${pl.name}' 재생목록에 ${added}곡이 추가되었습니다.`);
                closeAddToPlaylistModal();
                renderPlaylists();
                if (state.isMultiSelectHome) toggleHomeMultiSelect(false);
            });
            listWrap.appendChild(item);
        });

        if (dom.inputNewPlaylistQuick) dom.inputNewPlaylistQuick.value = '';
        dom.modalSelectPlaylist.classList.add('open');
    }

    function closeAddToPlaylistModal() {
        if (dom.modalSelectPlaylist) dom.modalSelectPlaylist.classList.remove('open');
        pendingAddToPlaylistSongIds = [];
    }
    window.openAddToPlaylistModal = openAddToPlaylistModal;

    function openCreatePlaylistModal(initialSongIds = []) {
        pendingCreatePlaylistSongIds = Array.isArray(initialSongIds) ? initialSongIds : [];
        if (dom.inputCreatePlaylistName) dom.inputCreatePlaylistName.value = '';
        if (dom.modalCreatePlaylist) dom.modalCreatePlaylist.classList.add('open');
    }

    function closeCreatePlaylistModal() {
        if (dom.modalCreatePlaylist) dom.modalCreatePlaylist.classList.remove('open');
        pendingCreatePlaylistSongIds = [];
    }

    // ===================================================================
    // 4.3 홈 화면 복수 선택 (Multi-Select) 모드
    // ===================================================================
    function toggleHomeMultiSelect(forceState) {
        state.isMultiSelectHome = (typeof forceState === 'boolean') ? forceState : !state.isMultiSelectHome;
        document.body.classList.toggle('multiselect-active', state.isMultiSelectHome);
        if (dom.multiselectBar) {
            dom.multiselectBar.style.display = state.isMultiSelectHome ? 'flex' : 'none';
            if (state.isMultiSelectHome) {
                const isMiniActive = dom.miniPlayer && dom.miniPlayer.style.display !== 'none' && !dom.miniPlayer.classList.contains('hidden');
                dom.multiselectBar.style.bottom = isMiniActive
                    ? 'calc(var(--tab-height) + var(--safe-bottom) + var(--mini-player-height) + 16px)'
                    : 'calc(var(--tab-height) + var(--safe-bottom) + 12px)';
            }
        }
        if (!state.isMultiSelectHome) {
            state.selectedSongIds.clear();
        }
        if (dom.btnToggleMultiselectHome) {
            dom.btnToggleMultiselectHome.classList.toggle('active', state.isMultiSelectHome);
            const labelSpan = dom.btnToggleMultiselectHome.querySelector('span');
            if (labelSpan) {
                labelSpan.textContent = state.isMultiSelectHome ? '취소' : '선택';
            }
        }
        updateHomeMultiSelectUI();
    }

    function toggleSongSelection(songId) {
        if (state.selectedSongIds.has(songId)) {
            state.selectedSongIds.delete(songId);
        } else {
            state.selectedSongIds.add(songId);
        }
        updateHomeMultiSelectUI();
    }

    function updateHomeMultiSelectUI() {
        if (dom.multiselectCount) {
            dom.multiselectCount.textContent = `${state.selectedSongIds.size}곡 선택됨`;
        }

        const checkboxes = dom.trackListHome?.querySelectorAll('.m-custom-checkbox') || [];
        checkboxes.forEach(chk => {
            const id = chk.dataset.id;
            chk.classList.toggle('checked', state.selectedSongIds.has(id));
        });
    }

    function playSelectedHomeSongs() {
        if (state.selectedSongIds.size === 0) {
            showToast('재생할 곡을 선택해주세요.');
            return;
        }

        const all = window.getAllSongs ? window.getAllSongs() : [];
        const songMap = new Map(all.map(s => [s.id, s]));
        const selectedSongs = Array.from(state.selectedSongIds).map(id => songMap.get(id)).filter(Boolean);

        if (selectedSongs.length === 0) {
            showToast('선택된 곡을 찾을 수 없습니다.');
            return;
        }

        player.setQueue(selectedSongs, 0, true);
        showToast(`선택한 ${selectedSongs.length}곡 재생을 시작합니다.`);
        toggleHomeMultiSelect(false);
    }

    // ===================================================================
    // 4.4 오프라인 선택 삭제 모드
    // ===================================================================
    function toggleOfflineSelectMode(forceState) {
        state.isOfflineSelectMode = (typeof forceState === 'boolean') ? forceState : !state.isOfflineSelectMode;
        document.body.classList.toggle('offline-select-active', state.isOfflineSelectMode);
        if (dom.offlineDeleteBar) {
            dom.offlineDeleteBar.style.display = state.isOfflineSelectMode ? 'flex' : 'none';
        }
        if (!state.isOfflineSelectMode) {
            state.offlineSelectedSongIds.clear();
        }
        if (dom.btnOfflineSelectMode) {
            dom.btnOfflineSelectMode.classList.toggle('active', state.isOfflineSelectMode);
            const labelSpan = dom.btnOfflineSelectMode.querySelector('span');
            if (labelSpan) {
                labelSpan.textContent = state.isOfflineSelectMode ? '취소' : '선택';
            }
        }
        updateOfflineSelectUI();
    }

    function toggleOfflineSongSelection(songId) {
        if (state.offlineSelectedSongIds.has(songId)) {
            state.offlineSelectedSongIds.delete(songId);
        } else {
            state.offlineSelectedSongIds.add(songId);
        }
        updateOfflineSelectUI();
    }

    function updateOfflineSelectUI() {
        if (dom.offlineDeleteCount) {
            dom.offlineDeleteCount.textContent = `${state.offlineSelectedSongIds.size}곡 선택됨`;
        }

        const checkboxes = dom.trackListOffline?.querySelectorAll('.m-custom-checkbox') || [];
        checkboxes.forEach(chk => {
            const id = chk.dataset.id;
            chk.classList.toggle('checked', state.offlineSelectedSongIds.has(id));
        });
    }

    async function deleteSelectedOfflineTracks() {
        if (!isAndroidNativeApp()) return;
        if (state.offlineSelectedSongIds.size === 0) {
            showToast('삭제할 곡을 선택해주세요.');
            return;
        }

        const count = state.offlineSelectedSongIds.size;
        showAppConfirmModal({
            title: '오프라인 저장소 삭제',
            message: `선택한 ${count}곡을 오프라인 저장소에서 완전히 삭제하시겠습니까?`,
            confirmText: '삭제',
            isDestructive: true,
            onConfirm: async () => {
                const idsToDelete = Array.from(state.offlineSelectedSongIds);
                await window.OfflineDB.deleteTracks(idsToDelete);
                showToast(`선택한 ${count}곡이 오프라인에서 완전히 삭제되었습니다.`);
                toggleOfflineSelectMode(false);
                await refreshOfflineCacheState();
                renderOfflineTracks();
                renderHomeTracks();
            }
        });
    }

    function togglePlaylistSelectMode(forceState) {
        state.isPlaylistSelectMode = (forceState !== undefined) ? forceState : !state.isPlaylistSelectMode;
        if (!state.isPlaylistSelectMode) {
            state.playlistSelectedSongIds.clear();
        }
        document.body.classList.toggle('playlist-select-active', state.isPlaylistSelectMode);
        if (dom.playlistSelectBar) {
            dom.playlistSelectBar.style.display = state.isPlaylistSelectMode ? 'flex' : 'none';
        }
        if (dom.btnPlaylistDetailDownload) {
            dom.btnPlaylistDetailDownload.classList.toggle('active', state.isPlaylistSelectMode);
            const lbl = dom.btnPlaylistDetailDownload.querySelector('span');
            if (lbl) lbl.textContent = state.isPlaylistSelectMode ? '취소' : '선택';
        }
        updatePlaylistSelectUI();
        if (state.activePlaylistDetailId) {
            openPlaylistDetail(state.activePlaylistDetailId);
        }
    }

    function togglePlaylistSongSelection(songId) {
        if (state.playlistSelectedSongIds.has(songId)) {
            state.playlistSelectedSongIds.delete(songId);
        } else {
            state.playlistSelectedSongIds.add(songId);
        }
        updatePlaylistSelectUI();
    }

    function updatePlaylistSelectUI() {
        if (dom.playlistSelectCount) {
            dom.playlistSelectCount.textContent = `${state.playlistSelectedSongIds.size}곡 선택됨`;
        }
        const tracks = state.currentPlaylistTracks || [];
        if (dom.btnPlaylistSelectAll) {
            const allSelected = tracks.length > 0 && tracks.every(s => state.playlistSelectedSongIds.has(s.id));
            dom.btnPlaylistSelectAll.textContent = allSelected ? '선택 해제' : '전체 선택';
        }
        const checkboxes = dom.detailPlaylistTracks?.querySelectorAll('.m-custom-checkbox') || [];
        checkboxes.forEach(chk => {
            const id = chk.dataset.id;
            chk.classList.toggle('checked', state.playlistSelectedSongIds.has(id));
        });
    }

    // ===================================================================
    // 5. 대기열(재생목록) 슬라이드 시트 & 드래그 재배치
    // ===================================================================
    function updateQueueActiveItem() {
        if (!dom.queueList) return;
        const curIdx = player.queueIndex;
        const items = dom.queueList.querySelectorAll('.m-queue-item');
        items.forEach((item, idx) => {
            const isCur = idx === curIdx;
            if (item.classList.contains('active') !== isCur) {
                item.classList.toggle('active', isCur);
                const titleRow = item.querySelector('.m-queue-title-row');
                const tag = item.querySelector('.m-queue-tag');
                if (isCur && !tag && titleRow) {
                    titleRow.insertAdjacentHTML('beforeend', '<span class="m-queue-tag">재생 중</span>');
                } else if (!isCur && tag) {
                    tag.remove();
                }
            }
        });
        updateQueueBadge();
    }

    function scrollQueueToActiveTrack(smooth = false) {
        if (!dom.queueList) return;
        const activeItem = dom.queueList.querySelector('.m-queue-item.active');
        if (!activeItem) return;

        const listHeight = dom.queueList.clientHeight || 450;
        const itemHeight = activeItem.offsetHeight || 54;
        let targetTop = 0;

        if (activeItem.offsetParent === dom.queueList) {
            targetTop = activeItem.offsetTop - (listHeight / 2) + (itemHeight / 2);
        } else {
            const itemRect = activeItem.getBoundingClientRect();
            const listRect = dom.queueList.getBoundingClientRect();
            targetTop = (itemRect.top - listRect.top) + dom.queueList.scrollTop - (listHeight / 2) + (itemHeight / 2);
        }

        const maxScroll = Math.max(0, dom.queueList.scrollHeight - listHeight);
        const finalTop = Math.max(0, Math.min(targetTop, maxScroll));

        if (smooth) {
            try {
                dom.queueList.scrollTo({ top: Math.round(finalTop), behavior: 'smooth' });
            } catch (e) {
                dom.queueList.scrollTop = Math.round(finalTop);
            }
        } else {
            dom.queueList.scrollTop = Math.round(finalTop);
        }
    }

    let mobileQueueDirty = false;

    function openQueueSheet() {
        const expectedLen = (player && player.queue) ? player.queue.length : 0;
        const renderedCount = dom.queueList ? dom.queueList.querySelectorAll('.m-queue-item').length : 0;
        dom.queueSheet.classList.add('open');
        // 닫힌 상태에서 대기열이 변경됐었거나 미렌더링 시에만 즉시 DOM 재구축
        if (mobileQueueDirty || !dom.queueList || expectedLen === 0 || renderedCount !== expectedLen) {
            renderMobileQueue(false);
        } else {
            updateQueueActiveItem();
        }
        requestAnimationFrame(() => {
            scrollQueueToActiveTrack(false);
        });
    }

    function toggleQueueSelectMode(forceState) {
        const nextState = (forceState !== undefined) ? forceState : !state.isQueueSelectMode;
        if (nextState === state.isQueueSelectMode) return;
        state.isQueueSelectMode = nextState;
        if (!state.isQueueSelectMode) {
            state.queueSelectedIndices.clear();
        }
        if (dom.queueSelectBar) {
            dom.queueSelectBar.style.display = state.isQueueSelectMode ? 'flex' : 'none';
        }
        if (dom.btnDownloadQueue) {
            dom.btnDownloadQueue.classList.toggle('active', state.isQueueSelectMode);
        }
        updateQueueSelectUI();
        renderMobileQueue(false);
    }

    function toggleQueueItemSelection(idx) {
        if (state.queueSelectedIndices.has(idx)) {
            state.queueSelectedIndices.delete(idx);
        } else {
            state.queueSelectedIndices.add(idx);
        }
        updateQueueSelectUI();
    }

    function updateQueueSelectUI() {
        if (dom.queueSelectCount) {
            dom.queueSelectCount.textContent = `${state.queueSelectedIndices.size}곡 선택됨`;
        }
        const queue = player.queue || [];
        if (dom.btnQueueSelectAll) {
            const allSelected = queue.length > 0 && state.queueSelectedIndices.size === queue.length;
            dom.btnQueueSelectAll.textContent = allSelected ? '선택 해제' : '전체 선택';
        }
        if (dom.queueList) {
            dom.queueList.querySelectorAll('.m-queue-item').forEach(el => {
                const idx = parseInt(el.dataset.index, 10);
                const chk = el.querySelector('.m-custom-checkbox');
                if (chk) {
                    chk.classList.toggle('checked', state.queueSelectedIndices.has(idx));
                }
            });
        }
    }

    function closeQueueSheet() {
        if (state.isQueueSelectMode) {
            toggleQueueSelectMode(false);
        }
        dom.queueSheet.classList.remove('open');
        syncNativeUiLayer();
    }

    function toggleQueueSheet() {
        if (dom.queueSheet.classList.contains('open')) {
            closeQueueSheet();
        } else {
            openQueueSheet();
        }
    }

    function renderMobileQueue(scrollToActive) {
        const queue = player.queue || [];
        updateQueueBadge();
        const isQueueOpen = (dom.queueSheet && dom.queueSheet.classList.contains('open')) || window.innerWidth >= 768;
        if (!isQueueOpen) {
            mobileQueueDirty = true;
            return;
        }
        mobileQueueDirty = false;
        updateQueueSelectUI();
        dom.queueList.innerHTML = '';

        if (queue.length === 0) {
            dom.queueList.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted);">대기열이 비어있습니다.</div>';
            return;
        }

        const frag = document.createDocumentFragment();
        queue.forEach((song, idx) => {
            const isCurrent = idx === player.queueIndex;
            const thumbUrl = `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg`;
            const isSelected = state.queueSelectedIndices.has(idx);

            const item = document.createElement('div');
            item.className = `m-queue-item ${isCurrent ? 'active' : ''} ${state.isQueueSelectMode ? 'select-mode' : ''}`;
            item.dataset.index = idx;
            item.setAttribute('draggable', 'false'); // 본체는 드래그되지 않음 (실수 방지)

            const leftPrefix = state.isQueueSelectMode
                ? `<span class="m-custom-checkbox ${isSelected ? 'checked' : ''}" data-index="${idx}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>`
                : `<span class="m-queue-index">${idx + 1}</span>`;

            const actionsHtml = state.isQueueSelectMode
                ? ''
                : `
                <div class="m-queue-actions">
                    <button class="m-queue-del" title="대기열에서 제거">✕</button>
                    <div class="m-queue-handle" title="핸들을 눌러 드래그하여 순서 변경">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
                        </svg>
                    </div>
                </div>`;

            item.innerHTML = `
                <div class="m-queue-left">
                    ${leftPrefix}
                    <img class="m-queue-thumb" src="${thumbUrl}" alt="" width="38" height="38" loading="lazy">
                    <div class="m-queue-meta">
                        <div class="m-queue-title-row">
                            <span class="m-queue-title">${song.title}</span>
                            ${isCurrent ? '<span class="m-queue-tag">재생 중</span>' : ''}
                        </div>
                        <span class="m-queue-artist">${song.artist}</span>
                    </div>
                </div>
                ${actionsHtml}
            `;

            if (state.isQueueSelectMode) {
                item.addEventListener('click', () => {
                    if (Date.now() - lastGlobalScrollTime < 150) return;
                    toggleQueueItemSelection(idx);
                });
            } else {
                // 탭하여 즉시 해당 곡 재생 (스크롤 직후 오인 클릭 방지)
                item.querySelector('.m-queue-left').addEventListener('click', () => {
                    if (Date.now() - lastGlobalScrollTime < 150) return;
                    player.playQueueIndex(idx);
                });

                // 개별 삭제 버튼
                const delBtn = item.querySelector('.m-queue-del');
                if (delBtn) {
                    delBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        player.removeFromQueue(idx);
                    });
                }

                // 오직 핸들(☰)만을 통한 드래그 순서 재배치 (HTML5 Mouse Drag)
                const handle = item.querySelector('.m-queue-handle');
                if (handle) {
                    handle.setAttribute('draggable', 'true');

            handle.addEventListener('dragstart', (e) => {
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
            });

            item.addEventListener('dragover', (e) => {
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
                if (dom.queueList) {
                    const listRect = dom.queueList.getBoundingClientRect();
                    const edgeThreshold = 50;
                    if (e.clientY < listRect.top + edgeThreshold) {
                        dom.queueList.scrollTop -= 10;
                    } else if (e.clientY > listRect.bottom - edgeThreshold) {
                        dom.queueList.scrollTop += 10;
                    }
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over-top', 'drag-over-bottom');
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                item.classList.remove('drag-over-top', 'drag-over-bottom');
                const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
                const toIdx = parseInt(item.dataset.index, 10);
                if (!isNaN(fromIdx) && !isNaN(toIdx) && fromIdx !== toIdx) {
                    player.moveQueueItem(fromIdx, toIdx);
                }
            });

            handle.addEventListener('dragend', () => {
                dom.queueList.querySelectorAll('.m-queue-item').forEach(el => {
                    el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
                });
            });

            // 모바일 터치 전용 드래그앤드롭 (핸들 영역 터치 시에만 동작하여 오작동 방지)
            let currentTargetItem = null;

            handle.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                item.classList.add('dragging');
            }, { passive: false });

            handle.addEventListener('touchmove', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const touch = e.touches[0];
                const elem = document.elementFromPoint(touch.clientX, touch.clientY);
                if (!elem) return;

                const targetItem = elem.closest('.m-queue-item');
                dom.queueList.querySelectorAll('.m-queue-item').forEach(el => {
                    if (el !== targetItem) el.classList.remove('drag-over-top', 'drag-over-bottom');
                });

                if (targetItem && targetItem !== item) {
                    currentTargetItem = targetItem;
                    const rect = targetItem.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    if (touch.clientY < midY) {
                        targetItem.classList.add('drag-over-top');
                        targetItem.classList.remove('drag-over-bottom');
                    } else {
                        targetItem.classList.add('drag-over-bottom');
                        targetItem.classList.remove('drag-over-top');
                    }
                } else {
                    currentTargetItem = null;
                }

                // 큐 목록 상단/하단 경계 접근 시 자동 스크롤
                if (dom.queueList) {
                    const listRect = dom.queueList.getBoundingClientRect();
                    const edgeThreshold = 60;
                    if (touch.clientY < listRect.top + edgeThreshold) {
                        const ratio = 1 - Math.max(0, touch.clientY - listRect.top) / edgeThreshold;
                        dom.queueList.scrollTop -= Math.round(ratio * 16 + 4);
                    } else if (touch.clientY > listRect.bottom - edgeThreshold) {
                        const ratio = 1 - Math.max(0, listRect.bottom - touch.clientY) / edgeThreshold;
                        dom.queueList.scrollTop += Math.round(ratio * 16 + 4);
                    }
                }
            }, { passive: false });

                handle.addEventListener('touchend', (e) => {
                    e.stopPropagation();
                    item.classList.remove('dragging');
                    if (currentTargetItem) {
                        const fromIndex = idx;
                        const toIndex = parseInt(currentTargetItem.dataset.index, 10);
                        currentTargetItem.classList.remove('drag-over-top', 'drag-over-bottom');
                        if (!isNaN(toIndex) && fromIndex !== toIndex) {
                            player.moveQueueItem(fromIndex, toIndex);
                        }
                    }
                    dom.queueList.querySelectorAll('.m-queue-item').forEach(el => {
                        el.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
                    });
                    currentTargetItem = null;
                });
                }
            }

            frag.appendChild(item);
        });
        dom.queueList.appendChild(frag);

        // 큐 시트 렌더링 시 현재 재생 중인 항목으로 스크롤 요청이 있을 때
        if (scrollToActive) {
            requestAnimationFrame(() => {
                scrollQueueToActiveTrack(true);
            });
        }
    }

    // ===================================================================
    // 6. 트랙 옵션 메뉴 (⋮) 바텀시트 & 편집/삭제/다운로드
    // ===================================================================
    function openTrackActions(song) {
        if (!song) return;
        lastTrackActionsOpenTime = Date.now();
        state.selectedActionSong = song;

        dom.actionTrackThumb.src = `https://img.youtube.com/vi/${song.youtubeId}/hqdefault.jpg`;
        dom.actionTrackTitle.textContent = song.title;
        dom.actionTrackArtist.textContent = `${song.artist} • ${song.originalArtist || '스텔라이브'}`;

        const isSaved = isSongOffline(song);
        if (dom.actDownloadText) {
            dom.actDownloadText.textContent = isSaved ? '오프라인 저장소에서 삭제' : '오프라인 저장소에 다운로드';
        }

        const isCustom = song.id && (song.id.startsWith('custom-') || song.isCustom);
        if (dom.actDeleteText) {
            dom.actDeleteText.textContent = isCustom ? '커스텀 곡 완전 삭제' : '라이브러리에서 숨기기';
        }

        dom.sheetTrackActions.classList.add('open');
    }

    function closeTrackActions() {
        dom.sheetTrackActions.classList.remove('open');
        state.selectedActionSong = null;
    }

    // ===================================================================
    // 7. 모바일 곡 추가 및 편집 모달 (다중 멤버 선택 및 자동 감지)
    // ===================================================================
    function getSelectedMembersFromForm(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return ['group'];
        const checked = Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        return checked.length > 0 ? checked : ['group'];
    }

    function setSelectedMembersInForm(containerId, members) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const memList = Array.isArray(members) ? members : (members ? [members] : ['group']);
        container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = memList.includes(cb.value);
        });
    }

    // ===================================================================
    // 참여 멤버 통합 선택기 (분류·필터 팝업과 동일한 탭·기수·로고 카드 UI)
    // ===================================================================
    const UNIT_MEMBERS_MAP = {
        mystic: ['kanna', 'yuni'],
        everlys: ['yuni', 'huya'],
        universe: ['hina', 'mashiro', 'lize', 'tabi'],
        cliche: ['shibuki', 'rin', 'nana', 'riko'],
        abyss: ['toa', 'rang', 'hiyori', 'mary']
    };

    const UNIT_NAMES_MAP = {
        mystic: '미스틱',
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

    const MEMBER_GEN_LOOKUP = {
        mystic: 'g1', everlys: 'g1', yuni: 'g1', huya: 'g1', kanna: 'g1',
        universe: 'g2', hina: 'g2', mashiro: 'g2', lize: 'g2', tabi: 'g2',
        cliche: 'g3', shibuki: 'g3', rin: 'g3', nana: 'g3', riko: 'g3',
        abyss: 'g4', toa: 'g4', rang: 'g4', hiyori: 'g4', mary: 'g4'
    };

    const pickerStates = {};

    function getOrCreatePickerState(prefix, artistInput = null) {
        if (!pickerStates[prefix]) {
            pickerStates[prefix] = {
                groupTab: 'stellive',
                customSubId: null,
                activeGen: 'g1',
                isWholeGroup: false,
                units: new Set(),
                members: new Set(),
                artistInput: artistInput
            };
        } else if (artistInput) {
            pickerStates[prefix].artistInput = artistInput;
        }
        return pickerStates[prefix];
    }

    function renderUnifiedPicker(prefix) {
        const pState = getOrCreatePickerState(prefix);
        const groupTabsEl = document.getElementById(`${prefix}-group-tabs`);
        const stellivePanel = document.getElementById(`${prefix}-stellive-panel`);
        const customSubPanel = document.getElementById(`${prefix}-custom-sub-panel`);
        const subPillsEl = document.getElementById(`${prefix}-sub-pills`);
        const memberGridEl = document.getElementById(`${prefix}-member-grid`);
        const summaryEl = document.getElementById(`${prefix}-selected-summary`);

        if (!groupTabsEl || !stellivePanel) return;

        // 1. 최상위 크롬 탭 스타일 그룹 탭 (스텔라이브 / 미분류 / 커스텀 탭)
        groupTabsEl.innerHTML = '';
        const tabs = [
            { id: 'stellive', name: '스텔라이브', isStellive: true, color: state.tabColorOverrides?.stellive || null },
            { id: 'unclassified', name: '미분류', isStellive: false, color: state.tabColorOverrides?.unclassified || null },
            ...(state.customGroups || []).map(g => ({ id: g.id, name: g.name, isStellive: false, color: g.color || '#7c5cfc', subItems: g.subItems || [] }))
        ];

        // 존재하지 않는 커스텀 탭이면 stellive로 폴백
        if (!tabs.some(t => t.id === pState.groupTab)) {
            pState.groupTab = 'stellive';
            pState.customSubId = null;
        }

        tabs.forEach(tab => {
            const isActive = pState.groupTab === tab.id;
            const hasColor = !!(tab.color && /^#[0-9a-f]{6}$/i.test(tab.color));
            const tabEl = document.createElement('button');
            tabEl.type = 'button';
            tabEl.className = `filter-group-tab ${tab.isStellive ? 'is-stellive' : ''} ${hasColor ? 'has-custom-color' : ''} ${isActive ? 'active' : ''}`;
            tabEl.dataset.pickerGroup = tab.id;
            if (hasColor) tabEl.style.setProperty('--tab-accent', tab.color);
            tabEl.innerHTML = (hasColor && !tab.isStellive && tab.id !== 'unclassified')
                ? `<span class="filter-group-tab-dot"></span><span>${escapeHtml(tab.name)}</span>`
                : `<span>${escapeHtml(tab.name)}</span>`;
            tabEl.addEventListener('click', () => {
                pState.groupTab = tab.id;
                pState.customSubId = null;
                if (tab.id !== 'stellive' && tab.id !== 'unclassified') {
                    const cg = (state.customGroups || []).find(g => g.id === tab.id);
                    if (cg && pState.artistInput && (!pState.artistInput.value.trim() || pState.artistInput.value.trim() === '스텔라이브 (STELLIVE)')) {
                        pState.artistInput.value = cg.name;
                    }
                } else if (tab.id === 'stellive') {
                    syncArtistFromCheckboxes(prefix, pState.artistInput);
                }
                renderUnifiedPicker(prefix);
            });
            groupTabsEl.appendChild(tabEl);
        });

        const isStelliveTab = pState.groupTab === 'stellive';
        stellivePanel.style.display = isStelliveTab ? 'flex' : 'none';

        // 커스텀 그룹 하위 메뉴(세부 탭) 선택 패널
        if (customSubPanel) {
            const customGrp = !isStelliveTab && pState.groupTab !== 'unclassified'
                ? (state.customGroups || []).find(g => g.id === pState.groupTab)
                : null;
            const subs = (customGrp && Array.isArray(customGrp.subItems)) ? customGrp.subItems : [];
            if (customGrp && subs.length > 0) {
                customSubPanel.style.display = 'flex';
                customSubPanel.innerHTML = '';
                const pillsWrap = document.createElement('div');
                pillsWrap.className = 'filter-sub-pills m-picker-sub-pills';

                const noneBtn = document.createElement('button');
                noneBtn.type = 'button';
                noneBtn.className = `filter-sub-pill ${!pState.customSubId ? 'active' : ''}`;
                noneBtn.textContent = '그룹 전체';
                noneBtn.addEventListener('click', () => {
                    pState.customSubId = null;
                    renderUnifiedPicker(prefix);
                });
                pillsWrap.appendChild(noneBtn);

                subs.forEach(sub => {
                    const isAct = pState.customSubId === sub.id;
                    const sBtn = document.createElement('button');
                    sBtn.type = 'button';
                    sBtn.className = `filter-sub-pill has-custom-color ${isAct ? 'active' : ''}`;
                    sBtn.style.setProperty('--pill-accent', sub.color || customGrp.color || '#38bdf8');
                    sBtn.innerHTML = `<span class="filter-sub-pill-dot"></span>${escapeHtml(sub.name)}`;
                    sBtn.addEventListener('click', () => {
                        pState.customSubId = isAct ? null : sub.id;
                        if (!isAct && pState.artistInput) {
                            pState.artistInput.value = sub.name;
                        }
                        renderUnifiedPicker(prefix);
                    });
                    pillsWrap.appendChild(sBtn);
                });
                customSubPanel.appendChild(pillsWrap);
            } else {
                customSubPanel.style.display = 'none';
                customSubPanel.innerHTML = '';
            }
        }

        if (!isStelliveTab) return;

        // 2. 스텔라이브 하위 카테고리 알약 버튼 동기화 (단체곡 / 1~4기생 / 강지)
        if (subPillsEl) {
            subPillsEl.querySelectorAll('.filter-sub-pill').forEach(pill => {
                const cat = pill.dataset.pickerCat;
                if (cat === 'group') {
                    pill.classList.toggle('active', pState.isWholeGroup);
                } else if (cat === 'kangji') {
                    pill.classList.toggle('active', !pState.isWholeGroup && pState.members.has('kangji'));
                } else {
                    pill.classList.toggle('active', !pState.isWholeGroup && pState.activeGen === cat);
                }
            });
        }

        // 3. 5열 멤버 & 유닛 로고 카드 그리드
        if (memberGridEl) {
            const genKey = ['g1', 'g2', 'g3', 'g4'].includes(pState.activeGen) ? pState.activeGen : 'g1';
            const items = SUB_FILTER_CONFIG[genKey] || [];
            memberGridEl.innerHTML = '';
            memberGridEl.style.display = pState.isWholeGroup ? 'none' : 'grid';

            items.forEach(item => {
                const isUnit = UNIT_LOGO_IDS.has(item.id);
                const isSelected = !pState.isWholeGroup && (isUnit ? pState.units.has(item.id) : pState.members.has(item.id));
                const logoUrl = MEMBER_LOGO_MAP[item.id] || '';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `member-sub-btn ${item.btnClass || 'btn-white'} ${logoUrl ? 'has-logo' : ''} ${isUnit ? 'is-unit-logo' : ''} ${isSelected ? 'active' : ''}`;
                btn.dataset.pickerId = item.id;
                btn.innerHTML = logoUrl
                    ? `<span class="member-sub-logo-box"><img class="member-sub-logo" src="${logoUrl}" alt="" loading="eager" decoding="async"></span><span class="member-sub-label">${escapeHtml(item.name)}</span>`
                    : `<span class="member-sub-label">${escapeHtml(item.name)}</span>`;

                btn.addEventListener('click', () => {
                    pState.isWholeGroup = false;
                    if (isUnit) {
                        if (pState.units.has(item.id)) pState.units.delete(item.id);
                        else pState.units.add(item.id);
                    } else {
                        if (pState.members.has(item.id)) pState.members.delete(item.id);
                        else pState.members.add(item.id);
                    }
                    syncArtistFromCheckboxes(prefix, pState.artistInput);
                    renderUnifiedPicker(prefix);
                });
                memberGridEl.appendChild(btn);
            });
        }

        // 4. 현재 선택된 멤버/유닛 요약 칩 (다른 기수 조합도 한눈에 확인 및 1탭 해제)
        if (summaryEl) {
            summaryEl.innerHTML = '';
            const chips = [];
            if (pState.isWholeGroup) {
                chips.push({ kind: 'group', id: 'group', label: '스텔라이브 (단체곡)' });
            } else {
                pState.units.forEach(u => {
                    chips.push({ kind: 'unit', id: u, label: UNIT_NAMES_MAP[u] || u });
                });
                pState.members.forEach(m => {
                    chips.push({ kind: 'member', id: m, label: MEMBER_NAMES_MAP[m] || m });
                });
            }

            if (chips.length === 0) {
                summaryEl.innerHTML = '<span class="m-picker-empty-hint">선택된 멤버 없음 (위 로고 또는 단체곡·강지를 눌러 선택하세요)</span>';
            } else {
                chips.forEach(ch => {
                    const chip = document.createElement('span');
                    chip.className = 'm-picker-sel-chip';
                    chip.innerHTML = `<span>${escapeHtml(ch.label)}</span><button type="button" class="m-picker-sel-chip-rm" aria-label="${escapeHtml(ch.label)} 제거">×</button>`;
                    chip.querySelector('.m-picker-sel-chip-rm').addEventListener('click', () => {
                        if (ch.kind === 'group') pState.isWholeGroup = false;
                        else if (ch.kind === 'unit') pState.units.delete(ch.id);
                        else if (ch.kind === 'member') pState.members.delete(ch.id);
                        syncArtistFromCheckboxes(prefix, pState.artistInput);
                        renderUnifiedPicker(prefix);
                    });
                    summaryEl.appendChild(chip);
                });
            }
        }
    }

    function setupMemberPicker(prefix, artistInput) {
        const pState = getOrCreatePickerState(prefix, artistInput);
        const subPillsEl = document.getElementById(`${prefix}-sub-pills`);
        if (subPillsEl) {
            subPillsEl.querySelectorAll('.filter-sub-pill').forEach(pill => {
                pill.addEventListener('click', () => {
                    const cat = pill.dataset.pickerCat;
                    if (cat === 'group') {
                        pState.isWholeGroup = !pState.isWholeGroup;
                        if (pState.isWholeGroup) {
                            pState.units.clear();
                            pState.members.clear();
                            if (pState.artistInput) pState.artistInput.value = '스텔라이브 (STELLIVE)';
                        }
                    } else if (cat === 'kangji') {
                        pState.isWholeGroup = false;
                        if (pState.members.has('kangji')) pState.members.delete('kangji');
                        else pState.members.add('kangji');
                        syncArtistFromCheckboxes(prefix, pState.artistInput);
                    } else if (['g1', 'g2', 'g3', 'g4'].includes(cat)) {
                        pState.isWholeGroup = false;
                        pState.activeGen = cat;
                    }
                    renderUnifiedPicker(prefix);
                });
            });
        }
        renderUnifiedPicker(prefix);
    }

    function syncArtistFromCheckboxes(prefix, artistInput) {
        const pState = getOrCreatePickerState(prefix, artistInput);
        const input = artistInput || pState.artistInput;
        if (!input) return;

        if (pState.groupTab !== 'stellive') return;

        if (pState.isWholeGroup) {
            input.value = '스텔라이브 (STELLIVE)';
            return;
        }

        const names = [];
        pState.units.forEach(u => {
            const name = UNIT_NAMES_MAP[u];
            if (name && !names.includes(name)) names.push(name);
        });
        pState.members.forEach(m => {
            const name = MEMBER_NAMES_MAP[m];
            if (name && !names.includes(name)) names.push(name);
        });

        if (names.length > 0) {
            input.value = names.join(', ');
        }
    }

    function setMemberPickerState(prefix, { isStellive = false, groupTab = 'stellive', customSubId = null, units = [], members = [], activeGen = null }, artistInput) {
        const pState = getOrCreatePickerState(prefix, artistInput);
        pState.groupTab = groupTab || 'stellive';
        pState.customSubId = customSubId || null;
        pState.isWholeGroup = !!isStellive;
        pState.units = new Set(units || []);
        pState.members = new Set((members || []).filter(m => m && m !== 'group'));

        if (activeGen && ['g1', 'g2', 'g3', 'g4'].includes(activeGen)) {
            pState.activeGen = activeGen;
        } else {
            const firstUnit = (units && units[0]) || null;
            const firstMember = Array.from(pState.members).find(m => MEMBER_GEN_LOOKUP[m]);
            pState.activeGen = MEMBER_GEN_LOOKUP[firstUnit] || MEMBER_GEN_LOOKUP[firstMember] || 'g1';
        }

        renderUnifiedPicker(prefix);
    }

    function applyDetectedMembersToPicker(prefix, detected, artistInput) {
        if (!detected || detected.length === 0) return;
        const hasGroup = detected.includes('group') && detected.length === 1;
        const activeMembers = detected.filter(m => m !== 'group');
        const units = [];
        if (activeMembers.length > 0) {
            if (['kanna', 'yuni'].every(m => activeMembers.includes(m)) && activeMembers.length === 2) units.push('mystic');
            if (['yuni', 'huya'].every(m => activeMembers.includes(m)) && activeMembers.length <= 2) units.push('everlys');
            if (['hina', 'mashiro', 'lize', 'tabi'].every(m => activeMembers.includes(m))) units.push('universe');
            if (['shibuki', 'rin', 'nana', 'riko'].every(m => activeMembers.includes(m))) units.push('cliche');
            if (['toa', 'rang', 'hiyori', 'mary'].every(m => activeMembers.includes(m))) units.push('abyss');
        }
        setMemberPickerState(prefix, {
            groupTab: 'stellive',
            isStellive: hasGroup,
            units: units,
            members: activeMembers
        }, artistInput);
        syncArtistFromCheckboxes(prefix, artistInput);
    }

    function getSelectedMemberData(prefix) {
        const pState = getOrCreatePickerState(prefix);

        if (pState.groupTab === 'unclassified') {
            return {
                isStellive: false,
                groupTab: 'unclassified',
                customGroupId: null,
                customSubId: null,
                members: [],
                gen: 'other',
                units: []
            };
        }

        if (pState.groupTab !== 'stellive') {
            return {
                isStellive: false,
                groupTab: pState.groupTab,
                customGroupId: pState.groupTab,
                customSubId: pState.customSubId || null,
                members: [],
                gen: 'other',
                units: []
            };
        }

        if (pState.isWholeGroup) {
            return {
                isStellive: true,
                groupTab: 'stellive',
                customGroupId: null,
                customSubId: null,
                members: ['group'],
                gen: 'group',
                units: []
            };
        }

        const checkedUnits = Array.from(pState.units);
        const checkedMembers = Array.from(pState.members);

        const memberSet = new Set(checkedMembers);
        if (checkedUnits.length > 0) {
            checkedUnits.forEach(u => {
                (UNIT_MEMBERS_MAP[u] || []).forEach(m => memberSet.add(m));
            });
        }

        let finalMembers = Array.from(memberSet);
        let gen = 'group';

        if (finalMembers.length > 0) {
            const g1 = ['yuni', 'huya', 'kanna'];
            const g2 = ['hina', 'mashiro', 'lize', 'tabi'];
            const g3 = ['shibuki', 'rin', 'nana', 'riko'];
            const g4 = ['toa', 'rang', 'hiyori', 'mary'];

            const allG1 = finalMembers.every(m => g1.includes(m));
            const allG2 = finalMembers.every(m => g2.includes(m));
            const allG3 = finalMembers.every(m => g3.includes(m));
            const allG4 = finalMembers.every(m => g4.includes(m));

            if (allG1) gen = 'g1';
            else if (allG2) gen = 'g2';
            else if (allG3) gen = 'g3';
            else if (allG4) gen = 'g4';
            else gen = 'group';
        } else {
            finalMembers = ['group'];
            gen = 'group';
        }

        return {
            isStellive: false,
            groupTab: 'stellive',
            customGroupId: null,
            members: finalMembers,
            gen: gen,
            units: checkedUnits
        };
    }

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
            { id: 'kanna', keywords: ['아이리 칸나', '아이리칸나', '칸나', '아이리', 'kanna', 'airi', 'airikanna', 'カンナ', '藍莉', '보라매'] },
            { id: 'yuni', keywords: ['아야츠노 유니', '아야츠노유니', '유니', '아야츠노', 'yuni', 'ayatsuno', 'ayatsunoyuni', 'ユニ', '綾津野', '아기여우'] },
            { id: 'huya', keywords: ['사키하네 후야', '사키하네후야', '후야', '사키하네', '호시미야', 'huya', 'sakihane', 'sakihanehuya', 'hoshimiya', 'フヤ', '星宮', '후냐'] },
            { id: 'hina', keywords: ['시라유키 히나', '시라유키히나', '히나', '시라유키', 'hina', 'shirayuki', 'shirayukihina', 'ヒナ', '白雪', '눈송이'] },
            { id: 'mashiro', keywords: ['네네코 마시로', '네네코마시로', '마시로', '네네코', 'mashiro', 'neneko', 'neneko_mashiro', 'マシロ', '音猫', '시로'] },
            { id: 'lize', keywords: ['아카네 리제', '아카네리제', '리제', '아카네', 'lize', 'akane', 'akanelize', 'リゼ', '朱音'] },
            { id: 'tabi', keywords: ['아라하시 타비', '아라하시타비', '타비', '아라하시', 'tabi', 'arahashi', 'arahashitabi', 'タビ', '荒橋', '땨비'] },
            { id: 'shibuki', keywords: ['텐코 시부키', '텐코시부키', '시부키', '텐코', 'shibuki', 'tenko', 'tenkoshibuki', 'シブキ', '天狐', '부키'] },
            { id: 'rin', keywords: ['아오쿠모 린', '아오쿠모린', '아오쿠모', 'aokumo rin', 'aokumo', 'aokumorin', '린', 'rin', 'リン', '蒼雲'] },
            { id: 'nana', keywords: ['하나코 나나', '하나코나나', '하나코', 'hanako nana', 'hanako', 'hanakonana', '나나', 'nana', 'ナナ', '花子'] },
            { id: 'riko', keywords: ['유즈하 리코', '유즈하리코', '유즈하', 'yuzuha riko', 'yuzuha', 'yuzuhariko', '리코', 'riko', 'リコ', '柚葉'] },
            { id: 'toa', keywords: ['시즈키 토아', '시즈키토아', '시즈키', '토아', 'toa', 'shizuki', 'shizukitoa', 'トア', '静樹'] },
            { id: 'rang', keywords: ['코가네 랑', '코가네랑', '코가네', '랑', 'rang', 'cogane', 'coganerang', 'kogane', 'koganerang', 'ラン', '黄金'] },
            { id: 'hiyori', keywords: ['하나요 히요리', '하나요히요리', '하나요', '히요리', 'hiyori', 'hanayo', 'hanayohiyori', 'ヒヨリ', '花代', '花夜'] },
            { id: 'mary', keywords: ['토키노 메리', '토키노메리', '토키노', '메리', 'mary', 'tokino', 'tokinomary', 'メリー', '時野'] },
            { id: 'kangji', keywords: ['강지', 'kangji', 'gangji', 'カンジ'] }
        ];

        if (t.includes('스텔라이브') || t.includes('stellive') || t.includes('단체') || t.includes('전체')) {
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

    function setPillSelectValue(containerId, hiddenInputId, value) {
        const targetVal = value || 'none';
        const hidden = document.getElementById(hiddenInputId);
        if (hidden) hidden.value = targetVal;
        const container = document.getElementById(containerId);
        if (container) {
            container.querySelectorAll('.form-pill-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.value === targetVal);
            });
        }
    }

    function openAddSongModal() {
        if (dom.formAddSong) dom.formAddSong.reset();
        setMemberPickerState('m-add', { groupTab: 'stellive', isStellive: false, units: [], members: [], activeGen: 'g1' }, dom.addArtist);
        const origInput = document.getElementById('m-add-original-artist');
        if (origInput) origInput.value = '';
        const pubInput = document.getElementById('m-add-published-at');
        if (pubInput) pubInput.value = new Date().toISOString().split('T')[0];
        setPillSelectValue('m-add-type-pills', 'm-add-type', 'cover');
        setPillSelectValue('m-add-mood-pills', 'm-add-mood', 'none');
        if (dom.addSabiStart) dom.addSabiStart.value = '45';
        if (dom.addSabiEnd) dom.addSabiEnd.value = '75';
        if (dom.modalAddSong) dom.modalAddSong.classList.add('open');
    }

    function closeAddSongModal() {
        dom.modalAddSong.classList.remove('open');
    }

    function openEditSongModal(song) {
        if (!song) return;
        const all = window.getAllSongs ? window.getAllSongs() : [];
        const freshSong = all.find(s => s.id === song.id) || song;
        const sType = (freshSong.type === 'ost' || freshSong.type === 'featuring') ? 'featuring' : (freshSong.type || 'cover');
        const sMood = (freshSong.mood && freshSong.mood !== 'none') ? freshSong.mood : (detectSongMood(freshSong) || 'none');

        dom.editSongId.value = freshSong.id;
        dom.editTitle.value = freshSong.title || '';
        dom.editArtist.value = freshSong.artist || '';
        dom.editOriginalArtist.value = freshSong.originalArtist || '';
        setPillSelectValue('m-edit-type-pills', 'm-edit-type', sType);
        setPillSelectValue('m-edit-mood-pills', 'm-edit-mood', sMood);
        if (dom.editPublishedAt) {
            dom.editPublishedAt.value = freshSong.publishedAt || freshSong.releaseDate || '';
        }

        // 최상위 그룹 탭(스텔라이브 / 미분류 / 커스텀 탭) 및 멤버 상태 판별
        let groupTab = 'stellive';
        if (freshSong.customGroupId && (state.customGroups || []).some(g => g.id === freshSong.customGroupId)) {
            groupTab = freshSong.customGroupId;
        } else if (!isStelliveSong(freshSong)) {
            const matchedCustom = (state.customGroups || []).find(g => matchesCustomGroup(freshSong, g));
            groupTab = matchedCustom ? matchedCustom.id : 'unclassified';
        }

        const artistStr = freshSong.artist || '';
        const detectedUnits = [];
        if (artistStr.includes('미스틱') || /mystic/i.test(artistStr)) detectedUnits.push('mystic');
        if (artistStr.includes('에버리스') || /everlys/i.test(artistStr)) detectedUnits.push('everlys');
        if (artistStr.includes('유니버스') || /universe/i.test(artistStr)) detectedUnits.push('universe');
        if (artistStr.includes('클리셰') || /clich[eé]/i.test(artistStr)) detectedUnits.push('cliche');
        if (artistStr.includes('어비스') || /abyss/i.test(artistStr)) detectedUnits.push('abyss');

        const activeMembers = (freshSong.members || []).filter(m => m && m !== 'group');
        const isStelliveGroup = (freshSong.members && freshSong.members.length === 1 && freshSong.members[0] === 'group' && (!freshSong.gen || freshSong.gen === 'group')) ||
                               (artistStr.includes('스텔라이브') && activeMembers.length === 0);

        setMemberPickerState('m-edit', {
            groupTab,
            customSubId: freshSong.customSubId || null,
            isStellive: groupTab === 'stellive' && isStelliveGroup && detectedUnits.length === 0 && activeMembers.length === 0,
            units: detectedUnits,
            members: activeMembers
        }, dom.editArtist);

        // 기존 저장된 아티스트명 텍스트 필드에 보존
        dom.editArtist.value = freshSong.artist || '';

        dom.editSabiStart.value = freshSong.sabi?.start ?? 45;
        dom.editSabiEnd.value = freshSong.sabi?.end ?? 75;

        dom.modalEditSong.classList.add('open');
    }

    function closeEditSongModal() {
        dom.modalEditSong.classList.remove('open');
        dom.formEditSong.reset();
        setMemberPickerState('m-edit', { groupTab: 'stellive', isStellive: false, units: [], members: [], activeGen: 'g1' }, dom.editArtist);
    }

    // ===================================================================
    // 7-1. 대화형 사비(하이라이트) 에디터 & 실시간 미리듣기
    // ===================================================================
    const sabiEditorState = {
        song: null,
        startSec: 45,
        endSec: 75,
        duration: 210,
        isPreviewing: false,
        wasPlayingBefore: false
    };

    function openSabiEditor(song) {
        if (!song) return;
        sabiEditorState.song = song;
        sabiEditorState.isPreviewing = false;
        sabiEditorState.wasPlayingBefore = player.isPlaying;

        const songDur = (song.duration && song.duration > 10) ? song.duration : 210;
        sabiEditorState.duration = songDur;

        // 기존 설정된 사비가 있으면 불러오고, 없으면 45~75초 또는 25%~35초
        let start = (song.sabi && typeof song.sabi.start === 'number') ? song.sabi.start : Math.floor(songDur * 0.25);
        let end = (song.sabi && typeof song.sabi.end === 'number') ? song.sabi.end : (start + 30);

        if (start < 0) start = 0;
        if (end > songDur) end = songDur;
        if (end <= start) end = Math.min(songDur, start + 30);

        sabiEditorState.startSec = start;
        sabiEditorState.endSec = end;

        // 모달 기본 정보 세팅
        if (dom.sabiThumb) dom.sabiThumb.src = `https://img.youtube.com/vi/${song.youtubeId}/hqdefault.jpg`;
        if (dom.sabiTitle) dom.sabiTitle.textContent = song.title;
        if (dom.sabiArtist) dom.sabiArtist.textContent = song.artist;
        if (dom.sabiTimeMin) dom.sabiTimeMin.textContent = '00:00';
        if (dom.sabiTimeMax) dom.sabiTimeMax.textContent = formatTime(songDur);

        if (dom.sabiStartSlider) {
            dom.sabiStartSlider.min = '0';
            dom.sabiStartSlider.max = String(songDur);
            dom.sabiStartSlider.value = String(start);
        }
        if (dom.sabiEndSlider) {
            dom.sabiEndSlider.min = '0';
            dom.sabiEndSlider.max = String(songDur);
            dom.sabiEndSlider.value = String(end);
        }

        updateSabiEditorUI();
        setSabiPreviewButtonState(false);

        if (dom.sabiPlayhead) dom.sabiPlayhead.style.display = 'none';
        if (dom.modalSabiEditor) dom.modalSabiEditor.classList.add('open');
    }

    function closeSabiEditor() {
        if (sabiEditorState.isPreviewing) {
            stopSabiPreview();
        }
        if (dom.modalSabiEditor) dom.modalSabiEditor.classList.remove('open');
        sabiEditorState.song = null;
    }

    function updateSabiEditorUI() {
        const start = sabiEditorState.startSec;
        const end = sabiEditorState.endSec;
        const dur = Math.max(1, sabiEditorState.duration);
        const len = Math.max(1, end - start);

        if (dom.sabiStartLabel) {
            dom.sabiStartLabel.textContent = `${formatTime(start)} (${start}초)`;
        }
        if (dom.sabiEndLabel) {
            dom.sabiEndLabel.textContent = `${formatTime(end)} (${end}초)`;
        }
        if (dom.sabiDurationBadge) {
            dom.sabiDurationBadge.textContent = `총 ${len}초`;
        }

        if (dom.sabiHighlightBar) {
            const leftPct = Math.max(0, Math.min(100, (start / dur) * 100));
            const widthPct = Math.max(1, Math.min(100 - leftPct, (len / dur) * 100));
            dom.sabiHighlightBar.style.left = `${leftPct}%`;
            dom.sabiHighlightBar.style.width = `${widthPct}%`;
        }
    }

    function setSabiPreviewButtonState(isPlaying) {
        if (!dom.btnSabiPreviewToggle) return;
        dom.btnSabiPreviewToggle.classList.toggle('playing', isPlaying);
        if (dom.btnSabiPreviewText) {
            dom.btnSabiPreviewText.textContent = isPlaying ? '미리듣기 일시정지' : '구간 미리듣기';
        }
        const svg = dom.btnSabiPreviewToggle.querySelector('svg');
        if (svg) {
            if (isPlaying) {
                svg.innerHTML = '<rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/>';
            } else {
                svg.innerHTML = '<polygon points="6 4 20 12 6 20 6 4"/>';
            }
        }
    }

    async function toggleSabiPreview() {
        if (sabiEditorState.isPreviewing) {
            stopSabiPreview();
        } else {
            await startSabiPreview();
        }
    }

    async function startSabiPreview() {
        if (!sabiEditorState.song) return;
        sabiEditorState.isPreviewing = true;
        setSabiPreviewButtonState(true);

        const song = sabiEditorState.song;
        const isSameSong = player.currentSong && player.currentSong.id === song.id;

        if (!isSameSong) {
            await player.playSong(song);
        } else if (!player.isPlaying) {
            player.togglePlay();
        }
        player.seek(sabiEditorState.startSec);
    }

    function stopSabiPreview() {
        sabiEditorState.isPreviewing = false;
        setSabiPreviewButtonState(false);
        if (player.isPlaying) {
            player.togglePlay();
        }
        if (dom.sabiPlayhead) dom.sabiPlayhead.style.display = 'none';
    }

    function saveSabiFromEditor() {
        if (!sabiEditorState.song) return;
        if (sabiEditorState.isPreviewing) {
            stopSabiPreview();
        }

        const songId = sabiEditorState.song.id;
        const newSabi = {
            start: sabiEditorState.startSec,
            end: sabiEditorState.endSec,
            title: '수정된 후렴구'
        };

        if (window.StorageManager) {
            window.StorageManager.saveSongOverride(songId, { sabi: newSabi });
        }

        if (player.currentSong && player.currentSong.id === songId) {
            player.currentSong.sabi = newSabi;
        }

        showToast(`[${sabiEditorState.song.title}] 사비 구간이 (${formatTime(sabiEditorState.startSec)} ~ ${formatTime(sabiEditorState.endSec)})로 저장되었습니다.`);
        closeSabiEditor();
        renderAllViews();
    }

    function adjustSabiStart(delta) {
        let val = sabiEditorState.startSec + delta;
        if (val < 0) val = 0;
        if (val >= sabiEditorState.endSec - 2) val = sabiEditorState.endSec - 2;
        sabiEditorState.startSec = val;
        if (dom.sabiStartSlider) dom.sabiStartSlider.value = String(val);
        updateSabiEditorUI();
        if (sabiEditorState.isPreviewing) {
            player.seek(val);
        }
    }

    function adjustSabiEnd(delta) {
        let val = sabiEditorState.endSec + delta;
        if (val <= sabiEditorState.startSec + 2) val = sabiEditorState.startSec + 2;
        if (val > sabiEditorState.duration) val = sabiEditorState.duration;
        sabiEditorState.endSec = val;
        if (dom.sabiEndSlider) dom.sabiEndSlider.value = String(val);
        updateSabiEditorUI();
        if (sabiEditorState.isPreviewing) {
            player.seek(Math.max(sabiEditorState.startSec, val - 3));
        }
    }

    // ===================================================================
    // 8. 신곡 자동 탐색 & 숨긴 곡 복원
    // ===================================================================
    function processDiscoveredSongs(rawTracks, isManual = false) {
        try {
            if (Array.isArray(rawTracks)) {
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
                for (const t of rawTracks) {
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

                        // 1. 한국어 표준 제목 정규화 (서버/CI에서 titleVerified: true로 검증된 제목은 재정제 생략)
                        const cleanedTitle = (t.titleVerified === true && t.title)
                            ? String(t.title).trim()
                            : cleanAndKoreanizeTitle(t.title || '', t.rawTitle || t.title || '');

                        // 2. 제목/업로더 등에서 멤버 자동 감지
                        const textToAnalyze = `${t.title || ''} ${t.rawTitle || ''} ${t.uploader || ''} ${t.channelTitle || ''}`;
                        let detected = detectMembersFromText(textToAnalyze);
                        if (detected.length === 0 && t.defaultMember && t.defaultMember !== 'group') {
                            detected = [t.defaultMember];
                        }
                        if (detected.length === 0) {
                            detected = t.customGroupId ? [] : ['group'];
                        }

                        // 3. 아티스트명 및 세대(gen) 자동 판별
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
                        const hasServerSabi = !!(t.sabi && typeof t.sabi.start === 'number' && typeof t.sabi.end === 'number' && t.sabi.end > t.sabi.start);
                        const sStart = hasServerSabi ? Math.floor(t.sabi.start) : Math.floor(finalDur * 0.25);
                        const sEnd = hasServerSabi ? Math.floor(t.sabi.end) : Math.min(finalDur - 5, sStart + 35);
                        const sabiSource = (hasServerSabi && t.sabi.source) ? String(t.sabi.source) : undefined;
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
                                title: '하이라이트',
                                ...(sabiSource ? { source: sabiSource } : {})
                            },
                            titleVerified: true,
                            isAutoAdded: true,
                            ...(t.customGroupId ? { customGroupId: t.customGroupId } : {})
                        });
                        existingYtIds.add(ytId);
                    }
                }

                if (newTracks.length > 0) {
                    if (window.StorageManager) {
                        window.StorageManager.addAutoDetectedSongs(newTracks);
                    }
                    renderAllViews();
                    showToast(`새로운 공식 신곡 ${newTracks.length}곡이 등록되었습니다!`);
                } else if (isManual) {
                    showToast('현재 모든 공식 신곡이 최신 상태입니다.');
                }

                if (window.StorageManager) {
                    window.StorageManager.setLastSyncTime();
                }
            }
        } finally {
            state.isSyncing = false;
            if (dom.btnSyncSongsHome) dom.btnSyncSongsHome.querySelector('svg')?.classList.remove('syncing');
            if (dom.btnSyncSongsSettings) dom.btnSyncSongsSettings.querySelector('svg')?.classList.remove('syncing');
        }
    }

    window.onNativeSyncSongsSuccess = function(tracks) {
        if (Array.isArray(tracks) && tracks.length > 0) {
            processDiscoveredSongs(tracks, true);
        } else {
            console.log('[Native Sync returned 0 tracks, attempting HTTP/asset fallback]');
            syncNewSongsHttp(true);
        }
    };

    window.onNativeSyncSongsError = function(errMsg) {
        console.warn('[Native Sync Error, fallback to HTTP/asset]', errMsg);
        syncNewSongsHttp(true);
    };

    function collectCustomChannelsPayload() {
        const list = [];
        (state.customGroups || []).forEach(g => {
            if (Array.isArray(g.channels) && g.channels.length > 0) {
                g.channels.forEach(chUrl => {
                    if (chUrl) {
                        list.push({
                            groupId: g.id,
                            groupName: g.name || '커스텀',
                            channelUrl: chUrl
                        });
                    }
                });
            }
        });
        return list;
    }

    async function syncNewSongsHttp(isManual = false) {
        try {
            const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
            const customChannelsPayload = collectCustomChannelsPayload();
            if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                await window.StorageManager.probeLocalServer();
            }
            const isLocalApi = !!(window.StorageManager && typeof window.StorageManager.isLocalServerConfirmed === 'function' && window.StorageManager.isLocalServerConfirmed());
            const endpoints = [];
            if (pcServer) {
                endpoints.push({ url: `${pcServer}/api/sync-new-songs`, post: customChannelsPayload.length > 0 });
            }
            if (isLocalApi) {
                endpoints.push({ url: '/api/sync-new-songs', post: customChannelsPayload.length > 0 });
            }
            endpoints.push({ url: `./songs-latest.json?t=${Date.now()}`, post: false });
            endpoints.push({ url: `../songs-latest.json?t=${Date.now()}`, post: false });
            endpoints.push({ url: `songs-latest.json?t=${Date.now()}`, post: false });

            let data = null;
            for (const ep of endpoints) {
                try {
                    const res = ep.post
                        ? await fetch(ep.url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ customChannels: customChannelsPayload }),
                            signal: AbortSignal.timeout(20000)
                        })
                        : await fetch(ep.url, { signal: AbortSignal.timeout(5000) });
                    if (res.ok) {
                        const parsed = await res.json();
                        if (parsed && parsed.success && Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
                            data = parsed;
                            break;
                        }
                    }
                } catch (e) {}
            }

            if (!data) throw new Error('신곡 데이터를 가져올 수 없습니다.');

            processDiscoveredSongs(data.tracks || [], isManual);
        } catch (err) {
            console.warn('[Sync Error]', err);
            if (isManual) {
                showToast('신곡 탐색에 실패했습니다. 네트워크 상태를 확인해주세요.');
            }
            state.isSyncing = false;
            if (dom.btnSyncSongsHome) dom.btnSyncSongsHome.querySelector('svg')?.classList.remove('syncing');
            if (dom.btnSyncSongsSettings) dom.btnSyncSongsSettings.querySelector('svg')?.classList.remove('syncing');
        }
    }

    async function fetchRemoteSongsLatest() {
        const remoteUrls = [
            `https://raw.githubusercontent.com/BooDLEi/Stellplay-WEB/main/mobile/songs-latest.json?t=${Date.now()}`,
            `https://boodlei.github.io/Stellplay-WEB/mobile/songs-latest.json?t=${Date.now()}`
        ];
        for (const url of remoteUrls) {
            try {
                const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
                if (res.ok) {
                    const parsed = await res.json();
                    if (parsed && parsed.success && Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
                        return parsed.tracks;
                    }
                }
            } catch (e) {}
        }
        return null;
    }

    async function syncNewSongs(isManual = false) {
        if (state.isSyncing) return;

        // 자동 동기화 시 쿨다운 검사: 15분 주기 (단, 등록된 자동 탐색 곡이 없을 때는 무조건 실행)
        if (!isManual) {
            const autoSongs = window.StorageManager ? window.StorageManager.getAutoDetectedSongs() : [];
            const lastSync = window.StorageManager ? window.StorageManager.getLastSyncTime() : 0;
            const cooldownMs = 15 * 60 * 1000;
            if (autoSongs.length > 0 && (Date.now() - lastSync < cooldownMs)) {
                return;
            }
        }

        state.isSyncing = true;

        if (dom.btnSyncSongsHome) dom.btnSyncSongsHome.querySelector('svg')?.classList.add('syncing');
        if (dom.btnSyncSongsSettings) dom.btnSyncSongsSettings.querySelector('svg')?.classList.add('syncing');

        if (isManual) {
            showToast('공식 및 커스텀 채널의 신곡을 확인 중...');
        }

        const customChannelsPayload = collectCustomChannelsPayload();

        // 1. APK 환경: 원격 songs-latest.json (GitHub Raw -> GitHub Pages, 각 4초 타임아웃) 1순위 직결
        if (window.AndroidBridge) {
            const remoteTracks = await fetchRemoteSongsLatest();
            if (remoteTracks && remoteTracks.length > 0) {
                processDiscoveredSongs(remoteTracks, isManual);
                // 사용자가 커스텀 아티스트 채널을 1개 이상 등록한 경우에만 네이티브 yt-dlp 병행 탐색
                if (customChannelsPayload.length > 0 && typeof window.AndroidBridge.syncNewSongsWithChannelsNative === 'function') {
                    try {
                        state.isSyncing = true;
                        window.AndroidBridge.syncNewSongsWithChannelsNative(JSON.stringify(customChannelsPayload));
                    } catch (e) {
                        state.isSyncing = false;
                        console.warn('[Native Custom Channels Sync Failed]', e);
                    }
                }
                return;
            }

            // 원격 fetch 실패 시 네이티브 온디바이스 yt-dlp 폴백
            if (typeof window.AndroidBridge.syncNewSongsWithChannelsNative === 'function') {
                try {
                    window.AndroidBridge.syncNewSongsWithChannelsNative(JSON.stringify(customChannelsPayload));
                    return;
                } catch (e) {
                    console.warn('[Native Channels Sync Failed, Fallback]', e);
                }
            }
            if (typeof window.AndroidBridge.syncNewSongsNative === 'function') {
                try {
                    window.AndroidBridge.syncNewSongsNative();
                    return;
                } catch (e) {
                    console.warn('[Native Sync Failed, Fallback to HTTP]', e);
                }
            }
        }

        // 2. PC 서버 또는 웹 API를 통한 신곡 탐색 (브라우저/PWA 환경 및 최종 폴백)
        syncNewSongsHttp(isManual);
    }

    // ===================================================================
    // 9. 오프라인 다운로드 및 좋아요 핸들러
    // ===================================================================
    function isSongOffline(song) {
        if (!song || !state.offlineSongIds) return false;
        return state.offlineSongIds.has(song.id) || !!(song.youtubeId && state.offlineSongIds.has(song.youtubeId));
    }

    function syncSheetDownloadButtonState(song, progressPercent = null) {
        if (!isAndroidNativeApp() || !dom.sheetDownloadBtn || !song || !player.currentSong || player.currentSong.id !== song.id) return;
        const isDownloading = state.downloadingIds.has(song.id);
        if (isDownloading) {
            dom.sheetDownloadBtn.classList.remove('active');
            dom.sheetDownloadBtn.style.opacity = '0.6';
            dom.sheetDownloadBtn.style.color = 'var(--theme-color)';
            dom.sheetDownloadBtn.title = progressPercent !== null ? `다운로드 중 (${progressPercent}%)` : '다운로드 중...';
        } else {
            const isDownloaded = isSongOffline(song);
            dom.sheetDownloadBtn.style.opacity = '';
            dom.sheetDownloadBtn.classList.toggle('active', isDownloaded);
            dom.sheetDownloadBtn.style.color = isDownloaded ? '#10b981' : 'var(--text-secondary)';
            dom.sheetDownloadBtn.title = isDownloaded ? '오프라인 저장됨 (탭하여 삭제)' : '오프라인 저장';
        }
    }

    async function handleDownloadToggle(song) {
        if (!isAndroidNativeApp()) return;
        if (!song || !song.id) return;
        if (state.downloadingIds.has(song.id)) {
            showToast('이미 다운로드가 진행 중입니다.');
            return;
        }

        const isSaved = isSongOffline(song);
        if (isSaved) {
            showAppConfirmModal({
                title: '오프라인 저장소 삭제',
                message: `[${song.title}] 곡을 오프라인 저장소에서 삭제하시겠습니까?`,
                confirmText: '삭제',
                isDestructive: true,
                onConfirm: async () => {
                    await window.OfflineDB.deleteTrack(song.id);
                    showToast(`[${song.title}] 오프라인 저장소에서 삭제되었습니다.`);
                    await refreshOfflineCacheState();
                    syncSheetDownloadButtonState(player.currentSong);
                    renderAllViews();
                }
            });
            return;
        }

        // 다운로드 진행
        state.downloadingIds.add(song.id);
        syncSheetDownloadButtonState(song, 0);
        renderAllViews();
        showToast(`[${song.title}] 오프라인 다운로드를 시작합니다...`);

        try {
            await window.OfflineDB.downloadSong(song, (percent) => {
                syncSheetDownloadButtonState(song, percent);
            });
            showToast(`[${song.title}] 오프라인 보관함에 저장되었습니다!`);
        } catch (err) {
            const hasPc = !!(localStorage.getItem('stellplay_pc_server') || '').trim();
            if (!hasPc && !window.AndroidBridge) {
                showToast(`오프라인 음원 다운로드는 PC 서버 연동(설정 탭)이 필요합니다.`);
            } else {
                showToast(`다운로드 실패: ${err.message || '네트워크 오류'}`);
            }
        } finally {
            state.downloadingIds.delete(song.id);
            await refreshOfflineCacheState();
            syncSheetDownloadButtonState(player.currentSong);
            renderAllViews();
        }
    }

    async function downloadSongsBatch(songs) {
        if (!isAndroidNativeApp()) return;
        if (!songs || songs.length === 0) {
            showToast('다운로드할 곡이 없습니다.');
            return;
        }
        const toDownload = songs.filter(s => s && s.id && !isSongOffline(s) && !state.downloadingIds.has(s.id));
        if (toDownload.length === 0) {
            showToast('선택한 모든 곡이 이미 오프라인 보관함에 있습니다.');
            return;
        }

        showToast(`${toDownload.length}곡 오프라인 다운로드를 시작합니다...`);
        let successCount = 0;
        let failCount = 0;
        let lastErrMsg = '';
        for (let i = 0; i < toDownload.length; i++) {
            const song = toDownload[i];
            state.downloadingIds.add(song.id);
            syncSheetDownloadButtonState(song, 0);
            renderAllViews();
            try {
                await window.OfflineDB.downloadSong(song, (percent) => {
                    syncSheetDownloadButtonState(song, percent);
                });
                successCount++;
            } catch (e) {
                failCount++;
                lastErrMsg = (e && e.message) ? e.message : '네트워크 오류';
            } finally {
                state.downloadingIds.delete(song.id);
            }
        }
        await refreshOfflineCacheState();
        syncSheetDownloadButtonState(player.currentSong);
        renderAllViews();
        if (failCount === 0) {
            showToast(`${successCount}곡 오프라인 다운로드가 완료되었습니다!`);
        } else {
            showToast(`다운로드 완료: ${successCount}곡 성공, ${failCount}곡 실패 (${lastErrMsg})`);
        }
    }

    function handleFavoriteToggle(songId) {
        const idx = state.favorites.indexOf(songId);
        if (idx > -1) {
            state.favorites.splice(idx, 1);
            showToast('보관함에서 제외되었습니다.');
        } else {
            state.favorites.unshift(songId);
            showToast('보관함에 저장되었습니다!');
        }
        localStorage.setItem('stellplay_m_favs', JSON.stringify(state.favorites));
        renderAllViews();
    }

    function renderAllViews() {
        if (state.activeView === 'view-home') {
            renderHomeTracks();
        } else {
            state.homeTracksDirty = true;
        }

        if (state.activeView === 'view-playlists') {
            renderPlaylists();
        } else {
            state.playlistsDirty = true;
        }

        if (state.activeView === 'view-offline') renderOfflineTracks();
        updateQueueBadge();
    }

    // ===================================================================
    // 10. 플레이어 UI 동기화
    // ===================================================================
    // O(1) 재생 행 하이라이트 패치 (전체 DOM 순회·innerHTML 재렌더링 차단)
    let lastHighlightedSongId = null;
    function updatePlayingRowHighlight(songId, isPlayingNow) {
        const nextId = songId || null;
        if (lastHighlightedSongId && lastHighlightedSongId !== nextId) {
            const safePrev = lastHighlightedSongId.replace(/"/g, '\\"');
            document.querySelectorAll(`.m-track-row[data-song-id="${safePrev}"]`).forEach(row => {
                row.classList.remove('playing', 'is-paused');
            });
        }
        if (nextId) {
            const safeNext = nextId.replace(/"/g, '\\"');
            document.querySelectorAll(`.m-track-row[data-song-id="${safeNext}"]`).forEach(row => {
                row.classList.add('playing');
                row.classList.toggle('is-paused', !isPlayingNow);
            });
        }
        lastHighlightedSongId = nextId;
    }

    function updatePlayerUI(song, isOffline) {
        if (!song) return;
        if (dom.miniPlayer) dom.miniPlayer.style.display = 'flex';

        const thumb = `https://img.youtube.com/vi/${song.youtubeId}/hqdefault.jpg`;

        // 미니 플레이어
        dom.miniThumbImg.src = thumb;
        dom.miniTitle.textContent = song.title + (isOffline ? ' [오프라인]' : '');
        dom.miniArtist.textContent = song.artist;

        // 전체화면 시트
        dom.sheetAlbumImg.src = thumb;
        dom.sheetSongTitle.textContent = song.title;
        if (dom.sheetSongArtist) {
            dom.sheetSongArtist.textContent = song.artist + (song.originalArtist ? ' • ' + song.originalArtist : '');
        }
        if (dom.sheetModeBadge) {
            dom.sheetModeBadge.textContent = isOffline ? 'OFFLINE PLAYBACK' : (player.sabiMode ? 'SABI HIGHLIGHT' : 'NOW PLAYING');
            dom.sheetModeBadge.style.color = isOffline ? '#10b981' : (player.sabiMode ? '#f59e0b' : 'var(--text-muted)');
        }

        syncSabiUI();

        // 시트 다운로드 버튼 상태
        syncSheetDownloadButtonState(song);

        // O(1) 이전 재생 행·현재 재생 행 선별 갱신
        updatePlayingRowHighlight(song.id, player ? player.isPlaying : true);

        // 대기열 목록이 열려있거나 태블릿 2분할 모드인 경우 상태 갱신 (전체 재생성 대신 active 클래스만 토글)
        if (dom.queueSheet.classList.contains('open') || (dom.fullscreenSheet.classList.contains('open') && isTabletLayout())) {
            const currentActiveQ = dom.queueList.querySelectorAll('.m-queue-item.active');
            currentActiveQ.forEach(el => el.classList.remove('active'));
            const targetQ = dom.queueList.querySelector(`.m-queue-item[data-index="${player.queueIndex}"]`);
            if (targetQ) {
                targetQ.classList.add('active');
            } else {
                renderMobileQueue();
            }
        }
    }

    function syncSabiUI() {
        const isSabi = !!player.sabiMode;
        if (dom.headerSabiBtn) dom.headerSabiBtn.classList.toggle('active', isSabi);
        if (dom.headerSabiText) dom.headerSabiText.textContent = '사비';
        if (dom.sheetSabiBtn) dom.sheetSabiBtn.classList.toggle('active', isSabi);
        if (dom.sheetModeBadge) {
            dom.sheetModeBadge.textContent = player.isOfflinePlayback ? 'OFFLINE PLAYBACK' : (isSabi ? 'SABI HIGHLIGHT' : 'NOW PLAYING');
            dom.sheetModeBadge.style.color = player.isOfflinePlayback ? '#10b981' : (isSabi ? '#f59e0b' : 'var(--text-muted)');
        }
    }

    function updatePlayButtonUI(isPlaying) {
        const playIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
        const pauseIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;

        dom.miniPlayBtn.innerHTML = isPlaying ? pauseIcon : playIcon;

        const sheetPlayIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
        const sheetPauseIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
        dom.sheetPlayBtn.innerHTML = isPlaying ? sheetPauseIcon : sheetPlayIcon;

        dom.sheetVinylDisc.classList.toggle('spinning', isPlaying);
    }

    const REPEAT_ALL_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
    </svg>`;
    const REPEAT_ONE_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
        <text x="12" y="14.5" font-size="8.5" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none">1</text>
    </svg>`;

    function updateSheetRepeatUI(mode) {
        if (!dom.sheetRepeatBtn) return;
        const rMode = mode || (player ? player.repeatMode : 'all') || 'all';
        if (rMode === 'off') {
            dom.sheetRepeatBtn.classList.remove('active');
            dom.sheetRepeatBtn.style.color = 'var(--text-muted)';
            dom.sheetRepeatBtn.innerHTML = REPEAT_ALL_SVG;
            dom.sheetRepeatBtn.title = '반복 재생: 끔';
        } else if (rMode === 'one') {
            dom.sheetRepeatBtn.classList.add('active');
            dom.sheetRepeatBtn.style.color = 'var(--theme-color)';
            dom.sheetRepeatBtn.innerHTML = REPEAT_ONE_SVG;
            dom.sheetRepeatBtn.title = '반복 재생: 한곡 반복';
        } else {
            dom.sheetRepeatBtn.classList.add('active');
            dom.sheetRepeatBtn.style.color = 'var(--theme-color)';
            dom.sheetRepeatBtn.innerHTML = REPEAT_ALL_SVG;
            dom.sheetRepeatBtn.title = '반복 재생: 전체 반복';
        }
    }

    // ===================================================================
    // 10-1. 설정 뷰: 오디오 캐시 & 크로스페이드 & 데이터 절약 상태 갱신 함수
    // ===================================================================
    function syncCrossfadeSettingsUI() {
        const isCfEnabled = player && player.isCrossfadeEnabled ? player.isCrossfadeEnabled() : true;
        const curCrossfade = Math.max(3, Math.min(15, (player && player.getCrossfade ? player.getCrossfade() : 5) || 5));

        if (dom.crossfadeToggle) dom.crossfadeToggle.checked = isCfEnabled;
        if (dom.crossfadeSliderWrap) {
            dom.crossfadeSliderWrap.style.opacity = isCfEnabled ? '1' : '0.35';
            dom.crossfadeSliderWrap.style.pointerEvents = isCfEnabled ? 'auto' : 'none';
        }
        if (dom.crossfadeBadge) {
            if (isCfEnabled) {
                dom.crossfadeBadge.textContent = `${curCrossfade}초`;
                dom.crossfadeBadge.style.color = 'var(--color-green)';
                dom.crossfadeBadge.style.background = 'rgba(16,185,129,0.15)';
            } else {
                dom.crossfadeBadge.textContent = '꺼짐';
                dom.crossfadeBadge.style.color = 'var(--text-muted)';
                dom.crossfadeBadge.style.background = 'rgba(255,255,255,0.08)';
            }
        }
        if (dom.crossfadeSlider) {
            dom.crossfadeSlider.value = curCrossfade;
            dom.crossfadeSlider.disabled = !isCfEnabled;
        }
    }

    function updateSettingsCacheInfo() {
        syncCrossfadeSettingsUI();
        if (!isAndroidNativeApp()) return;
        if (dom.cacheSizeBadge) {
            const bytes = (player && typeof player.getAudioCacheSize === 'function') ? player.getAudioCacheSize() : 0;
            const mb = (bytes / (1024 * 1024)).toFixed(1);
            dom.cacheSizeBadge.textContent = `${mb} MB / 500 MB`;
        }

        // 음질 및 데이터 모드 상태 표시
        const curQuality = player.getAudioQuality();
        if (dom.dataSaverStatus) {
            if (curQuality === 'high_always') {
                dom.dataSaverStatus.textContent = '항상 고음질';
                dom.dataSaverStatus.style.background = 'rgba(245, 158, 11, 0.15)';
                dom.dataSaverStatus.style.color = '#f59e0b';
            } else if (curQuality === 'wifi_only') {
                dom.dataSaverStatus.textContent = 'Wi-Fi만 고음질';
                dom.dataSaverStatus.style.background = 'rgba(56, 189, 248, 0.15)';
                dom.dataSaverStatus.style.color = '#38bdf8';
            } else {
                dom.dataSaverStatus.textContent = '데이터 절약';
                dom.dataSaverStatus.style.background = 'rgba(16, 185, 129, 0.15)';
                dom.dataSaverStatus.style.color = 'var(--color-green)';
            }
        }
        if (dom.qualityBtns) {
            dom.qualityBtns.forEach(btn => {
                const q = btn.dataset.quality;
                const isActive = q === curQuality;
                btn.classList.toggle('active', isActive);
                btn.style.background = isActive ? 'var(--theme-color)' : 'rgba(255,255,255,0.06)';
                btn.style.color = isActive ? '#fff' : 'var(--text-secondary)';
                btn.style.border = isActive ? 'none' : '1px solid var(--border-glass)';
                btn.style.fontWeight = isActive ? '700' : '600';
            });
        }
    }

    // ===================================================================
    // 11. 이벤트 리스너 바인딩 (외부 스코프 공유 헬퍼 포함)
    // ===================================================================
    let splitCloseTimer = null;

    function dockYouTubePlayer(isDocked) {
        const wrap = document.getElementById('m-youtube-player-wrap');
        const sheetBox = dom.sheetVideoBox || document.getElementById('m-sheet-video-box');
        if (sheetBox) {
            sheetBox.classList.toggle('active-video', !!isDocked);
        }
        if (wrap) {
            wrap.classList.toggle('docked', !!isDocked);
        }
    }

    function closeMobilePlayerSheet(fromDragEnd = false) {
        if (typeof window.toggleVideoFullscreen === 'function') {
            window.toggleVideoFullscreen(false);
        }
        const fsSheet = dom.fullscreenSheet || document.getElementById('m-fullscreen-sheet');
        if (!fsSheet) return;
        const splitActive = isTabletLayout() && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet;
        if (!fromDragEnd && fsSheet.classList.contains('closing-split')) {
            return;
        }
        if (splitCloseTimer) {
            clearTimeout(splitCloseTimer);
            splitCloseTimer = null;
        }
        const finalizeCloseImmediate = () => {
            fsSheet.style.transition = 'none';
            if (dom.queueSheet) dom.queueSheet.style.transition = 'none';
            fsSheet.classList.remove('open', 'closing-split');
            syncNativeUiLayer();
            requestAnimationFrame(() => {
                fsSheet.style.transform = '';
                fsSheet.style.transition = '';
                if (dom.queueSheet) {
                    dom.queueSheet.style.transform = '';
                    dom.queueSheet.style.transition = '';
                }
            });
        };
        if (!fromDragEnd && splitActive && fsSheet.classList.contains('open')) {
            fsSheet.classList.add('closing-split');
            fsSheet.style.transition = 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)';
            fsSheet.style.transform = 'translate3d(0, 100%, 0)';
            dom.queueSheet.style.transition = 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)';
            dom.queueSheet.style.transform = 'translate3d(0, 100%, 0)';
            dockYouTubePlayer(false);
            splitCloseTimer = setTimeout(() => {
                splitCloseTimer = null;
                finalizeCloseImmediate();
            }, 290);
            return;
        }
        if (fromDragEnd) {
            finalizeCloseImmediate();
            dockYouTubePlayer(false);
            return;
        }
        // 세로(단일) 모드 버튼 닫기: GPU 레이어 유지(visibility/translate3d)로 깜빡임 제거
        fsSheet.style.transform = '';
        fsSheet.style.transition = '';
        fsSheet.classList.remove('open', 'closing-split');
        syncNativeUiLayer();
        if (dom.queueSheet) {
            dom.queueSheet.style.transition = 'none';
            dom.queueSheet.style.transform = '';
            requestAnimationFrame(() => {
                if (dom.queueSheet) dom.queueSheet.style.transition = '';
            });
        }
        dockYouTubePlayer(false);
    }
    window.closeMobilePlayerSheet = closeMobilePlayerSheet;

    function closeHiddenSongsModal() {
        const modal = dom.modalHiddenSongs || document.getElementById('m-modal-hidden-songs');
        if (modal) modal.classList.remove('open');
    }

    function bindEvents() {
        // 하단 탭 전환 (0ms 즉각 반응 터치 & 중복 클릭 방지 & 불필요한 DOM 재렌더링 제거)
        dom.tabBtns.forEach(btn => {
            let lastTabTouchTime = 0;
            function activateTab() {
                let targetViewId = btn.dataset.view;
                if (targetViewId === 'view-offline' && !isAndroidNativeApp()) {
                    targetViewId = 'view-home';
                }
                // 이미 홈 탭인 상태에서 홈 탭을 다시 누르면 열려 있던 검색창 자동 닫기 및 초기화
                if (state.activeView === targetViewId) {
                    if (targetViewId === 'view-home' && state.isSearchOpen && typeof window.__toggleHomeSearchDrawer === 'function') {
                        window.__toggleHomeSearchDrawer(false);
                    }
                    return;
                }
                state.activeView = targetViewId;

                dom.tabBtns.forEach(b => b.classList.toggle('active', b.dataset.view === targetViewId));
                dom.viewSections.forEach(sec => sec.classList.toggle('active', sec.id === targetViewId));

                // 홈으로 돌아오거나 다른 탭으로 이동 시 열려 있던 검색창 정리
                if (state.isSearchOpen && typeof window.__toggleHomeSearchDrawer === 'function') {
                    window.__toggleHomeSearchDrawer(false);
                } else if (dom.searchInput && document.activeElement === dom.searchInput) {
                    try { dom.searchInput.blur(); } catch (_) {}
                }

                if (targetViewId === 'view-offline') {
                    if (isAndroidNativeApp()) {
                        refreshOfflineCacheState().then(() => renderOfflineTracks());
                    }
                }
                else if (targetViewId === 'view-playlists') {
                    if (!state.playlistsRendered || state.playlistsDirty) {
                        renderPlaylists();
                        state.playlistsRendered = true;
                        state.playlistsDirty = false;
                    }
                }
                else if (targetViewId === 'view-home') {
                    // 이미 홈 화면 트랙들이 렌더링되어 있으면 DOM을 파괴/재구축하지 않고 0ms로 즉각 표시
                    if (!dom.trackListHome || dom.trackListHome.children.length === 0 || state.homeTracksDirty) {
                        renderHomeTracks();
                        state.homeTracksDirty = false;
                    }
                }
                else if (targetViewId === 'view-settings') {
                    if (isAndroidNativeApp()) {
                        refreshOfflineCacheState();
                        updateSettingsCacheInfo();
                    }
                    syncCrossfadeSettingsUI();
                    const ytHostChk = document.getElementById('m-yt-standard-host-toggle');
                    if (ytHostChk && window.StorageManager && typeof window.StorageManager.getSettings === 'function') {
                        try {
                            const s = window.StorageManager.getSettings();
                            ytHostChk.checked = !!(s && s.ytStandardHost);
                        } catch (_) {}
                    }
                }
            }

            btn.addEventListener('touchstart', (e) => {
                lastTabTouchTime = Date.now();
                if (e.touches && e.touches.length > 0) {
                    markFastInteraction(e.touches[0].clientX, e.touches[0].clientY);
                }
                activateTab();
            }, { passive: true });

            btn.addEventListener('click', (e) => {
                if (Date.now() - lastTabTouchTime < 450) {
                    e.preventDefault();
                    return;
                }
                activateTab();
            });
        });

        // 트랙 리스트 터치 및 클릭 이벤트 위임 (합성 클릭 지연 없는 0ms 즉각 탭 + 꾹 눌러 선택모드 진입)
        function bindFastTrackList(container, getSongsFn, selectModeType = null) {
            if (!container) return;
            let startX = 0, startY = 0, startTime = 0;
            let startWinScrollY = 0, startContainerScrollTop = 0, scrollHost = null;
            let hasMoved = false, isCanceled = false, wasScrollingAtStart = false;
            let longPressTimer = null;
            let longPressRow = null;
            let longPressTriggered = false;
            let lastLongPressTime = 0;
            let targetRow = null;
            let lastFastTapTime = 0;

            const findScrollParent = (el) => {
                let cur = el;
                while (cur && cur !== document.documentElement) {
                    if (cur.scrollHeight > cur.clientHeight + 2) return cur;
                    cur = cur.parentElement;
                }
                return document.scrollingElement || document.body;
            };

            const isInSelectMode = () => {
                if (selectModeType === 'home') return !!state.isMultiSelectHome;
                if (selectModeType === 'offline') return !!state.isOfflineSelectMode;
                if (selectModeType === 'playlist') return !!state.isPlaylistSelectMode;
                return false;
            };

            const enterSelectWithRow = (row) => {
                if (!row || !selectModeType) return;
                const songs = getSongsFn() || [];
                const idx = parseInt(row.dataset.index, 10);
                const songId = row.dataset.id
                    || row.querySelector('.m-custom-checkbox')?.dataset?.id
                    || row.querySelector('.m-btn-track-menu')?.dataset?.id
                    || (songs[idx] ? songs[idx].id : null);
                if (!songId) return;

                try {
                    if (navigator.vibrate) navigator.vibrate(18);
                } catch (_) {}

                if (selectModeType === 'home') {
                    if (!state.isMultiSelectHome) toggleHomeMultiSelect(true);
                    if (!state.selectedSongIds.has(songId)) toggleSongSelection(songId);
                } else if (selectModeType === 'offline') {
                    if (!state.isOfflineSelectMode) toggleOfflineSelectMode(true);
                    if (!state.offlineSelectedSongIds.has(songId)) toggleOfflineSongSelection(songId);
                } else if (selectModeType === 'playlist') {
                    if (!state.isPlaylistSelectMode) togglePlaylistSelectMode(true);
                    if (!state.playlistSelectedSongIds.has(songId)) togglePlaylistSongSelection(songId);
                }
            };

            const clearLongPress = () => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
                if (longPressRow) {
                    longPressRow.classList.remove('long-pressing');
                    longPressRow = null;
                }
            };

            const startLongPressWatch = (row, originTarget) => {
                clearLongPress();
                longPressTriggered = false;
                if (!selectModeType || !row || isInSelectMode()) return;
                if (originTarget && originTarget.closest('.m-track-actions, button, .m-playlist-handle')) return;
                longPressRow = row;
                longPressTimer = setTimeout(() => {
                    longPressTimer = null;
                    if (hasMoved || isCanceled || !targetRow) {
                        clearLongPress();
                        return;
                    }
                    longPressTriggered = true;
                    lastLongPressTime = Date.now();
                    const pickedRow = longPressRow;
                    clearLongPress();
                    targetRow = null;
                    enterSelectWithRow(pickedRow);
                }, 460);
                setTimeout(() => {
                    if (longPressTimer && longPressRow) {
                        longPressRow.classList.add('long-pressing');
                    }
                }, 110);
            };

            // 터치 순간(pointerdown) URL 선행 프리페치 (오프라인/다중선택/액션 버튼 제외)
            container.addEventListener('pointerdown', (e) => {
                if (selectModeType === 'offline') return;
                if (state.isMultiSelectHome || state.isOfflineSelectMode || state.isPlaylistSelectMode) return;
                if (e.target && e.target.closest('.m-track-actions, .m-custom-checkbox, .m-track-select-box')) return;
                const row = e.target && e.target.closest('.m-track-row');
                if (!row) return;
                const songId = row.dataset.songId;
                if (!songId) return;
                const songs = typeof getSongsFn === 'function' ? getSongsFn() : (getSongsFn || state.currentHomeSongs || []);
                const song = (songs && songs.find(s => s.id === songId)) || null;
                if (song) requestTouchPrefetch(song);
            }, { passive: true });

            container.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) {
                    isCanceled = true;
                    targetRow = null;
                    clearLongPress();
                    return;
                }
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                startTime = Date.now();
                startWinScrollY = window.scrollY;
                scrollHost = findScrollParent(container);
                startContainerScrollTop = scrollHost ? scrollHost.scrollTop : 0;
                hasMoved = false;
                isCanceled = false;
                wasScrollingAtStart = (Date.now() - lastGlobalScrollTime < 150);
                targetRow = e.target.closest('.m-track-row');
                if (targetRow && !wasScrollingAtStart) {
                    startLongPressWatch(targetRow, e.target);
                }
            }, { passive: true });

            container.addEventListener('touchmove', (e) => {
                if (!targetRow || e.touches.length !== 1) return;
                const dx = Math.abs(e.touches[0].clientX - startX);
                const dy = Math.abs(e.touches[0].clientY - startY);
                if (dx > 8 || dy > 8) {
                    hasMoved = true;
                    targetRow = null;
                    clearLongPress();
                }
            }, { passive: true });

            container.addEventListener('touchcancel', () => {
                isCanceled = true;
                targetRow = null;
                clearLongPress();
            }, { passive: true });

            container.addEventListener('touchend', (e) => {
                clearLongPress();
                if (longPressTriggered || Date.now() - lastLongPressTime < 450) {
                    longPressTriggered = false;
                    if (e.cancelable) e.preventDefault();
                    e.stopPropagation();
                    targetRow = null;
                    return;
                }
                if (!targetRow || isCanceled || hasMoved || e.changedTouches.length === 0) {
                    targetRow = null;
                    return;
                }
                const touch = e.changedTouches[0];
                const dx = Math.abs(touch.clientX - startX);
                const dy = Math.abs(touch.clientY - startY);
                const elapsed = Date.now() - startTime;
                const winMoved = Math.abs(window.scrollY - startWinScrollY);
                const boxMoved = scrollHost ? Math.abs(scrollHost.scrollTop - startContainerScrollTop) : 0;
                const recentlyScrolled = (Date.now() - lastGlobalScrollTime < 150);

                // 오인 터치 방지: 스크롤 중이거나 8px 초과 이동 시 탭 판정 무시
                if (!wasScrollingAtStart && !recentlyScrolled && winMoved < 3 && boxMoved < 3 && dx < 8 && dy < 8 && elapsed < 380) {
                    lastFastTapTime = Date.now();
                    if (e.cancelable) e.preventDefault();
                    markFastInteraction(touch.clientX, touch.clientY);
                    handleTrackContainerClick(e, getSongsFn);
                }
                targetRow = null;
            }, { passive: false });

            if (selectModeType) {
                container.addEventListener('mousedown', (e) => {
                    if (e.button !== 0) return;
                    startX = e.clientX;
                    startY = e.clientY;
                    hasMoved = false;
                    isCanceled = false;
                    targetRow = e.target.closest('.m-track-row');
                    if (targetRow) startLongPressWatch(targetRow, e.target);
                });
                container.addEventListener('mousemove', (e) => {
                    if (!longPressTimer) return;
                    if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) {
                        hasMoved = true;
                        clearLongPress();
                    }
                });
                container.addEventListener('mouseup', () => {
                    clearLongPress();
                });
                container.addEventListener('mouseleave', () => {
                    clearLongPress();
                });
                container.addEventListener('contextmenu', (e) => {
                    if (e.target.closest('.m-track-row')) {
                        e.preventDefault();
                    }
                });
            }

            container.addEventListener('click', (e) => {
                if (longPressTriggered || Date.now() - lastLongPressTime < 450) {
                    longPressTriggered = false;
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                if (hasMoved || (Date.now() - lastGlobalScrollTime < 120)) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                if (Date.now() - lastFastTapTime < 450) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                handleTrackContainerClick(e, getSongsFn);
            });
        }

        bindFastTrackList(dom.trackListHome, () => state.currentHomeSongs || getFilteredSongs(), 'home');
        bindFastTrackList(dom.trackListOffline, () => state.currentOfflineSongs || [], 'offline');
        bindFastTrackList(dom.trackListSabi, () => state.currentSabiSongs || []);
        bindFastTrackList(dom.detailPlaylistTracks, () => state.currentPlaylistTracks || [], 'playlist');
        bindFastTrackList(dom.moodTrackList, () => currentMoodSongs || []);

        // 커스텀 정렬 드롭다운 (최신순 / 오래된순 / 가나다순 - 홈 · 오프라인 통합 동기화)
        const SORT_LABELS = { latest: '최신순', oldest: '오래된순', title: '가나다순' };
        function syncSingleSortMenu(labelEl, menuEl, v) {
            if (labelEl) labelEl.textContent = SORT_LABELS[v] || '최신순';
            if (menuEl) {
                menuEl.querySelectorAll('.m-sort-option').forEach(opt => {
                    const isAct = opt.dataset.sort === v;
                    opt.classList.toggle('active', isAct);
                    opt.setAttribute('aria-selected', isAct ? 'true' : 'false');
                });
            }
        }
        function syncSortDropdownUI(val) {
            const v = val || 'latest';
            if (dom.sortSelect) dom.sortSelect.value = v;
            syncSingleSortMenu(dom.sortDropdownLabel, dom.sortDropdownMenu, v);
            syncSingleSortMenu(dom.offlineSortDropdownLabel, dom.offlineSortDropdownMenu, v);
        }
        syncSortDropdownUI(state.sortOrder || 'latest');

        function bindSortDropdownControl(btnEl, wrapEl, menuEl) {
            if (btnEl && wrapEl) {
                btnEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const isOpen = wrapEl.classList.toggle('open');
                    btnEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                });
                document.addEventListener('click', (e) => {
                    if (!wrapEl.contains(e.target)) {
                        wrapEl.classList.remove('open');
                        btnEl.setAttribute('aria-expanded', 'false');
                    }
                });
            }
            if (menuEl) {
                menuEl.querySelectorAll('.m-sort-option').forEach(opt => {
                    opt.addEventListener('click', () => {
                        const nextVal = opt.dataset.sort || 'latest';
                        state.sortOrder = nextVal;
                        syncSortDropdownUI(nextVal);
                        if (wrapEl) wrapEl.classList.remove('open');
                        if (btnEl) btnEl.setAttribute('aria-expanded', 'false');
                        renderAllViews();
                    });
                });
            }
        }

        bindSortDropdownControl(dom.sortDropdownBtn, dom.sortDropdownWrap, dom.sortDropdownMenu);
        bindSortDropdownControl(dom.offlineSortDropdownBtn, dom.offlineSortDropdownWrap, dom.offlineSortDropdownMenu);
        if (dom.sortSelect) {
            dom.sortSelect.addEventListener('change', (e) => {
                state.sortOrder = e.target.value;
                syncSortDropdownUI(state.sortOrder);
                renderAllViews();
            });
        }

        // 현재 필터링된 곡 랜덤/셔플 재생 버튼
        if (dom.btnRandomPlayFiltered) {
            dom.btnRandomPlayFiltered.addEventListener('click', () => {
                const songs = getFilteredSongs();
                if (songs.length === 0) {
                    showToast('현재 조건에 재생할 수 있는 곡이 없습니다.');
                    return;
                }
                const shuffled = [...songs];
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                player.setQueue(shuffled, 0, true);
                showToast(`${songs.length}곡을 셔플 재생합니다.`);
            });
        }

        // 분위기 & 바이브 추천 프리셋 설정 (동적 라이브러리 평가)
        const MOOD_PRESETS = {
            upbeat: {
                id: 'upbeat',
                title: '파워풀',
                icon: '#fb7185',
                desc: '강렬한 비트와 폭발적인 락 & 고음 보컬 컬렉션',
                keywords: [
                    'hit on shot', 'king', '에고 록', 'ego rock', 'star walkin', 'w●rk', 'apt.', 'apt ', '아이덴티티',
                    '역몽', 'joker', '숙명', '언노운 마더구스', 'phony', '히비카세', 'hibikase', '왕가는 이상해',
                    '절대적대', '자이언트', 'giant', 'god-ish', '신인류', '불꽃', 'flame', 'kick back', '괴수',
                    'chu-bura', 'adrenaline', 'rock', 'metal', 'power', 'fire', 'blast', 'shout',
                    'battle', 'chouwa', 'overdose', '격정', '폭발', '뜨거워', 'blaze', 'ignition', 'revolution',
                    '카르마', 'karma', 'ready to', 'unravel', 'vampire', '우타카타', '괴도', '골리앗', 'goliath',
                    '패배자', '로스트원의 호곡', '천본앵', '뇌융해', '멜트다운', '아지랑이 데이즈', '육조 년',
                    '롤링걸', 'rolling girl', '월즈 엔드 댄스홀', '신시대', '역광', 'tot musica', '괴수의 꽃노래',
                    'black rock shooter', '블랙 록 슈터', '텔레캐스터', 'telecaster', 'monster',
                    'bocca della verità', '보카 델라 베리타', '엔비 베이비', 'envy baby', '더블 래리어트', 'double lariat',
                    '하우투 세계정복', '아우터 사이언스', '러브 카오틱', '불협화음', '노심융해', '고스트 룰', 'ghost rule',
                    '히바나', 'hibana', '판도라', '충동', '질주', '개화', '치사', '괴물', '괴수', 'bloodulator', '통증'
                ],
                exclude_titles: ['점묘', '사요나라', '자장가', '마음악보', 'dear my fairy', '편지', '눈물', '소나기', '취중진담']
            },
            chill: {
                id: 'chill',
                title: '감성힐링',
                icon: '#a78bfa',
                desc: '새벽 감성과 따뜻한 위로를 전하는 잔잔한 발라드',
                keywords: [
                    '점묘의 노래', '잿빛과 푸름', '여로', '별자리', '히로인', '그저 네게 맑아라', 'dear my fairy',
                    '마음악보', '8.32', 'leo', 'constel', '사요나라', '산호초', 'melt', '야화', '소녀a',
                    '호시아이', '마음 예보', '편지', '새벽', '달빛', '눈물', '기억', 'acoustic', 'ballad',
                    'snow', '위로', '겨울', '가을', '추억', '개화', '치사',
                    '어쿠스틱', '잔잔', '위안', '포근', '소나기', '노스탤지어', 'nostalgia', '꽃길',
                    '너에게 닿기를', '바람기억', '눈의 꽃', '취중진담', '야상곡', 'moon', '달밤',
                    '그리움', '회상', 'quiet', 'calm', 'peace', 'sleep', 'dream signal',
                    '푸른 밤', '새벽달', '플라네타륨', 'planetarium', '첫눈', '너를 보내고', '서른 즈음에',
                    '바람이 분다', '안개', '기억을 걷는 시간', '우주 비행사의 노래', '마음', '밤하늘',
                    '비와 당신', '비가 내리는 날에는', '소녀', '너의 모든 순간', '스물다섯', '시간을 달리는 소녀'
                ],
                exclude_titles: ['rock', 'metal', 'kick back', '불꽃', 'god-ish', 'king', '신인류', 'hit on shot', 'w●rk', 'apt']
            },
            bright: {
                id: 'bright',
                title: '청량상쾌',
                icon: '#34d399',
                desc: '맑고 투명한 청춘 에너지, 밝고 희망찬 멜로디',
                keywords: [
                    'milky way', 'stars align', 'our tales', '유성우', 'summertime', '마음 예보', '보석과 어린 용',
                    '네가 아니면 안 될 것 같아', '꿈의 신호', '봄꿈', 'step back', '달빛천사', '너의 이름은', 'shine',
                    'summer', '청춘', '바다', '하늘', '바람', '햇살', 'smile', '희망',
                    'rainbow', 'lulala', 'colorful', 'strokes', 'cliché', '기적', 'fly', '날개', 'sparkle',
                    'spring', 'fresh', '푸른 하늘', '초여름', '드라이브', '행복', '설렘', '청량', '청춘가', '상큼',
                    'sparkling', 'twinkle', 'starlight', '하늘바라기', '비행기', '여행', 'blue bird',
                    '햇살처럼', '너와 나의 이야기', '해피 신디사이저', '푸른 하늘의 랩소디', '스마일', '피크닉', '스파클'
                ],
                exclude_titles: ['dark', 'gloom', '슬픔', '비극', '절망', 'metal', 'doom', '폭발', '우울', '언노운 마더구스']
            },
            groovy: {
                id: 'groovy',
                title: '그루비',
                icon: '#f472b6',
                desc: '트렌디한 비트와 감각적인 리듬, R&B & 힙합 스타일',
                keywords: [
                    'golden', 'apt', 'beyond the way', 'joker', 'w●rk', '야화', 'jane doe', 'lonely universe',
                    'getcha', 'trash', '분리수거단', '도쿄 플래시', 'groove', 'r&b', 'funk', 'hip hop', 'hiphop',
                    'dance', 'trap', 'bounce', 'city pop', 'club', 'trendy', 'plastic love', 'stay with me',
                    'mayonaka no door', 'telecaster b-boy', '스마트폰', 'chupa', '신인류', 'god-ish', '러브 카오틱',
                    '리듬', '그루브', '바운스', 'hush trap', 'dancehall', '시티', 'night tempo', 'hype', '미드나잇',
                    '찰나', 'city pop', '오버도즈', 'overdose', '루머', 'rumor', '댄스', 'beat'
                ],
                exclude_titles: ['ballad', '자장가', '동요', '어쿠스틱 잔잔', '눈물', '이별', '최종화', 'drivers license']
            },
            cute: {
                id: 'cute',
                title: '큐트',
                icon: '#f9a8d4',
                desc: '사랑스럽고 통통 튀는 요정들의 깜찍한 보이스',
                keywords: [
                    '팝핀 캔디', 'onegai darling', '오네가이 달링', 'chewing luv', '악마가 아닌걸', '네, 기꺼이', '해피 신디사이저',
                    '텔레파시', '당신의 연인이 되고 싶어', '쿵쿵', 'booo', 'choco', '초코', '프랑크', 'frank', 'cute',
                    'candy', 'sweet', '귀여운', '요정', '하트', 'magic', 'lulala',
                    '애교', '발랄', '러블리', '달콤', 'chu', '츄', '냥', '고양이', '토끼',
                    'strawberry', '딸기', '케이크', 'pink', '핑크', '슈가', 'sugar', 'marshmallow',
                    '스위트', 'maid my way', '애교송', '큐티', '귀여워', '소악마', '마법소녀', '두근두근',
                    'berry verry strawberry', '퐁퐁', '냥냥', '달링', '오시노코', '최애의 아이', '아이돌', '사인파'
                ],
                exclude_titles: ['death', 'metal', '비극', '절망', '괴수', '폭발', '격정', '어둠', '록', '사랑해줘']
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
                if (detectSongMood(song) === moodKey) {
                    result.push(song);
                }
            });

            return result;
        }

        function rollRandomMoodPlaylist(moodKey, count = 20) {
            const pool = getMoodCandidates(moodKey);
            const shuffled = [...pool];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled.slice(0, Math.min(count, shuffled.length));
        }

        function renderMoodTrackList() {
            if (!dom.moodTrackList) return;
            dom.moodTrackList.innerHTML = '';
            const frag = document.createDocumentFragment();
            currentMoodSongs.forEach((song, idx) => {
                frag.appendChild(createTrackRowElement(song, currentMoodSongs, idx));
            });
            dom.moodTrackList.appendChild(frag);
        }

        function openMoodPicker() {
            if (dom.modalMoodDetail) dom.modalMoodDetail.classList.remove('open');
            if (dom.modalMoodPicker) dom.modalMoodPicker.classList.add('open');
        }

        function closeMoodPicker() {
            if (dom.modalMoodPicker) dom.modalMoodPicker.classList.remove('open');
        }

        function openMoodDetail(moodKey) {
            const preset = MOOD_PRESETS[moodKey];
            if (!preset) return;
            currentMoodKey = moodKey;
            currentMoodPreset = preset;

            // 1단계 장르 선택 창을 닫고 2단계 20곡 추천 창으로 전환
            closeMoodPicker();

            // 실시간 전체 곡 풀에서 신선한 랜덤 플레이리스트 20곡 생성
            currentMoodSongs = rollRandomMoodPlaylist(moodKey, 20);

            if (dom.moodModalIcon) { dom.moodModalIcon.textContent = ''; dom.moodModalIcon.style.background = preset.icon || 'var(--theme-color)'; }
            if (dom.moodModalTitle) dom.moodModalTitle.textContent = `${preset.title} (${currentMoodSongs.length}곡 추천)`;
            if (dom.moodModalSub) dom.moodModalSub.textContent = `${preset.desc}`;

            renderMoodTrackList();

            if (dom.modalMoodDetail) dom.modalMoodDetail.classList.add('open');
        }

        function closeMoodDetail(returnToPicker = true) {
            if (dom.modalMoodDetail) dom.modalMoodDetail.classList.remove('open');
            if (returnToPicker) {
                openMoodPicker();
            }
        }

        window.__moodModals = { openMoodPicker, closeMoodPicker, closeMoodDetail };

        if (dom.btnOpenMoodHome) {
            dom.btnOpenMoodHome.addEventListener('click', () => openMoodPicker());
        }
        if (dom.btnCloseMoodPicker) {
            dom.btnCloseMoodPicker.addEventListener('click', () => closeMoodPicker());
        }
        if (dom.modalMoodPicker) {
            dom.modalMoodPicker.addEventListener('click', (e) => {
                if (e.target === dom.modalMoodPicker || e.target.classList.contains('modal-backdrop')) {
                    closeMoodPicker();
                }
            });
        }

        document.querySelectorAll('.mood-picker-btn, .mood-chip-card').forEach(card => {
            card.addEventListener('click', () => {
                const mood = card.dataset.mood;
                openMoodDetail(mood);
            });
        });

        if (dom.btnCloseMoodModal) dom.btnCloseMoodModal.addEventListener('click', () => closeMoodDetail(true));
        if (dom.modalMoodDetail) {
            dom.modalMoodDetail.addEventListener('click', (e) => {
                if (e.target === dom.modalMoodDetail || e.target.classList.contains('modal-backdrop')) {
                    closeMoodDetail(true);
                }
            });
        }

        // 다른 추천곡으로 새로고침 버튼
        if (dom.btnMoodRefresh) {
            dom.btnMoodRefresh.addEventListener('click', () => {
                if (!currentMoodKey) return;
                currentMoodSongs = rollRandomMoodPlaylist(currentMoodKey, 20);
                if (dom.moodModalTitle && currentMoodPreset) {
                    dom.moodModalTitle.textContent = `${currentMoodPreset.title} (${currentMoodSongs.length}곡 추천)`;
                }
                renderMoodTrackList();
                showToast(`새로운 '${currentMoodPreset ? currentMoodPreset.title : '분위기'}' 추천 곡 목록을 불러왔습니다!`);
            });
        }

        if (dom.btnMoodPlayAll) {
            dom.btnMoodPlayAll.addEventListener('click', () => {
                if (!currentMoodSongs || currentMoodSongs.length === 0) return;
                player.setQueue(currentMoodSongs, 0, true);
                showToast(`'${currentMoodPreset ? currentMoodPreset.title : '분위기'}' ${currentMoodSongs.length}곡을 재생합니다.`);
                closeMoodDetail(false);
                closeMoodPicker();
            });
        }

        if (dom.btnMoodSavePlaylist) {
            dom.btnMoodSavePlaylist.addEventListener('click', () => {
                if (!currentMoodSongs || currentMoodSongs.length === 0) return;
                const plName = `${currentMoodPreset.title} 믹스`;
                const songIds = currentMoodSongs.map(s => s.id);
                const newPl = StorageManager.createPlaylist(plName, songIds);
                if (newPl) {
                    showToast(`'${plName}' 재생목록이 생성되었습니다!`);
                    renderPlaylists();
                }
            });
        }

        // 재생목록 탭 리스트/갤러리 보기 전환 버튼
        if (dom.btnTogglePlaylistView) {
            dom.btnTogglePlaylistView.addEventListener('click', () => {
                state.playlistViewMode = (state.playlistViewMode === 'gallery') ? 'list' : 'gallery';
                try {
                    localStorage.setItem('stellplay_playlist_view_mode', state.playlistViewMode);
                } catch (_) {}
                renderPlaylists();
            });
        }

        // 분류 및 필터 바텀시트 팝업 이벤트
        if (dom.btnOpenFilterModal) {
            dom.btnOpenFilterModal.addEventListener('click', () => openFilterSheet());
        }
        if (dom.btnCloseFilterSheet) {
            dom.btnCloseFilterSheet.addEventListener('click', () => closeFilterSheet());
        }
        if (dom.filterBackdrop) {
            dom.filterBackdrop.addEventListener('click', () => closeFilterSheet());
        }
        if (dom.btnFilterApply) {
            dom.btnFilterApply.addEventListener('click', () => closeFilterSheet());
        }
        if (dom.btnFilterReset) {
            dom.btnFilterReset.addEventListener('click', () => resetAllFilters());
        }
        if (dom.activeFilterSummary) {
            dom.activeFilterSummary.addEventListener('click', () => {
                resetAllFilters();
                showToast('분류 및 필터가 초기화되었습니다.');
            });
        }
        if (dom.filterMoodPills) {
            dom.filterMoodPills.forEach(pill => {
                pill.addEventListener('click', () => {
                    const mk = pill.dataset.mood;
                    if (!mk) return;
                    // 분위기는 단일 선택(토글) 방식으로 동작
                    if (state.selectedMoods.has(mk)) {
                        state.selectedMoods.clear();
                    } else {
                        state.selectedMoods.clear();
                        state.selectedMoods.add(mk);
                    }
                    syncFilterSheetUI();
                    renderAllViews();
                });
            });
        }

        // 커스텀 아티스트/그룹 탭 추가·수정 모달 및 설정 관리 이벤트
        if (dom.btnAddCustomGroup) {
            dom.btnAddCustomGroup.addEventListener('click', () => openCustomGroupModal(null));
        }
        if (dom.settingsAddCustomGroup) {
            dom.settingsAddCustomGroup.addEventListener('click', () => openCustomGroupModal(null));
        }
        if (dom.btnResetBuiltinColors) {
            dom.btnResetBuiltinColors.addEventListener('click', () => {
                state.tabColorOverrides = {};
                saveTabColorOverrides({});
                renderFilterGroupTabs();
                syncFilterSheetUI();
                renderSettingsFilterManager();
                applyMemberTheme(state.selectedSub || state.selectedMajor || 'all');
                showToast('기본 탭 및 기수 색상이 초기값으로 복원되었습니다.');
            });
        }
        if (dom.btnCustomGroupColor) {
            dom.btnCustomGroupColor.addEventListener('click', () => {
                const curHex = (dom.inputCustomGroupColor?.value || '#7c5cfc');
                openInAppColorPicker({
                    title: '분류 탭 색상 설정',
                    initialHex: curHex,
                    defaultHex: '#7c5cfc',
                    onSelect: (hex) => {
                        if (dom.inputCustomGroupColor) dom.inputCustomGroupColor.value = hex;
                        if (dom.customGroupColorHex) dom.customGroupColorHex.textContent = hex.toUpperCase();
                        renderCustomGroupSwatches(hex);
                    }
                });
            });
        }
        if (dom.btnCustomSubColor) {
            dom.btnCustomSubColor.addEventListener('click', () => {
                const curHex = (dom.inputCustomSubColor?.value || '#38bdf8');
                openInAppColorPicker({
                    title: '하위 메뉴 색상 설정',
                    initialHex: curHex,
                    defaultHex: '#38bdf8',
                    onSelect: (hex) => {
                        if (dom.inputCustomSubColor) dom.inputCustomSubColor.value = hex;
                        if (dom.btnCustomSubColor) dom.btnCustomSubColor.style.background = hex;
                    }
                });
            });
        }
        if (dom.btnAddCustomSub) {
            dom.btnAddCustomSub.addEventListener('click', () => {
                const subName = (dom.inputCustomSubName?.value || '').trim();
                if (!subName) {
                    showToast('하위 메뉴 이름을 입력해주세요.');
                    return;
                }
                const subColor = (dom.inputCustomSubColor?.value || '#38bdf8');
                customGroupDraftSubs.push({
                    id: 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                    name: subName,
                    color: subColor,
                    keywords: [subName]
                });
                if (dom.inputCustomSubName) dom.inputCustomSubName.value = '';
                const nextSubHex = TAB_COLOR_PRESETS[(customGroupDraftSubs.length + 5) % TAB_COLOR_PRESETS.length];
                if (dom.inputCustomSubColor) dom.inputCustomSubColor.value = nextSubHex;
                if (dom.btnCustomSubColor) dom.btnCustomSubColor.style.background = nextSubHex;
                renderCustomGroupDraftSubs();
            });
        }
        if (dom.btnCloseCustomGroup) {
            dom.btnCloseCustomGroup.addEventListener('click', () => closeCustomGroupModal());
        }
        if (dom.btnCancelCustomGroup) {
            dom.btnCancelCustomGroup.addEventListener('click', () => closeCustomGroupModal());
        }
        if (dom.modalCustomGroup) {
            dom.modalCustomGroup.addEventListener('click', (e) => {
                if (e.target === dom.modalCustomGroup || e.target.classList.contains('modal-backdrop')) {
                    closeCustomGroupModal();
                }
            });
        }
        if (dom.formCustomGroup) {
            dom.formCustomGroup.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = (dom.inputCustomGroupName?.value || '').trim();
                if (!name) {
                    showToast('탭 이름을 입력해주세요.');
                    return;
                }
                const editId = (dom.customGroupEditId?.value || '').trim();
                const color = (dom.inputCustomGroupColor?.value || '#7c5cfc');
                const kwRaw = (dom.inputCustomGroupKeywords?.value || '').trim();
                const keywords = kwRaw ? kwRaw.split(',').map(s => s.trim()).filter(Boolean) : [name];
                const chRaw = (document.getElementById('m-custom-group-channels')?.value || '').trim();
                const channels = normalizeCustomChannelsList(chRaw);
                const subItems = customGroupDraftSubs.map(s => ({
                    id: s.id,
                    name: s.name,
                    color: s.color || '#38bdf8',
                    keywords: Array.isArray(s.keywords) && s.keywords.length > 0 ? s.keywords : [s.name]
                }));

                if (editId) {
                    state.customGroups = (state.customGroups || []).map(g =>
                        g.id === editId ? { ...g, name, color, keywords, channels, subItems } : g
                    );
                    saveCustomGroups(state.customGroups);
                    closeCustomGroupModal();
                    renderFilterGroupTabs();
                    syncFilterSheetUI();
                    renderSettingsFilterManager();
                    if (state.selectedGroupTab === editId) {
                        applyCustomAccentTheme(color);
                    }
                    renderAllViews();
                    showToast(`'${name}' 분류 탭이 수정되었습니다.`);
                } else {
                    const newGroup = {
                        id: 'custom-' + Date.now(),
                        name,
                        color,
                        keywords,
                        channels,
                        subItems
                    };
                    state.customGroups = [...(state.customGroups || []), newGroup];
                    saveCustomGroups(state.customGroups);
                    closeCustomGroupModal();
                    renderSettingsFilterManager();
                    selectGroupTab(newGroup.id);
                    showToast(`'${name}' 분류 탭이 추가되었습니다.`);
                }
            });
        }

        // 홈 퀵 액션 바
        if (dom.btnOpenQueueHome) dom.btnOpenQueueHome.addEventListener('click', () => openQueueSheet());
        if (dom.btnOpenAddSongHome) dom.btnOpenAddSongHome.addEventListener('click', () => openAddSongModal());
        if (dom.btnSyncSongsHome) dom.btnSyncSongsHome.addEventListener('click', () => syncNewSongs(true));

        // 홈 복수 선택 액션 (5가지 기능: 목록 추가 / 새 목록 / 현재 대기열 추가 / 숨기기 / 다운로드)
        if (dom.btnToggleMultiselectHome) {
            dom.btnToggleMultiselectHome.addEventListener('click', () => toggleHomeMultiSelect());
        }
        if (dom.btnMultiselectAll) {
            dom.btnMultiselectAll.addEventListener('click', () => {
                const songs = getFilteredSongs();
                const allSelected = songs.length > 0 && songs.every(s => state.selectedSongIds.has(s.id));
                if (allSelected) {
                    state.selectedSongIds.clear();
                } else {
                    songs.forEach(s => state.selectedSongIds.add(s.id));
                }
                updateHomeMultiSelectUI();
            });
        }
        if (dom.btnMultiselectPlay) {
            dom.btnMultiselectPlay.addEventListener('click', () => playSelectedHomeSongs());
        }
        if (dom.btnMultiselectAddPlaylist) {
            dom.btnMultiselectAddPlaylist.addEventListener('click', () => {
                if (state.selectedSongIds.size === 0) {
                    showToast('추가할 곡을 선택해주세요.');
                    return;
                }
                openAddToPlaylistModal(Array.from(state.selectedSongIds));
            });
        }
        if (dom.btnMultiselectCreatePlaylist) {
            dom.btnMultiselectCreatePlaylist.addEventListener('click', () => {
                if (state.selectedSongIds.size === 0) {
                    showToast('새 재생목록에 담을 곡을 선택해주세요.');
                    return;
                }
                const ids = Array.from(state.selectedSongIds);
                toggleHomeMultiSelect(false);
                openCreatePlaylistModal(ids);
            });
        }
        if (dom.btnMultiselectAddQueue) {
            dom.btnMultiselectAddQueue.addEventListener('click', () => {
                if (state.selectedSongIds.size === 0) {
                    showToast('현재 재생목록에 추가할 곡을 선택해주세요.');
                    return;
                }
                const allSongs = window.getAllSongs ? window.getAllSongs() : [];
                const songMap = new Map(allSongs.map(s => [s.id, s]));
                const selectedSongs = Array.from(state.selectedSongIds).map(id => songMap.get(id)).filter(Boolean);
                if (selectedSongs.length === 0) return;

                if (!player.queue || player.queue.length === 0) {
                    player.setQueue(selectedSongs, 0, true);
                } else {
                    selectedSongs.forEach(s => player.queue.push(s));
                    if (typeof player._saveQueueState === 'function') {
                        try { player._saveQueueState(); } catch (_) {}
                    }
                    updateQueueBadge();
                    if (dom.queueSheet && dom.queueSheet.classList.contains('open')) {
                        renderMobileQueue();
                    }
                }
                showToast(`선택한 ${selectedSongs.length}곡을 현재 재생목록에 추가했습니다.`);
                toggleHomeMultiSelect(false);
            });
        }
        if (dom.btnMultiselectHide) {
            dom.btnMultiselectHide.addEventListener('click', () => {
                if (state.selectedSongIds.size === 0) {
                    showToast('숨길 곡을 선택해주세요.');
                    return;
                }
                const ids = Array.from(state.selectedSongIds);
                const allSongs = window.getAllSongs ? window.getAllSongs() : [];
                const songMap = new Map(allSongs.map(s => [s.id, s]));
                showAppConfirmModal({
                    title: '선택한 곡 숨기기',
                    message: `선택한 ${ids.length}곡을 라이브러리에서 숨기시겠습니까?\n(커스텀 등록 곡은 삭제되며, 기본 곡은 설정에서 복원할 수 있습니다)`,
                    confirmText: '숨기기',
                    isDestructive: true,
                    onConfirm: () => {
                        ids.forEach(id => {
                            const s = songMap.get(id);
                            const isCustom = id.startsWith('custom-') || (s && s.isCustom);
                            if (window.StorageManager) {
                                if (isCustom) window.StorageManager.deleteCustomSong(id);
                                else window.StorageManager.hideSong(id);
                            }
                        });
                        toggleHomeMultiSelect(false);
                        renderAllViews();
                        showToast(`${ids.length}곡을 라이브러리에서 숨겼습니다.`);
                    }
                });
            });
        }
        if (dom.btnMultiselectDownload) {
            dom.btnMultiselectDownload.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                if (state.selectedSongIds.size === 0) {
                    showToast('다운로드할 곡을 선택해주세요.');
                    return;
                }
                const allSongs = window.getAllSongs ? window.getAllSongs() : [];
                const songMap = new Map(allSongs.map(s => [s.id, s]));
                const songsToDownload = Array.from(state.selectedSongIds).map(id => songMap.get(id)).filter(Boolean);
                toggleHomeMultiSelect(false);
                await downloadSongsBatch(songsToDownload);
            });
        }
        if (dom.btnMultiselectCancel) {
            dom.btnMultiselectCancel.addEventListener('click', () => toggleHomeMultiSelect(false));
        }

        // 오프라인 선택 삭제 액션
        if (dom.btnOfflineSelectMode) {
            dom.btnOfflineSelectMode.addEventListener('click', () => toggleOfflineSelectMode());
        }
        if (dom.btnOfflineDeleteSelectAll) {
            dom.btnOfflineDeleteSelectAll.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                let offlineSongs = state.currentOfflineSongs || [];
                if (offlineSongs.length === 0) {
                    const records = await window.OfflineDB.getAllTracks();
                    offlineSongs = filterSongList(records.map(r => r.song), true);
                }
                const allSelected = offlineSongs.length > 0 && offlineSongs.every(s => state.offlineSelectedSongIds.has(s.id));
                if (allSelected) {
                    state.offlineSelectedSongIds.clear();
                } else {
                    offlineSongs.forEach(s => state.offlineSelectedSongIds.add(s.id));
                }
                updateOfflineSelectUI();
            });
        }
        if (dom.btnOfflineDeleteConfirm) {
            dom.btnOfflineDeleteConfirm.addEventListener('click', () => deleteSelectedOfflineTracks());
        }
        if (dom.btnOfflineDeleteCancel) {
            dom.btnOfflineDeleteCancel.addEventListener('click', () => toggleOfflineSelectMode(false));
        }

        // 대기열 저장 버튼
        if (dom.btnSaveQueuePlaylist) {
            dom.btnSaveQueuePlaylist.addEventListener('click', () => {
                const queue = player.queue || [];
                if (queue.length === 0) {
                    showToast('대기열이 비어있습니다.');
                    return;
                }
                const songIds = queue.map(s => s.id);
                openCreatePlaylistModal(songIds);
            });
        }

        // 재생목록 상단 생성 버튼
        if (dom.btnCreatePlaylistTop) {
            dom.btnCreatePlaylistTop.addEventListener('click', () => openCreatePlaylistModal());
        }


        // 재생목록 상세 뒤로가기
        if (dom.btnPlaylistDetailBack) {
            dom.btnPlaylistDetailBack.addEventListener('click', () => closePlaylistDetail());
        }

        // 재생목록 상세 전체 재생
        if (dom.btnPlaylistDetailPlayAll) {
            dom.btnPlaylistDetailPlayAll.addEventListener('click', () => {
                if (state.activePlaylistDetailId) playPlaylistAll(state.activePlaylistDetailId);
            });
        }

        // 재생목록 상세 삭제
        if (dom.btnPlaylistDetailDelete) {
            dom.btnPlaylistDetailDelete.addEventListener('click', () => {
                if (state.activePlaylistDetailId) deletePlaylistConfirm(state.activePlaylistDetailId);
            });
        }

        // 재생목록 상세 감상 기록 비우기
        if (dom.btnPlaylistDetailClearHistory) {
            dom.btnPlaylistDetailClearHistory.addEventListener('click', () => {
                showAppConfirmModal({
                    title: '감상 기록 비우기',
                    message: '최근 감상 기록을 모두 비우시겠습니까?',
                    confirmText: '비우기',
                    isDestructive: true,
                    onConfirm: () => {
                        StorageManager.clearHistory();
                        showToast('최근 감상 기록이 모두 지워졌습니다.');
                        openPlaylistDetail('pl-history');
                    }
                });
            });
        }

        // 재생목록 상세 곡 추가 버튼
        if (dom.btnPlaylistDetailAddTracks) {
            dom.btnPlaylistDetailAddTracks.addEventListener('click', () => {
                if (state.activePlaylistDetailId) {
                    openMobilePlaylistAddTracksModal(state.activePlaylistDetailId);
                }
            });
        }

        // 재생목록 상세 다중 선택 (목록 제거 / 대기열 추가 / 다운로드 / 새 목록 저장)
        if (dom.btnPlaylistDetailDownload) {
            dom.btnPlaylistDetailDownload.addEventListener('click', () => {
                if (!state.activePlaylistDetailId) return;
                const tracks = state.currentPlaylistTracks || [];
                if (tracks.length === 0) {
                    showToast('재생목록에 선택할 곡이 없습니다.');
                    return;
                }
                togglePlaylistSelectMode();
            });
        }
        if (dom.btnPlaylistSelectAll) {
            dom.btnPlaylistSelectAll.addEventListener('click', () => {
                const tracks = state.currentPlaylistTracks || [];
                const allSelected = tracks.length > 0 && tracks.every(s => state.playlistSelectedSongIds.has(s.id));
                if (allSelected) {
                    state.playlistSelectedSongIds.clear();
                } else {
                    tracks.forEach(s => state.playlistSelectedSongIds.add(s.id));
                }
                updatePlaylistSelectUI();
            });
        }
        if (dom.btnPlaylistSelectRemove) {
            dom.btnPlaylistSelectRemove.addEventListener('click', () => {
                if (!state.activePlaylistDetailId) return;
                if (state.playlistSelectedSongIds.size === 0) {
                    showToast('제거할 곡을 선택해주세요.');
                    return;
                }
                const targetPlId = state.activePlaylistDetailId;
                const ids = Array.from(state.playlistSelectedSongIds);
                showAppConfirmModal({
                    title: '선택한 곡 제거',
                    message: `선택한 ${ids.length}곡을 이 재생목록에서 제거하시겠습니까?`,
                    confirmText: '제거',
                    isDestructive: true,
                    onConfirm: () => {
                        ids.forEach(id => window.StorageManager?.removeSongFromPlaylist?.(targetPlId, id));
                        togglePlaylistSelectMode(false);
                        renderPlaylists();
                        openPlaylistDetail(targetPlId);
                        showToast(`${ids.length}곡을 재생목록에서 제거했습니다.`);
                    }
                });
            });
        }
        if (dom.btnPlaylistSelectAddQueue) {
            dom.btnPlaylistSelectAddQueue.addEventListener('click', () => {
                if (state.playlistSelectedSongIds.size === 0) {
                    showToast('현재 재생목록에 추가할 곡을 선택해주세요.');
                    return;
                }
                const tracks = state.currentPlaylistTracks || [];
                const selectedSongs = tracks.filter(s => state.playlistSelectedSongIds.has(s.id));
                if (selectedSongs.length === 0) return;

                if (!player.queue || player.queue.length === 0) {
                    player.setQueue(selectedSongs, 0, true);
                } else {
                    selectedSongs.forEach(s => player.queue.push(s));
                    if (typeof player._saveState === 'function') {
                        try { player._saveState(); } catch (_) {}
                    }
                    player._lastSyncedQueueSig = (typeof player._computeQueueSig === 'function')
                        ? player._computeQueueSig(player.queue, player.queueIndex)
                        : null;
                    if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                        try { window.AndroidBridge.syncQueue(JSON.stringify(player.queue), player.queueIndex); } catch (_) {}
                    }
                    updateQueueBadge();
                    renderMobileQueue(false);
                }
                togglePlaylistSelectMode(false);
                showToast(`선택한 ${selectedSongs.length}곡을 현재 재생목록에 추가했습니다.`);
            });
        }
        if (dom.btnPlaylistSelectDownload) {
            dom.btnPlaylistSelectDownload.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                if (state.playlistSelectedSongIds.size === 0) {
                    showToast('다운로드할 곡을 선택해주세요.');
                    return;
                }
                const tracks = state.currentPlaylistTracks || [];
                const toDownload = tracks.filter(s => state.playlistSelectedSongIds.has(s.id));
                togglePlaylistSelectMode(false);
                await downloadSongsBatch(toDownload);
            });
        }
        if (dom.btnPlaylistSelectCreatePlaylist) {
            dom.btnPlaylistSelectCreatePlaylist.addEventListener('click', () => {
                if (state.playlistSelectedSongIds.size === 0) {
                    showToast('새 재생목록으로 저장할 곡을 선택해주세요.');
                    return;
                }
                const tracks = state.currentPlaylistTracks || [];
                const ids = tracks.filter(s => state.playlistSelectedSongIds.has(s.id)).map(s => s.id);
                togglePlaylistSelectMode(false);
                openCreatePlaylistModal(ids);
            });
        }
        if (dom.btnPlaylistSelectCancel) {
            dom.btnPlaylistSelectCancel.addEventListener('click', () => {
                togglePlaylistSelectMode(false);
            });
        }

        // 모바일 곡 추가 탐색 모달 이벤트 바인딩
        const btnCloseMPlAdd = document.getElementById('m-btn-close-pl-add');
        if (btnCloseMPlAdd) btnCloseMPlAdd.addEventListener('click', closeMobilePlaylistAddTracksModal);

        const btnCancelMPlAdd = document.getElementById('m-btn-cancel-pl-add');
        if (btnCancelMPlAdd) btnCancelMPlAdd.addEventListener('click', closeMobilePlaylistAddTracksModal);

        const modalMPlAdd = document.getElementById('m-modal-playlist-add-tracks');
        if (modalMPlAdd) {
            modalMPlAdd.addEventListener('click', (e) => {
                if (e.target === modalMPlAdd || e.target.classList.contains('modal-backdrop')) {
                    closeMobilePlaylistAddTracksModal();
                }
            });
        }

        const inputMPlAddSearch = document.getElementById('m-pl-add-search-input');
        const btnMPlAddSearchClear = document.getElementById('m-pl-add-search-clear');
        let mPlSearchDebounceTimer = null;
        if (inputMPlAddSearch) {
            inputMPlAddSearch.addEventListener('input', (e) => {
                const val = e.target.value;
                if (btnMPlAddSearchClear) btnMPlAddSearchClear.style.display = val ? 'block' : 'none';
                clearTimeout(mPlSearchDebounceTimer);
                mPlSearchDebounceTimer = setTimeout(() => {
                    mPlAddSearchQuery = val;
                    renderMobilePlaylistAddTracksList();
                }, 150);
            });
        }
        if (btnMPlAddSearchClear) {
            btnMPlAddSearchClear.addEventListener('click', () => {
                if (inputMPlAddSearch) inputMPlAddSearch.value = '';
                mPlAddSearchQuery = '';
                btnMPlAddSearchClear.style.display = 'none';
                renderMobilePlaylistAddTracksList();
            });
        }

        document.querySelectorAll('#m-pl-add-type-filters button').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#m-pl-add-type-filters button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                mPlAddTypeFilter = btn.dataset.type || 'all';
                renderMobilePlaylistAddTracksList();
            });
        });

        document.querySelectorAll('#m-pl-add-member-filters button').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#m-pl-add-member-filters button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                mPlAddMemberFilter = btn.dataset.member || 'all';
                renderMobilePlaylistAddTracksList();
            });
        });

        const btnMPlAddSelectAll = document.getElementById('m-btn-pl-add-select-all');
        if (btnMPlAddSelectAll) {
            btnMPlAddSelectAll.addEventListener('click', () => {
                if (!mPlAddTargetId) return;
                const playlists = StorageManager.getPlaylists(false);
                const targetPl = playlists.find(p => p.id === mPlAddTargetId);
                const alreadySongIds = new Set(targetPl ? (targetPl.songIds || []) : []);
                const filtered = getMobileFilteredSongsForAddModal();

                filtered.forEach(song => {
                    if (!alreadySongIds.has(song.id)) {
                        mPlAddSelectedSongIds.add(song.id);
                    }
                });
                renderMobilePlaylistAddTracksList();
                updateMobilePlaylistAddModalActions();
            });
        }

        const btnMPlAddDeselectAll = document.getElementById('m-btn-pl-add-deselect-all');
        if (btnMPlAddDeselectAll) {
            btnMPlAddDeselectAll.addEventListener('click', () => {
                mPlAddSelectedSongIds.clear();
                renderMobilePlaylistAddTracksList();
                updateMobilePlaylistAddModalActions();
            });
        }

        const btnMConfirmPlAdd = document.getElementById('m-btn-confirm-pl-add');
        if (btnMConfirmPlAdd) {
            btnMConfirmPlAdd.addEventListener('click', () => {
                if (mPlAddSelectedSongIds.size === 0 || !mPlAddTargetId) return;
                const targetId = mPlAddTargetId;
                const count = mPlAddSelectedSongIds.size;
                StorageManager.addSongsToPlaylist(targetId, Array.from(mPlAddSelectedSongIds));
                showToast(`선택한 ${count}곡이 재생목록에 추가되었습니다!`);
                closeMobilePlaylistAddTracksModal();
                openPlaylistDetail(targetId);
            });
        }

        // 재생목록 선택 모달 닫기
        if (dom.btnCloseSelectPlaylist) {
            dom.btnCloseSelectPlaylist.addEventListener('click', () => closeAddToPlaylistModal());
        }

        // 재생목록 선택 모달에서 "새 재생목록 만들고 추가" 버튼
        if (dom.btnCreateAndAddPlaylist) {
            dom.btnCreateAndAddPlaylist.addEventListener('click', () => {
                const name = (dom.inputNewPlaylistQuick?.value || '').trim();
                if (!name) {
                    showToast('재생목록 이름을 입력해주세요.');
                    return;
                }
                const pl = StorageManager.createPlaylist(name, pendingAddToPlaylistSongIds);
                showToast(`'${name}' 재생목록이 생성되고 곡이 추가되었습니다.`);
                closeAddToPlaylistModal();
                renderPlaylists();
                if (state.isMultiSelectHome) toggleHomeMultiSelect(false);
            });
        }

        // 새 재생목록 생성 모달
        if (dom.btnCloseCreatePlaylist) {
            dom.btnCloseCreatePlaylist.addEventListener('click', () => closeCreatePlaylistModal());
        }
        if (dom.btnCancelCreatePlaylist) {
            dom.btnCancelCreatePlaylist.addEventListener('click', () => closeCreatePlaylistModal());
        }
        if (dom.formCreatePlaylist) {
            dom.formCreatePlaylist.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = (dom.inputCreatePlaylistName?.value || '').trim();
                if (!name) return;
                const pl = StorageManager.createPlaylist(name, pendingCreatePlaylistSongIds);
                showToast(`'${name}' 재생목록이 생성되었습니다.`);
                closeCreatePlaylistModal();
                renderPlaylists();
                openPlaylistDetail(pl.id);
            });
        }


        // 화면 테마 이벤트 등록

        if (dom.btnThemeDark) {
            dom.btnThemeDark.addEventListener('click', () => {
                applyMobileTheme('dark');
            });
        }
        if (dom.btnThemeLight) {
            dom.btnThemeLight.addEventListener('click', () => {
                applyMobileTheme('light');
            });
        }
        if (dom.btnTopTheme) {
            let lastThemeToggle = 0;
            dom.btnTopTheme.addEventListener('click', (e) => {
                e.preventDefault();
                const now = Date.now();
                if (now - lastThemeToggle < 200) return; // 빠른 연타 시 테마 충돌/꼬임 방지
                lastThemeToggle = now;
                const cur = (state && state.theme) ? state.theme : (document.documentElement.getAttribute('data-theme') || 'dark');
                const nextTheme = cur === 'dark' ? 'light' : 'dark';
                applyMobileTheme(nextTheme);
            });
        }

        if (dom.qualityBtns) {
            dom.qualityBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const q = btn.dataset.quality;
                    player.setAudioQuality(q);
                    updateSettingsCacheInfo();
                    const toastMap = {
                        'data_saver': '항상 데이터 절약 (저음질/초고속 모드) 적용',
                        'wifi_only': 'Wi-Fi 연결 시에만 고음질로 스트리밍합니다.',
                        'high_always': '항상 고음질 모드로 스트리밍합니다.'
                    };
                    showToast(toastMap[q] || '음질 설정이 변경되었습니다.');
                });
            });
        }

        if (dom.crossfadeToggle) {
            dom.crossfadeToggle.addEventListener('change', (e) => {
                const isEnabled = e.target.checked;
                const sliderVal = dom.crossfadeSlider ? parseInt(dom.crossfadeSlider.value, 10) : 0;
                const curSec = Math.max(3, Math.min(15, sliderVal || (player.getCrossfade ? player.getCrossfade() : 5) || 5));
                player.setCrossfadeEnabled(isEnabled);
                if (isEnabled && typeof player.setCrossfade === 'function') {
                    player.setCrossfade(curSec);
                }
                syncCrossfadeSettingsUI();
                if (isAndroidNativeApp()) {
                    updateSettingsCacheInfo();
                }
                showToast(isEnabled ? `곡 전환 크로스페이드가 켜졌습니다 (${curSec}초).` : '곡 전환 크로스페이드가 꺼졌습니다.');
            });
        }

        if (dom.crossfadeSlider) {
            const handleSlider = (e) => {
                const sec = Math.max(3, Math.min(15, parseInt(e.target.value, 10) || 5));
                player.setCrossfade(sec);
                if (dom.crossfadeBadge) {
                    dom.crossfadeBadge.textContent = `${sec}초`;
                    dom.crossfadeBadge.style.color = 'var(--color-green)';
                    dom.crossfadeBadge.style.background = 'rgba(16,185,129,0.15)';
                }
            };
            dom.crossfadeSlider.addEventListener('input', handleSlider);
            dom.crossfadeSlider.addEventListener('change', (e) => {
                handleSlider(e);
                const sec = Math.max(3, Math.min(15, parseInt(e.target.value, 10) || 5));
                showToast(`곡 전환 크로스페이드가 ${sec}초로 설정되었습니다.`);
            });
        }

        if (dom.btnSyncSongsSettings) dom.btnSyncSongsSettings.addEventListener('click', () => syncNewSongs(true));

        const mYtHostCard = document.getElementById('m-yt-host-settings-card');
        const mYtHostDivider = document.getElementById('m-yt-host-settings-divider');
        const mYtStdHostToggle = document.getElementById('m-yt-standard-host-toggle');
        if (window.AndroidBridge) {
            if (mYtHostCard) mYtHostCard.style.display = 'none';
            if (mYtHostDivider) mYtHostDivider.style.display = 'none';
        } else if (mYtStdHostToggle) {
            try {
                const s = window.StorageManager?.getSettings?.();
                mYtStdHostToggle.checked = !!(s && s.ytStandardHost);
            } catch (_) {}
            mYtStdHostToggle.addEventListener('change', (e) => {
                const enabled = !!e.target.checked;
                window.StorageManager?.setSetting?.('ytStandardHost', enabled);
                showToast(enabled
                    ? '표준 YouTube 호스트가 활성화되었습니다. 새로고침 시 반영됩니다.'
                    : '저광고 임베드 호스트(youtube-nocookie)로 전환되었습니다. 새로고침 시 반영됩니다.');
            });
        }
        function openHiddenSongsModal() {
            const hiddenIds = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
            if (!hiddenIds || hiddenIds.length === 0) {
                showToast('현재 숨겨진 곡이 없습니다.');
                return;
            }
            renderHiddenSongsList();
            if (dom.modalHiddenSongs) dom.modalHiddenSongs.classList.add('open');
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

            const allSongs = (window.getAllSongs ? window.getAllSongs() : (window.rawSongs || []));
            const songMap = new Map(allSongs.map(s => [s.id, s]));

            const frag = document.createDocumentFragment();
            hiddenIds.forEach(id => {
                const song = songMap.get(id) || { id, title: id, artist: '알 수 없음', youtubeId: '' };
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
                    <button class="btn-restore-single" data-id="${id}" title="이 곡 복원">복원</button>
                `;
                item.querySelector('.btn-restore-single').addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.StorageManager) {
                        window.StorageManager.unhideSong(id);
                    }
                    showToast(`'${song.title}' 곡이 복원되었습니다.`);
                    renderAllViews();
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

        if (dom.btnRestoreHiddenSettings) {
            dom.btnRestoreHiddenSettings.addEventListener('click', () => {
                openHiddenSongsModal();
            });
        }
        if (dom.btnCloseHiddenModal) {
            dom.btnCloseHiddenModal.addEventListener('click', () => closeHiddenSongsModal());
        }
        if (dom.modalHiddenSongs) {
            const backdrop = dom.modalHiddenSongs.querySelector('.modal-backdrop');
            if (backdrop) backdrop.addEventListener('click', () => closeHiddenSongsModal());
        }
        if (dom.btnRestoreAllHidden) {
            dom.btnRestoreAllHidden.addEventListener('click', () => {
                const hiddenIds = window.StorageManager ? window.StorageManager.getHiddenSongs() : [];
                if (hiddenIds.length === 0) return;
                showAppConfirmModal({
                    title: '숨긴 곡 전체 복원',
                    message: `숨겨졌던 ${hiddenIds.length}개 곡을 모두 라이브러리에 복원하시겠습니까?`,
                    confirmText: '전체 복원',
                    onConfirm: () => {
                        if (window.StorageManager) {
                            window.StorageManager.restoreAllHiddenSongs();
                        }
                        renderAllViews();
                        showToast('모든 숨긴 곡이 정상 복원되었습니다!');
                        closeHiddenSongsModal();
                    }
                });
            });
        }

        // 오프라인 DB 이벤트 수신
        window.addEventListener('stellplay:offlineTrackSaved', async () => {
            await refreshOfflineCacheState();
            renderAllViews();
        });
        window.addEventListener('stellplay:offlineTrackDeleted', async () => {
            await refreshOfflineCacheState();
            renderAllViews();
        });
        window.addEventListener('stellplay:offlineAllCleared', async () => {
            await refreshOfflineCacheState();
            renderAllViews();
        });

        // 타입 필터 탭 (다중 카테고리 스위치 토글 방식)
        dom.typePills.forEach(pill => {
            pill.addEventListener('click', () => {
                const type = pill.dataset.type;
                if (!state.selectedTypes) state.selectedTypes = new Set();

                if (type === 'all') {
                    // 전체 버튼 클릭: 모든 개별 필터 끄고 전체 모드로 리셋
                    state.selectedTypes.clear();
                    state.selectedType = 'all';
                    dom.typePills.forEach(p => p.classList.toggle('active', p.dataset.type === 'all'));
                } else {
                    // 개별 카테고리 클릭: 스위치 온/오프
                    if (state.selectedTypes.has(type)) {
                        state.selectedTypes.delete(type);
                    } else {
                        state.selectedTypes.add(type);
                    }

                    if (state.selectedTypes.size === 0) {
                        // 모든 개별 필터가 꺼지면 기본값인 '전체'로 복귀
                        state.selectedType = 'all';
                        dom.typePills.forEach(p => p.classList.toggle('active', p.dataset.type === 'all'));
                    } else {
                        state.selectedType = 'custom';
                        dom.typePills.forEach(p => {
                            if (p.dataset.type === 'all') {
                                p.classList.remove('active');
                            } else {
                                p.classList.toggle('active', state.selectedTypes.has(p.dataset.type));
                            }
                        });
                    }
                }
                renderHomeTracks();
            });
        });

        // 슬라이드 팝업형 일시 노출 검색 드로어 & 키보드 자동 활성화
        function toggleHomeSearchDrawer(forceState) {
            const nextState = (typeof forceState === 'boolean') ? forceState : !state.isSearchOpen;
            state.isSearchOpen = nextState;

            if (dom.searchDrawer) {
                dom.searchDrawer.classList.toggle('open', nextState);
            }
            if (dom.btnToggleSearchHome) {
                dom.btnToggleSearchHome.classList.toggle('search-open', nextState);
            }

            if (nextState) {
                if (dom.searchInput) {
                    try { dom.searchInput.focus(); } catch (_) {}
                    setTimeout(() => {
                        try { dom.searchInput.focus(); } catch (_) {}
                    }, 60);
                }
            } else {
                if (dom.searchInput) {
                    try { dom.searchInput.blur(); } catch (_) {}
                    if (dom.searchInput.value || state.searchQuery) {
                        dom.searchInput.value = '';
                        state.searchQuery = '';
                        if (dom.searchClear) dom.searchClear.style.display = 'none';
                        renderHomeTracks();
                    }
                }
            }
        }
        window.__toggleHomeSearchDrawer = toggleHomeSearchDrawer;

        if (dom.btnToggleSearchHome) {
            dom.btnToggleSearchHome.addEventListener('click', () => {
                // 다른 탭에서 검색 버튼을 누른 경우 자동으로 홈 탭으로 전환 후 검색창 열기
                if (state.activeView !== 'view-home') {
                    const homeTab = Array.from(dom.tabBtns).find(b => b.dataset.view === 'view-home');
                    if (homeTab) homeTab.click();
                    toggleHomeSearchDrawer(true);
                    return;
                }
                toggleHomeSearchDrawer();
            });
        }
        if (dom.searchClose) {
            dom.searchClose.addEventListener('click', () => {
                toggleHomeSearchDrawer(false);
            });
        }

        // 검색 (활성 탭에 맞춰 전체 갱신 - 150ms 디바운스 적용)
        let searchDebounceTimer = null;
        if (dom.searchInput) {
            dom.searchInput.addEventListener('input', (e) => {
                const query = e.target.value.trim();
                if (dom.searchClear) dom.searchClear.style.display = query ? 'block' : 'none';
                clearTimeout(searchDebounceTimer);
                searchDebounceTimer = setTimeout(() => {
                    state.searchQuery = query;
                    renderHomeTracks();
                }, 150);
            });
            dom.searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    dom.searchInput.blur();
                } else if (e.key === 'Escape') {
                    toggleHomeSearchDrawer(false);
                }
            });
        }
        if (dom.searchClear) {
            dom.searchClear.addEventListener('click', () => {
                if (dom.searchInput) {
                    dom.searchInput.value = '';
                    try { dom.searchInput.focus(); } catch (_) {}
                }
                state.searchQuery = '';
                dom.searchClear.style.display = 'none';
                renderHomeTracks();
            });
        }

        let mobilePlayerViewMode = 'art';

        function switchMobilePlayerView(mode) {
            if (mobilePlayerViewMode === mode) return;
            mobilePlayerViewMode = mode;
            if (dom.btnViewArt) {
                dom.btnViewArt.classList.toggle('active', mode === 'art');
                dom.btnViewArt.style.removeProperty('background');
                dom.btnViewArt.style.removeProperty('color');
            }
            if (dom.btnViewVideo) {
                dom.btnViewVideo.classList.toggle('active', mode === 'video');
                dom.btnViewVideo.style.removeProperty('background');
                dom.btnViewVideo.style.removeProperty('color');
            }

            if (player && typeof player.switchViewMode === 'function') {
                try {
                    player.switchViewMode(mode);
                } catch (err) {
                    console.warn('[MobileApp] switchViewMode error:', err);
                }
            }

            if (mode === 'video') {
                if (dom.sheetArtBox) dom.sheetArtBox.style.display = 'none';
                dockYouTubePlayer(true);
            } else {
                if (typeof toggleVideoFullscreen === 'function') {
                    toggleVideoFullscreen(false);
                }
                dockYouTubePlayer(false);
                if (dom.sheetArtBox) dom.sheetArtBox.style.display = 'flex';
                const sheetBox = dom.sheetVideoBox || document.getElementById('m-sheet-video-box');
                const isWebInteractiveAd = !!(player && player.isAdShieldActive && !window.AndroidBridge && !window.__IS_CAPACITOR__);
                if (sheetBox) sheetBox.classList.toggle('ad-interactive', isWebInteractiveAd);
                const mOverlay = document.getElementById('m-ad-shield-overlay');
                if (mOverlay) mOverlay.style.display = isWebInteractiveAd ? 'flex' : 'none';
                if (dom.adFloatingBanner && !isWebInteractiveAd) dom.adFloatingBanner.style.display = 'none';
            }
        }

        if (dom.btnViewArt) {
            dom.btnViewArt.addEventListener('click', () => switchMobilePlayerView('art'));
        }
        if (dom.btnViewVideo) {
            dom.btnViewVideo.addEventListener('click', () => switchMobilePlayerView('video'));
        }

        if (dom.btnOpenAdSkip) {
            dom.btnOpenAdSkip.addEventListener('click', () => {
                const isWebEnv = !window.AndroidBridge && !window.__IS_CAPACITOR__;
                if (isWebEnv && dom.fullscreenSheet) {
                    // 웹/iPhone에서는 시트를 열어 인터랙티브 광고 화면 내 실제 건너뛰기 버튼을 즉시 터치 가능하게 안내
                    dom.fullscreenSheet.style.transition = '';
                    dom.fullscreenSheet.style.transform = '';
                    dom.fullscreenSheet.classList.add('open');
                }
                if (player && typeof player.skipAd === 'function') {
                    player.skipAd();
                }
                if (dom.adFloatingBanner) dom.adFloatingBanner.style.display = 'none';
            });
        }

        const mBtnOverlaySkipAd = document.getElementById('m-btn-overlay-skip-ad');
        if (mBtnOverlaySkipAd) {
            mBtnOverlaySkipAd.addEventListener('click', (e) => {
                e.stopPropagation();
                if (player && typeof player.skipAd === 'function') {
                    player.skipAd();
                }
            });
        }

        const mBtnVideoFs = document.getElementById('m-btn-video-fullscreen');
        const mVideoBox = document.getElementById('m-sheet-video-box');

        function toggleVideoFullscreen(forceState) {
            const target = mVideoBox || document.getElementById('m-sheet-video-box') || document.getElementById('m-youtube-player-wrap');
            if (!target) return;
            const isCurrentlyFs = target.classList.contains('video-fullscreen-active') || !!document.fullscreenElement || !!document.webkitFullscreenElement;
            const targetState = (typeof forceState === 'boolean') ? forceState : !isCurrentlyFs;

            if (targetState) {
                target.classList.add('video-fullscreen-active');
                document.body.classList.add('video-fullscreen-mode');
                if (window.AndroidBridge && typeof window.AndroidBridge.setFullscreenNative === 'function') {
                    try { window.AndroidBridge.setFullscreenNative(true); } catch (e) {}
                } else {
                    if (screen.orientation && screen.orientation.lock) {
                        screen.orientation.lock('landscape').catch(() => {});
                    }
                    if (target.requestFullscreen) {
                        target.requestFullscreen().catch(() => {});
                    } else if (target.webkitRequestFullscreen) {
                        try { target.webkitRequestFullscreen(); } catch (e) {}
                    }
                }
                if (mBtnVideoFs) {
                    mBtnVideoFs.title = "전체화면 종료";
                    mBtnVideoFs.innerHTML = `
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
                        </svg>
                    `;
                }
            } else {
                target.classList.remove('video-fullscreen-active');
                document.body.classList.remove('video-fullscreen-mode');
                if (window.AndroidBridge && typeof window.AndroidBridge.setFullscreenNative === 'function') {
                    try { window.AndroidBridge.setFullscreenNative(false); } catch (e) {}
                } else {
                    if (screen.orientation) {
                        if (screen.orientation.lock && !isTabletLayout()) {
                            screen.orientation.lock('portrait').then(() => {
                                if (screen.orientation.unlock) {
                                    try { screen.orientation.unlock(); } catch (e) {}
                                }
                            }).catch(() => {
                                if (screen.orientation.unlock) {
                                    try { screen.orientation.unlock(); } catch (e) {}
                                }
                            });
                        } else if (screen.orientation.unlock) {
                            try { screen.orientation.unlock(); } catch (e) {}
                        }
                    }
                    if (document.fullscreenElement || document.webkitFullscreenElement) {
                        if (document.exitFullscreen) {
                            document.exitFullscreen().catch(() => {});
                        } else if (document.webkitExitFullscreen) {
                            try { document.webkitExitFullscreen(); } catch (e) {}
                        }
                    }
                }
                target.style.width = '';
                target.style.height = '';
                target.style.aspectRatio = '';
                if (typeof window.resetMobileViewport === 'function') {
                    window.resetMobileViewport();
                } else {
                    setTimeout(() => {
                        window.dispatchEvent(new Event('resize'));
                    }, 100);
                }
                if (mBtnVideoFs) {
                    mBtnVideoFs.title = "전체화면 전환";
                    mBtnVideoFs.innerHTML = `
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                        </svg>
                    `;
                }
            }
        }

        window.toggleVideoFullscreen = toggleVideoFullscreen;

        if (mBtnVideoFs) {
            let lastFsTapTime = 0;
            mBtnVideoFs.addEventListener('touchend', (e) => {
                lastFsTapTime = Date.now();
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                toggleVideoFullscreen();
            }, { passive: false });

            mBtnVideoFs.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (Date.now() - lastFsTapTime < 450) return;
                toggleVideoFullscreen();
            });
        }

        // 유튜브 외부 링크 이동 차단 및 영상 화면 탭 시 재생/일시정지 토글 (드래그 스와이프와 충돌 방지)
        if (dom.videoTouchShield) {
            let shieldStartX = 0;
            let shieldStartY = 0;
            let shieldDragged = false;
            dom.videoTouchShield.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length > 0) {
                    shieldStartX = e.touches[0].clientX;
                    shieldStartY = e.touches[0].clientY;
                    shieldDragged = false;
                }
            }, { passive: true });
            dom.videoTouchShield.addEventListener('touchmove', (e) => {
                if (e.touches && e.touches.length > 0) {
                    const dx = Math.abs(e.touches[0].clientX - shieldStartX);
                    const dy = Math.abs(e.touches[0].clientY - shieldStartY);
                    if (dx > 10 || dy > 10) shieldDragged = true;
                }
            }, { passive: true });
            dom.videoTouchShield.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (shieldDragged) {
                    shieldDragged = false;
                    return;
                }
                if (player && typeof player.togglePlay === 'function') {
                    player.togglePlay();
                }
            });
        }

        const mBtnShuffleQueue = document.getElementById('m-btn-shuffle-queue');
        if (mBtnShuffleQueue) {
            mBtnShuffleQueue.addEventListener('click', () => {
                if (player && typeof player.shuffleQueue === 'function') {
                    if (!player.queue || player.queue.length <= 1) {
                        showToast('대기열에 섞을 곡이 부족합니다.');
                        return;
                    }
                    player.shuffleQueue();
                    renderMobileQueue(true);
                    showToast('현재 재생목록 순서를 무작위로 섞었습니다.');
                }
            });
        }

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                const target = mVideoBox || document.getElementById('m-sheet-video-box');
                if (target && target.classList.contains('video-fullscreen-active')) {
                    toggleVideoFullscreen(false);
                }
            }
        });
        document.addEventListener('webkitfullscreenchange', () => {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                const target = mVideoBox || document.getElementById('m-sheet-video-box');
                if (target && target.classList.contains('video-fullscreen-active')) {
                    toggleVideoFullscreen(false);
                }
            }
        });

        window.addEventListener('mobileplayer:viewModeChanged', (e) => {
            const mode = e.detail?.mode || 'art';
            if (mobilePlayerViewMode !== mode) {
                switchMobilePlayerView(mode);
            }
        });

        window.addEventListener('mobileplayer:adShieldState', (e) => {
            const isAd = !!e.detail?.isAd;
            const mOverlay = document.getElementById('m-ad-shield-overlay');
            const sheetBox = dom.sheetVideoBox || document.getElementById('m-sheet-video-box');
            const isWebEnv = !window.AndroidBridge && !window.__IS_CAPACITOR__;

            if (mobilePlayerViewMode !== 'video' && !(isWebEnv && isAd)) {
                if (sheetBox) sheetBox.classList.remove('ad-interactive');
                if (mOverlay) mOverlay.style.display = 'none';
                if (dom.adFloatingBanner) dom.adFloatingBanner.style.display = 'none';
                return;
            }
            if (sheetBox) {
                sheetBox.classList.toggle('ad-interactive', isAd && isWebEnv);
            }
            if (mOverlay) {
                mOverlay.style.display = isAd ? 'flex' : 'none';
            }
            if (isAd) {
                if (dom.adFloatingBanner && (!dom.fullscreenSheet || !dom.fullscreenSheet.classList.contains('open'))) {
                    dom.adFloatingBanner.style.display = 'flex';
                }
            } else {
                if (dom.adFloatingBanner) dom.adFloatingBanner.style.display = 'none';
            }
        });

        // 미니 플레이어 좌/우 슬라이드 (스와이프) 제스처 -> 이전곡 / 다음곡 전환
        let miniTouchStartX = 0;
        let miniTouchStartY = 0;
        let miniIsSwiped = false;

        if (dom.miniLeftContent) {
            dom.miniLeftContent.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length > 0) {
                    miniTouchStartX = e.touches[0].clientX;
                    miniTouchStartY = e.touches[0].clientY;
                    miniIsSwiped = false;
                }
            }, { passive: true });

            let lastMiniOpenTime = 0;
            function isTabletSplitQueueVisible() {
                return !!(isTabletLayout() && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet);
            }

            function syncSplitQueueStyles(transitionStr, transformStr) {
                if (!dom.queueSheet || !isTabletSplitQueueVisible()) return;
                dom.queueSheet.style.transition = transitionStr;
                dom.queueSheet.style.transform = transformStr;
            }

            function triggerOpenFullscreenSheet(e) {
                if (miniIsSwiped) {
                    if (e && e.preventDefault) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                    return;
                }
                if (splitCloseTimer) {
                    clearTimeout(splitCloseTimer);
                    splitCloseTimer = null;
                }
                document.body.classList.remove('tablet-queue-collapsed');
                dom.fullscreenSheet.classList.remove('closing-split');
                dom.fullscreenSheet.style.transition = '';
                dom.fullscreenSheet.style.transform = '';
                if (dom.queueSheet) {
                    dom.queueSheet.style.transition = '';
                    dom.queueSheet.style.transform = '';
                }
                dom.fullscreenSheet.classList.add('open');
                syncNativeUiLayer();
                if (mobilePlayerViewMode === 'video') {
                    dockYouTubePlayer(true);
                }
                if (isTabletLayout()) {
                    renderMobileQueue(true);
                }
            }

            dom.miniLeftContent.addEventListener('touchend', (e) => {
                if (!e.changedTouches || e.changedTouches.length === 0) return;
                const touch = e.changedTouches[0];
                const dx = touch.clientX - miniTouchStartX;
                const dy = touch.clientY - miniTouchStartY;

                // 수평 스와이프 판정: 가로 40px 이상 이동 및 수직 이동 대비 1.4배 이상
                if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    miniIsSwiped = true;
                    if (e.cancelable) e.preventDefault();
                    markFastInteraction(touch.clientX, touch.clientY);
                    if (dx > 0) {
                        if (player && typeof player.playNext === 'function') player.playNext();
                    } else {
                        if (player && typeof player.playPrev === 'function') player.playPrev();
                    }
                    setTimeout(() => { miniIsSwiped = false; }, 320);
                    return;
                }

                // 순수 탭인 경우에만 합성 클릭 차단 후 전체화면 플레이어 즉시 오픈
                if (Math.abs(dx) < 16 && Math.abs(dy) < 16 && !miniIsSwiped) {
                    lastMiniOpenTime = Date.now();
                    if (e.cancelable) e.preventDefault();
                    markFastInteraction(touch.clientX, touch.clientY);
                    triggerOpenFullscreenSheet(e);
                }
            }, { passive: false });

            dom.miniLeftContent.addEventListener('click', (e) => {
                if (Date.now() - lastMiniOpenTime < 450) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                triggerOpenFullscreenSheet(e);
            });
        }
        bindFastControl(dom.sheetCloseBtn, () => closeMobilePlayerSheet());

        // 대기열 열기/닫기 및 메뉴 버튼 (0ms 즉각 반응 Fast-Control)
        bindFastControl(dom.miniQueueBtn, () => toggleQueueSheet());
        bindFastControl(dom.sheetQueueBtn, () => {
            if (isTabletLayout()) {
                document.body.classList.toggle('tablet-queue-collapsed');
            } else {
                toggleQueueSheet();
            }
        });
        if (dom.sheetMenuBtn) {
            dom.sheetMenuBtn.addEventListener('click', () => {
                if (player.currentSong) {
                    openTrackActions(player.currentSong);
                } else {
                    showToast('현재 재생 중인 곡이 없습니다.');
                }
            });
        }
        bindFastControl(dom.btnCloseQueue, () => closeQueueSheet());
        bindFastControl(dom.queueBackdrop, () => closeQueueSheet());

        // ===================================================================
        // 13. 재생화면(Now Playing) & 재생목록(대기열) 전역 스크롤/스와이프 제스처
        // - 재생중 창:
        //   * 스마트폰:
        //     - 내리면 (아래로 스와이프, deltaY > 40): 메인화면으로 복귀
        //     - 올리면 (위로 스와이프, deltaY < -40): 재생목록(대기열 시트) 오픈
        //   * 태블릿 (>= 650px):
        //     - 왼쪽으로 슬라이드 (deltaX < -40): 오른쪽에 재생목록 패널 오픈
        //     - 재생창 영역에서 내리면 (deltaY > 40): 메인화면으로 즉시 복귀
        // - 재생목록 창:
        //   * 최상단(scrollTop <= 5)에서 내리면 (deltaY > 40): 재생목록 닫고 재생창으로 복귀
        //   * 상단 헤더/핸들 아래로 드래그 시: 재생목록 닫기
        // ===================================================================
        if (dom.fullscreenSheet) {
            let sheetStartY = 0;
            let sheetStartX = 0;
            let sheetStartTime = 0;
            let isSheetGesture = false;
            let isPullingDown = false;
            let currentTranslateY = 0;
            let rafId = null;

            const isInteractive = (el) => !!(el && (
                el.closest('button') || 
                el.closest('input') || 
                el.closest('a') || 
                el.closest('.sheet-menu-dropdown') || 
                el.closest('#m-modal-sabi-editor') || 
                el.closest('#m-ad-shield-overlay') ||
                el.closest('#m-btn-video-fullscreen') ||
                (el.closest('.m-video-box') && el.closest('.m-video-box').classList.contains('video-fullscreen-active')) ||
                el.closest('.sheet-seek-wrap')
            ));

            const updateSheetTransform = () => {
                if (dom.fullscreenSheet) {
                    const tr = `translateY(${currentTranslateY}px)`;
                    dom.fullscreenSheet.style.transform = tr;
                    if (isTabletLayout() && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet) {
                        dom.queueSheet.style.transform = tr;
                    }
                }
                rafId = null;
            };

            const onStart = (clientX, clientY, target) => {
                if (isInteractive(target)) return;
                sheetStartY = clientY;
                sheetStartX = clientX;
                sheetStartTime = Date.now();
                isSheetGesture = true;
                isPullingDown = false;
                currentTranslateY = 0;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            };

            const onMove = (clientX, clientY, e) => {
                if (!isSheetGesture) return;
                const deltaY = clientY - sheetStartY;
                const deltaX = clientX - sheetStartX;

                // 1. 초기 방향 잠금
                if (!isPullingDown) {
                    if (deltaY > 3 && Math.abs(deltaY) > Math.abs(deltaX)) {
                        isPullingDown = true;
                        dom.fullscreenSheet.style.transition = 'none';
                        if (isTabletLayout() && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet) {
                            dom.queueSheet.style.transition = 'none';
                        }
                        if (e && e.cancelable) e.preventDefault();
                    } else if (deltaY < -15 && Math.abs(deltaY) > Math.abs(deltaX)) {
                        // 손가락을 위로 15px 올리는 즉시 대기열(재생목록) 시트 열기 (손가락을 뗄 때까지 기다리지 않고 제스처 중에 즉시 반응!)
                        if (!isTabletLayout()) {
                            isSheetGesture = false;
                            if (e && e.cancelable) e.preventDefault();
                            openQueueSheet();
                            return;
                        }
                    } else if (Math.abs(deltaX) > 8) {
                        return;
                    }
                }

                // 2. 하강 드래그 동작 중: rAF 동기화로 60/120Hz 화면 끊김 없는 실시간 1:1 추적
                if (isPullingDown) {
                    if (e && e.cancelable) e.preventDefault();
                    currentTranslateY = Math.max(0, deltaY);
                    if (!rafId) {
                        rafId = requestAnimationFrame(updateSheetTransform);
                    }
                }
            };

            const onEnd = (clientX, clientY) => {
                if (!isSheetGesture) return;
                isSheetGesture = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }

                const deltaY = clientY - sheetStartY;
                const deltaX = clientX - sheetStartX;
                const elapsed = Math.max(1, Date.now() - sheetStartTime);
                const velocityY = deltaY / elapsed;

                const isTablet = isTabletLayout();

                if (isPullingDown) {
                    isPullingDown = false;
                    const splitActive = isTablet && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet;
                    dom.fullscreenSheet.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)';
                    if (splitActive) {
                        dom.queueSheet.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)';
                    }

                    // 60px 이상 내렸거나 빠른 플링(튕기기) 제스처인 경우 메인화면으로 즉시 복귀
                    if (deltaY > 60 || (deltaY > 25 && velocityY > 0.32)) {
                        if (splitActive) dom.fullscreenSheet.classList.add('closing-split');
                        dom.fullscreenSheet.style.transform = 'translateY(100%)';
                        if (splitActive) dom.queueSheet.style.transform = 'translateY(100%)';
                        setTimeout(() => {
                            closeMobilePlayerSheet(true);
                        }, 220);
                        return;
                    } else {
                        // 탄성 복귀
                        dom.fullscreenSheet.style.transform = 'translateY(0)';
                        if (splitActive) dom.queueSheet.style.transform = 'translateY(0)';
                        setTimeout(() => {
                            dom.fullscreenSheet.style.transform = '';
                            dom.fullscreenSheet.style.transition = '';
                            if (splitActive && dom.queueSheet) {
                                dom.queueSheet.style.transform = '';
                                dom.queueSheet.style.transition = '';
                            }
                        }, 220);
                        return;
                    }
                }

                if (isTablet) {
                    // 태블릿 전용 제스처
                    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40) {
                        if (deltaX < -40) {
                            document.body.classList.remove('tablet-queue-collapsed');
                            renderMobileQueue(true);
                            return;
                        } else if (deltaX > 40) {
                            document.body.classList.add('tablet-queue-collapsed');
                            return;
                        }
                    }
                    if (Math.abs(deltaY) > Math.abs(deltaX) && deltaY > 40) {
                        closeMobilePlayerSheet();
                        return;
                    }
                } else {
                    // 모바일 전용 제스처 (빠른 튕기기 또는 위로 스와이프)
                    if (Math.abs(deltaY) > Math.abs(deltaX)) {
                        if (deltaY > 40) {
                            closeMobilePlayerSheet();
                        } else if (deltaY < -15 || velocityY < -0.25) {
                            openQueueSheet();
                        }
                    }
                }
            };

            const onCancel = () => {
                if (!isSheetGesture) return;
                isSheetGesture = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
                if (isPullingDown) {
                    isPullingDown = false;
                    const splitActive = isTabletLayout() && !document.body.classList.contains('tablet-queue-collapsed') && dom.queueSheet;
                    dom.fullscreenSheet.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)';
                    dom.fullscreenSheet.style.transform = 'translateY(0)';
                    if (splitActive) {
                        dom.queueSheet.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)';
                        dom.queueSheet.style.transform = 'translateY(0)';
                    }
                    setTimeout(() => {
                        dom.fullscreenSheet.style.transform = '';
                        dom.fullscreenSheet.style.transition = '';
                        if (splitActive && dom.queueSheet) {
                            dom.queueSheet.style.transform = '';
                            dom.queueSheet.style.transition = '';
                        }
                    }, 220);
                }
            };

            dom.fullscreenSheet.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) return;
                onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
            }, { passive: true });

            dom.fullscreenSheet.addEventListener('touchmove', (e) => {
                if (e.touches.length !== 1) return;
                onMove(e.touches[0].clientX, e.touches[0].clientY, e);
            }, { passive: false });

            dom.fullscreenSheet.addEventListener('touchend', (e) => {
                onEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }, { passive: true });

            dom.fullscreenSheet.addEventListener('touchcancel', () => {
                onCancel();
            }, { passive: true });

            dom.fullscreenSheet.addEventListener('mousedown', (e) => {
                onStart(e.clientX, e.clientY, e.target);
            });

            dom.fullscreenSheet.addEventListener('mousemove', (e) => {
                if (isSheetGesture) onMove(e.clientX, e.clientY, e);
            });

            dom.fullscreenSheet.addEventListener('mouseup', (e) => {
                onEnd(e.clientX, e.clientY);
            });

            window.addEventListener('mouseup', (e) => {
                if (isSheetGesture) onEnd(e.clientX, e.clientY);
            });
        }

        // 재생목록(대기열) 스크롤 제스처 (최상단에서 내리면 닫기 & 상단 핸들 내리면 닫기)
        if (dom.queueList) {
            let qListStartY = 0;
            let qListStartX = 0;
            let isQListGesture = false;

            const onQStart = (clientX, clientY) => {
                if (dom.queueList.scrollTop <= 5) {
                    qListStartY = clientY;
                    qListStartX = clientX;
                    isQListGesture = true;
                }
            };

            const onQEnd = (clientX, clientY) => {
                if (!isQListGesture) return;
                isQListGesture = false;
                const deltaY = clientY - qListStartY;
                const deltaX = clientX - qListStartX;

                // 재생목록 최상단에서 내리면: 재생목록 닫고 재생창으로 복귀
                if (dom.queueList.scrollTop <= 10 && Math.abs(deltaY) > Math.abs(deltaX) && deltaY > 40) {
                    closeQueueSheet();
                }
            };

            dom.queueList.addEventListener('touchstart', (e) => {
                onQStart(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true });

            dom.queueList.addEventListener('touchend', (e) => {
                onQEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }, { passive: true });

            dom.queueList.addEventListener('mousedown', (e) => {
                onQStart(e.clientX, e.clientY);
            });

            dom.queueList.addEventListener('mouseup', (e) => {
                onQEnd(e.clientX, e.clientY);
            });

            window.addEventListener('mouseup', (e) => {
                if (isQListGesture) onQEnd(e.clientX, e.clientY);
            });
        }

        // 핸들(상단 바) 드래그 다운으로 바텀시트 닫기 공용 헬퍼 (필터 · 대기열 · 곡 액션 시트)
        function bindSheetHandlePullToClose({ sheetEl, contentEl, handleEls, backdropEl, onClose, allowWhen }) {
            if (!sheetEl || !contentEl) return;
            const handles = (handleEls || []).filter(Boolean);
            if (handles.length === 0) return;

            let startY = 0;
            let startX = 0;
            let startTime = 0;
            let dragging = false;
            let pullingDown = false;
            let curY = 0;
            let rafHandle = null;

            const isBlockedCtrl = (el) => !!(el && el.closest('button, input, select, textarea, a'));

            const applyY = () => {
                contentEl.style.transform = `translateY(${curY}px)`;
                if (backdropEl) {
                    const ratio = Math.max(0.15, 1 - curY / 360);
                    backdropEl.style.opacity = String(ratio);
                }
                rafHandle = null;
            };

            const onStart = (cx, cy, target) => {
                if (typeof allowWhen === 'function' && !allowWhen()) return;
                if (!sheetEl.classList.contains('open')) return;
                if (isBlockedCtrl(target)) return;
                startX = cx;
                startY = cy;
                startTime = Date.now();
                dragging = true;
                pullingDown = false;
                curY = 0;
            };

            const onMove = (cx, cy, ev) => {
                if (!dragging) return;
                const dy = cy - startY;
                const dx = cx - startX;
                if (!pullingDown) {
                    if (dy > 4 && Math.abs(dy) >= Math.abs(dx)) {
                        pullingDown = true;
                        contentEl.style.transition = 'none';
                        if (backdropEl) backdropEl.style.transition = 'none';
                        if (ev && ev.cancelable) ev.preventDefault();
                    } else if (Math.abs(dx) > 12) {
                        dragging = false;
                        return;
                    }
                }
                if (pullingDown) {
                    if (ev && ev.cancelable) ev.preventDefault();
                    curY = Math.max(0, dy);
                    if (!rafHandle) {
                        rafHandle = requestAnimationFrame(applyY);
                    }
                }
            };

            const onEnd = () => {
                if (!dragging) return;
                dragging = false;
                if (rafHandle) {
                    cancelAnimationFrame(rafHandle);
                    rafHandle = null;
                }
                if (!pullingDown) return;
                pullingDown = false;

                const elapsed = Math.max(1, Date.now() - startTime);
                const vel = curY / elapsed;
                contentEl.style.transition = 'transform 0.19s cubic-bezier(0.16, 1, 0.3, 1)';
                if (backdropEl) backdropEl.style.transition = 'opacity 0.19s ease';

                if (curY > 75 || (curY > 28 && vel > 0.32)) {
                    contentEl.style.transform = 'translateY(100%)';
                    if (backdropEl) backdropEl.style.opacity = '0';
                    setTimeout(() => {
                        contentEl.style.transition = 'none';
                        if (typeof onClose === 'function') onClose();
                        void contentEl.offsetHeight;
                        requestAnimationFrame(() => {
                            contentEl.style.transform = '';
                            contentEl.style.transition = '';
                            if (backdropEl) {
                                backdropEl.style.opacity = '';
                                backdropEl.style.transition = '';
                            }
                        });
                    }, 190);
                } else {
                    contentEl.style.transform = 'translateY(0)';
                    if (backdropEl) backdropEl.style.opacity = '';
                    setTimeout(() => {
                        contentEl.style.transform = '';
                        contentEl.style.transition = '';
                        if (backdropEl) backdropEl.style.transition = '';
                    }, 190);
                }
            };

            handles.forEach(h => {
                h.addEventListener('touchstart', (e) => {
                    if (e.touches && e.touches.length === 1) {
                        onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
                    }
                }, { passive: true });
                h.addEventListener('touchmove', (e) => {
                    if (e.touches && e.touches.length === 1) {
                        onMove(e.touches[0].clientX, e.touches[0].clientY, e);
                    }
                }, { passive: false });
                h.addEventListener('touchend', onEnd, { passive: true });
                h.addEventListener('touchcancel', onEnd, { passive: true });

                h.addEventListener('mousedown', (e) => {
                    onStart(e.clientX, e.clientY, e.target);
                });
            });

            window.addEventListener('mousemove', (e) => {
                if (dragging) onMove(e.clientX, e.clientY, e);
            });
            window.addEventListener('mouseup', onEnd);
        }

        // 1) 필터 시트 핸들/헤더 드래그 닫기
        bindSheetHandlePullToClose({
            sheetEl: dom.filterSheet,
            contentEl: dom.filterSheet?.querySelector('.filter-sheet-content'),
            handleEls: [
                dom.filterSheet?.querySelector('.filter-sheet-handle'),
                dom.filterSheet?.querySelector('.filter-sheet-header')
            ],
            backdropEl: dom.filterBackdrop,
            onClose: closeFilterSheet
        });

        // 2) 대기열 시트 상단 핸들/헤더 드래그 닫기 (모바일 모드)
        bindSheetHandlePullToClose({
            sheetEl: dom.queueSheet,
            contentEl: dom.queueSheet?.querySelector('.queue-sheet-content'),
            handleEls: [
                dom.queueSheetHandle,
                dom.queueTopZone || dom.queueSheetHandle?.parentElement
            ],
            backdropEl: dom.queueBackdrop,
            onClose: closeQueueSheet,
            allowWhen: () => !isTabletLayout()
        });

        // 3) 트랙 액션 바텀시트 핸들/상단 프리뷰 드래그 닫기
        bindSheetHandlePullToClose({
            sheetEl: dom.sheetTrackActions,
            contentEl: dom.sheetTrackActions?.querySelector('.actions-sheet-content'),
            handleEls: [
                dom.sheetTrackActions?.querySelector('.actions-handle'),
                dom.sheetTrackActions?.querySelector('.actions-track-preview')
            ],
            backdropEl: dom.actionsBackdrop,
            onClose: closeTrackActions
        });

        if (dom.btnClearQueue) {
            dom.btnClearQueue.addEventListener('click', () => {
                player.clearQueue();
                updateQueueBadge();
                showToast('대기열이 비워졌습니다.');
            });
        }

        // 오프라인 보관함 통합 상단 바 (필터 / 활성 필터 초기화 / 랜덤 재생)
        if (dom.btnOpenFilterModalOffline) {
            dom.btnOpenFilterModalOffline.addEventListener('click', () => openFilterSheet());
        }
        if (dom.activeFilterSummaryOffline) {
            dom.activeFilterSummaryOffline.addEventListener('click', () => {
                resetAllFilters();
                showToast('분류 및 필터가 초기화되었습니다.');
            });
        }
        if (dom.btnRandomPlayOffline) {
            dom.btnRandomPlayOffline.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                let songs = state.currentOfflineSongs || [];
                if (songs.length === 0 && window.OfflineDB) {
                    const records = await window.OfflineDB.getAllTracks();
                    songs = filterSongList(records.map(r => r.song), true);
                }
                if (songs.length === 0) {
                    showToast('현재 조건에 재생할 수 있는 오프라인 곡이 없습니다.');
                    return;
                }
                const shuffled = [...songs];
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                player.setQueue(shuffled, 0, true);
                showToast(`오프라인 ${songs.length}곡을 셔플 재생합니다.`);
            });
        }

        // 트랙 액션 바텀시트 닫기
        if (dom.btnCloseActions) dom.btnCloseActions.addEventListener('click', () => closeTrackActions());
        if (dom.actionsBackdrop) {
            dom.actionsBackdrop.addEventListener('click', () => {
                if (Date.now() - lastTrackActionsOpenTime < 450) return;
                closeTrackActions();
            });
        }

        // 트랙 액션 메뉴 항목들
        if (dom.actPlayNext) {
            dom.actPlayNext.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song && player && typeof player.addToQueueNext === 'function') {
                    player.addToQueueNext(song);
                    showToast(`'${song.title}' 곡을 다음 재생 대기열에 추가했습니다.`);
                }
            });
        }
        if (dom.actStation) {
            dom.actStation.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song) {
                    const stationQueue = buildMusicStationQueue(song);
                    player.setQueue(stationQueue, 0, true);
                    openQueueSheet();
                }
            });
        }

        if (dom.actEdit) {
            dom.actEdit.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song) openEditSongModal(song);
            });
        }

        if (dom.actPlaylist) {
            dom.actPlaylist.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song) openAddToPlaylistModal([song.id]);
            });
        }

        if (dom.actSabi) {
            dom.actSabi.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song) openSabiEditor(song);
            });
        }

        if (dom.actDownload) {
            dom.actDownload.addEventListener('click', async () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (!isAndroidNativeApp()) return;
                if (song) await handleDownloadToggle(song);
            });
        }

        if (dom.actFav && !dom.actPlaylist) {
            dom.actFav.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (song) openAddToPlaylistModal([song.id]);
            });
        }

        // 사비(하이라이트) 에디터 모달 핸들러
        if (dom.btnCloseSabiEditor) dom.btnCloseSabiEditor.addEventListener('click', () => closeSabiEditor());
        if (dom.btnCancelSabiEditor) dom.btnCancelSabiEditor.addEventListener('click', () => closeSabiEditor());
        if (dom.btnSaveSabiEditor) dom.btnSaveSabiEditor.addEventListener('click', () => saveSabiFromEditor());
        if (dom.btnSabiPreviewToggle) dom.btnSabiPreviewToggle.addEventListener('click', () => toggleSabiPreview());
        const btnCopySabiJson = document.getElementById('m-btn-copy-sabi-json');
        if (btnCopySabiJson) {
            btnCopySabiJson.addEventListener('click', async () => {
                const s = sabiEditorState.song;
                if (!s) return;
                const ytId = s.youtubeId || String(s.id || '').replace(/^(stel|auto)-/, '');
                const startSec = Math.max(0, Math.round(Number(sabiEditorState.startSec) || 0));
                const endSec = Math.max(startSec + 1, Math.round(Number(sabiEditorState.endSec) || (startSec + 35)));
                const chorusStart = startSec + 4;
                const snippet = JSON.stringify({
                    [ytId]: {
                        sabi: { start: startSec, end: endSec, chorusStart },
                        sabiSource: 'verified'
                    }
                }, null, 2);
                try {
                    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        await navigator.clipboard.writeText(snippet);
                    } else {
                        const ta = document.createElement('textarea');
                        ta.value = snippet;
                        ta.style.position = 'fixed';
                        ta.style.opacity = '0';
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                    }
                    showToast('manual-overrides.json 스니펫이 복사되었습니다.');
                } catch (e) {
                    showToast('클립보드 복사에 실패했습니다.');
                }
            });
        }

        if (dom.sabiStartSlider) {
            dom.sabiStartSlider.addEventListener('input', () => {
                let val = parseInt(dom.sabiStartSlider.value, 10);
                if (val >= sabiEditorState.endSec - 2) {
                    val = Math.max(0, sabiEditorState.endSec - 2);
                    dom.sabiStartSlider.value = String(val);
                }
                sabiEditorState.startSec = val;
                updateSabiEditorUI();
                if (sabiEditorState.isPreviewing) {
                    player.seek(val);
                }
            });
        }

        if (dom.sabiEndSlider) {
            dom.sabiEndSlider.addEventListener('input', () => {
                let val = parseInt(dom.sabiEndSlider.value, 10);
                if (val <= sabiEditorState.startSec + 2) {
                    val = Math.min(sabiEditorState.duration, sabiEditorState.startSec + 2);
                    dom.sabiEndSlider.value = String(val);
                }
                sabiEditorState.endSec = val;
                updateSabiEditorUI();
                if (sabiEditorState.isPreviewing) {
                    player.seek(Math.max(sabiEditorState.startSec, val - 3));
                }
            });
        }

        if (dom.btnSabiStartSub1) dom.btnSabiStartSub1.addEventListener('click', () => adjustSabiStart(-1));
        if (dom.btnSabiStartAdd1) dom.btnSabiStartAdd1.addEventListener('click', () => adjustSabiStart(1));
        if (dom.btnSabiStartAdd5) dom.btnSabiStartAdd5.addEventListener('click', () => adjustSabiStart(5));
        if (dom.btnSabiEndSub5) dom.btnSabiEndSub5.addEventListener('click', () => adjustSabiEnd(-5));
        if (dom.btnSabiEndSub1) dom.btnSabiEndSub1.addEventListener('click', () => adjustSabiEnd(-1));
        if (dom.btnSabiEndAdd1) dom.btnSabiEndAdd1.addEventListener('click', () => adjustSabiEnd(1));

        if (dom.actDelete) {
            dom.actDelete.addEventListener('click', () => {
                const song = state.selectedActionSong;
                closeTrackActions();
                if (!song) return;

                const isCustom = song.id && (song.id.startsWith('custom-') || song.isCustom);
                if (isCustom) {
                    showAppConfirmModal({
                        title: '커스텀 곡 삭제',
                        message: `[${song.title}] 커스텀 곡을 완전히 삭제하시겠습니까?`,
                        confirmText: '삭제',
                        isDestructive: true,
                        onConfirm: () => {
                            if (window.StorageManager) {
                                window.StorageManager.deleteCustomSong(song.id);
                            }
                            showToast(`[${song.title}] 곡이 삭제되었습니다.`);
                            renderAllViews();
                        }
                    });
                } else {
                    showAppConfirmModal({
                        title: '곡 숨기기',
                        message: `[${song.title}] 곡을 라이브러리에서 숨기시겠습니까?\n(설정 탭에서 언제든 다시 복원할 수 있습니다)`,
                        confirmText: '숨기기',
                        isDestructive: true,
                        onConfirm: () => {
                            if (window.StorageManager) {
                                window.StorageManager.hideSong(song.id);
                            }
                            showToast(`[${song.title}] 곡이 숨겨졌습니다.`);
                            renderAllViews();
                        }
                    });
                }
            });
        }

        // 곡 추가 모달 핸들러 및 2단계 멤버 선택기 초기화
        setupMemberPicker('m-add', dom.addArtist);
        if (dom.btnCloseAddModal) dom.btnCloseAddModal.addEventListener('click', () => closeAddSongModal());
        if (dom.btnCancelAdd) dom.btnCancelAdd.addEventListener('click', () => closeAddSongModal());
        if (dom.btnAutoFetchAdd) {
            dom.btnAutoFetchAdd.addEventListener('click', async () => {
                const url = dom.addYoutube ? dom.addYoutube.value.trim() : '';
                if (!url) {
                    showToast('유튜브 링크 또는 영상 ID를 먼저 입력해주세요.');
                    return;
                }
                dom.btnAutoFetchAdd.disabled = true;
                dom.btnAutoFetchAdd.textContent = '분석 중...';
                try {
                    let data = null;
                    let vid = url;
                    if (vid.includes('v=')) {
                        vid = vid.split('v=')[1].split('&')[0];
                    } else if (vid.includes('youtu.be/')) {
                        vid = vid.split('youtu.be/')[1].split('?')[0];
                    }

                    // 1. 서버 API 조회 시도 (확인된 로컬 서버 또는 지정된 PC 서버가 있을 때만)
                    const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
                    if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                        await window.StorageManager.probeLocalServer();
                    }
                    const isLocalApi = !!(window.StorageManager && typeof window.StorageManager.isLocalServerConfirmed === 'function' && window.StorageManager.isLocalServerConfirmed());
                    const infoBase = isLocalApi ? '' : pcServer;
                    if (isLocalApi || pcServer) {
                        try {
                            const resp = await fetch(`${infoBase}/api/info?url=${encodeURIComponent(url)}`);
                            if (resp.ok) {
                                data = await resp.json();
                            }
                        } catch (_) {}
                    }

                    // 2. 서버 없을 때 YouTube oEmbed 폴백
                    if (!data || !data.title) {
                        try {
                            const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&format=json`;
                            const oembedResp = await fetch(oembedUrl);
                            if (oembedResp.ok) {
                                const oData = await oembedResp.json();
                                data = {
                                    title: oData.title,
                                    artist: oData.author_name,
                                    author_name: oData.author_name,
                                    duration: 200
                                };
                            }
                        } catch (_) {}
                    }

                    // 3. noembed 폴백
                    if (!data || !data.title) {
                        try {
                            const noembedUrl = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`;
                            const noembedResp = await fetch(noembedUrl);
                            if (noembedResp.ok) {
                                const nData = await noembedResp.json();
                                data = {
                                    title: nData.title,
                                    artist: nData.author_name,
                                    author_name: nData.author_name,
                                    duration: 200
                                };
                            }
                        } catch (_) {}
                    }

                    if (!data || !data.title) {
                        throw new Error('정보 조회 실패');
                    }

                    const rawTitle = data.title || '';
                    const rawAuthor = data.author_name || data.artist || '';

                    // 원곡자 자동 감지
                    const origInput = document.getElementById('m-add-original-artist');
                    let detectedOriginalArtist = '';
                    const origMatch = rawTitle.match(/(?:원곡|Covered from|Original)\s*[:：]?\s*([^)/\]]+)/i) ||
                                      rawTitle.match(/\(([^)]+)\)/) ||
                                      rawTitle.match(/（([^）]+)）/);
                    if (origMatch && origMatch[1]) {
                        const cand = origMatch[1].trim();
                        if (!detectMembersFromText(cand).length && !cand.toLowerCase().includes('cover') && !cand.toLowerCase().includes('mv')) {
                            detectedOriginalArtist = cand;
                        }
                    }
                    if (origInput && detectedOriginalArtist) {
                        origInput.value = detectedOriginalArtist;
                    }

                    if (dom.addTitle) dom.addTitle.value = cleanAndKoreanizeTitle(rawTitle);
                    if (data.duration) {
                        const sStart = Math.floor(data.duration * 0.25);
                        const sEnd = Math.floor(sStart + 35);
                        if (dom.addSabiStart) dom.addSabiStart.value = sStart;
                        if (dom.addSabiEnd) dom.addSabiEnd.value = sEnd;
                    }

                    // 참여 멤버 및 아티스트 자동 추론
                    const textToAnalyze = `${rawTitle} ${rawAuthor} ${data.uploader || ''} ${data.channelTitle || ''}`;
                    const detected = detectMembersFromText(textToAnalyze);
                    if (detected.length > 0) {
                        applyDetectedMembersToPicker('m-add', detected, dom.addArtist);
                    } else if (rawAuthor && dom.addArtist) {
                        dom.addArtist.value = cleanAndKoreanizeTitle(rawAuthor);
                    }

                    showToast('유튜브 곡 정보를 성공적으로 불러왔습니다!');
                } catch (err) {
                    showToast('영상 정보를 가져오지 못했습니다. 직접 입력해주세요.');
                } finally {
                    dom.btnAutoFetchAdd.disabled = false;
                    dom.btnAutoFetchAdd.textContent = '분석';
                }
            });
        }

        // 곡 추가/수정 실시간 멤버 자동 감지 및 버튼 핸들러
        function autoDetectAddFormMembers() {
            const text = `${dom.addTitle ? dom.addTitle.value : ''} ${dom.addArtist ? dom.addArtist.value : ''}`;
            const detected = detectMembersFromText(text);
            if (detected.length > 0) {
                applyDetectedMembersToPicker('m-add', detected, dom.addArtist);
            }
        }
        if (dom.addTitle) dom.addTitle.addEventListener('input', autoDetectAddFormMembers);
        if (dom.addArtist) dom.addArtist.addEventListener('input', autoDetectAddFormMembers);

        const btnDetectAdd = document.getElementById('m-btn-detect-add-members');
        if (btnDetectAdd) {
            btnDetectAdd.addEventListener('click', () => {
                const text = `${dom.addTitle ? dom.addTitle.value : ''} ${dom.addArtist ? dom.addArtist.value : ''}`;
                const detected = detectMembersFromText(text);
                if (detected.length > 0) {
                    applyDetectedMembersToPicker('m-add', detected, dom.addArtist);
                    showToast(`${detected.length}명의 멤버가 감지되어 선택되었습니다.`);
                } else {
                    showToast('감지된 멤버가 없습니다. 아래에서 그룹/멤버를 직접 선택해주세요.');
                }
            });
        }

        if (dom.formAddSong) {
            dom.formAddSong.addEventListener('submit', (e) => {
                e.preventDefault();
                const ytInput = dom.addYoutube.value.trim();
                const title = dom.addTitle.value.trim();
                const artist = dom.addArtist.value.trim();
                const originalArtist = document.getElementById('m-add-original-artist')?.value.trim() || '';
                const publishedAt = document.getElementById('m-add-published-at')?.value || '';
                const type = dom.addType.value;
                const mood = dom.addMood ? dom.addMood.value : 'none';
                const memberData = getSelectedMemberData('m-add');
                const sStart = parseInt(dom.addSabiStart.value, 10) || 45;
                const sEnd = parseInt(dom.addSabiEnd.value, 10) || 75;

                try {
                    if (window.addCustomSong) {
                        window.addCustomSong({
                            youtubeUrlOrId: ytInput,
                            title: title,
                            artist: artist,
                            originalArtist: originalArtist,
                            publishedAt: publishedAt,
                            type: type,
                            mood: mood,
                            members: memberData.members,
                            gen: memberData.gen,
                            customGroupId: memberData.customGroupId || null,
                            customSubId: memberData.customSubId || null,
                            sabiStart: sStart,
                            sabiEnd: sEnd
                        });
                        showToast(`[${title}] 새 곡이 등록되었습니다!`);
                        closeAddSongModal();
                        renderAllViews();
                    }
                } catch (err) {
                    showToast(err.message || '곡 추가 중 오류가 발생했습니다.');
                }
            });
        }

        // 곡 수정 모달 참여 멤버 2단계 선택기 초기화
        setupMemberPicker('m-edit', dom.editArtist);

        const btnDetectEdit = document.getElementById('m-btn-detect-edit-members');
        if (btnDetectEdit) {
            btnDetectEdit.addEventListener('click', () => {
                const text = `${dom.editTitle ? dom.editTitle.value : ''} ${dom.editArtist ? dom.editArtist.value : ''}`;
                const detected = detectMembersFromText(text);
                if (detected.length > 0) {
                    applyDetectedMembersToPicker('m-edit', detected, dom.editArtist);
                    showToast(`${detected.length}명의 멤버가 감지되어 선택되었습니다.`);
                } else {
                    showToast('감지된 멤버가 없습니다. 아래에서 그룹/멤버를 직접 선택해주세요.');
                }
            });
        }

        if (dom.btnCloseEditModal) dom.btnCloseEditModal.addEventListener('click', () => closeEditSongModal());
        if (dom.btnCancelEdit) dom.btnCancelEdit.addEventListener('click', () => closeEditSongModal());
        if (dom.formEditSong) {
            dom.formEditSong.addEventListener('submit', (e) => {
                e.preventDefault();
                const songId = dom.editSongId.value;
                const title = dom.editTitle.value.trim();
                const artist = dom.editArtist.value.trim();
                const originalArtist = dom.editOriginalArtist ? dom.editOriginalArtist.value.trim() : '';
                const type = dom.editType.value;
                const mood = dom.editMood ? dom.editMood.value : 'none';
                const publishedAt = dom.editPublishedAt ? dom.editPublishedAt.value.trim() : '';
                const memberData = getSelectedMemberData('m-edit');
                const sStart = parseInt(dom.editSabiStart.value, 10);
                const sEnd = parseInt(dom.editSabiEnd.value, 10);

                if (!songId || !title) return;

                const overrideData = {
                    title: title,
                    artist: artist,
                    originalArtist: originalArtist,
                    type: type,
                    mood: mood,
                    publishedAt: publishedAt,
                    releaseDate: publishedAt,
                    members: memberData.members,
                    gen: memberData.gen,
                    customGroupId: memberData.customGroupId || null,
                    customSubId: memberData.customSubId || null
                };

                if (!isNaN(sStart) && !isNaN(sEnd) && sEnd > sStart) {
                    overrideData.sabi = {
                        start: sStart,
                        end: sEnd,
                        title: '수정된 후렴구'
                    };
                }

                if (window.StorageManager) {
                    window.StorageManager.saveSongOverride(songId, overrideData);
                }

                // 현재 대기열 내의 곡들도 즉시 업데이트
                if (player.queue && player.queue.length > 0) {
                    player.queue.forEach(qSong => {
                        if (qSong && qSong.id === songId) {
                            Object.assign(qSong, overrideData);
                        }
                    });
                }

                // 현재 재생 중인 곡이면 즉시 반영
                if (player.currentSong && player.currentSong.id === songId) {
                    Object.assign(player.currentSong, overrideData);
                    updatePlayerUI(player.currentSong, player.isOfflinePlayback);
                }

                showToast(`[${title}] 곡 정보가 성공적으로 수정되었습니다.`);
                closeEditSongModal();
                renderAllViews();
                renderMobileQueue(false);
            });
        }

        async function performRedetectSongEdit(songId, btnEl) {
            if (!songId) return;
            const origBtnText = btnEl ? btnEl.textContent : '';
            if (btnEl) {
                btnEl.disabled = true;
                btnEl.textContent = '재감지 중...';
            }
            try {
                if (window.StorageManager) {
                    window.StorageManager.resetSongOverride(songId);
                }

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
                const redetectedSabi = (baseSong && baseSong.sabi) || curSong.sabi || { start: 45, end: 75, title: '하이라이트' };

                // Update modal inputs immediately
                if (dom.editTitle) dom.editTitle.value = redetectedTitle;
                if (dom.editArtist) dom.editArtist.value = redetectedArtist;
                if (dom.editOriginalArtist) dom.editOriginalArtist.value = redetectedOrig;
                setPillSelectValue('m-edit-type-pills', 'm-edit-type', (redetectedType === 'ost' ? 'featuring' : redetectedType));
                setPillSelectValue('m-edit-mood-pills', 'm-edit-mood', redetectedMood);
                if (dom.editPublishedAt) dom.editPublishedAt.value = redetectedPub;
                if (dom.editSabiStart) dom.editSabiStart.value = redetectedSabi.start ?? 45;
                if (dom.editSabiEnd) dom.editSabiEnd.value = redetectedSabi.end ?? 75;
                applyDetectedMembersToPicker('m-edit', redetectedMembers, dom.editArtist);
                if (dom.editArtist) dom.editArtist.value = redetectedArtist;

                // If auto-detected song, update auto_songs cache directly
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

                const refreshedSong = {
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

                if (player.queue && player.queue.length > 0) {
                    player.queue.forEach(qSong => {
                        if (qSong && qSong.id === songId) Object.assign(qSong, refreshedSong);
                    });
                }
                if (player.currentSong && player.currentSong.id === songId) {
                    Object.assign(player.currentSong, refreshedSong);
                    updatePlayerUI(player.currentSong, player.isOfflinePlayback);
                }

                renderAllViews();
                renderMobileQueue(false);
                showToast(`[${redetectedTitle}] 표준 양식으로 곡 정보가 재감지 및 복원되었습니다!`);
            } catch (e) {
                console.warn('Redetect error:', e);
                showToast('곡 정보 재감지 중 오류가 발생했습니다.');
            } finally {
                if (btnEl) {
                    btnEl.disabled = false;
                    btnEl.textContent = origBtnText;
                }
            }
        }

        const btnRedetectSongMobile = document.getElementById('m-btn-redetect-song');
        if (btnRedetectSongMobile) {
            btnRedetectSongMobile.addEventListener('click', () => {
                const songId = dom.editSongId ? dom.editSongId.value : '';
                performRedetectSongEdit(songId, btnRedetectSongMobile);
            });
        }

        if (dom.btnResetSongEdit) {
            dom.btnResetSongEdit.addEventListener('click', () => {
                const songId = dom.editSongId.value;
                if (!songId) return;
                performRedetectSongEdit(songId, dom.btnResetSongEdit);
            });
        }

        // 앱 내 스타일 분류/분위기 탭 버튼 및 오늘 날짜 퀵 입력 바인딩
        function setupPillSelector(containerId, hiddenInputId) {
            const container = document.getElementById(containerId);
            const hidden = document.getElementById(hiddenInputId);
            if (!container || !hidden) return;
            container.querySelectorAll('.form-pill-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    container.querySelectorAll('.form-pill-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    hidden.value = btn.dataset.value;
                });
            });
        }
        setupPillSelector('m-add-type-pills', 'm-add-type');
        setupPillSelector('m-add-mood-pills', 'm-add-mood');
        setupPillSelector('m-edit-type-pills', 'm-edit-type');
        setupPillSelector('m-edit-mood-pills', 'm-edit-mood');

        if (dom.btnTodayAdd && dom.addPublishedAt) {
            dom.btnTodayAdd.addEventListener('click', () => {
                dom.addPublishedAt.value = new Date().toISOString().split('T')[0];
            });
        }
        if (dom.btnTodayEdit && dom.editPublishedAt) {
            dom.btnTodayEdit.addEventListener('click', () => {
                dom.editPublishedAt.value = new Date().toISOString().split('T')[0];
            });
        }

        // 재생/일시정지 및 곡 넘김 (0ms 즉각 반응 터치 & 중복 클릭 방지)

        bindFastControl(dom.miniPlayBtn, () => player.togglePlay());
        bindFastControl(dom.miniNextBtn, () => player.playNext());
        bindFastControl(dom.sheetPlayBtn, () => player.togglePlay());
        bindFastControl(dom.sheetNextBtn, () => player.playNext());
        bindFastControl(dom.sheetPrevBtn, () => player.playPrev());

        // 시트 다운로드 버튼 클릭
        if (dom.sheetDownloadBtn) {
            dom.sheetDownloadBtn.addEventListener('click', () => {
                if (!isAndroidNativeApp()) return;
                if (player.currentSong) {
                    handleDownloadToggle(player.currentSong);
                }
            });
        }

        // 사비 모드 토글 핸들러 (헤더 버튼 및 시트 버튼 동시 연동 - 무음 토글)
        function handleToggleSabi() {
            const isSabi = player.toggleSabiMode();
            syncSabiUI();
        }

        if (dom.sheetSabiBtn) dom.sheetSabiBtn.addEventListener('click', handleToggleSabi);
        if (dom.headerSabiBtn) dom.headerSabiBtn.addEventListener('click', handleToggleSabi);
        if (dom.btnSwitchPc) {
            const checkIsNativeMobileApp = () => {
                if (typeof window.AndroidBridge !== 'undefined') return true;
                if (window.location.href.includes('localhost/assets/') || window.location.href.includes('android_asset')) return true;
                if (localStorage.getItem('stellplay_is_native_app') === 'true') return true;
                if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) return true;
                return false;
            };

            const isNative = checkIsNativeMobileApp();
            if (isNative) {
                try { localStorage.setItem('stellplay_is_native_app', 'true'); } catch (_) {}
                dom.btnSwitchPc.style.setProperty('display', 'none', 'important');
            } else {
                // 순수 웹 브라우저 접속 환경에서만 상단 PC 모드 버튼 활성화
                dom.btnSwitchPc.style.setProperty('display', 'inline-flex', 'important');
                dom.btnSwitchPc.addEventListener('click', () => {
                    try {
                        localStorage.setItem('stellplay_force_pc', 'true');
                        localStorage.removeItem('stellplay_force_mobile');
                    } catch (_) {}
                    const target = location.pathname.includes('/mobile/')
                        ? location.pathname.replace(/\/mobile\/?.*$/, '/index.html?force=pc')
                        : '../index.html?force=pc';
                    window.location.href = target;
                });
            }
        }

        // 셔플 토글 (토스트 알림 제거, 버튼 시각적 활성화)
        if (dom.sheetShuffleBtn) {
            dom.sheetShuffleBtn.addEventListener('click', () => {
                const isShuf = player.toggleShuffle();
                dom.sheetShuffleBtn.classList.toggle('active', isShuf);
                dom.sheetShuffleBtn.style.color = isShuf ? 'var(--theme-color)' : 'var(--text-muted)';
            });
        }

        // 반복 모드 토글 (토스트 알림 제거, 전체/한곡/끔 버튼 시각적 활성화)
        if (dom.sheetRepeatBtn) {
            dom.sheetRepeatBtn.addEventListener('click', () => {
                const newMode = player.toggleRepeat();
                updateSheetRepeatUI(newMode);
            });
        }

        // 시크 슬라이더 안전 제어 (드래그 중 실시간 UI 반응 & 중복 이벤트 제거하여 1회만 시크)
        let isDraggingSeekSlider = false;
        let seekResumeTimeout = null;
        let lastSeekCommitTime = 0;

        const onSeekStart = () => {
            isDraggingSeekSlider = true;
            if (seekResumeTimeout) {
                clearTimeout(seekResumeTimeout);
                seekResumeTimeout = null;
            }
        };

        const onSeekInput = (e) => {
            isDraggingSeekSlider = true;
            const pct = parseFloat(e.target.value) || 0;
            setMobileMiniProgress(pct);
            const dur = player.getDuration ? player.getDuration() : (player.currentSong?.duration || 0);
            if (dur > 0) {
                const targetSec = (pct / 100) * dur;
                dom.sheetCurrentTime.textContent = formatTime(targetSec);
            }
        };

        const onSeekCommit = (e) => {
            const now = Date.now();
            if (!isDraggingSeekSlider && (now - lastSeekCommitTime < 250)) {
                return;
            }
            if (now - lastSeekCommitTime < 120) {
                return;
            }
            lastSeekCommitTime = now;
            const pct = parseFloat(e.target.value) || 0;
            player.seekPercent(pct);
            if (seekResumeTimeout) clearTimeout(seekResumeTimeout);
            seekResumeTimeout = setTimeout(() => {
                isDraggingSeekSlider = false;
            }, 250);
        };

        const onSeekCancel = () => {
            if (seekResumeTimeout) {
                clearTimeout(seekResumeTimeout);
                seekResumeTimeout = null;
            }
            isDraggingSeekSlider = false;
        };

        if (dom.sheetSeekSlider) {
            dom.sheetSeekSlider.addEventListener('pointerdown', onSeekStart);
            dom.sheetSeekSlider.addEventListener('touchstart', onSeekStart, { passive: true });
            dom.sheetSeekSlider.addEventListener('mousedown', onSeekStart);

            dom.sheetSeekSlider.addEventListener('input', onSeekInput);

            dom.sheetSeekSlider.addEventListener('change', onSeekCommit);
            dom.sheetSeekSlider.addEventListener('pointerup', onSeekCommit);
            dom.sheetSeekSlider.addEventListener('touchend', onSeekCommit);
            dom.sheetSeekSlider.addEventListener('mouseup', onSeekCommit);
            dom.sheetSeekSlider.addEventListener('pointercancel', onSeekCancel);
            dom.sheetSeekSlider.addEventListener('touchcancel', onSeekCancel);
        }

        // 사비 전곡 재생 버튼 (사비 뷰 존재 시)
        if (dom.btnPlaySabiAll) {
            dom.btnPlaySabiAll.addEventListener('click', () => {
                const songs = (window.getAllSongs ? window.getAllSongs() : []).filter(s => s.sabi);
                if (songs.length > 0) {
                    player.setSabiMode(true);
                    syncSabiUI();
                    player.setQueue(songs, 0, true);
                    showToast(`사비 메들리 (${songs.length}곡) 재생을 시작합니다!`);
                }
            });
        }

        // 오프라인 전곡 재생 버튼
        if (dom.btnOfflinePlayAll) {
            dom.btnOfflinePlayAll.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                let songs = (state.currentOfflineSongs && state.currentOfflineSongs.length > 0)
                    ? state.currentOfflineSongs
                    : [];
                if (songs.length === 0) {
                    const records = await window.OfflineDB.getAllTracks();
                    if (records.length === 0) {
                        showToast('오프라인 보관함이 비어있습니다.');
                        return;
                    }
                    songs = filterSongList(records.map(r => r.song), true);
                    if (songs.length === 0) songs = records.map(r => r.song);
                }
                player.setQueue(songs, 0, true);
                showToast(`오프라인 보관함 (${songs.length}곡) 재생을 시작합니다.`);
            });
        }

        // 오프라인 전체 삭제 버튼
        if (dom.btnOfflineClearAll) {
            dom.btnOfflineClearAll.addEventListener('click', async () => {
                if (!isAndroidNativeApp()) return;
                showAppConfirmModal({
                    title: '오프라인 전체 삭제',
                    message: '저장된 모든 오프라인 음원을 삭제하시겠습니까?',
                    confirmText: '전체 삭제',
                    isDestructive: true,
                    onConfirm: async () => {
                        await window.OfflineDB.clearAll();
                        await refreshOfflineCacheState();
                        renderAllViews();
                        showToast('모든 오프라인 음원이 삭제되었습니다.');
                    }
                });
            });
        }

        // 스트리밍 음원 캐시 비우기 버튼 (설정 뷰)
        if (dom.btnClearCacheSettings) {
            dom.btnClearCacheSettings.addEventListener('click', () => {
                if (!isAndroidNativeApp()) return;
                showAppConfirmModal({
                    title: '스트리밍 캐시 비우기',
                    message: '임시 저장된 스트리밍 음원 캐시를 모두 삭제하시겠습니까?\n(영구 저장된 오프라인 다운로드 보관함 곡은 안전하게 유지됩니다)',
                    confirmText: '캐시 비우기',
                    isDestructive: true,
                    onConfirm: () => {
                        if (player && typeof player.clearAudioCache === 'function') {
                            player.clearAudioCache();
                        }
                        updateSettingsCacheInfo();
                        refreshOfflineCacheState();
                        showToast('스트리밍 음원 캐시가 모두 비워졌습니다.');
                    }
                });
            });
        }


        // 네트워크 상태 변화 감지
        window.addEventListener('online', () => {
            updateNetworkStatus();
            showToast('네트워크가 다시 연결되었습니다.');
        });
        window.addEventListener('offline', () => {
            updateNetworkStatus();
            showToast('인터넷 연결이 끊겼습니다. 오프라인 모드로 동작합니다.');
        });

        // 플레이어 커스텀 이벤트
        window.addEventListener('mobileplayer:trackChanged', (e) => {
            isDraggingSeekSlider = false;
            if (seekResumeTimeout) {
                clearTimeout(seekResumeTimeout);
                seekResumeTimeout = null;
            }
            const song = e.detail.song;
            const startSec = (player.sabiMode && song && song.sabi && typeof song.sabi.start === 'number')
                ? song.sabi.start
                : 0;
            const dur = (song && song.duration) || 0;
            const pct = dur > 0 ? (startSec / dur) * 100 : 0;

            lastMobileCurSec = -1;
            lastMobileDurSec = -1;
            if (dom.sheetSeekSlider) dom.sheetSeekSlider.value = pct;
            setMobileMiniProgress(pct);
            if (dom.sheetCurrentTime) dom.sheetCurrentTime.textContent = formatTime(startSec);
            if (dom.sheetTotalDuration && dur > 0) {
                dom.sheetTotalDuration.textContent = formatTime(dur);
            }
            updatePlayerUI(song, e.detail.isOffline);
            refreshNativeEngineStatus();
            if (state.activePlaylistDetailId === 'pl-history') {
                openPlaylistDetail('pl-history');
            } else if (state.activeView === 'view-playlists' && dom.playlistsListContainer && dom.playlistsListContainer.style.display !== 'none') {
                renderPlaylists();
            } else {
                state.playlistsDirty = true;
            }
        });

        window.addEventListener('stellplay:historyUpdated', () => {
            if (state.activePlaylistDetailId === 'pl-history') {
                openPlaylistDetail('pl-history');
            } else if (state.activeView === 'view-playlists' && dom.playlistsListContainer && dom.playlistsListContainer.style.display !== 'none') {
                renderPlaylists();
            } else {
                state.playlistsDirty = true;
            }
        });

        window.addEventListener('stellplay:playlistsUpdated', () => {
            if (state.activePlaylistDetailId) {
                openPlaylistDetail(state.activePlaylistDetailId);
            } else if (state.activeView === 'view-playlists' && dom.playlistsListContainer && dom.playlistsListContainer.style.display !== 'none') {
                renderPlaylists();
            } else {
                state.playlistsDirty = true;
            }
        });

        window.addEventListener('mobileplayer:stateChanged', (e) => {
            updatePlayButtonUI(e.detail.isPlaying);
            updatePlayingRowHighlight(player && player.currentSong ? player.currentSong.id : null, e.detail.isPlaying);
            refreshNativeEngineStatus();
            if (sabiEditorState.isPreviewing) {
                setSabiPreviewButtonState(e.detail.isPlaying);
            }
        });

        window.addEventListener('mobileplayer:timeUpdate', (e) => {
            if (document.hidden) return;
            const { currentTime, duration, progress } = e.detail;
            if (!isDraggingSeekSlider) {
                setMobileMiniProgress(progress);
                if (dom.sheetSeekSlider) dom.sheetSeekSlider.value = progress;
                const curSec = Math.floor(currentTime || 0);
                if (curSec !== lastMobileCurSec && dom.sheetCurrentTime) {
                    lastMobileCurSec = curSec;
                    dom.sheetCurrentTime.textContent = formatTime(curSec);
                }
            }
            const durSec = Math.floor(duration || 0);
            if (durSec !== lastMobileDurSec && dom.sheetTotalDuration) {
                lastMobileDurSec = durSec;
                dom.sheetTotalDuration.textContent = formatTime(durSec);
            }

            // 사비 에디터 실시간 미리듣기 루프 & 플레이헤드
            if (sabiEditorState.isPreviewing && sabiEditorState.song) {
                if (dom.sabiPlayhead && sabiEditorState.duration > 0) {
                    dom.sabiPlayhead.style.display = 'block';
                    const curPct = Math.min(100, Math.max(0, (currentTime / sabiEditorState.duration) * 100));
                    dom.sabiPlayhead.style.left = `${curPct}%`;
                }
                if (currentTime >= sabiEditorState.endSec || currentTime < sabiEditorState.startSec - 1) {
                    player.seek(sabiEditorState.startSec);
                }
            }
        });

        window.addEventListener('mobileplayer:queueUpdated', () => {
            renderMobileQueue();
        });

        window.addEventListener('mobileplayer:error', (e) => {
            showToast(e.detail.message);
        });

        window.addEventListener('mobileplayer:repeatChanged', (e) => {
            updateSheetRepeatUI(e.detail?.repeatMode);
        });

        window.addEventListener('mobileplayer:shuffleChanged', (e) => {
            if (dom.sheetShuffleBtn) {
                const isShuf = !!e.detail?.isShuffle;
                dom.sheetShuffleBtn.classList.toggle('active', isShuf);
                dom.sheetShuffleBtn.style.color = isShuf ? 'var(--theme-color)' : 'var(--text-muted)';
            }
        });
    }

    // ===================================================================
    // 12. 유틸리티 함수 (시간 포맷, 토스트)
    // ===================================================================
    function formatTime(sec) {
        if (!sec || isNaN(sec) || sec < 0) return '00:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function showToast(msg) {
        const t = document.createElement('div');
        t.className = 'toast';
        t.textContent = msg;
        dom.toastContainer.appendChild(t);
        setTimeout(() => {
            t.style.opacity = '0';
            t.style.transform = 'translateY(-10px)';
            setTimeout(() => t.remove(), 300);
        }, 2800);
    }

    // ===================================================================
    // 13. 모달/시트 오버레이 오픈 시 배경 잠금 및 네이티브 UI 레이어 동기화
    // ===================================================================
    let lastSentUiLayer = '';
    function getTopUiLayer() {
        const mVideoBox = document.getElementById('m-sheet-video-box');
        if (mVideoBox && (mVideoBox.classList.contains('video-fullscreen-active') || !!document.fullscreenElement || !!document.webkitFullscreenElement)) {
            return 'fullscreen_video';
        }
        if (document.querySelector('.mobile-modal.open, .modal.open, .filter-sheet.open, .actions-sheet.open')) {
            return 'modal';
        }
        if (dom.queueSheet && dom.queueSheet.classList.contains('open')) {
            return 'queue';
        }
        if (dom.fullscreenSheet && dom.fullscreenSheet.classList.contains('open')) {
            return 'player';
        }
        if (state && state.isSearchOpen) {
            return 'search';
        }
        if (state && (state.activePlaylistDetailId || state.isMultiSelectHome || state.isOfflineSelectMode || state.isPlaylistSelectMode || state.activeView !== 'view-home')) {
            return 'playlist_detail';
        }
        return 'home';
    }

    function syncNativeUiLayer() {
        const layer = getTopUiLayer();
        if (layer === lastSentUiLayer) return;
        lastSentUiLayer = layer;
        if (window.AndroidBridge && typeof window.AndroidBridge.setUiLayerState === 'function') {
            try {
                window.AndroidBridge.setUiLayerState(layer);
            } catch (_) {}
        }
    }

    function syncModalScrollLock() {
        const hasOpenOverlay = !!document.querySelector(
            '.mobile-modal.open, .modal.open, .fullscreen-sheet.open, .queue-sheet.open, .filter-sheet.open, .actions-sheet.open'
        );
        document.documentElement.classList.toggle('m-overlay-open', hasOpenOverlay);
        document.body.classList.toggle('m-overlay-open', hasOpenOverlay);
        syncNativeUiLayer();
    }

    function setupOverlayScrollLock() {
        const rootTarget = document.body || document.getElementById('app-container');
        if (rootTarget && typeof MutationObserver !== 'undefined') {
            const observer = new MutationObserver(() => {
                syncModalScrollLock();
            });
            observer.observe(rootTarget, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ['class']
            });
        }
        // 모달/시트 배경(backdrop) 터치 드래그로 뒤 화면이 스크롤되지 않도록 차단
        document.addEventListener('touchmove', (e) => {
            if (!document.body.classList.contains('m-overlay-open')) return;
            const target = e.target;
            if (!target || typeof target.closest !== 'function') return;
            if (
                target.classList.contains('mobile-modal') ||
                target.classList.contains('modal') ||
                target.classList.contains('modal-backdrop') ||
                target.classList.contains('filter-sheet-backdrop') ||
                target.classList.contains('queue-sheet-backdrop') ||
                target.classList.contains('actions-backdrop')
            ) {
                e.preventDefault();
            }
        }, { passive: false });
        syncModalScrollLock();
    }

    // ===================================================================
    // 14. 안드로이드 하드웨어 뒤로가기 버튼 처리 (onBackPressed)
    // ===================================================================
    let lastBackPressTime = 0;

    window.handleAndroidBack = function() {
        const done = () => { syncNativeUiLayer(); return 'handled'; };
        try {
            // 0. 영상 모드 전체화면 상태인 경우 -> 전체화면 먼저 종료
            const mVideoBox = document.getElementById('m-sheet-video-box');
            if (mVideoBox && (mVideoBox.classList.contains('video-fullscreen-active') || !!document.fullscreenElement || !!document.webkitFullscreenElement)) {
                if (typeof window.toggleVideoFullscreen === 'function') {
                    window.toggleVideoFullscreen(false);
                } else {
                    mVideoBox.classList.remove('video-fullscreen-active');
                    document.body.classList.remove('video-fullscreen-mode');
                }
                return done();
            }

            // 1. 모달이 열려있는 경우 (실시간 DOM 확인, 텍스트 백업/복원 모달 포함)
            const backupExportModal = document.getElementById('m-modal-backup-text-export');
            if (backupExportModal && backupExportModal.classList.contains('open')) {
                backupExportModal.classList.remove('open');
                return done();
            }
            const backupImportModal = document.getElementById('m-modal-backup-text-import');
            if (backupImportModal && backupImportModal.classList.contains('open')) {
                backupImportModal.classList.remove('open');
                return done();
            }
            const inAppColorModal = document.getElementById('m-modal-inapp-color-picker');
            if (inAppColorModal && inAppColorModal.classList.contains('open')) {
                closeInAppColorPicker();
                return done();
            }
            const confirmModal = document.getElementById('m-modal-confirm');
            if (confirmModal && confirmModal.classList.contains('open')) {
                confirmModal.classList.remove('open');
                return done();
            }
            if (dom.modalCustomGroup && dom.modalCustomGroup.classList.contains('open')) {
                closeCustomGroupModal();
                return done();
            }
            if (dom.filterSheet && dom.filterSheet.classList.contains('open')) {
                closeFilterSheet();
                return done();
            }
            if (dom.modalSabiEditor && dom.modalSabiEditor.classList.contains('open')) {
                closeSabiEditor();
                return done();
            }
            if (dom.modalPatchnotes && dom.modalPatchnotes.classList.contains('open')) {
                dom.modalPatchnotes.classList.remove('open');
                return done();
            }
            const bugModal = document.getElementById('m-modal-bug-report');
            if (bugModal && bugModal.classList.contains('open')) {
                bugModal.classList.remove('open');
                return done();
            }
            if (dom.modalOtaRestore && dom.modalOtaRestore.classList.contains('open')) {
                dom.modalOtaRestore.classList.remove('open');
                return done();
            }
            if (dom.modalMoodDetail && dom.modalMoodDetail.classList.contains('open')) {
                if (window.__moodModals && typeof window.__moodModals.closeMoodDetail === 'function') {
                    window.__moodModals.closeMoodDetail(true);
                } else {
                    dom.modalMoodDetail.classList.remove('open');
                    if (dom.modalMoodPicker) dom.modalMoodPicker.classList.add('open');
                }
                return done();
            }
            if (dom.modalMoodPicker && dom.modalMoodPicker.classList.contains('open')) {
                if (window.__moodModals && typeof window.__moodModals.closeMoodPicker === 'function') {
                    window.__moodModals.closeMoodPicker();
                } else {
                    dom.modalMoodPicker.classList.remove('open');
                }
                return done();
            }
            if (dom.modalSelectPlaylist && dom.modalSelectPlaylist.classList.contains('open')) {
                closeAddToPlaylistModal();
                return done();
            }
            if (dom.modalCreatePlaylist && dom.modalCreatePlaylist.classList.contains('open')) {
                closeCreatePlaylistModal();
                return done();
            }
            if (dom.modalAddSong && dom.modalAddSong.classList.contains('open')) {
                closeAddSongModal();
                return done();
            }
            if (dom.modalEditSong && dom.modalEditSong.classList.contains('open')) {
                closeEditSongModal();
                return done();
            }
            if (dom.modalHiddenSongs && dom.modalHiddenSongs.classList.contains('open')) {
                closeHiddenSongsModal();
                return done();
            }
            const anyOpenModal = document.querySelector('.mobile-modal.open, .modal.open');
            if (anyOpenModal) {
                anyOpenModal.classList.remove('open');
                return done();
            }

            // 2. 트랙 액션 바텀시트가 열려있는 경우 -> 시트 닫기
            if (dom.sheetTrackActions && dom.sheetTrackActions.classList.contains('open')) {
                closeTrackActions();
                return done();
            }

            // 3. 대기열 시트가 열려있는 경우 -> 대기열 먼저 닫기
            if (dom.queueSheet && dom.queueSheet.classList.contains('open')) {
                closeQueueSheet();
                return done();
            }

            // 4. 전체화면 재생중 창이 열려있는 경우 -> 최우선으로 닫기
            const fsSheetEl = dom.fullscreenSheet || document.getElementById('m-fullscreen-sheet');
            if (fsSheetEl && fsSheetEl.classList.contains('open')) {
                closeMobilePlayerSheet();
                fsSheetEl.classList.remove('open', 'closing-split');
                return done();
            }

            // 5. 검색 드로어가 열려있는 경우 -> 검색창 닫기
            const searchDrawerEl = document.getElementById('m-home-search-drawer');
            if ((state.isSearchOpen || (searchDrawerEl && searchDrawerEl.classList.contains('open')))
                    && typeof window.__toggleHomeSearchDrawer === 'function') {
                window.__toggleHomeSearchDrawer(false);
                return done();
            }

            // 6. 복수 선택 모드 활성화 상태인 경우 -> 선택 모드 해제
            if (state.isMultiSelectHome) {
                toggleHomeMultiSelect(false);
                return done();
            }
            if (state.isOfflineSelectMode) {
                toggleOfflineSelectMode(false);
                return done();
            }
            if (state.isPlaylistSelectMode) {
                togglePlaylistSelectMode(false);
                return done();
            }

            // 7. 재생목록 상세 화면이 열려있는 경우 -> 재생목록 목록으로 복귀
            const plDetailEl = dom.playlistDetailContainer || document.getElementById('m-playlist-detail-container');
            if (state.activePlaylistDetailId || (plDetailEl && plDetailEl.style.display === 'block')) {
                closePlaylistDetail();
                return done();
            }

            // 8. 홈 탭이 아닌 하위 탭에 있는 경우 -> 홈 탭으로 복귀
            const activeTabBtn = document.querySelector('.tab-btn.active');
            const isOnHomeTab = state.activeView === 'view-home' && (!activeTabBtn || activeTabBtn.dataset.view === 'view-home');
            if (!isOnHomeTab) {
                const homeBtn = Array.from(dom.tabBtns).find(b => b.dataset.view === 'view-home');
                if (homeBtn) {
                    homeBtn.click();
                    return done();
                }
            }

            // 9. 진짜 메인 홈 루트: 네이티브 OnBackPressedDispatcher에 'home' 반환 (재생 중 백그라운드 이동)
            syncNativeUiLayer();
            return 'home';
        } catch (err) {
            console.error('[Back]', err);
            return 'handled';
        }
    };

    // 시작
    setupOverlayScrollLock();
    init();
});

