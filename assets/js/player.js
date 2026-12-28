/**
 * StellPlay - 오디오 플레이어 제어 엔진
 * 1) ⚡ 무광고(Zero-Ad) 순수 고음질 오디오 엔진 (기본: HTML5 Audio + yt-dlp 백엔드)
 * 2) 🎬 YouTube IFrame MV 뷰어 엔진 (하이브리드 백업 및 영상 감상용)
 * 사비(후렴구) 메들리 모드, 실시간 사비 핀/튜너, 노래방송 세트리스트, PC 단축키, 가사 싱크 지원
 */

class MusicPlayer {
    constructor() {
        this.queue = [];
        this.originalQueue = [];
        this.currentIndex = -1;
        this.currentSong = null;
        this.isPlaying = false;
        this.isMuted = false;
        this.volume = 50;
        this.repeatMode = 'all'; // 'off', 'all', 'one'
        this.isShuffle = false;
        this.sabiMode = false; // 사비(후렴구) 메들리 모드
        this.sabiDuration = 35; // 사비 감상 기본 길이 (초)
        this.isTransitioningSabi = false; // 사비 전환 중 플래그 (조기 스킵 방지)
        this.engineMode = 'audio'; // 'audio' (무광고 오디오) | 'video' (유튜브 MV 영상)

        this.updateInterval = null;
        this.lyricsParsed = [];

        // 로컬 설정 복원
        const settings = window.StorageManager ? window.StorageManager.getSettings() : {};
        this.volume = settings.volume ?? 50;
        this.repeatMode = settings.repeatMode ?? 'all';
        this.isShuffle = settings.isShuffle ?? false;
        this.sabiMode = settings.sabiMode ?? false;
        this.engineMode = settings.engineMode ?? 'audio';
        this.sabiDuration = settings.sabiDuration ?? 35;
        this.crossfade = this.normalizeCrossfadeSec(settings.crossfade !== undefined ? settings.crossfade : 5);
        this.isCrossfading = false;
        this._crossfadeTimer = null;
        this._crossfadeWaitTimer = null;
        this._fadeInTimer = null;
        this._crossfadeTriggeredForKey = null;
        this._crossfadeSkipLogKey = null;
        this._lastSwitchResumeTime = null;
        this._pendingMetadataSeekHandler = null;
        this._usingYoutubeFallback = false;
        this._fallbackTrackOnly = false;
        this._isSwitchingEngine = false;
        this._engineSwitchSeq = 0;

        // 듀얼 덱(Dual-Deck) 엔진 상태 (Deck A & Deck B 지연 생성)
        this.deckA = null;
        this.deckB = null;
        this.isDeckAReady = false;
        this.isDeckBReady = false;
        this.activeDeckId = 'A'; // 'A' | 'B'
        this._ytApiReady = false;
        this._ytInitStarted = false;
        this._deckBInitializing = false;
        this._ytHost = 'https://www.youtube-nocookie.com';
        this._getPlayerVars = null;

        // 1. 듀얼 네이티브 오디오 덱 초기화 (Zero-Ad 모드 - 데스크톱 백엔드 전용 크로스페이드)
        this.audioDeckA = new Audio();
        this.audioDeckA.preload = 'auto';
        this.audioDeckA.volume = this._getMasterAudioVolume();
        this.audioDeckB = new Audio();
        this.audioDeckB.preload = 'auto';
        this.audioDeckB.volume = 0;
        this.activeAudioDeckId = 'A'; // 'A' | 'B'
        this._audioCrossfadeTimer = null;
        this._audioCrossfadeWaitTimer = null;
        this._audioCrossfadeProgress = 0;
        this._standbyAudioCleanup = null;
        this._isSwappingAudioDeck = false;
        this._pendingMetadataSeekEl = null;
        this._prefetchTimer = null;
        this._lastPrefetchKey = null;
        this.setupAudioDeck('A', this.audioDeckA);
        this.setupAudioDeck('B', this.audioDeckB);

        // 2. YouTube IFrame API 초기화 (데스크톱 Zero-Ad 모드에서는 지연 로드, 순수 웹/MV 모드에서는 즉시 로드)
        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim();
        const shouldDeferYt = this.engineMode === 'audio' && (this.hasLocalApi || !!pcServer);
        if (shouldDeferYt) {
            setTimeout(() => {
                if (this.queue.length === 0 && window.getAllSongs) {
                    this.setQueue(window.getAllSongs(), 0, false);
                }
                window.dispatchEvent(new CustomEvent('stellplay:ready'));
            }, 0);
            if (window.StorageManager && typeof window.StorageManager.probeLocalServer === 'function') {
                Promise.resolve(window.StorageManager.probeLocalServer()).then((available) => {
                    const livePcServer = (localStorage.getItem('stellplay_pc_server') || '').trim();
                    if (!available && !livePcServer) {
                        this._ensureYouTubeInitialized();
                    }
                }).catch(() => {});
            }
        } else {
            this._ensureYouTubeInitialized();
        }

        // 3. PC 전용 키보드 단축키 등록
        this.initKeyboardShortcuts();

        // 4. 제로 광고 스마트 쉴드 (Zero-Ad Smart Shield) 초기화
        this.isAdShieldActive = false;
        this.initAdShield();

        // 5. Windows SMTC & 데스크톱 전역 단축키/트레이 브릿지
        this._lastMediaPosSyncAt = 0;
        window.addEventListener('stellplay:playStateChanged', (e) => {
            const playing = !!(e && e.detail && e.detail.isPlaying);
            this.updateMediaSessionPlaybackState(playing);
        });
        window.__stellplayDesktopAction = (action) => {
            if (action === 'toggle') {
                this.togglePlay();
            } else if (action === 'play') {
                if (!this.isPlaying) this.togglePlay();
            } else if (action === 'pause') {
                if (this.isPlaying) this.togglePlay();
            } else if (action === 'next') {
                this.playNext();
            } else if (action === 'prev') {
                this.playPrev();
            }
        };
    }

    normalizeCrossfadeSec(seconds) {
        const n = parseInt(seconds, 10);
        if (!Number.isFinite(n) || n <= 0) return 0;
        return Math.max(3, Math.min(15, n));
    }

    get hasLocalApi() {
        if (window.StorageManager && window.StorageManager._localServerAvailable === false) return false;
        if (window.StorageManager && typeof window.StorageManager.isLocalServerConfirmed === 'function' && window.StorageManager.isLocalServerConfirmed()) {
            return true;
        }
        if (window.StorageManager && typeof window.StorageManager.getLocalSessionToken === 'function' && window.StorageManager.getLocalSessionToken()) {
            return true;
        }
        return typeof window.pywebview !== 'undefined' || !!window.__STELLPLAY_DESKTOP__;
    }

    get isWeb() {
        return !this.hasLocalApi;
    }

    _getNativeAudioUrl(youtubeId) {
        if (!youtubeId) return null;
        if (this.hasLocalApi) return `/api/audio?id=${youtubeId}`;
        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
        return pcServer ? `${pcServer}/api/audio?id=${youtubeId}` : null;
    }

    get audioElement() {
        return this.activeAudioDeckId === 'A' ? this.audioDeckA : this.audioDeckB;
    }

    get standbyAudioElement() {
        return this.activeAudioDeckId === 'A' ? this.audioDeckB : this.audioDeckA;
    }

    _getMasterAudioVolume() {
        return this.isMuted ? 0 : Math.max(0, Math.min(1, this.volume / 100));
    }

    _applyActiveAudioCrossfadeVolumes() {
        const activeAudio = this.audioElement;
        const standbyAudio = this.standbyAudioElement;
        if (!activeAudio || !standbyAudio) return;
        const masterVol = this._getMasterAudioVolume();
        const t = Math.max(0, Math.min(1, this._audioCrossfadeProgress || 0));
        activeAudio.muted = this.isMuted;
        standbyAudio.muted = this.isMuted;
        activeAudio.volume = Math.max(0, Math.min(1, masterVol * Math.cos(t * Math.PI / 2)));
        standbyAudio.volume = Math.max(0, Math.min(1, masterVol * Math.sin(t * Math.PI / 2)));
    }

    _resetStandbyAudio(el) {
        if (!el) return;
        try { el.pause(); } catch (_) {}
        try { el.volume = 0; } catch (_) {}
        try { el.removeAttribute('src'); } catch (_) {}
        try { el.load(); } catch (_) {}
    }

    _clearPendingMetadataSeek() {
        if (this._pendingMetadataSeekHandler && this._pendingMetadataSeekEl) {
            try {
                this._pendingMetadataSeekEl.removeEventListener('loadedmetadata', this._pendingMetadataSeekHandler);
            } catch (_) {}
        }
        this._pendingMetadataSeekHandler = null;
        this._pendingMetadataSeekEl = null;
    }

    _scheduleAudioMetadataSeek(seconds, guardFn = null, targetAudio = null) {
        this._clearPendingMetadataSeek();
        const el = targetAudio || this.audioElement;
        if (!el || !(seconds > 0)) return;
        const applySeek = () => {
            this._pendingMetadataSeekHandler = null;
            this._pendingMetadataSeekEl = null;
            if (guardFn && !guardFn()) return;
            try { el.currentTime = seconds; } catch (_) {}
        };
        if (el.readyState >= 1) {
            applySeek();
        } else {
            this._pendingMetadataSeekHandler = applySeek;
            this._pendingMetadataSeekEl = el;
            el.addEventListener('loadedmetadata', applySeek, { once: true });
        }
    }

    cancelCrossfade() {
        this._crossfadeTriggeredForKey = null;
        if (this._crossfadeWaitTimer) {
            clearInterval(this._crossfadeWaitTimer);
            this._crossfadeWaitTimer = null;
        }
        if (this._crossfadeTimer) {
            clearInterval(this._crossfadeTimer);
            this._crossfadeTimer = null;
        }
        if (this._audioCrossfadeWaitTimer) {
            clearInterval(this._audioCrossfadeWaitTimer);
            this._audioCrossfadeWaitTimer = null;
        }
        if (this._audioCrossfadeTimer) {
            clearInterval(this._audioCrossfadeTimer);
            this._audioCrossfadeTimer = null;
        }
        if (this._standbyAudioCleanup) {
            try { this._standbyAudioCleanup(); } catch (_) {}
            this._standbyAudioCleanup = null;
        }
        if (this._fadeInTimer) {
            clearInterval(this._fadeInTimer);
            this._fadeInTimer = null;
        }
        this._audioCrossfadeProgress = 0;

        // 오디오 듀얼 덱 정리 및 마스터 볼륨 복원
        const standbyAudio = this.standbyAudioElement;
        const activeAudio = this.audioElement;
        if (standbyAudio && (standbyAudio.src || !standbyAudio.paused)) {
            this._resetStandbyAudio(standbyAudio);
        }
        if (activeAudio && !this.isCrossfading) {
            try {
                activeAudio.muted = this.isMuted;
                activeAudio.volume = this._getMasterAudioVolume();
            } catch (_) {}
        }

        if (this.isCrossfading) {
            this.isCrossfading = false;
            this.isTransitioningSabi = false;
            if (activeAudio) {
                try {
                    activeAudio.muted = this.isMuted;
                    activeAudio.volume = this._getMasterAudioVolume();
                } catch (_) {}
            }
            const standbyDeck = this.standbyDeck;
            const activeDeck = this.activeDeck;
            if (standbyDeck) {
                try {
                    if (typeof standbyDeck.pauseVideo === 'function') standbyDeck.pauseVideo();
                    if (typeof standbyDeck.setVolume === 'function') standbyDeck.setVolume(0);
                } catch (_) {}
            }
            if (activeDeck && typeof activeDeck.setVolume === 'function') {
                try { activeDeck.setVolume(this.isMuted ? 0 : this.volume); } catch (_) {}
            }
            const activeEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-a' : 'youtube-player-deck-b');
            const standbyEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-b' : 'youtube-player-deck-a');
            const isVideoMode = (this.engineMode === 'video');
            if (activeEl) {
                activeEl.classList.add('yt-deck-active');
                activeEl.style.opacity = isVideoMode ? '1' : '0';
                activeEl.style.pointerEvents = isVideoMode ? 'auto' : 'none';
            }
            if (standbyEl) {
                standbyEl.classList.remove('yt-deck-active');
                standbyEl.style.opacity = '0';
                standbyEl.style.pointerEvents = 'none';
            }
        }
    }

    // 덱 접근자 (Active Deck & Standby Deck)
    get activeDeck() {
        return this.activeDeckId === 'A' ? this.deckA : this.deckB;
    }

    get standbyDeck() {
        return this.activeDeckId === 'A' ? this.deckB : this.deckA;
    }

    get ytPlayer() {
        return this.activeDeck;
    }

    set ytPlayer(val) {
        if (this.activeDeckId === 'A') this.deckA = val;
        else this.deckB = val;
    }

    get isYtReady() {
        return this.activeDeckId === 'A' ? this.isDeckAReady : this.isDeckBReady;
    }

    set isYtReady(val) {
        if (this.activeDeckId === 'A') this.isDeckAReady = !!val;
        else this.isDeckBReady = !!val;
    }

    get isUsingAudioElement() {
        if (this._usingYoutubeFallback || this._fallbackTrackOnly) return false;
        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim();
        return this.engineMode === 'audio' && (this.hasLocalApi || !!pcServer);
    }

    setupAudioDeck(deckId, el) {
        if (!el) return;
        el.addEventListener('play', () => {
            if (deckId !== this.activeAudioDeckId) return;
            if (!this.isUsingAudioElement) return;
            this.isPlaying = true;
            this.startTimeUpdater();
            this._scheduleNextTracksPrefetch();
            window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));
        });

        el.addEventListener('pause', () => {
            if (deckId !== this.activeAudioDeckId) return;
            if (!this.isUsingAudioElement || this._isSwitchingEngine || this._isSwappingAudioDeck) return;
            this.isPlaying = false;
            if (this._prefetchTimer) {
                clearTimeout(this._prefetchTimer);
                this._prefetchTimer = null;
            }
            this.stopTimeUpdater();
            window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: false } }));
        });

        el.addEventListener('ended', () => {
            if (deckId !== this.activeAudioDeckId) return;
            if (!this.isUsingAudioElement || this._isSwitchingEngine || this._isSwappingAudioDeck || this.isCrossfading) return;
            this.handleTrackEnded();
        });

        el.addEventListener('error', (e) => {
            if (deckId !== this.activeAudioDeckId) return;
            if (!this.isUsingAudioElement) return;
            if (!el.src || el.src.endsWith('/api/audio?id=')) return;
            console.warn(`[Zero-Ad Audio Deck ${deckId}] Track stream error, falling back to YouTube for this track only...`, e);
            this._isSwitchingEngine = false;
            this._fallbackTrackOnly = true;
            const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim();
            if (!pcServer && window.StorageManager && typeof window.StorageManager.recheckLocalServerHealth === 'function') {
                window.StorageManager.recheckLocalServerHealth().catch(() => {});
            }
            if (this.engineMode === 'audio' && this.currentSong) {
                const cur = el.currentTime;
                const resumeAt = (typeof cur === 'number' && !isNaN(cur) && cur > 0)
                    ? cur
                    : ((typeof this._lastSwitchResumeTime === 'number' && !isNaN(this._lastSwitchResumeTime) && this._lastSwitchResumeTime >= 0)
                        ? this._lastSwitchResumeTime
                        : this.getInitialStartSeconds(this.currentSong));
                this._lastSwitchResumeTime = null;
                this.switchToVideoEngine(this.currentSong, this.isPlaying || true, resumeAt);
            }
        });
    }

    _scheduleNextTracksPrefetch() {
        if (this._prefetchTimer) {
            clearTimeout(this._prefetchTimer);
            this._prefetchTimer = null;
        }
        if (!this.isUsingAudioElement || !this.hasLocalApi || !this.isPlaying || this.queue.length <= 1) {
            return;
        }
        const expectedSongId = this.currentSong?.id || '';
        const expectedIndex = this.currentIndex;
        this._prefetchTimer = setTimeout(() => {
            this._prefetchTimer = null;
            if (!this.isUsingAudioElement || !this.hasLocalApi || !this.isPlaying) return;
            if ((this.currentSong?.id || '') !== expectedSongId || this.currentIndex !== expectedIndex) return;
            const ids = [];
            const seen = new Set();
            const currentYt = this.currentSong?.youtubeId || '';
            const ytRe = /^[A-Za-z0-9_-]{11}$/;
            for (let step = 1; step < this.queue.length && ids.length < 2; step++) {
                let idx = this.currentIndex + step;
                if (idx >= this.queue.length) {
                    if (this.repeatMode !== 'all') break;
                    idx = idx % this.queue.length;
                }
                const ytId = (this.queue[idx]?.youtubeId || '').trim();
                if (!ytId || ytId === currentYt || seen.has(ytId) || !ytRe.test(ytId)) continue;
                seen.add(ytId);
                ids.push(ytId);
            }
            if (ids.length === 0) return;
            const key = `${expectedIndex}:${ids.join(',')}`;
            if (this._lastPrefetchKey === key) return;
            this._lastPrefetchKey = key;
            const headers = (window.StorageManager && typeof window.StorageManager.getLocalAuthHeaders === 'function')
                ? window.StorageManager.getLocalAuthHeaders({ 'Content-Type': 'application/json' })
                : { 'Content-Type': 'application/json' };
            fetch('/api/audio/prefetch', {
                method: 'POST',
                headers,
                body: JSON.stringify({ ids })
            }).catch(() => {});
        }, 1500);
    }

    getNextTrackIndex() {
        if (this.queue.length === 0) return 0;
        if (this.repeatMode === 'one') return this.currentIndex;
        let nextIndex = this.currentIndex + 1;
        if (nextIndex >= this.queue.length) {
            nextIndex = (this.repeatMode === 'all') ? 0 : this.currentIndex;
        }
        return nextIndex;
    }

    _ensureYouTubeInitialized() {
        if (this._ytInitStarted) return;
        this._ytInitStarted = true;
        this.initYouTubeAPI();
    }

    initYouTubeAPI() {
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        }

        const setupYT = () => {
            if (this._ytApiReady) return;
            this._ytApiReady = true;
            const getYtHost = () => {
                try {
                    const s = window.StorageManager?.getSettings?.();
                    if (s && s.ytStandardHost) return 'https://www.youtube.com';
                } catch (_) {}
                return 'https://www.youtube-nocookie.com';
            };
            this._ytHost = getYtHost();
            this._getPlayerVars = () => {
                const pVars = {
                    autoplay: 0,
                    controls: 1,
                    modestbranding: 1,
                    disablekb: 1,
                    fs: 0,
                    rel: 0,
                    playsinline: 1,
                    enablejsapi: 1,
                    iv_load_policy: 3
                };
                if (window.location.origin && window.location.origin.startsWith('http')) {
                    pVars.origin = window.location.origin;
                    pVars.widget_referrer = window.location.href;
                }
                return pVars;
            };

            const embedA = document.getElementById('youtube-player-deck-a');
            const embedLegacy = document.getElementById('youtube-player-embed');

            if (embedA) {
                this.deckA = new YT.Player('youtube-player-deck-a', {
                    height: '100%',
                    width: '100%',
                    host: this._ytHost,
                    playerVars: this._getPlayerVars(),
                    events: {
                        onReady: (event) => this.onDeckReady('A', event),
                        onStateChange: (event) => this.onDeckStateChange('A', event),
                        onError: (event) => this.onDeckError('A', event)
                    }
                });
            } else if (embedLegacy) {
                this.deckA = new YT.Player('youtube-player-embed', {
                    height: '100%',
                    width: '100%',
                    host: this._ytHost,
                    playerVars: this._getPlayerVars(),
                    events: {
                        onReady: (event) => this.onDeckReady('A', event),
                        onStateChange: (event) => this.onDeckStateChange('A', event),
                        onError: (event) => this.onDeckError('A', event)
                    }
                });
            }
        };

        window.onYouTubeIframeAPIReady = setupYT;
        if (window.YT && window.YT.Player) {
            setupYT();
        }
    }

    ensureDeckBInitialized() {
        if (this.deckB || this._deckBInitializing || !this._ytApiReady || !window.YT || !window.YT.Player) return;
        if (!(this.crossfade > 0)) return;
        const embedB = document.getElementById('youtube-player-deck-b');
        if (!embedB) return;
        this._deckBInitializing = true;
        try {
            this.deckB = new YT.Player('youtube-player-deck-b', {
                height: '100%',
                width: '100%',
                host: this._ytHost || 'https://www.youtube-nocookie.com',
                playerVars: this._getPlayerVars ? this._getPlayerVars() : { autoplay: 0, controls: 1, enablejsapi: 1, playsinline: 1 },
                events: {
                    onReady: (event) => this.onDeckReady('B', event),
                    onStateChange: (event) => this.onDeckStateChange('B', event),
                    onError: (event) => this.onDeckError('B', event)
                }
            });
        } catch (e) {
            this._deckBInitializing = false;
            console.warn('[DualDeck] Lazy deckB init failed:', e);
        }
    }

    // --- 제로 광고 스마트 쉴드 (Zero-Ad Smart Shield) ---
    initAdShield() {
        window.addEventListener('message', (event) => {
            if (this.isCrossfading || this.isUsingAudioElement) return; // 크로스페이드 또는 오디오 모드 중에는 무시
            if (!event.data) return;
            if (typeof event.data === 'string' && !event.data.includes('infoDelivery') && !event.data.includes('adState') && !event.data.includes('videoData')) {
                return; // 관련 없는 제3자 메시지 및 postMessage 즉시 무시 (CPU 부하 90% 절감)
            }

            if (!this._deckElA) this._deckElA = document.getElementById('youtube-player-deck-a');
            if (!this._deckElB) this._deckElB = document.getElementById('youtube-player-deck-b');
            const standbyEl = this.activeDeckId === 'A' ? this._deckElB : this._deckElA;
            const standbyWin = standbyEl ? (standbyEl.contentWindow || standbyEl.querySelector('iframe')?.contentWindow) : null;
            // 대기 덱(Standby Deck) 창에서 온 메시지만 정확히 차단 (활성 덱 서브프레임 메시지는 차단하지 않음)
            if (standbyWin && event.source === standbyWin) {
                return;
            }

            const player = this.activeDeck;
            if (!player) return;
            try {
                let data = event.data;
                if (typeof data === 'string') {
                    try { data = JSON.parse(data); } catch (e) { return; }
                }
                if (!data || (data.event !== 'infoDelivery' && !data.info)) return;

                const info = data.info || {};
                const isAdState = info.adState === 1 || info.adState === 2;
                const isAdFlag = info.isAd === true;
                const isAdVideoData = info.videoData && (
                    info.videoData.isAd === true ||
                    (info.videoData.video_id && this.currentSong && info.videoData.video_id !== this.currentSong.youtubeId)
                );

                if (isAdState || isAdFlag || isAdVideoData) {
                    this.handleAdDetected(info.duration || 0);
                } else if (info.adState === 0 || (info.videoData && this.currentSong && info.videoData.video_id === this.currentSong.youtubeId)) {
                    if (this.isAdShieldActive) {
                        this.handleAdFinished();
                    }
                }
            } catch (e) {}
        });
    }

    handleAdDetected(adDuration = 0) {
        if (this.isCrossfading) return; // 크로스페이드 전환 중에는 간섭 방지
        const player = this.activeDeck;
        if (!player) return;

        this.isAdShieldActive = true;

        // 1. 광고 음성 즉시 & 상시 100% 음소거 강제 (볼륨 리셋 방지)
        if (typeof player.mute === 'function') {
            try { player.mute(); } catch (e) {}
        }
        if (typeof player.setVolume === 'function') {
            try { player.setVolume(0); } catch (e) {}
        }

        // 2. 광고 재생 속도 2배속 가속 유지
        if (typeof player.setPlaybackRate === 'function') {
            try { player.setPlaybackRate(2); } catch (e) {}
        }

        // 3. 자동 재로드 루프 제거 (재로드 시 프리롤 광고가 반복 재할당되는 현상 방지)
        //    youtube-nocookie 기본 호스트 + controls:1 로 유튜브 건너뛰기(Skip Ad) 직접 클릭 허용
        const now = Date.now();
        if (!this._lastAdSeekTime || (now - this._lastAdSeekTime > 1200)) {
            this._lastAdSeekTime = now;
            if (typeof player.seekTo === 'function') {
                try {
                    const targetTime = adDuration > 0 ? adDuration + 1 : 99999;
                    player.seekTo(targetTime, true);
                } catch (e) {}
            }
        }

        window.dispatchEvent(new CustomEvent('stellplay:adShieldState', { detail: { isAd: true, adDuration } }));
    }

    startAdShieldPolling() {
        if (this._adShieldPollTimer) {
            clearInterval(this._adShieldPollTimer);
            this._adShieldPollTimer = null;
        }
        const song = this.currentSong;
        let attempts = 0;
        this._adShieldPollTimer = setInterval(() => {
            attempts++;
            const player = this.activeDeck;
            if (!player || !song) {
                clearInterval(this._adShieldPollTimer);
                this._adShieldPollTimer = null;
                return;
            }

            try {
                const vData = (typeof player.getVideoData === 'function') ? player.getVideoData() : null;
                const pState = (typeof player.getPlayerState === 'function') ? player.getPlayerState() : null;
                const curTime = (typeof player.getCurrentTime === 'function') ? player.getCurrentTime() : 0;
                const dur = (typeof player.getDuration === 'function') ? player.getDuration() : 0;

                const isCurrentVideo = vData && vData.video_id === song.youtubeId;
                const isPlaying = pState === (window.YT?.PlayerState?.PLAYING ?? 1);
                const isAdVideo = vData && (vData.isAd === true || (vData.video_id && vData.video_id !== song.youtubeId));
                const isAdDuration = (dur > 0 && dur <= 40 && song.duration > 60);

                if (isAdVideo || isAdDuration) {
                    this.handleAdDetected(dur);
                    return;
                }

                if (isCurrentVideo && isPlaying && curTime >= 0 && !isAdDuration) {
                    clearInterval(this._adShieldPollTimer);
                    this._adShieldPollTimer = null;
                    this.handleAdFinished();
                    return;
                }

                // 광고가 재생 중일 때는 절대 강제 언뮤트하지 않음 (일반 곡 로딩 지연 시에만 안전 해제)
                if (attempts > 18 && !isAdVideo && !isAdDuration) {
                    clearInterval(this._adShieldPollTimer);
                    this._adShieldPollTimer = null;
                    this.handleAdFinished();
                }
            } catch (e) {}
        }, 400);
    }

    handleAdFinished() {
        if (this._adShieldPollTimer) {
            clearInterval(this._adShieldPollTimer);
            this._adShieldPollTimer = null;
        }
        if (!this.isAdShieldActive) return;
        this.isAdShieldActive = false;
        this._lastAdSeekTime = 0;

        const player = this.activeDeck;
        if (player) {
            try {
                // 1. 정상 1배속 복구
                if (typeof player.setPlaybackRate === 'function') {
                    player.setPlaybackRate(1);
                }
                // 2. 음소거 해제 및 원래 볼륨 복원
                if (!this.isMuted && typeof player.unMute === 'function') {
                    player.unMute();
                    if (typeof player.setVolume === 'function') {
                        player.setVolume(this.volume);
                    }
                }
                // 3. 본곡 재생 위치 복원 (시작 지점 보정)
                if (this.currentSong && this.currentSong.start && typeof player.getCurrentTime === 'function' && typeof player.seekTo === 'function') {
                    const cur = player.getCurrentTime();
                    if (cur < this.currentSong.start) {
                        player.seekTo(this.currentSong.start, true);
                    }
                }
            } catch (e) {}
        }

        window.dispatchEvent(new CustomEvent('stellplay:adShieldState', { detail: { isAd: false } }));
    }

    // [Zero-Ad Smart Shield] 수동 및 강제 광고 탈출
    skipAd() {
        const player = this.activeDeck;
        if (!player) return;

        try {
            if (typeof player.seekTo === 'function') {
                player.seekTo(99999, true);
            }
        } catch (e) {}

        // 0.4초 후에도 광고가 해제되지 않을 경우 본곡 위치로 즉시 재로드하여 강제 탈출
        setTimeout(() => {
            if (this.isAdShieldActive && this.currentSong && this.activeDeck) {
                const p = this.activeDeck;
                const startSec = (this.getInitialStartSeconds && typeof this.getInitialStartSeconds === 'function')
                    ? this.getInitialStartSeconds(this.currentSong)
                    : (this.currentSong.start || 0);
                if (typeof p.loadVideoById === 'function') {
                    try {
                        p.loadVideoById({
                            videoId: this.currentSong.youtubeId,
                            startSeconds: startSec
                        });
                        if (typeof p.playVideo === 'function') p.playVideo();
                    } catch (e) {}
                }
                this.handleAdFinished();
            }
        }, 400);
    }

    onDeckReady(deckId, event) {
        if (deckId === 'A') this.isDeckAReady = true;
        if (deckId === 'B') {
            this.isDeckBReady = true;
            this._deckBInitializing = false;
            console.info('[Crossfade] Deck B ready');
            if (this.activeDeckId !== 'B') {
                const deckBEl = document.getElementById('youtube-player-deck-b');
                if (deckBEl) {
                    deckBEl.classList.remove('yt-deck-active');
                    deckBEl.style.opacity = '0';
                    deckBEl.style.pointerEvents = 'none';
                }
            }
        }

        if (event && event.target && typeof event.target.setVolume === 'function') {
            event.target.setVolume(deckId === this.activeDeckId ? this.volume : 0);
        }

        if (event && event.target && typeof event.target.getIframe === 'function') {
            try {
                const iframe = event.target.getIframe();
                if (iframe) {
                    const allowPolicy = [
                        'accelerometer *',
                        'autoplay *',
                        'clipboard-write *',
                        'encrypted-media *',
                        'gyroscope *',
                        'picture-in-picture *',
                        'web-share *',
                        'execution-while-not-rendered *',
                        'execution-while-out-of-viewport *',
                        'fullscreen *'
                    ].join('; ');
                    iframe.setAttribute('allow', allowPolicy);
                    iframe.setAttribute('allowfullscreen', 'true');
                    iframe.setAttribute('loading', 'eager');
                    iframe.setAttribute('importance', 'high');
                }
            } catch (e) {}
        }

        if (deckId === this.activeDeckId) {
            window.dispatchEvent(new CustomEvent('stellplay:ready'));

            if (this.crossfade > 0) {
                this.ensureDeckBInitialized();
            }

            if (this.pendingVideoPlay) {
                this.activeDeck.loadVideoById({
                    videoId: this.pendingVideoPlay.videoId,
                    startSeconds: this.pendingVideoPlay.startSeconds
                });
                if (this.pendingVideoPlay.autoPlay) {
                    try { this.activeDeck.playVideo(); } catch (e) {}
                }
                this.pendingVideoPlay = null;
            } else if (this.pendingCue) {
                try {
                    this.activeDeck.cueVideoById({
                        videoId: this.pendingCue.videoId,
                        startSeconds: this.pendingCue.startSeconds
                    });
                } catch (e) {
                    try { this.activeDeck.cueVideoById(this.pendingCue.videoId, this.pendingCue.startSeconds); } catch (e2) {}
                }
                this.pendingCue = null;
            }

            if (this.queue.length === 0 && window.getAllSongs) {
                const allSongs = window.getAllSongs();
                this.setQueue(allSongs, 0, false);
            }
        }
    }

    onDeckStateChange(deckId, event) {
        if (!event) return;
        const state = event.data;

        // 크로스페이드 중 대기 덱(Standby Deck) 이벤트 또는 네이티브 오디오 사용 중 YT 이벤트 무시
        if (deckId !== this.activeDeckId || this.isUsingAudioElement) {
            return;
        }

        if (state === YT.PlayerState.PLAYING) {
            this.isPlaying = true;
            if (this.crossfade > 0) {
                this.ensureDeckBInitialized();
            }
            this.startTimeUpdater();
            window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));

            // 실제 본곡 영상이 재생 시작되면 잔여 광고 쉴드를 닫고 정상 음량 복원
            try {
                const vData = (typeof this.activeDeck?.getVideoData === 'function') ? this.activeDeck.getVideoData() : null;
                const isAd = vData && (vData.isAd === true || (vData.video_id && this.currentSong && vData.video_id !== this.currentSong.youtubeId));
                if (!isAd && this.isAdShieldActive) {
                    this.handleAdFinished();
                }
            } catch (e) {
                if (this.isAdShieldActive) {
                    this.handleAdFinished();
                }
            }
        } else if (state === YT.PlayerState.PAUSED) {
            if (!this.isCrossfading && !this._isSwitchingEngine) {
                this.isPlaying = false;
                this.stopTimeUpdater();
                window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: false } }));
            }
        } else if (state === YT.PlayerState.ENDED) {
            if (!this.isCrossfading && !this._isSwitchingEngine) {
                this.handleTrackEnded();
            }
        } else if (state === YT.PlayerState.BUFFERING) {
            window.dispatchEvent(new CustomEvent('stellplay:buffering'));
        }
    }

    onDeckError(deckId, event) {
        if (this.isCrossfading && deckId !== this.activeDeckId) {
            console.warn(`[Crossfade] Standby deck ${deckId} error, aborting crossfade and restoring active deck`);
            this.cancelCrossfade();
            return;
        }
        if (deckId !== this.activeDeckId || this.isUsingAudioElement) return;
        console.warn(`[DualDeck] Deck ${deckId} Error code:`, event.data);
        setTimeout(() => {
            if (this.queue.length > 1 && !this.isCrossfading) {
                this.playNext(true);
            }
        }, 1500);
    }

    // --- 재생 엔진 전환 (앨범 아트 모드 <-> 유튜브 MV 영상 모드) ---
    toggleEngineMode() {
        const newMode = this.engineMode === 'audio' ? 'video' : 'audio';
        this.setEngineMode(newMode);
    }

    setEngineMode(mode) {
        this.cancelCrossfade();
        const activeEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-a' : 'youtube-player-deck-b');
        const standbyEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-b' : 'youtube-player-deck-a');

        if (this.engineMode === mode) {
            if (activeEl) {
                activeEl.classList.add('yt-deck-active');
                activeEl.style.opacity = (mode === 'video') ? '1' : '0';
                activeEl.style.pointerEvents = (mode === 'video') ? 'auto' : 'none';
            }
            return;
        }

        // 엔진 전환 전 현재 재생 시점·상태·활성 엔진을 먼저 캡처
        const wasUsingAudio = this.isUsingAudioElement;
        const wasPlaying = this.isPlaying;
        const prevCurrentTime = this.getCurrentTime();

        this.engineMode = mode;
        if (window.StorageManager) {
            window.StorageManager.saveSettings({ engineMode: this.engineMode });
        }

        if (activeEl) {
            activeEl.classList.add('yt-deck-active');
            activeEl.style.opacity = (this.engineMode === 'video') ? '1' : '0';
            activeEl.style.pointerEvents = (this.engineMode === 'video') ? 'auto' : 'none';
        }
        if (standbyEl) {
            standbyEl.classList.remove('yt-deck-active');
        }

        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
        const canUseNativeAudio = this.hasLocalApi || !!pcServer;

        if (!wasUsingAudio && (this.engineMode === 'video' || !canUseNativeAudio)) {
            // 이미 YouTube 덱이 활성인 상태에서 앨범 ↔ 영상 모드 전환 시 현재 곡/시점 그대로 유지 (재로딩·정지 방지)
            if (this.engineMode === 'video') {
                this._usingYoutubeFallback = false;
                this._fallbackTrackOnly = false;
                this._ensureYouTubeInitialized();
            }
            let curVid = null;
            let pState = -1;
            try {
                curVid = this.activeDeck?.getVideoData?.()?.video_id || null;
                pState = this.activeDeck?.getPlayerState?.() ?? -1;
            } catch (_) {}

            if (this.currentSong && (!this.isYtReady || !this.activeDeck || curVid !== this.currentSong.youtubeId || pState === -1 || pState === 5)) {
                this.switchToVideoEngine(this.currentSong, wasPlaying, prevCurrentTime);
            } else if (wasPlaying) {
                if (pState === 2 && this.activeDeck && typeof this.activeDeck.playVideo === 'function') {
                    try { this.activeDeck.playVideo(); } catch (_) {}
                }
                this.startTimeUpdater();
            }
        } else if (this.engineMode === 'audio' && canUseNativeAudio) {
            // 영상 모드 -> 앨범 모드 (네이티브 오디오 엔진으로 동일 시점 이어 재생)
            this._usingYoutubeFallback = false;
            this._fallbackTrackOnly = false;
            this._lastSwitchResumeTime = prevCurrentTime;
            const seq = ++this._engineSwitchSeq;
            this._isSwitchingEngine = true;

            if (this.activeDeck && this.isYtReady && typeof this.activeDeck.pauseVideo === 'function') {
                try { this.activeDeck.pauseVideo(); } catch (_) {}
            }

            if (this.currentSong) {
                const streamUrl = this.hasLocalApi
                    ? `/api/audio?id=${this.currentSong.youtubeId}`
                    : `${pcServer}/api/audio?id=${this.currentSong.youtubeId}`;
                const sameAudioLoaded = !!(
                    this.audioElement.src &&
                    this.audioElement.src.includes(`/api/audio?id=${this.currentSong.youtubeId}`)
                );

                if (!sameAudioLoaded) {
                    this.audioElement.src = streamUrl;
                }
                this.audioElement.muted = this.isMuted;
                this.audioElement.volume = this.isMuted ? 0 : this.volume / 100;

                this._scheduleAudioMetadataSeek(prevCurrentTime, () => this._engineSwitchSeq === seq);

                this.isPlaying = wasPlaying;
                if (wasPlaying) {
                    this.startTimeUpdater();
                    this.audioElement.play().then(() => {
                        if (this._engineSwitchSeq !== seq) return;
                        this._lastSwitchResumeTime = null;
                        this.isPlaying = true;
                        this.startTimeUpdater();
                        window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));
                    }).catch(e => {
                        if (e.name === 'AbortError' || this._engineSwitchSeq !== seq) return;
                        console.debug('[Engine Switch] Native audio play failed, staying on YouTube for this track:', e);
                        this._isSwitchingEngine = false;
                        this._fallbackTrackOnly = true;
                        if (!pcServer && window.StorageManager && typeof window.StorageManager.recheckLocalServerHealth === 'function') {
                            window.StorageManager.recheckLocalServerHealth().catch(() => {});
                        }
                        this._lastSwitchResumeTime = null;
                        this.switchToVideoEngine(this.currentSong, true, prevCurrentTime);
                    });
                } else {
                    this.audioElement.pause();
                }
                this.emitTimeUpdate(prevCurrentTime);
            }

            setTimeout(() => {
                if (this._engineSwitchSeq === seq) this._isSwitchingEngine = false;
            }, 350);
        } else if (this.engineMode === 'video' && wasUsingAudio) {
            // 앨범 모드 -> 영상 모드 (현재 곡·시점 그대로 유튜브 영상 이어 재생)
            this._usingYoutubeFallback = false;
            const seq = ++this._engineSwitchSeq;
            this._isSwitchingEngine = true;

            if (this.audioElement) {
                try { this.audioElement.pause(); } catch (_) {}
            }
            this.isPlaying = wasPlaying;
            if (this.currentSong) {
                this.switchToVideoEngine(this.currentSong, wasPlaying, prevCurrentTime);
            }

            setTimeout(() => {
                if (this._engineSwitchSeq === seq) this._isSwitchingEngine = false;
            }, 350);
        }

        window.dispatchEvent(new CustomEvent('stellplay:engineChanged', {
            detail: { engineMode: this.engineMode }
        }));
    }

    switchToVideoEngine(song, autoPlay = true, resumeSeconds = null) {
        this._ensureYouTubeInitialized();
        if (song) {
            const isSameSong = this.currentSong && this.currentSong.id === song.id;
            this.currentSong = song;
            if (!isSameSong && window.StorageManager && song.id) {
                window.StorageManager.addToHistory(song.id);
            }
        }
        // 오디오 모드 중 폴백 호출인 경우에도 getCurrentTime/seekTo가 YouTube 덱을 바라보도록 표시
        this._usingYoutubeFallback = (this.engineMode === 'audio');
        if (this.audioElement) {
            try { this.audioElement.pause(); } catch (_) {}
        }

        const startSec = (typeof resumeSeconds === 'number' && !isNaN(resumeSeconds) && resumeSeconds >= 0)
            ? resumeSeconds
            : this.getInitialStartSeconds(song);

        const activeDeck = this.activeDeck;
        const activeEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-a' : 'youtube-player-deck-b');
        const standbyEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-b' : 'youtube-player-deck-a');

        if (activeEl && standbyEl) {
            const isVideoMode = (this.engineMode === 'video');
            activeEl.classList.add('yt-deck-active');
            standbyEl.classList.remove('yt-deck-active');
            activeEl.style.opacity = isVideoMode ? '1' : '0';
            activeEl.style.pointerEvents = isVideoMode ? 'auto' : 'none';
            standbyEl.style.opacity = '0';
            standbyEl.style.pointerEvents = 'none';
        }

        if (this.isYtReady && activeDeck && typeof activeDeck.loadVideoById === 'function' && song) {
            try {
                if (this.isAdShieldActive) {
                    this.handleAdFinished();
                }

                let curVid = null;
                let pState = -1;
                try {
                    curVid = activeDeck.getVideoData?.()?.video_id || null;
                    pState = activeDeck.getPlayerState?.() ?? -1;
                } catch (_) {}

                if (curVid === song.youtubeId && pState !== -1 && pState !== 5 && typeof resumeSeconds === 'number') {
                    if (typeof activeDeck.seekTo === 'function') {
                        activeDeck.seekTo(startSec, true);
                    }
                } else {
                    activeDeck.loadVideoById({
                        videoId: song.youtubeId,
                        startSeconds: startSec
                    });
                }

                if (autoPlay) {
                    activeDeck.playVideo();
                    this.isPlaying = true;
                    this.startTimeUpdater();
                    window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));
                } else {
                    activeDeck.pauseVideo();
                    this.isPlaying = false;
                    this.stopTimeUpdater();
                    window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: false } }));
                }
                this.emitTimeUpdate(startSec);

                // 고빈도 광고 감시 (본곡 시작 확인 즉시 음소거 해제 및 원래 볼륨 복원)
                this.startAdShieldPolling();
            } catch (e) {
                console.error('[switchToVideoEngine] Failed to play video', e);
            }
        } else {
            this.pendingVideoPlay = {
                videoId: song ? song.youtubeId : null,
                startSeconds: startSec,
                autoPlay: autoPlay
            };
            this.isPlaying = !!autoPlay;
            if (autoPlay) {
                this.startTimeUpdater();
            }
            this.emitTimeUpdate(startSec);
        }

        window.dispatchEvent(new CustomEvent('stellplay:engineChanged', {
            detail: { engineMode: this.engineMode }
        }));
    }

    // --- 재생 대기열 설정 ---
    setQueue(songs, startIndex = 0, autoPlay = true) {
        if (!songs || songs.length === 0) return;
        this.originalQueue = [...songs];

        if (this.isShuffle) {
            const currentSelected = songs[startIndex];
            const remaining = songs.filter((_, idx) => idx !== startIndex);
            for (let i = remaining.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
            }
            this.queue = currentSelected ? [currentSelected, ...remaining] : remaining;
            this.currentIndex = 0;
        } else {
            this.queue = [...songs];
            this.currentIndex = Math.max(0, Math.min(startIndex, this.queue.length - 1));
        }

        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));

        if (autoPlay && this.queue[this.currentIndex]) {
            this.playSong(this.queue[this.currentIndex], this.currentIndex);
        } else if (this.queue[this.currentIndex]) {
            this.loadSongWithoutPlay(this.queue[this.currentIndex]);
        }
    }

    addToQueueNext(song) {
        if (!song) return;
        this.queue.splice(this.currentIndex + 1, 0, song);
        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    addToQueueEnd(song) {
        if (!song) return;
        this.queue.push(song);
        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    removeFromQueue(index) {
        if (index < 0 || index >= this.queue.length) return;

        if (index === this.currentIndex) {
            if (this.queue.length === 1) {
                this.cancelCrossfade();
                this._clearPendingMetadataSeek();
                this.queue = [];
                this.currentIndex = -1;
                this.currentSong = null;
                if (this.isUsingAudioElement) {
                    this.audioElement.pause();
                    this.audioElement.src = '';
                } else if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.stopVideo === 'function') {
                    this.ytPlayer.stopVideo();
                }
                this.isPlaying = false;
                this.stopTimeUpdater();
                window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: false } }));
                window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
                    detail: { queue: this.queue, currentIndex: this.currentIndex }
                }));
                return;
            }
            this.cancelCrossfade();
            this.queue.splice(index, 1);
            if (this.currentIndex >= this.queue.length) {
                this.currentIndex = 0;
            }
            this.playSong(this.queue[this.currentIndex], this.currentIndex);
        } else {
            if (index < this.currentIndex) {
                this.currentIndex -= 1;
            }
            this.queue.splice(index, 1);
        }

        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    moveQueueItem(fromIndex, toIndex) {
        if (fromIndex < 0 || fromIndex >= this.queue.length || toIndex < 0 || toIndex >= this.queue.length) return;
        if (fromIndex === toIndex) return;

        const currentSong = this.queue[this.currentIndex];
        const item = this.queue.splice(fromIndex, 1)[0];
        this.queue.splice(toIndex, 0, item);

        this.currentIndex = this.queue.findIndex(s => s.id === currentSong?.id);
        if (this.currentIndex === -1) this.currentIndex = 0;

        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    clearQueue() {
        if (this.currentSong) {
            this.queue = [this.currentSong];
            this.currentIndex = 0;
        } else {
            this.queue = [];
            this.currentIndex = -1;
        }
        window.dispatchEvent(new CustomEvent('stellplay:queueUpdated', {
            detail: { queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    playQueueIndex(index) {
        if (index < 0 || index >= this.queue.length) return;
        this.currentIndex = index;
        this.playSong(this.queue[this.currentIndex], this.currentIndex);
    }

    getInitialStartSeconds(song) {
        // 사용자 맞춤 사비 오버라이드 확인
        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
        const custom = customSabis[song?.id];
        const sabi = custom || song?.sabi;

        if (this.sabiMode && sabi?.start !== undefined) {
            return sabi.start;
        } else if (song?.type === 'stream' && song.streamStart) {
            return song.streamStart;
        }
        return 0;
    }

    loadSongWithoutPlay(song) {
        this._fallbackTrackOnly = false;
        this._usingYoutubeFallback = false;
        this.currentSong = song;
        this.applyCustomSabi(this.currentSong);
        this.parseLyrics(song.lyrics);

        if (this.isUsingAudioElement) {
            const nativeUrl = this._getNativeAudioUrl(song.youtubeId);
            if (nativeUrl) {
                this.audioElement.src = nativeUrl;
            }
            const startSec = this.getInitialStartSeconds(song);
            this._scheduleAudioMetadataSeek(startSec);
        } else {
            this._ensureYouTubeInitialized();
            const startSec = this.getInitialStartSeconds(song);
            if (this.isYtReady && this.ytPlayer && typeof this.ytPlayer.cueVideoById === 'function') {
                try {
                    this.ytPlayer.cueVideoById({
                        videoId: song.youtubeId,
                        startSeconds: startSec
                    });
                } catch (e) {
                    try { this.ytPlayer.cueVideoById(song.youtubeId, startSec); } catch (e2) {}
                }
            } else {
                this.pendingCue = {
                    videoId: song.youtubeId,
                    startSeconds: startSec
                };
            }
        }
        window.dispatchEvent(new CustomEvent('stellplay:trackChanged', {
            detail: { song: this.currentSong, index: this.currentIndex, isPlaying: false, engineMode: this.engineMode }
        }));
    }

    applyCustomSabi(song) {
        if (!song) return;
        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
        if (customSabis[song.id]) {
            song.sabi = { ...song.sabi, ...customSabis[song.id] };
        }
    }

    playSong(song, index = null, autoPlay = true) {
        if (!song) return;
        this.cancelCrossfade();
        this._fallbackTrackOnly = false;
        this._usingYoutubeFallback = false;
        if (index !== null) {
            this.currentIndex = index;
        } else {
            const foundIdx = this.queue.findIndex(s => s.id === song.id);
            if (foundIdx > -1) {
                this.currentIndex = foundIdx;
            } else {
                this.queue.splice(this.currentIndex + 1, 0, song);
                this.currentIndex += 1;
            }
        }

        this.currentSong = song;
        if (this.crossfade > 0) {
            this.ensureDeckBInitialized();
        }
        this.isAdShieldActive = false;
        this.isTransitioningSabi = false;
        this.applyCustomSabi(this.currentSong);
        this.parseLyrics(song.lyrics);

        if (window.StorageManager && song && song.id) {
            window.StorageManager.addToHistory(song.id);
        }

        const startSeconds = this.getInitialStartSeconds(song);

        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
        let nativeStreamUrl = null;
        if (this.hasLocalApi) {
            nativeStreamUrl = `/api/audio?id=${song.youtubeId}`;
        } else if (pcServer) {
            nativeStreamUrl = `${pcServer}/api/audio?id=${song.youtubeId}`;
        }

        // 1. Zero-Ad 네이티브 오디오 엔진 재생 (로컬 백엔드 또는 PC 서버 연동)
        if (this.engineMode === 'audio' && nativeStreamUrl) {
            this._usingYoutubeFallback = false;
            if (this._adShieldPollTimer) {
                clearInterval(this._adShieldPollTimer);
                this._adShieldPollTimer = null;
            }
            if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.pauseVideo === 'function') {
                try { this.ytPlayer.pauseVideo(); } catch (_) {}
            }

            this.audioElement.src = nativeStreamUrl;
            const targetVolume = this.isMuted ? 0 : this.volume / 100;
            if (this.crossfade > 0 && !this.sabiMode) {
                this.audioElement.volume = 0;
                this.fadeInAudio(targetVolume, Math.min(2000, this.crossfade * 1000));
            } else {
                this.audioElement.volume = targetVolume;
            }

            this._scheduleAudioMetadataSeek(startSeconds);

            if (autoPlay) {
                this.audioElement.play().then(() => {
                    if (!this.isUsingAudioElement) return;
                    this.isPlaying = true;
                    this.startTimeUpdater();
                    this._scheduleNextTracksPrefetch();
                    window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));
                }).catch(e => {
                    if (e.name === 'AbortError' || !this.isUsingAudioElement) return;
                    console.warn('[Zero-Ad Audio] Retrying or switching to video engine...', e);
                    const resumeAt = (this.audioElement.currentTime && !isNaN(this.audioElement.currentTime))
                        ? this.audioElement.currentTime
                        : startSeconds;
                    this.switchToVideoEngine(song, true, resumeAt);
                });
            }
            this.isPlaying = autoPlay;
            if (autoPlay) {
                this.startTimeUpdater();
            } else {
                this.stopTimeUpdater();
            }
            this.emitTimeUpdate(startSeconds);
        }
        // 2. YouTube IFrame MV 비디오 엔진 재생 (웹 정적 호스팅 및 MV 모드)
        else {
            this.switchToVideoEngine(song, autoPlay, startSeconds);
        }

        this.updateMediaSession(song);

        window.dispatchEvent(new CustomEvent('stellplay:trackChanged', {
            detail: { song: this.currentSong, index: this.currentIndex, isPlaying: autoPlay, sabiMode: this.sabiMode, engineMode: this.engineMode }
        }));
    }

    // --- 실시간 사비 핀/튜너 기능 ---
    pinCurrentAsSabi(duration = null) {
        if (!this.currentSong) return null;
        const dur = duration || this.sabiDuration || 35;
        const curTime = Math.max(0, Math.floor(this.getCurrentTime()));
        const newSabi = {
            start: curTime,
            end: Math.floor(curTime + dur),
            title: `내 지정 후렴구 (${curTime}s~${curTime + dur}s)`
        };
        this.currentSong.sabi = newSabi;
        if (window.StorageManager) {
            window.StorageManager.saveCustomSabi(this.currentSong.id, newSabi);
        }
        window.dispatchEvent(new CustomEvent('stellplay:sabiUpdated', {
            detail: { songId: this.currentSong.id, sabi: newSabi }
        }));
        return newSabi;
    }

    setSabiDuration(seconds) {
        this.sabiDuration = Math.max(15, Math.min(90, seconds));
        if (window.StorageManager) {
            window.StorageManager.saveSettings({ sabiDuration: this.sabiDuration });
        }
    }

    updateMediaSession(song) {
        if (!('mediaSession' in navigator) || !song) return;
        try {
            const ytId = song.youtubeId || '';
            const artwork = ytId ? [
                { src: `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' },
                { src: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' },
                { src: `https://img.youtube.com/vi/${ytId}/sddefault.jpg`, sizes: '640x480', type: 'image/jpeg' },
                { src: `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`, sizes: '1280x720', type: 'image/jpeg' }
            ] : [];
            navigator.mediaSession.metadata = new MediaMetadata({
                title: song.title || 'StellPlay',
                artist: song.artist || '스텔라이브',
                album: song.streamTitle || song.originalArtist || 'StellPlay',
                artwork
            });

            const safeSet = (action, handler) => {
                try { navigator.mediaSession.setActionHandler(action, handler); } catch (_) {}
            };
            safeSet('play', () => {
                if (!this.isPlaying) this.togglePlay();
            });
            safeSet('pause', () => {
                if (this.isPlaying) this.togglePlay();
            });
            safeSet('previoustrack', () => this.playPrev());
            safeSet('nexttrack', () => this.playNext());
            safeSet('seekto', (details) => {
                if (details && typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
                    this.seekTo(details.seekTime);
                }
            });
            safeSet('seekbackward', (details) => {
                const offset = (details && Number.isFinite(details.seekOffset)) ? details.seekOffset : 10;
                this.seekRelative(-offset);
            });
            safeSet('seekforward', (details) => {
                const offset = (details && Number.isFinite(details.seekOffset)) ? details.seekOffset : 10;
                this.seekRelative(offset);
            });
            this.updateMediaSessionPlaybackState(this.isPlaying);
        } catch (e) {
            console.debug('MediaSession error', e);
        }
    }

    updateMediaSessionPlaybackState(isPlaying) {
        if (!('mediaSession' in navigator)) return;
        try {
            if (!this.currentSong) {
                navigator.mediaSession.playbackState = 'none';
            } else {
                navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
            }
        } catch (_) {}
    }

    updateMediaSessionPositionState(currentTime, duration) {
        if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
        const now = Date.now();
        if (now - (this._lastMediaPosSyncAt || 0) < 950) return;
        const dur = Number(duration);
        const pos = Number(currentTime);
        if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(pos) || pos < 0) return;
        this._lastMediaPosSyncAt = now;
        try {
            navigator.mediaSession.setPositionState({
                duration: dur,
                playbackRate: 1,
                position: Math.min(dur, Math.max(0, pos))
            });
        } catch (_) {}
    }

    startRadio(memberId) {
        if (!window.getMemberRadioQueue) return;
        const radioQueue = window.getMemberRadioQueue(memberId);
        if (!radioQueue || radioQueue.length === 0) return;
        this.isRadio = true;
        this.radioMember = memberId;
        this.setQueue(radioQueue, 0, true);
        window.dispatchEvent(new CustomEvent('stellplay:radioStarted', {
            detail: { memberId, queue: radioQueue }
        }));
    }

    togglePlay() {
        if (this.isUsingAudioElement) {
            if (this.audioElement.paused) {
                if (!this.currentSong && this.queue.length > 0) {
                    this.playSong(this.queue[0], 0);
                } else {
                    this.audioElement.play().catch(e => console.warn(e));
                }
            } else {
                this.cancelCrossfade();
                this.audioElement.pause();
            }
        } else {
            if (!this.isYtReady || !this.activeDeck) {
                if (this.crossfade > 0) this.ensureDeckBInitialized();
                const songToPlay = this.currentSong || (this.queue.length > 0 ? this.queue[0] : null);
                if (songToPlay) {
                    this.pendingVideoPlay = {
                        videoId: songToPlay.youtubeId,
                        startSeconds: this.getInitialStartSeconds(songToPlay),
                        autoPlay: true
                    };
                }
                return;
            }
            if (this.isPlaying) {
                this.activeDeck.pauseVideo();
            } else {
                if (this.crossfade > 0) this.ensureDeckBInitialized();
                let state = -1;
                try { state = this.activeDeck.getPlayerState(); } catch (e) {}
                if (state === 2) {
                    if (typeof this.activeDeck.unMute === 'function' && !this.isMuted) {
                        try { this.activeDeck.unMute(); } catch (e) {}
                    }
                    this.activeDeck.playVideo();
                } else {
                    const songToPlay = this.currentSong || (this.queue.length > 0 ? this.queue[0] : null);
                    if (songToPlay) {
                        const idx = this.currentIndex >= 0 ? this.currentIndex : 0;
                        this.playSong(songToPlay, idx, true);
                    } else {
                        this.activeDeck.playVideo();
                    }
                }
            }
        }
    }

    playNext(isAuto = false) {
        if (this.queue.length === 0) return;
        if (!isAuto) {
            this.cancelCrossfade();
        }

        if (isAuto && this.repeatMode === 'one') {
            const startSec = this.getInitialStartSeconds(this.currentSong);
            this.seekTo(startSec);
            if (this.isUsingAudioElement) {
                this.audioElement.play().catch(e => console.debug(e));
            } else if (this.activeDeck) {
                this.activeDeck.playVideo();
            }
            return;
        }

        let nextIndex = this.currentIndex + 1;
        if (nextIndex >= this.queue.length) {
            if (this.repeatMode === 'off' && isAuto) {
                this.isPlaying = false;
                this.stopTimeUpdater();
                window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: false } }));
                return;
            }
            nextIndex = 0;
        }

        this.currentIndex = nextIndex;
        this.playSong(this.queue[this.currentIndex], this.currentIndex);
    }

    playPrev() {
        if (this.queue.length === 0) return;
        this.cancelCrossfade();

        const currentTime = this.getCurrentTime();
        const baseStart = this.getInitialStartSeconds(this.currentSong);

        if (currentTime - baseStart > 3) {
            this.seekTo(baseStart);
            return;
        }

        let prevIndex = this.currentIndex - 1;
        if (prevIndex < 0) {
            prevIndex = this.queue.length - 1;
        }
        this.currentIndex = prevIndex;
        this.playSong(this.queue[this.currentIndex], this.currentIndex);
    }

    seekTo(seconds) {
        this.cancelCrossfade();
        seconds = Math.max(0, seconds);
        if (this.isUsingAudioElement) {
            try {
                this.audioElement.currentTime = seconds;
            } catch (e) {
                console.error(e);
            }
        } else if (this.isYtReady && this.activeDeck && typeof this.activeDeck.seekTo === 'function') {
            try {
                this.activeDeck.seekTo(seconds, true);
            } catch (e) {
                console.error(e);
            }
        }
        this.emitTimeUpdate(seconds);
    }

    seekRelative(offsetSeconds) {
        const current = this.getCurrentTime();
        const duration = this.getDuration();
        const target = Math.max(0, Math.min(duration, current + offsetSeconds));
        this.seekTo(target);
    }

    setVolume(vol) {
        this.volume = Math.max(0, Math.min(100, vol));
        if (this.isUsingAudioElement) {
            if (this.isCrossfading && this._audioCrossfadeTimer) {
                this._applyActiveAudioCrossfadeVolumes();
            } else {
                this.audioElement.volume = this._getMasterAudioVolume();
            }
        }
        if (this.isYtReady && this.activeDeck && typeof this.activeDeck.setVolume === 'function') {
            this.activeDeck.setVolume(this.volume);
        }
        if (this.volume > 0 && this.isMuted) {
            this.toggleMute(false);
        }
        if (window.StorageManager) {
            window.StorageManager.saveSettings({ volume: this.volume });
        }
        window.dispatchEvent(new CustomEvent('stellplay:volumeChanged', {
            detail: { volume: this.volume, isMuted: this.isMuted }
        }));
    }

    toggleMute(forceState = null) {
        this.isMuted = forceState !== null ? forceState : !this.isMuted;
        if (this.isUsingAudioElement) {
            if (this.isCrossfading && this._audioCrossfadeTimer) {
                this._applyActiveAudioCrossfadeVolumes();
            } else {
                this.audioElement.muted = this.isMuted;
                this.audioElement.volume = this._getMasterAudioVolume();
            }
        }
        if (this.isYtReady && this.activeDeck) {
            if (this.isMuted) {
                if (typeof this.activeDeck.mute === 'function') this.activeDeck.mute();
            } else {
                if (typeof this.activeDeck.unMute === 'function') this.activeDeck.unMute();
            }
        }
        window.dispatchEvent(new CustomEvent('stellplay:volumeChanged', {
            detail: { volume: this.volume, isMuted: this.isMuted }
        }));
    }

    toggleRepeat() {
        const modes = ['all', 'one', 'off'];
        const currentIdx = modes.indexOf(this.repeatMode);
        this.repeatMode = modes[(currentIdx + 1) % modes.length];

        if (window.StorageManager) {
            window.StorageManager.saveSettings({ repeatMode: this.repeatMode });
        }
        window.dispatchEvent(new CustomEvent('stellplay:repeatChanged', {
            detail: { repeatMode: this.repeatMode }
        }));
    }

    toggleShuffle() {
        this.isShuffle = !this.isShuffle;

        if (this.isShuffle) {
            const currentSong = this.queue[this.currentIndex];
            const remaining = this.originalQueue.filter(s => s.id !== currentSong?.id);
            for (let i = remaining.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
            }
            this.queue = currentSong ? [currentSong, ...remaining] : remaining;
            this.currentIndex = 0;
        } else {
            const currentSong = this.queue[this.currentIndex];
            this.queue = [...this.originalQueue];
            this.currentIndex = this.queue.findIndex(s => s.id === currentSong?.id);
            if (this.currentIndex === -1) this.currentIndex = 0;
        }

        if (window.StorageManager) {
            window.StorageManager.saveSettings({ isShuffle: this.isShuffle });
        }
        window.dispatchEvent(new CustomEvent('stellplay:shuffleChanged', {
            detail: { isShuffle: this.isShuffle, queue: this.queue, currentIndex: this.currentIndex }
        }));
    }

    toggleSabiMode() {
        this.sabiMode = !this.sabiMode;

        if (this.sabiMode && this.currentSong) {
            const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
            const sabi = customSabis[this.currentSong.id] || this.currentSong.sabi;
            const sabiStart = sabi?.start !== undefined ? sabi.start : 0;
            const sabiEnd = sabi?.end || (sabiStart + (this.sabiDuration || 35));
            const curTime = this.getCurrentTime();

            // 현재 재생 시간이 사비 구간 밖인 경우에만 사비 시작 지점으로 이동
            if (curTime < sabiStart || curTime >= sabiEnd) {
                this.isTransitioningSabi = true;
                this.seekTo(sabiStart);
                setTimeout(() => {
                    this.isTransitioningSabi = false;
                }, 1200);
            }
        }

        if (window.StorageManager) {
            window.StorageManager.saveSettings({ sabiMode: this.sabiMode });
        }
        window.dispatchEvent(new CustomEvent('stellplay:sabiModeChanged', {
            detail: { sabiMode: this.sabiMode }
        }));
    }

    emitTimeUpdate(overrideCurrentTime = null) {
        const currentTime = (typeof overrideCurrentTime === 'number' && !isNaN(overrideCurrentTime))
            ? overrideCurrentTime
            : this.getCurrentTime();
        const playerDuration = this.getDuration();
        const duration = (playerDuration && playerDuration > 0) ? playerDuration : (this.currentSong?.duration || 0);
        const activeLyricIndex = this.findActiveLyricIndex(currentTime);

        let progress = 0;
        let displayCurrentTime = currentTime;
        if (this.currentSong?.type === 'stream' && this.currentSong.streamStart && this.currentSong.streamEnd) {
            const trackLen = this.currentSong.streamEnd - this.currentSong.streamStart;
            displayCurrentTime = Math.max(0, currentTime - this.currentSong.streamStart);
            progress = trackLen > 0 ? (displayCurrentTime / trackLen) * 100 : 0;
        } else {
            progress = duration > 0 ? (currentTime / duration) * 100 : 0;
        }

        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
        const activeSabi = customSabis[this.currentSong?.id] || this.currentSong?.sabi;

        this.updateMediaSessionPositionState(displayCurrentTime, duration);

        window.dispatchEvent(new CustomEvent('stellplay:timeUpdate', {
            detail: {
                currentTime: displayCurrentTime,
                duration: duration,
                progress: Math.min(100, Math.max(0, progress)),
                activeLyricIndex: activeLyricIndex,
                sabiRemaining: this.sabiMode && activeSabi
                    ? Math.max(0, Math.ceil(activeSabi.end - currentTime))
                    : null
            }
        }));
    }

    // --- 타이머 & 사비/우타와꾸 자동 전환 감시 ---
    startTimeUpdater() {
        this.stopTimeUpdater();
        this.updateInterval = setInterval(() => {
            if (!this.isPlaying) return;

            // [Zero-Ad Smart Shield] 실시간 광고 상태 체크 (postMessage 누락 대비 폴백)
            const activePlayer = this.activeDeck;
            if (!this.isUsingAudioElement && activePlayer && this.currentSong) {
                try {
                    const vData = typeof activePlayer.getVideoData === 'function' ? activePlayer.getVideoData() : null;
                    const curDur = typeof activePlayer.getDuration === 'function' ? activePlayer.getDuration() : 0;
                    const isAdByData = vData && (
                        vData.isAd === true ||
                        (vData.video_id && this.currentSong.youtubeId && vData.video_id !== this.currentSong.youtubeId)
                    );
                    const isAdByDur = (curDur > 0 && curDur <= 45 && this.currentSong.duration > 60);

                    if (isAdByData || isAdByDur) {
                        this.handleAdDetected(curDur);
                        return; // 광고 처리 중에는 일반 타이머 로직 일시 중단
                    } else if (this.isAdShieldActive && vData && vData.video_id === this.currentSong.youtubeId) {
                        this.handleAdFinished();
                    }
                } catch (e) {}
            }

            const currentTime = this.getCurrentTime();
            const duration = this.getDuration();

            // 0. 크로스페이드 감시 (Zero-Ad 듀얼 <audio> & YouTube 듀얼 덱 · 사비 ON/OFF 양쪽 지원 · 버퍼 프리롤 1.5초 확보)
            if (this.crossfade > 0 && (!this.currentSong?.type || this.currentSong.type !== 'stream') && !this.isCrossfading && !this.isTransitioningSabi) {
                const canAdvance = this.queue.length > 1 && !(this.repeatMode === 'off' && this.currentIndex >= this.queue.length - 1);
                if (canAdvance) {
                    let targetEnd = duration;
                    let effectiveDuration = duration;
                    if (this.sabiMode) {
                        const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
                        const sabi = customSabis[this.currentSong?.id] || this.currentSong?.sabi;
                        if (sabi) {
                            const sStart = sabi.start !== undefined ? sabi.start : 0;
                            const sEnd = sabi.end || (sStart + (this.sabiDuration || 35));
                            targetEnd = sEnd;
                            effectiveDuration = Math.max(0, sEnd - sStart);
                        }
                    }
                    const trackKey = `${this.currentIndex}:${this.currentSong?.id || ''}`;
                    if (effectiveDuration > 10 && this._crossfadeTriggeredForKey !== trackKey) {
                        const effectiveFade = Math.min(this.crossfade, Math.max(1, Math.floor(effectiveDuration / 2)));
                        const preloadLeadSec = 1.5;
                        const triggerWindow = effectiveFade + preloadLeadSec;
                        const timeLeft = targetEnd - currentTime;
                        if (timeLeft > 0 && timeLeft <= triggerWindow) {
                            if (this.isUsingAudioElement) {
                                this.triggerAudioCrossfade(effectiveFade, targetEnd);
                                return;
                            }
                            if (!this.deckA || !this.deckB || !this.isDeckAReady || !this.isDeckBReady) {
                                if (this._crossfadeSkipLogKey !== trackKey) {
                                    this._crossfadeSkipLogKey = trackKey;
                                    console.info('[Crossfade] Skipped: deck not ready', {
                                        isDeckAReady: this.isDeckAReady,
                                        isDeckBReady: this.isDeckBReady,
                                        remaining: Number(timeLeft.toFixed(2))
                                    });
                                }
                                this.ensureDeckBInitialized();
                            } else {
                                this.triggerCrossfade(effectiveFade, targetEnd);
                                return;
                            }
                        }
                    }
                }
            }

            // 1. 사비 메들리 모드 감시 (전환 중일 때는 스킵 방지)
            if (this.sabiMode && this.currentSong?.sabi && !this.isTransitioningSabi) {
                const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
                const sabi = customSabis[this.currentSong.id] || this.currentSong.sabi;
                const sabiEnd = sabi.end || (sabi.start + (this.sabiDuration || 35));
                if (currentTime >= sabiEnd) {
                    this.playNext(true);
                    return;
                }
            }
            // 2. 노래방송(우타와꾸) 세트리스트 감시
            else if (this.currentSong?.type === 'stream' && this.currentSong.streamEnd) {
                if (currentTime >= this.currentSong.streamEnd) {
                    this.playNext(true);
                    return;
                }
            }

            this.emitTimeUpdate(currentTime);
        }, 250);
    }

    setCrossfade(seconds) {
        this.crossfade = this.normalizeCrossfadeSec(seconds);
        if (this.crossfade > 0) {
            this.ensureDeckBInitialized();
        }
        if (window.StorageManager) {
            window.StorageManager.saveSettings({ crossfade: this.crossfade });
        }
        window.dispatchEvent(new CustomEvent('stellplay:settingsUpdated', { detail: { crossfade: this.crossfade } }));
    }

    fadeInAudio(targetVol, durationMs = 1500) {
        if (this._fadeInTimer) {
            clearInterval(this._fadeInTimer);
            this._fadeInTimer = null;
        }
        if (targetVol <= 0) return;
        const steps = 15;
        const stepTime = Math.max(30, Math.floor(durationMs / steps));
        let step = 0;
        this._fadeInTimer = setInterval(() => {
            step++;
            if (step >= steps) {
                clearInterval(this._fadeInTimer);
                this._fadeInTimer = null;
                if (this.isUsingAudioElement) this.audioElement.volume = targetVol;
            } else {
                if (this.isUsingAudioElement) this.audioElement.volume = targetVol * (step / steps);
            }
        }, stepTime);
    }

    // --- Zero-Ad 듀얼 <audio> Equal-Power 크로스페이드 (3~15초 + 사비 모드) ---
    triggerAudioCrossfade(overrideFadeSec = null, targetEndSec = null) {
        if (!this.isUsingAudioElement || this.isCrossfading || this.queue.length <= 1) return;

        const nextIndex = this.getNextTrackIndex();
        if (nextIndex === this.currentIndex && this.repeatMode !== 'one') return;
        const nextSong = this.queue[nextIndex];
        const nativeUrl = this._getNativeAudioUrl(nextSong?.youtubeId);
        if (!nextSong || !nativeUrl) return;

        this._crossfadeTriggeredForKey = `${this.currentIndex}:${this.currentSong?.id || ''}`;
        this.isCrossfading = true;
        if (this.sabiMode) this.isTransitioningSabi = true;
        this._audioCrossfadeProgress = 0;

        let effectiveDuration = this.getDuration() || 30;
        let resolvedTargetEnd = (typeof targetEndSec === 'number' && targetEndSec > 0) ? targetEndSec : effectiveDuration;
        if (this.sabiMode && this.currentSong) {
            const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
            const sabi = customSabis[this.currentSong.id] || this.currentSong.sabi;
            if (sabi) {
                const sStart = sabi.start !== undefined ? sabi.start : 0;
                const sEnd = sabi.end || (sStart + (this.sabiDuration || 35));
                effectiveDuration = Math.max(2, sEnd - sStart);
                resolvedTargetEnd = sEnd;
            }
        }
        const baseFade = overrideFadeSec || this.crossfade || 5;
        const fadeSec = Math.min(
            Math.max(1, Math.min(15, baseFade)),
            Math.max(1, Math.floor(effectiveDuration / 2))
        );
        const remainingAtStart = Math.max(0, resolvedTargetEnd - this.getCurrentTime());
        const nextStart = this.getInitialStartSeconds(nextSong);

        const activeAudio = this.audioElement;
        const standbyAudio = this.standbyAudioElement;
        const nextDeckId = this.activeAudioDeckId === 'A' ? 'B' : 'A';

        let failed = false;
        let seekApplied = false;
        const onStandbyMeta = () => {
            if (seekApplied || nextStart <= 0) return;
            seekApplied = true;
            try { standbyAudio.currentTime = nextStart; } catch (_) {}
        };
        const onStandbyError = () => {
            failed = true;
        };
        standbyAudio.addEventListener('loadedmetadata', onStandbyMeta, { once: true });
        standbyAudio.addEventListener('error', onStandbyError, { once: true });
        this._standbyAudioCleanup = () => {
            standbyAudio.removeEventListener('loadedmetadata', onStandbyMeta);
            standbyAudio.removeEventListener('error', onStandbyError);
        };

        try {
            standbyAudio.pause();
            standbyAudio.muted = this.isMuted;
            standbyAudio.volume = 0;
            standbyAudio.src = nativeUrl;
            standbyAudio.load();
        } catch (e) {
            this.cancelCrossfade();
            if (resolvedTargetEnd - this.getCurrentTime() <= 1.5) this.playNext(true);
            return;
        }

        const waitStartedAt = Date.now();
        const maxWaitMs = Math.min(4500, Math.max(1800, Math.round(remainingAtStart * 600)));

        const abortAndMaybeAdvance = (reason) => {
            const rem = Math.max(0, resolvedTargetEnd - this.getCurrentTime());
            console.info(`[Audio Crossfade] Aborted (${reason}), remaining=${rem.toFixed(2)}s`);
            this.cancelCrossfade();
            if (rem <= 1.5) {
                this.playNext(true);
            }
        };

        const beginFadeRamp = () => {
            if (!this.isCrossfading) return;
            if (nextStart > 0 && !seekApplied) {
                seekApplied = true;
                try { standbyAudio.currentTime = nextStart; } catch (_) {}
            }
            const remainingMs = Math.max(800, Math.round((resolvedTargetEnd - this.getCurrentTime()) * 1000));
            const actualFadeMs = Math.min(fadeSec * 1000, remainingMs);
            const fadeStartedAt = Date.now();
            this._audioCrossfadeProgress = 0;

            if (this._audioCrossfadeTimer) {
                clearInterval(this._audioCrossfadeTimer);
                this._audioCrossfadeTimer = null;
            }
            this._audioCrossfadeTimer = setInterval(() => {
                if (!this.isCrossfading) {
                    clearInterval(this._audioCrossfadeTimer);
                    this._audioCrossfadeTimer = null;
                    return;
                }
                const elapsed = Date.now() - fadeStartedAt;
                const t = Math.min(1, elapsed / actualFadeMs);
                this._audioCrossfadeProgress = t;
                this._applyActiveAudioCrossfadeVolumes();

                if (t >= 1) {
                    clearInterval(this._audioCrossfadeTimer);
                    this._audioCrossfadeTimer = null;
                    if (this._standbyAudioCleanup) {
                        try { this._standbyAudioCleanup(); } catch (_) {}
                        this._standbyAudioCleanup = null;
                    }

                    // 활성 덱 먼저 스왑 후 이전 덱 정리
                    const prevAudio = activeAudio;
                    this._isSwappingAudioDeck = true;
                    this.activeAudioDeckId = nextDeckId;
                    try {
                        standbyAudio.muted = this.isMuted;
                        standbyAudio.volume = this._getMasterAudioVolume();
                    } catch (_) {}
                    this._resetStandbyAudio(prevAudio);

                    this.currentIndex = nextIndex;
                    this.currentSong = nextSong;
                    this.applyCustomSabi(this.currentSong);
                    this.parseLyrics(nextSong.lyrics);
                    if (window.StorageManager && nextSong.id) {
                        window.StorageManager.addToHistory(nextSong.id);
                    }
                    this.updateMediaSession(nextSong);

                    this.isCrossfading = false;
                    this.isTransitioningSabi = false;
                    this._isSwappingAudioDeck = false;
                    this._audioCrossfadeProgress = 0;
                    this._crossfadeTriggeredForKey = null;
                    this._crossfadeSkipLogKey = null;
                    this.isPlaying = true;
                    this.startTimeUpdater();

                    window.dispatchEvent(new CustomEvent('stellplay:trackChanged', {
                        detail: {
                            song: this.currentSong,
                            index: this.currentIndex,
                            isPlaying: true,
                            sabiMode: this.sabiMode,
                            engineMode: this.engineMode
                        }
                    }));
                    window.dispatchEvent(new CustomEvent('stellplay:playStateChanged', { detail: { isPlaying: true } }));
                    this.emitTimeUpdate(this.getCurrentTime());
                    this._scheduleNextTracksPrefetch();
                }
            }, 50);
        };

        let playRequested = false;
        if (this._audioCrossfadeWaitTimer) {
            clearInterval(this._audioCrossfadeWaitTimer);
            this._audioCrossfadeWaitTimer = null;
        }
        this._audioCrossfadeWaitTimer = setInterval(() => {
            if (!this.isCrossfading) {
                clearInterval(this._audioCrossfadeWaitTimer);
                this._audioCrossfadeWaitTimer = null;
                return;
            }
            if (failed) {
                clearInterval(this._audioCrossfadeWaitTimer);
                this._audioCrossfadeWaitTimer = null;
                abortAndMaybeAdvance('standby error');
                return;
            }
            if (!playRequested && standbyAudio.readyState >= 2) {
                playRequested = true;
                clearInterval(this._audioCrossfadeWaitTimer);
                this._audioCrossfadeWaitTimer = null;
                if (nextStart > 0 && !seekApplied) {
                    seekApplied = true;
                    try { standbyAudio.currentTime = nextStart; } catch (_) {}
                }
                standbyAudio.play().then(() => {
                    if (!this.isCrossfading) return;
                    beginFadeRamp();
                }).catch(() => {
                    abortAndMaybeAdvance('standby play rejected');
                });
                return;
            }
            if (Date.now() - waitStartedAt >= maxWaitMs) {
                clearInterval(this._audioCrossfadeWaitTimer);
                this._audioCrossfadeWaitTimer = null;
                abortAndMaybeAdvance('standby ready timeout');
            }
        }, 60);
    }

    // --- 진짜 듀얼 덱(Deck A & Deck B) 동시 크로스페이드 (자동재생 정책 안전 언락 + PLAYING 대기) ---
    triggerCrossfade(overrideFadeSec = null, targetEndSec = null) {
        if (this.isUsingAudioElement) return;
        if (this.isCrossfading || this.queue.length <= 1) return;
        if (!this.deckA || !this.deckB || !this.isDeckAReady || !this.isDeckBReady) {
            console.info('[Crossfade] Skipped: deck not ready', {
                isDeckAReady: this.isDeckAReady,
                isDeckBReady: this.isDeckBReady
            });
            if (this.crossfade > 0) this.ensureDeckBInitialized();
            return;
        }

        const nextIndex = this.getNextTrackIndex();
        if (nextIndex === this.currentIndex && this.repeatMode !== 'one') {
            console.info('[Crossfade] Skipped: no next track');
            return;
        }
        const nextSong = this.queue[nextIndex];
        if (!nextSong) return;

        this._crossfadeTriggeredForKey = `${this.currentIndex}:${this.currentSong?.id || ''}`;
        this.isCrossfading = true;
        if (this.sabiMode) this.isTransitioningSabi = true;

        let effectiveDuration = this.getDuration() || 30;
        let resolvedTargetEnd = (typeof targetEndSec === 'number' && targetEndSec > 0) ? targetEndSec : effectiveDuration;
        if (this.sabiMode && this.currentSong) {
            const customSabis = window.StorageManager ? window.StorageManager.getCustomSabis() : {};
            const sabi = customSabis[this.currentSong.id] || this.currentSong.sabi;
            if (sabi) {
                const sStart = sabi.start !== undefined ? sabi.start : 0;
                const sEnd = sabi.end || (sStart + (this.sabiDuration || 35));
                effectiveDuration = Math.max(2, sEnd - sStart);
                resolvedTargetEnd = sEnd;
            }
        }
        const baseFade = overrideFadeSec || this.crossfade || 5;
        const fadeSec = Math.min(
            Math.max(1, Math.min(15, baseFade)),
            Math.max(1, Math.floor(effectiveDuration / 2))
        );
        const targetVol = this.isMuted ? 0 : this.volume;
        const remainingAtStart = Math.max(0, resolvedTargetEnd - this.getCurrentTime());

        const activeDeck = this.activeDeck;
        const standbyDeck = this.standbyDeck;
        const activeEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-a' : 'youtube-player-deck-b');
        const standbyEl = document.getElementById(this.activeDeckId === 'A' ? 'youtube-player-deck-b' : 'youtube-player-deck-a');

        const nextStart = this.getInitialStartSeconds(nextSong);
        console.info('[Crossfade] Starting:', this.currentSong?.title, '->', nextSong.title, {
            fadeSec,
            remaining: Number(remainingAtStart.toFixed(2)),
            sabiMode: this.sabiMode,
            engineMode: this.engineMode
        });

        // 크롬 자동재생 정책 회피: 대기 덱은 mute + volume 0 상태로 먼저 PLAYING 진입 후 언뮤트 램프
        try {
            if (typeof standbyDeck.mute === 'function') {
                try { standbyDeck.mute(); } catch (e) {}
            }
            if (typeof standbyDeck.setVolume === 'function') {
                standbyDeck.setVolume(0);
            }
            standbyDeck.loadVideoById({
                videoId: nextSong.youtubeId,
                startSeconds: nextStart
            });
            standbyDeck.playVideo();
        } catch (e) {
            console.warn('[Crossfade] Standby deck start failed, aborting', e);
            this.cancelCrossfade();
            return;
        }

        const startRamp = (waitedMs) => {
            if (!this.isCrossfading) return;
            console.info(`[Crossfade] Standby PLAYING after ${waitedMs}ms, ramping volume`);

            try {
                if (typeof standbyDeck.setVolume === 'function') standbyDeck.setVolume(0);
                if (!this.isMuted && typeof standbyDeck.unMute === 'function') {
                    standbyDeck.unMute();
                }
            } catch (e) {}

            const liveRemaining = Math.max(0, resolvedTargetEnd - this.getCurrentTime());
            const rampSec = Math.max(1.2, Math.min(fadeSec, Math.max(1.2, liveRemaining)));
            const startTime = Date.now();
            const durationMs = rampSec * 1000;

            if (this._crossfadeTimer) {
                clearInterval(this._crossfadeTimer);
                this._crossfadeTimer = null;
            }
            this._crossfadeTimer = setInterval(() => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(1, elapsed / durationMs);
                const liveVideoMode = (this.engineMode === 'video');

                const activeVol = Math.round(targetVol * (1 - progress));
                const standbyVol = Math.round(targetVol * progress);

                try {
                    activeDeck.setVolume(activeVol);
                    standbyDeck.setVolume(standbyVol);
                } catch (e) {}

                if (liveVideoMode && activeEl && standbyEl) {
                    activeEl.style.opacity = String(1 - progress);
                    standbyEl.style.opacity = String(progress);
                }

                if (progress >= 1) {
                    clearInterval(this._crossfadeTimer);
                    this._crossfadeTimer = null;

                    // 활성 덱 전환을 먼저 수행해 이전 덱의 비동기 PAUSED 이벤트 레이스를 차단
                    this.activeDeckId = this.activeDeckId === 'A' ? 'B' : 'A';
                    this.currentIndex = nextIndex;
                    this.currentSong = nextSong;
                    const finalVideoMode = (this.engineMode === 'video');

                    try {
                        activeDeck.setVolume(0);
                        activeDeck.pauseVideo();
                        if (typeof standbyDeck.unMute === 'function' && !this.isMuted) {
                            try { standbyDeck.unMute(); } catch (e) {}
                        }
                        standbyDeck.setVolume(targetVol);
                        if (typeof standbyDeck.playVideo === 'function') {
                            try { standbyDeck.playVideo(); } catch (e) {}
                        }
                    } catch (e) {}

                    if (activeEl && standbyEl) {
                        activeEl.classList.remove('yt-deck-active');
                        standbyEl.classList.add('yt-deck-active');
                        activeEl.style.opacity = '0';
                        activeEl.style.pointerEvents = 'none';
                        standbyEl.style.opacity = finalVideoMode ? '1' : '0';
                        standbyEl.style.pointerEvents = finalVideoMode ? 'auto' : 'none';
                    }

                    this.applyCustomSabi(this.currentSong);
                    this.parseLyrics(this.currentSong.lyrics);
                    this.updateMediaSession(this.currentSong);

                    if (window.StorageManager && this.currentSong.id) {
                        window.StorageManager.addToHistory(this.currentSong.id);
                    }

                    window.dispatchEvent(new CustomEvent('stellplay:trackChanged', {
                        detail: {
                            song: this.currentSong,
                            index: this.currentIndex,
                            isPlaying: true,
                            sabiMode: this.sabiMode,
                            engineMode: this.engineMode
                        }
                    }));

                    this._crossfadeTriggeredForKey = null;
                    this._crossfadeSkipLogKey = null;
                    this.isCrossfading = false;
                    if (this.sabiMode) {
                        setTimeout(() => {
                            this.isTransitioningSabi = false;
                        }, 1200);
                    }
                    console.info(`[Crossfade] Complete -> activeDeck=${this.activeDeckId}, song=${nextSong.title}`);
                }
            }, 80);
        };

        // 대기 덱이 실제로 PLAYING(1) 상태에 진입할 때까지 최대 2.8초 폴링 대기
        const waitStartedAt = Date.now();
        let retriedPlay = false;
        if (this._crossfadeWaitTimer) {
            clearInterval(this._crossfadeWaitTimer);
            this._crossfadeWaitTimer = null;
        }
        this._crossfadeWaitTimer = setInterval(() => {
            if (!this.isCrossfading) {
                clearInterval(this._crossfadeWaitTimer);
                this._crossfadeWaitTimer = null;
                return;
            }
            const waitedMs = Date.now() - waitStartedAt;
            let st = -1;
            try {
                st = typeof standbyDeck.getPlayerState === 'function' ? standbyDeck.getPlayerState() : -1;
            } catch (_) {}

            if (st === 1) {
                clearInterval(this._crossfadeWaitTimer);
                this._crossfadeWaitTimer = null;
                startRamp(waitedMs);
                return;
            }

            if (!retriedPlay && waitedMs >= 400 && (st === -1 || st === 5)) {
                retriedPlay = true;
                try {
                    if (typeof standbyDeck.playVideo === 'function') standbyDeck.playVideo();
                } catch (_) {}
            }

            if (waitedMs >= 2800) {
                clearInterval(this._crossfadeWaitTimer);
                this._crossfadeWaitTimer = null;
                const activeRem = Math.max(0, resolvedTargetEnd - this.getCurrentTime());
                console.info(`[Crossfade] Standby deck did not reach PLAYING (state=${st}), falling back to playNext`, {
                    remaining: Number(activeRem.toFixed(2))
                });
                this.cancelCrossfade();
                if (activeRem <= 1.5) {
                    this.playNext(true);
                }
            }
        }, 80);
    }

    stopTimeUpdater() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    handleTrackEnded() {
        this.playNext(true);
    }

    getCurrentTime() {
        if (this.isUsingAudioElement) {
            return this.audioElement.currentTime || 0;
        } else if (this.isYtReady && this.activeDeck && typeof this.activeDeck.getCurrentTime === 'function') {
            try {
                return this.activeDeck.getCurrentTime() || 0;
            } catch (e) {
                return 0;
            }
        }
        return 0;
    }

    getDuration() {
        if (this.isUsingAudioElement) {
            const d = this.audioElement.duration;
            if (d && !isNaN(d) && d > 0) return d;
        } else if (this.isYtReady && this.activeDeck && typeof this.activeDeck.getDuration === 'function') {
            try {
                const d = this.activeDeck.getDuration();
                if (d && d > 0) return d;
            } catch (e) { }
        }
        return this.currentSong?.duration || 0;
    }

    // --- 가사 파싱 및 싱크 연산 ---
    parseLyrics(rawLyrics) {
        if (!rawLyrics) {
            this.lyricsParsed = [];
            return;
        }
        const lines = rawLyrics.split('\n');
        const parsed = [];
        const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

        lines.forEach(line => {
            const matches = [...line.matchAll(timeRegex)];
            const text = line.replace(timeRegex, '').trim();
            if (matches.length > 0 && text) {
                matches.forEach(m => {
                    const min = parseInt(m[1], 10);
                    const sec = parseInt(m[2], 10);
                    const ms = m[3] ? parseInt(m[3].padEnd(3, '0'), 10) / 1000 : 0;
                    parsed.push({ time: min * 60 + sec + ms, text: text });
                });
            } else if (text) {
                parsed.push({ time: -1, text: text });
            }
        });

        parsed.sort((a, b) => a.time - b.time);
        this.lyricsParsed = parsed;
    }

    findActiveLyricIndex(currentTime) {
        if (!this.lyricsParsed || this.lyricsParsed.length === 0) return -1;
        let activeIdx = -1;
        for (let i = 0; i < this.lyricsParsed.length; i++) {
            if (this.lyricsParsed[i].time <= currentTime && this.lyricsParsed[i].time >= 0) {
                activeIdx = i;
            } else if (this.lyricsParsed[i].time > currentTime) {
                break;
            }
        }
        return activeIdx;
    }

    // --- PC 전용 키보드 단축키 핸들러 ---
    initKeyboardShortcuts() {
        window.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.playPrev();
                    } else {
                        this.seekRelative(-5);
                    }
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.playNext();
                    } else {
                        this.seekRelative(5);
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.setVolume(this.volume + 5);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.setVolume(this.volume - 5);
                    break;
                case 'KeyB':
                    e.preventDefault();
                    this.playPrev();
                    break;
                case 'KeyN':
                    e.preventDefault();
                    this.playNext();
                    break;
                case 'KeyR':
                    e.preventDefault();
                    this.toggleRepeat();
                    break;
                case 'KeyH':
                    e.preventDefault();
                    this.toggleShuffle();
                    break;
                case 'KeyM':
                    e.preventDefault();
                    this.toggleMute();
                    break;
                case 'KeyS':
                    e.preventDefault();
                    this.toggleSabiMode();
                    break;
                case 'KeyP':
                    e.preventDefault();
                    this.pinCurrentAsSabi();
                    break;
            }
        });
    }
}

window.MusicPlayer = MusicPlayer;
