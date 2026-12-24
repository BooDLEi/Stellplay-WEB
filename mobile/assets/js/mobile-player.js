/**
 * StellPlay Mobile - 모바일 전용 오디오 플레이어 (Mobile Audio Engine)
 * - 오프라인 Blob 음원(비행기 모드)과 온라인 직접 스트리밍 음원을 매끄럽게 자동 전환
 * - PC 서버 없이 외부 인터넷 환경(LTE/5G/Wi-Fi)에서도 YouTube API 단독 재생 지원
 * - MediaSession API를 통한 잠금화면 위젯, 앨범아트, 블루투스 이어폰 컨트롤 연동
 * - 하이라이트 사비(Sabi) 연속 메들리 모드
 * - 실시간 재생목록(대기열) 드래그앤드롭 재배치 지원
 */

class MobilePlayer {
    constructor() {
        this.audio = new Audio();
        this.audio.preload = 'auto';

        this.currentSong = null;
        this.isPlaying = false;
        this.isOfflinePlayback = false;
        this.sabiMode = false;
        this.isShuffle = (localStorage.getItem('stellplay_saved_shuffle') === '1');
        this.repeatMode = 'all'; // 'all', 'one', 'off'
        this.queue = [];
        this.queueIndex = 0;
        this.currentBlobUrl = null;
        this.nativeDuration = 0;
        this.nativeCurrentTime = 0;

        // 독립형 유튜브 엔진 (외부 인터넷 환경 지원)
        this.ytPlayer = null;
        this.isYtReady = false;
        this.activeEngine = 'audio'; // 'audio' | 'youtube'
        this.ytUpdateTimer = null;
        this.isStandalone = !!window.AndroidBridge ||
                            window.location.protocol === 'file:' ||
                            window.location.hostname === 'appassets.androidplatform.net' ||
                            window.location.hostname === 'localhost' ||
                            window.location.protocol === 'content:' ||
                            window.location.port === '' ||
                            !window.location.port;
        this.playerViewMode = 'art';
        this._pendingYtSong = null;
        this._pendingYtStartTime = 0;
        this.wakeLock = null;
        this._isRequestingWakeLock = false;
        this._lastSyncedQueueSig = null;
        this._hasStartedPlayback = false;
        this._nativeFallbackActive = false;
        this.isNativeApp = !!window.AndroidBridge;

        this.isUserPaused = false;
        this.isAdPlaying = false;
        this.isAdShieldActive = false;
        this.audioCtx = null;

        if (this.isNativeApp) {
            // Android APK 환경에서는 네이티브 MediaPlaybackService가 MediaSession 및 AudioFocus를 단독 관리하므로
            // Chromium WebView의 무음 킵얼라이브 오디오 및 AudioContext(440Hz 오실레이터) 생성을 전면 차단
            this.silentAudio = { play: () => Promise.resolve(), pause: () => {} };
        } else {
            // PWA & 모바일 웹앱 백그라운드 재생 및 잠금화면 유지를 위한 무음 오디오 킵얼라이브 (16-bit 가청한계 이하 미세 디더링)
            function createKeepAliveAudioBlob() {
                try {
                    const sampleRate = 8000;
                    const numSeconds = 15;
                    const numSamples = sampleRate * numSeconds;
                    const buffer = new ArrayBuffer(44 + numSamples * 2);
                    const view = new DataView(buffer);

                    // RIFF Header
                    view.setUint32(0, 0x52494646, false); // "RIFF"
                    view.setUint32(4, 36 + numSamples * 2, true);
                    view.setUint32(8, 0x57415645, false); // "WAVE"
                    view.setUint32(12, 0x666d7420, false); // "fmt "
                    view.setUint32(16, 16, true);
                    view.setUint16(20, 1, true); // PCM
                    view.setUint16(22, 1, true); // mono
                    view.setUint32(24, sampleRate, true);
                    view.setUint32(28, sampleRate * 2, true);
                    view.setUint16(32, 2, true);
                    view.setUint16(34, 16, true);
                    view.setUint32(36, 0x64617461, false); // "data"
                    view.setUint32(40, numSamples * 2, true);

                    // 인간 귀에는 100% 무음이지만 iOS WebKit 절전 데몬을 영구 방지하는 20Hz 미세 파형
                    let offset = 44;
                    for (let i = 0; i < numSamples; i++) {
                        const sample = Math.round(Math.sin((2 * Math.PI * 20 * i) / sampleRate));
                        view.setInt16(offset, sample, true);
                        offset += 2;
                    }

                    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
                } catch (e) {
                    return 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
                }
            }

            this.silentAudio = new Audio();
            this.silentAudio.src = createKeepAliveAudioBlob();
            this.silentAudio.loop = true;
            this.silentAudio.volume = 0.02;
            this.silentAudio.setAttribute('playsinline', '');
            this.silentAudio.setAttribute('webkit-playsinline', '');

            const initAudioContext = () => {
                try {
                    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                    if (AudioContextClass && !this.audioCtx) {
                        this.audioCtx = new AudioContextClass();
                        const osc = this.audioCtx.createOscillator();
                        const gain = this.audioCtx.createGain();
                        gain.gain.value = 0.0001; // 청취 불가능한 극미세 무음 버퍼
                        osc.frequency.value = 440;
                        osc.connect(gain);
                        gain.connect(this.audioCtx.destination);
                        osc.start();
                        if (this.audioCtx.state === 'suspended') {
                            this.audioCtx.resume().catch(() => {});
                        }
                    }
                } catch (e) {}
            };

            // iOS WebKit / Android Chrome 오디오 잠금 해제 (User Gesture Unlocker)
            const unlockAudio = () => {
                try {
                    this.silentAudio.play().catch(() => {});
                    initAudioContext();
                } catch (e) {}
            };
            window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
            window.addEventListener('click', unlockAudio, { once: true });
        }

        this._setupAudioListeners();
        this._setupMediaSession();
        this._initYouTubeAPI();
        this._initAdShield();

        const handleVisibilityChange = () => {
            if (document.hidden) {
                this.wakeLock = null;
                if (this.isPlaying && !this.isUserPaused) {
                    try { this.silentAudio.play().catch(() => {}); } catch (e) {}
                    if (this.audioCtx && this.audioCtx.state === 'suspended') {
                        try { this.audioCtx.resume().catch(() => {}); } catch (e) {}
                    }
                    // 영상 모드 상태에서 앱이 백그라운드로 전환되거나 화면이 꺼질 때:
                    // 네이티브 오디오 서비스로 인수인계하여 백그라운드에서도 끊김 없이 연속 재생
                    if (window.AndroidBridge && this.activeEngine === 'youtube') {
                        if (this._nativeFallbackActive) {
                            this._nativeFallbackActive = false;
                            this.isPlaying = false;
                            if (this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
                                try { this.ytPlayer.pauseVideo(); } catch (e) {}
                            }
                            try { this.silentAudio.pause(); } catch (e) {}
                            if (typeof window.AndroidBridge.updatePlaybackState === 'function') {
                                try {
                                    const thumb = this.currentSong?.thumbUrl || `https://img.youtube.com/vi/${this.currentSong?.youtubeId}/hqdefault.jpg`;
                                    window.AndroidBridge.updatePlaybackState(this.currentSong?.title || 'StellPlay', this.currentSong?.artist || '스텔라이브', false, thumb);
                                } catch (e) {}
                            }
                            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
                            return;
                        }
                        const curSec = Math.floor(this.getCurrentTime() || 0);
                        this._handoverFromVideoToNative = true;
                        if (this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
                            try { this.ytPlayer.pauseVideo(); } catch (e) {}
                        }
                        if (typeof window.AndroidBridge.setVideoModeNative === 'function') {
                            try { window.AndroidBridge.setVideoModeNative(false); } catch (e) {}
                        }
                        if (typeof window.AndroidBridge.playIndexWithSeekNative === 'function') {
                            try { window.AndroidBridge.playIndexWithSeekNative(this.queueIndex, curSec); } catch (e) {}
                        }
                        return;
                    }
                    if (this.activeEngine === 'youtube' && this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
                        setTimeout(() => {
                            if (this.isPlaying && !this.isUserPaused) {
                                try { this.ytPlayer.playVideo(); } catch (e) {}
                            }
                        }, 100);
                    }
                }
            } else {
                if (window.AndroidBridge && this._handoverFromVideoToNative && this.playerViewMode === 'video') {
                    this._handoverFromVideoToNative = false;
                    const curSec = Math.floor(this.nativeCurrentTime || 0);
                    if (typeof window.AndroidBridge.setVideoModeNative === 'function') {
                        try { window.AndroidBridge.setVideoModeNative(true); } catch (e) {}
                    }
                    if (typeof window.AndroidBridge.stopNativePlayback === 'function') {
                        try { window.AndroidBridge.stopNativePlayback(); } catch (e) {}
                    }
                    this.activeEngine = 'youtube';
                    this._playWithYouTubeEngine(this.currentSong, curSec);
                } else {
                    this.syncFromNative();
                }
                if (this.isPlaying) {
                    this._requestWakeLock();
                }
                if (this.isPlaying && this.activeEngine === 'youtube' && this.ytPlayer && typeof this.ytPlayer.getPlayerState === 'function') {
                    try {
                        const s = this.ytPlayer.getPlayerState();
                        if (s === window.YT.PlayerState.PAUSED && !this.isUserPaused) {
                            this._applyIframePolicies();
                            this.ytPlayer.playVideo();
                        }
                    } catch (e) {}
                }
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', () => this.syncFromNative());

        window.MobilePlayerInstance = this;
    }

    async _requestWakeLock() {
        if (!('wakeLock' in navigator) || this.wakeLock !== null || this._isRequestingWakeLock) return;
        try {
            this._isRequestingWakeLock = true;
            this.wakeLock = await navigator.wakeLock.request('screen');
            this.wakeLock.addEventListener('release', () => {
                this.wakeLock = null;
            });
        } catch (err) {
            this.wakeLock = null;
        } finally {
            this._isRequestingWakeLock = false;
        }
    }

    _releaseWakeLock() {
        if (this.wakeLock) {
            try {
                this.wakeLock.release();
            } catch (e) {}
            this.wakeLock = null;
        }
    }

    _saveState() {
        try {
            if (this.queue && this.queue.length > 0) {
                localStorage.setItem('stellplay_saved_queue', JSON.stringify(this.queue));
                localStorage.setItem('stellplay_saved_index', String(this.queueIndex));
                if (this.currentSong && this.currentSong.id) {
                    localStorage.setItem('stellplay_saved_song_id', String(this.currentSong.id));
                }
                localStorage.setItem('stellplay_saved_shuffle', this.isShuffle ? '1' : '0');
                localStorage.setItem('stellplay_has_played_before', '1');
            }
        } catch (e) {}
    }

    _setupAudioListeners() {
        this.audio.addEventListener('play', () => {
            if (this.activeEngine === 'audio') {
                this.isPlaying = true;
                this.isUserPaused = false;
                this._requestWakeLock();
                this._updateMediaSessionState();
                window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: true } }));
            }
        });

        this.audio.addEventListener('pause', () => {
            if (this.activeEngine === 'audio') {
                this.isPlaying = false;
                this._releaseWakeLock();
                this._updateMediaSessionState();
                window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
            }
        });

        this.audio.addEventListener('ended', () => {
            if (this.activeEngine === 'audio') {
                this._releaseWakeLock();
                if (this.repeatMode === 'one') {
                    this.audio.currentTime = this.sabiMode && this.currentSong?.sabi ? this.currentSong.sabi.start : 0;
                    this.audio.play().catch(() => {});
                } else {
                    this.playNext();
                }
            }
        });

        this.audio.addEventListener('timeupdate', () => {
            if (this.activeEngine !== 'audio') return;
            const cur = this.audio.currentTime || 0;
            const dur = this.audio.duration || this.currentSong?.duration || 0;
            const progress = dur > 0 ? (cur / dur) * 100 : 0;

            // 사비 메들리 구간 체크
            if (this.sabiMode && this.currentSong && this.currentSong.sabi) {
                const sEnd = this.currentSong.sabi.end;
                if (cur >= sEnd) {
                    this.playNext();
                    return;
                }
            }

            window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
                detail: {
                    currentTime: cur,
                    duration: dur,
                    progress: progress
                }
            }));
        });

        this.audio.addEventListener('error', (e) => {
            // 이미 유튜브 엔진으로 재생 중이거나 오디오 소스가 비어있으면 에러 무시
            if (this.activeEngine === 'youtube' || !this.audio.src) {
                return;
            }

            // 오프라인이 아닌 상태에서 로컬 서버 응답이 실패한 경우 (외부 인터넷 환경 / PC 꺼짐 등)
            if (!this.isOfflinePlayback && this.currentSong && this.currentSong.youtubeId) {
                console.warn('[MobilePlayer] Local stream unavailable, switching to direct YouTube standalone engine...');
                this._playWithYouTubeEngine(this.currentSong);
                return;
            }

            console.warn('[MobilePlayer Error]', e);
            window.dispatchEvent(new CustomEvent('mobileplayer:error', {
                detail: { message: '음원 재생 중 오류가 발생했습니다. 네트워크 또는 오프라인 보관 상태를 확인해주세요.' }
            }));
        });
    }

    _initYouTubeAPI() {
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        }

        const setupYT = () => {
            if (window.YT && window.YT.Player) {
                const container = document.getElementById('m-youtube-hidden-player');
                if (!container) return;
                try {
                    let appOrigin = (window.location.origin && window.location.origin.startsWith('http')) 
                        ? window.location.origin 
                        : undefined;
                    let isYtStd = false;
                    try {
                        const s = window.StorageManager?.getSettings?.();
                        if (s && s.ytStandardHost) isYtStd = true;
                    } catch (_) {}
                    const ytHost = isYtStd ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com';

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
                    if (appOrigin && !['localhost', '127.0.0.1', 'appassets.androidplatform.net'].includes(window.location.hostname) && window.location.protocol !== 'file:') {
                        pVars.origin = appOrigin;
                        pVars.widget_referrer = window.location.href;
                    }

                    this.ytPlayer = new window.YT.Player('m-youtube-hidden-player', {
                        height: '100%',
                        width: '100%',
                        host: ytHost,
                        playerVars: pVars,
                        events: {
                            onError: (event) => {
                                console.warn('[MobilePlayer] YouTube Player error event code:', event.data);
                                if (event.data === 150 || event.data === 101 || event.data === 153) {
                                    window.dispatchEvent(new CustomEvent('mobileplayer:error', {
                                        detail: { message: `"${this.currentSong?.title}"은(는) 유튜브 임베드 정책으로 인해 재생이 제한되었습니다. Wi-Fi로 PC 서버를 연동하거나 오프라인 저장을 이용해주세요.` }
                                    }));
                                    setTimeout(() => {
                                        if (this.queue.length > 1) {
                                            this.playNext();
                                        }
                                    }, 1500);
                                }
                            },
                            onReady: () => {
                                console.log('[MobilePlayer] YouTube Iframe API ready!');
                                this.isYtReady = true;
                                this._applyIframePolicies();
                                if (this._pendingYtSong) {
                                    const pSong = this._pendingYtSong;
                                    const pStart = this._pendingYtStartTime || 0;
                                    this._pendingYtSong = null;
                                    this._pendingYtStartTime = 0;
                                    this._playWithYouTubeEngine(pSong, pStart);
                                }
                            },
                            onStateChange: (event) => {
                                if (this.activeEngine !== 'youtube') return;
                                if (event.data === window.YT.PlayerState.PLAYING) {
                                    this.isPlaying = true;
                                    this.isUserPaused = false;
                                    this._requestWakeLock();
                                    try { this.silentAudio.play().catch(() => {}); } catch (e) {}
                                    this._updateMediaSessionState();
                                    this._startYtTimer();
                                    window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: true } }));

                                    if (this.ytPlayer && typeof this.ytPlayer.setPlaybackQuality === 'function') {
                                        try { this.ytPlayer.setPlaybackQuality(this._getTargetVideoQuality()); } catch (e) {}
                                    }

                                    if (this.isAdShieldActive) {
                                        try {
                                            const vData = typeof this.ytPlayer.getVideoData === 'function' ? this.ytPlayer.getVideoData() : null;
                                            const dur = typeof this.ytPlayer.getDuration === 'function' ? this.ytPlayer.getDuration() : 0;
                                            const isCurrentVideo = vData && vData.video_id === this.currentSong?.youtubeId;
                                            const isAdDuration = (dur > 0 && dur <= 35 && this.currentSong?.duration > 60);
                                            if (isCurrentVideo && !isAdDuration) {
                                                this._handleAdFinished();
                                            }
                                        } catch (e) {}
                                    }
                                } else if (event.data === window.YT.PlayerState.PAUSED) {
                                    // 화면 잠금 또는 백그라운드 전환으로 인해 브라우저에 의해 일시정지되거나 사용자가 일시정지한 경우
                                    if (document.hidden && !this.isUserPaused) {
                                        if (window.AndroidBridge && this.activeEngine === 'youtube' && this.playerViewMode === 'video' && !this._nativeFallbackActive) {
                                            const curSec = Math.floor(this.getCurrentTime() || 0);
                                            this._handoverFromVideoToNative = true;
                                            if (typeof window.AndroidBridge.setVideoModeNative === 'function') {
                                                try { window.AndroidBridge.setVideoModeNative(false); } catch (e) {}
                                            }
                                            if (typeof window.AndroidBridge.playIndexWithSeekNative === 'function') {
                                                try { window.AndroidBridge.playIndexWithSeekNative(this.queueIndex, curSec); } catch (e) {}
                                            }
                                            return;
                                        }
                                        if (window.AndroidBridge && this._nativeFallbackActive) {
                                            this._nativeFallbackActive = false;
                                            this.isPlaying = false;
                                            this._releaseWakeLock();
                                            try { this.silentAudio.pause(); } catch (e) {}
                                            this._updateMediaSessionState();
                                            this._stopYtTimer();
                                            if (typeof window.AndroidBridge.updatePlaybackState === 'function') {
                                                try {
                                                    const thumb = this.currentSong?.thumbUrl || `https://img.youtube.com/vi/${this.currentSong?.youtubeId}/hqdefault.jpg`;
                                                    window.AndroidBridge.updatePlaybackState(this.currentSong?.title || 'StellPlay', this.currentSong?.artist || '스텔라이브', false, thumb);
                                                } catch (e) {}
                                            }
                                            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
                                            return;
                                        }
                                        try { this.silentAudio.play().catch(() => {}); } catch (e) {}
                                        setTimeout(() => {
                                            if (this.isPlaying && !this.isUserPaused && this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
                                                try { this.ytPlayer.playVideo(); } catch (e) {}
                                            }
                                        }, 120);
                                        return;
                                    }
                                    this.isPlaying = false;
                                    this._releaseWakeLock();
                                    try { this.silentAudio.pause(); } catch (e) {}
                                    this._updateMediaSessionState();
                                    this._stopYtTimer();
                                    if (window.AndroidBridge && typeof window.AndroidBridge.updatePlaybackState === 'function') {
                                        try {
                                            const thumb = this.currentSong?.thumbUrl || `https://img.youtube.com/vi/${this.currentSong?.youtubeId}/hqdefault.jpg`;
                                            window.AndroidBridge.updatePlaybackState(this.currentSong?.title || 'StellPlay', this.currentSong?.artist || '스텔라이브', false, thumb);
                                        } catch (e) {}
                                    }
                                    window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
                                } else if (event.data === window.YT.PlayerState.ENDED) {
                                    this._releaseWakeLock();
                                    this._stopYtTimer();
                                    if (this.repeatMode === 'one') {
                                        const sStart = this.sabiMode && this.currentSong?.sabi ? this.currentSong.sabi.start : 0;
                                        this.ytPlayer.seekTo(sStart, true);
                                        this.ytPlayer.playVideo();
                                    } else {
                                        this.playNext();
                                    }
                                }
                            }
                        }
                    });
                } catch (e) {}
            }
        };

        if (window.YT && window.YT.Player) {
            setupYT();
        } else {
            const oldCallback = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                if (oldCallback) oldCallback();
                setupYT();
            };
        }
    }

    // --- 제로 광고 스마트 쉴드 (Mobile Zero-Ad Smart Shield) ---
    _initAdShield() {
        window.addEventListener('message', (event) => {
            if (this.activeEngine !== 'youtube' || !this.ytPlayer) return;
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
                    this._handleAdDetected(info.duration || 0);
                } else if (info.adState === 0 || (info.videoData && this.currentSong && info.videoData.video_id === this.currentSong.youtubeId)) {
                    if (this.isAdShieldActive) {
                        this._handleAdFinished();
                    }
                }
            } catch (e) {}
        });
    }

    _handleAdDetected(adDuration = 0) {
        if (!this.isAdShieldActive) {
            this.isAdShieldActive = true;
        }

        // 1. 광고 음성 즉시 & 상시 100% 음소거 강제
        if (this.ytPlayer) {
            if (typeof this.ytPlayer.mute === 'function') {
                try { this.ytPlayer.mute(); } catch (e) {}
            }
            if (typeof this.ytPlayer.setVolume === 'function') {
                try { this.ytPlayer.setVolume(0); } catch (e) {}
            }
        }

        // 2. 광고 재생 속도 2배속 가속 유지
        if (this.ytPlayer && typeof this.ytPlayer.setPlaybackRate === 'function') {
            try { this.ytPlayer.setPlaybackRate(2); } catch (e) {}
        }

        // 3. 자동 재로드 루프 제거 (반복 광고 슬롯 트리거 방지)
        //    youtube-nocookie 기본 호스트 + controls:1 로 유튜브 건너뛰기 탭 직접 허용
        const now = Date.now();
        if (!this._lastAdSeekTime || (now - this._lastAdSeekTime > 1200)) {
            this._lastAdSeekTime = now;
            if (this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
                try {
                    const targetTime = adDuration > 0 ? adDuration + 1 : 99999;
                    this.ytPlayer.seekTo(targetTime, true);
                } catch (e) {}
            }
        }

        // 웹 환경(AndroidBridge 미존재)에서는 앨범 아트 모드에서도 소형 인터랙티브 플레이어를 띄워 건너뛰기 탭 보장
        const isWebEnv = !window.AndroidBridge && !window.__IS_CAPACITOR__;
        if (this.playerViewMode === 'video' || isWebEnv) {
            window.dispatchEvent(new CustomEvent('mobileplayer:adShieldState', { detail: { isAd: true, adDuration } }));
        }
    }

    _startAdShieldPolling() {
        if (this._adShieldPollTimer) {
            clearInterval(this._adShieldPollTimer);
            this._adShieldPollTimer = null;
        }
        const song = this.currentSong;
        let attempts = 0;
        this._adShieldPollTimer = setInterval(() => {
            attempts++;
            const player = this.ytPlayer;
            if (!player || !song || this.activeEngine !== 'youtube') {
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
                const isAdVideo = vData && vData.video_id && vData.video_id !== song.youtubeId;
                const isAdDuration = (dur > 0 && dur <= 35 && song.duration > 60);

                if (isAdVideo || isAdDuration) {
                    this._handleAdDetected(dur);
                    return;
                }

                if (isCurrentVideo && isPlaying && curTime >= 0) {
                    clearInterval(this._adShieldPollTimer);
                    this._adShieldPollTimer = null;
                    this._handleAdFinished();
                    return;
                }

                if (attempts > 160) {
                    // 광고 영상이 여전히 재생 중이면 광고 소리가 터져나오지 않도록 음소거 유지
                    if (!isAdVideo && !isAdDuration) {
                        clearInterval(this._adShieldPollTimer);
                        this._adShieldPollTimer = null;
                        this._handleAdFinished();
                    }
                }
            } catch (e) {}
        }, 100);
    }

    _handleAdFinished() {
        if (this._adShieldPollTimer) {
            clearInterval(this._adShieldPollTimer);
            this._adShieldPollTimer = null;
        }
        if (!this.isAdShieldActive) return;
        this.isAdShieldActive = false;
        this._lastAdSeekTime = 0;

        // 1. 본곡 복귀 시 음소거 해제 및 재생 속도 복원
        if (this.ytPlayer) {
            try {
                if (typeof this.ytPlayer.setPlaybackRate === 'function') {
                    this.ytPlayer.setPlaybackRate(1);
                }
                if (typeof this.ytPlayer.setPlaybackQuality === 'function') {
                    this.ytPlayer.setPlaybackQuality(this._getTargetVideoQuality());
                }
                if (typeof this.ytPlayer.unMute === 'function') {
                    this.ytPlayer.unMute();
                }
                if (typeof this.ytPlayer.setVolume === 'function') {
                    this.ytPlayer.setVolume(100);
                }
                // 본곡 시작 위치 복원
                if (this.currentSong && this.currentSong.start && typeof this.ytPlayer.getCurrentTime === 'function' && typeof this.ytPlayer.seekTo === 'function') {
                    const cur = this.ytPlayer.getCurrentTime();
                    if (cur < this.currentSong.start) {
                        this.ytPlayer.seekTo(this.currentSong.start, true);
                    }
                }
            } catch (e) {}
        }

        window.dispatchEvent(new CustomEvent('mobileplayer:adShieldState', { detail: { isAd: false } }));
    }

    // [Mobile Zero-Ad Smart Shield] 수동 및 강제 광고 탈출
    skipAd() {
        if (!this.ytPlayer) return;

        try {
            if (typeof this.ytPlayer.seekTo === 'function') {
                this.ytPlayer.seekTo(99999, true);
            }
        } catch (e) {}

        // 0.4초 후에도 여전히 광고 상태라면 본곡으로 재로드하여 강제 탈출
        setTimeout(() => {
            if (this.isAdShieldActive && this.currentSong && this.ytPlayer) {
                const startSec = this.currentSong.start || 0;
                if (typeof this.ytPlayer.loadVideoById === 'function') {
                    try {
                        this.ytPlayer.loadVideoById({
                            videoId: this.currentSong.youtubeId,
                            startSeconds: startSec
                        });
                        if (typeof this.ytPlayer.playVideo === 'function') this.ytPlayer.playVideo();
                    } catch (e) {}
                }
                this._handleAdFinished();
            }
        }, 400);
    }

    _startYtTimer() {
        this._stopYtTimer();
        this.ytUpdateTimer = setInterval(() => {
            if (this.activeEngine !== 'youtube' || !this.ytPlayer || !this.ytPlayer.getCurrentTime) return;

            // [Mobile Zero-Ad Smart Shield] 실시간 광고 상태 체크
            if (this.currentSong) {
                try {
                    const vData = typeof this.ytPlayer.getVideoData === 'function' ? this.ytPlayer.getVideoData() : null;
                    const curDur = typeof this.ytPlayer.getDuration === 'function' ? this.ytPlayer.getDuration() : 0;
                    const isAdByData = vData && (
                        vData.isAd === true ||
                        (vData.video_id && this.currentSong.youtubeId && vData.video_id !== this.currentSong.youtubeId)
                    );
                    const isAdByDur = (curDur > 0 && curDur <= 45 && this.currentSong.duration > 60);

                    if (isAdByData || isAdByDur) {
                        this._handleAdDetected(curDur);
                        return; // 광고 스킵 및 가속 처리 중에는 일반 타이머 대기
                    } else if (this.isAdShieldActive && vData && vData.video_id === this.currentSong.youtubeId) {
                        this._handleAdFinished();
                    }
                } catch (e) {}
            }

            try {
                const cur = this.ytPlayer.getCurrentTime() || 0;
                if (cur > 0) {
                    this.lastYtCurrentTime = cur;
                }
                const dur = this.ytPlayer.getDuration() || this.currentSong?.duration || 0;
                const progress = dur > 0 ? (cur / dur) * 100 : 0;

                if (this.sabiMode && this.currentSong && this.currentSong.sabi) {
                    const sEnd = this.currentSong.sabi.end;
                    if (cur >= sEnd) {
                        this.playNext();
                        return;
                    }
                }

                // 안드로이드 잠금화면 미디어 컨트롤러 탐색바 위치 동기화
                if (!this.isNativeApp && 'mediaSession' in navigator && navigator.mediaSession.setPositionState && dur > 0 && cur <= dur) {
                    try {
                        navigator.mediaSession.setPositionState({
                            duration: Math.max(1, dur),
                            playbackRate: 1,
                            position: Math.min(cur, dur)
                        });
                    } catch (e) {}
                }

                window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
                    detail: { currentTime: cur, duration: dur, progress: progress }
                }));
            } catch (e) {}
        }, 250);
    }

    _stopYtTimer() {
        if (this.ytUpdateTimer) {
            clearInterval(this.ytUpdateTimer);
            this.ytUpdateTimer = null;
        }
    }

    _getTargetVideoQuality() {
        if (this.playerViewMode !== 'video') {
            return 'small'; // 앨범 아트 모드에서는 최저 해상도(240p)로 데이터 소모 극소화
        }
        const isWifi = (window.AndroidBridge && typeof window.AndroidBridge.isWifiConnected === 'function')
            ? window.AndroidBridge.isWifiConnected()
            : (navigator.connection ? (navigator.connection.type === 'wifi') : false);
        const isDataSaver = (window.AndroidBridge && typeof window.AndroidBridge.isDataSaverMode === 'function')
            ? window.AndroidBridge.isDataSaverMode()
            : (navigator.connection && navigator.connection.saveData);

        // 모바일 데이터(LTE/5G) 환경이거나 데이터 절약 모드일 때는 360p(medium)로 제한하여
        // 1080p 대비 데이터 소모량을 85% 이상 절감 (모바일 화면에서 충분히 선명함)
        if (isDataSaver || !isWifi) {
            return 'medium';
        }
        return 'hd720';
    }

    _applyIframePolicies() {
        try {
            const iframes = [
                (typeof this.ytPlayer?.getIframe === 'function' ? this.ytPlayer.getIframe() : null),
                document.querySelector('#m-youtube-hidden-player iframe'),
                document.getElementById('m-youtube-hidden-player')
            ];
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
            iframes.forEach(el => {
                if (el && el.tagName === 'IFRAME') {
                    el.setAttribute('allow', allowPolicy);
                    el.setAttribute('allowfullscreen', 'true');
                    el.setAttribute('loading', 'eager');
                    el.setAttribute('importance', 'high');
                    el.style.pointerEvents = 'none';
                }
            });
        } catch (e) {}
    }

    _playWithYouTubeEngine(song, startSecOverride) {
        if (!song) return;
        this.currentSong = song;
        if (window.AndroidBridge && typeof window.AndroidBridge.stopNativePlayback === 'function') {
            try { window.AndroidBridge.stopNativePlayback(); } catch (e) {}
        }
        if (this.playerViewMode === 'video') {
            if (window.AndroidBridge && typeof window.AndroidBridge.setVideoModeNative === 'function') {
                try { window.AndroidBridge.setVideoModeNative(true); } catch (e) {}
            }
        }
        if (window.AndroidBridge && typeof window.AndroidBridge.updatePlaybackState === 'function') {
            try {
                const thumb = song.thumbUrl || `https://img.youtube.com/vi/${song.youtubeId}/hqdefault.jpg`;
                window.AndroidBridge.updatePlaybackState(song.title, song.artist, true, thumb);
            } catch (e) {}
        }
        this.activeEngine = 'youtube';
        this.isPlaying = true;
        this.isUserPaused = false;
        this.audio.pause();
        this.audio.src = '';
        this.isOfflinePlayback = false;
        if (this.isAdShieldActive) {
            this._handleAdFinished();
        }
        this._updateMediaSessionMetadata();
        this._updateMediaSessionState();

        const startSec = (typeof startSecOverride === 'number')
            ? startSecOverride
            : ((this.sabiMode && song.sabi && typeof song.sabi.start === 'number') ? song.sabi.start : 0);

        if (window.StorageManager && song && song.id) {
            window.StorageManager.addToHistory(song.id);
        }

        if (this.ytPlayer && this.isYtReady && this.ytPlayer.loadVideoById) {
            try {
                const quality = this._getTargetVideoQuality();
                this.ytPlayer.loadVideoById({
                    videoId: song.youtubeId,
                    startSeconds: startSec,
                    suggestedQuality: quality
                });
                if (typeof this.ytPlayer.setPlaybackQuality === 'function') {
                    try { this.ytPlayer.setPlaybackQuality(quality); } catch (e) {}
                }
                this.ytPlayer.playVideo();
                this._requestWakeLock();
                try { this.silentAudio.play().catch(() => {}); } catch (e) {}

                // 실제 광고가 감지될 때만 쉴드가 활성화되도록 100ms 감시 가동
                this._startAdShieldPolling();
            } catch (e) {
                console.warn('[YT Engine error]', e);
            }
        } else {
            console.log('[MobilePlayer] YouTube Player not ready yet, queuing song:', song.title);
            this._pendingYtSong = song;
            this._pendingYtStartTime = startSec;
        }

        this._updateMediaSessionMetadata();
        window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
            detail: {
                song: this.currentSong,
                isOffline: false
            }
        }));
        window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
            detail: { isPlaying: true }
        }));
    }

    _setupMediaSession() {
        if (this.isNativeApp) return;
        if (!('mediaSession' in navigator)) return;

        navigator.mediaSession.setActionHandler('play', () => {
            try {
                if (this.audioCtx && this.audioCtx.state === 'suspended') {
                    this.audioCtx.resume().catch(() => {});
                }
                this.silentAudio.play().catch(() => {});
            } catch (e) {}
            this.isPlaying = true;
            this.isUserPaused = false;
            this._requestWakeLock();
            this._updateMediaSessionState();
            if (this.activeEngine === 'youtube' && this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
                try { this.ytPlayer.playVideo(); } catch (e) {}
            } else if (this.activeEngine === 'audio' && this.audio) {
                try { this.audio.play().catch(() => {}); } catch (e) {}
            } else {
                this.togglePlay();
            }
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: true } }));
        });
        navigator.mediaSession.setActionHandler('pause', () => {
            this.isUserPaused = true;
            this.isPlaying = false;
            this._releaseWakeLock();
            this._updateMediaSessionState();
            if (this.activeEngine === 'youtube' && this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
                try { this.ytPlayer.pauseVideo(); } catch (e) {}
            } else if (this.activeEngine === 'audio' && this.audio) {
                try { this.audio.pause(); } catch (e) {}
            } else {
                this.togglePlay();
            }
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
        });
        navigator.mediaSession.setActionHandler('previoustrack', () => this.playPrev());
        navigator.mediaSession.setActionHandler('nexttrack', () => this.playNext());
        try {
            navigator.mediaSession.setActionHandler('seekto', (details) => {
                if (details.seekTime !== undefined) {
                    this.seek(details.seekTime);
                }
            });
            navigator.mediaSession.setActionHandler('seekbackward', (details) => {
                const offset = details.seekOffset || 10;
                const cur = this.getCurrentTime();
                this.seek(Math.max(0, cur - offset));
            });
            navigator.mediaSession.setActionHandler('seekforward', (details) => {
                const offset = details.seekOffset || 10;
                const cur = this.getCurrentTime();
                this.seek(cur + offset);
            });
        } catch (e) {}
    }

    getCurrentTime() {
        if (this.activeEngine === 'youtube' && this.ytPlayer && this.ytPlayer.getCurrentTime) {
            try {
                const t = this.ytPlayer.getCurrentTime();
                if (t && t > 0) {
                    this.lastYtCurrentTime = t;
                    return t;
                }
                if (this.lastYtCurrentTime > 0) return this.lastYtCurrentTime;
            } catch (e) {
                if (this.lastYtCurrentTime > 0) return this.lastYtCurrentTime;
                return 0;
            }
        }
        if (this.activeEngine === 'native') {
            return this.nativeCurrentTime || 0;
        }
        return this.audio.currentTime || 0;
    }

    _updateMediaSessionMetadata() {
        if (this.isNativeApp) return;
        if (!this.currentSong) return;

        const thumb = this.currentSong.thumbUrl || `https://img.youtube.com/vi/${this.currentSong.youtubeId}/hqdefault.jpg`;
        const displayTitle = this.currentSong.title;
        const artist = this.currentSong.artist;

        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: displayTitle,
                artist: artist,
                album: this.currentSong.originalArtist || '스텔라이브 (Stellive)',
                artwork: [
                    { src: thumb, sizes: '96x96', type: 'image/jpeg' },
                    { src: thumb, sizes: '128x128', type: 'image/jpeg' },
                    { src: thumb, sizes: '192x192', type: 'image/jpeg' },
                    { src: thumb, sizes: '512x512', type: 'image/jpeg' }
                ]
            });
        }
    }

    _updateMediaSessionState() {
        if (this.isNativeApp) return;
        if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : 'paused';
        }
    }

    _computeQueueSig(queue, queueIndex) {
        const q = queue || [];
        const idx = queueIndex || 0;
        const curId = q[idx]?.id || '';
        const head = q.slice(0, 3).map(s => s?.id || '').join(',');
        const tail = q.slice(-2).map(s => s?.id || '').join(',');
        return `${q.length}_${idx}_${curId}_${head}_${tail}`;
    }

    async playSong(song, isUserInitiated = true, options = {}) {
        if (!song) return;
        this._hasStartedPlayback = true;
        this._nativeFallbackActive = false;
        this.currentSong = song;

        // iOS WebKit / Android: 비동기(await) 진입 전 사용자 터치 제스처 권한을 동기적으로 선점
        try {
            this.silentAudio.play().catch(() => {});
            if (this.audioCtx && this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }
        } catch (e) {}

        // 최근 재생 기록 (History) 저장
        if (window.StorageManager && song && song.id) {
            window.StorageManager.addToHistory(song.id);
        }

        let idx = this.queue.findIndex(s => s.id === song.id);
        if (idx === -1) {
            this.queue.push(song);
            idx = this.queue.length - 1;
        }
        this.queueIndex = idx;
        this.isPlaying = true;
        this.isUserPaused = false;
        this._saveState();

        const currentQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        const needsSync = !!options.forceSync || (this._lastSyncedQueueSig !== currentQueueSig);

        // 영상 모드일 경우: 네이티브 오디오를 즉시 정지하고 유튜브 영상 엔진으로만 단독 재생
        if (this.playerViewMode === 'video') {
            if (needsSync && window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                this._lastSyncedQueueSig = currentQueueSig;
                try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
            }
            if (window.AndroidBridge && typeof window.AndroidBridge.stopNativePlayback === 'function') {
                try { window.AndroidBridge.stopNativePlayback(); } catch (e) {}
            }
            if (window.AndroidBridge && typeof window.AndroidBridge.setVideoModeNative === 'function') {
                try { window.AndroidBridge.setVideoModeNative(true); } catch (e) {}
            }
            this.activeEngine = 'youtube';
            this._playWithYouTubeEngine(song);
            return;
        } else {
            if (window.AndroidBridge && typeof window.AndroidBridge.setVideoModeNative === 'function') {
                try { window.AndroidBridge.setVideoModeNative(false); } catch (e) {}
            }
        }
        // 1. 안드로이드 APK 네이티브 환경인 경우: 큐 동기화+재생을 원자적으로 위임하여 곡 불일치 경합 차단
        if (window.AndroidBridge && typeof window.AndroidBridge.playIndexNative === 'function') {
            this.activeEngine = 'native';
            const isNativeOffline = (window.state && window.state.offlineSongIds)
                ? (window.state.offlineSongIds.has(song.id) || (song.youtubeId && window.state.offlineSongIds.has(song.youtubeId)))
                : false;
            this.isOfflinePlayback = isNativeOffline;
            this.nativeCurrentTime = 0;
            this.nativeDuration = song.duration || 0;
            try { this.audio.pause(); } catch (e) {}
            try { this.silentAudio.pause(); } catch (e) {}
            if (this.ytPlayer && this.ytPlayer.stopVideo) {
                try { this.ytPlayer.stopVideo(); } catch (e) {}
            }
            this._stopYtTimer();

            if (needsSync) {
                this._lastSyncedQueueSig = currentQueueSig;
                if (typeof window.AndroidBridge.syncQueueAndPlay === 'function') {
                    window.AndroidBridge.syncQueueAndPlay(JSON.stringify(this.queue), this.queueIndex);
                } else {
                    if (typeof window.AndroidBridge.syncQueue === 'function') {
                        window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex);
                    }
                    window.AndroidBridge.playIndexNative(this.queueIndex);
                }
            } else {
                window.AndroidBridge.playIndexNative(this.queueIndex);
            }

            window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                detail: { song: this.currentSong, isOffline: isNativeOffline }
            }));
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
                detail: { isPlaying: true }
            }));
            return;
        }

        let offlineRecord = null;
        try {
            if (window.OfflineDB && typeof window.OfflineDB.getTrack === 'function') {
                offlineRecord = await window.OfflineDB.getTrack(song.id);
                if (!offlineRecord && song.youtubeId) {
                    offlineRecord = await window.OfflineDB.getTrack(song.youtubeId);
                }
            }
        } catch (e) {}

        const hasValidIndexedBlob = offlineRecord && offlineRecord.blob && offlineRecord.blob.size > 1000;
        const isNativeOffline = false;

        // 이전 Blob URL 해제
        if (this.currentBlobUrl) {
            URL.revokeObjectURL(this.currentBlobUrl);
            this.currentBlobUrl = null;
        }

        // 2. 오프라인 IndexedDB에 저장된 음원인 경우 (비행기 모드 / 로컬 오프라인 캐시)
        let sourceUrl = '';
        this.isOfflinePlayback = false;

        if (hasValidIndexedBlob) {
            this.currentBlobUrl = URL.createObjectURL(offlineRecord.blob);
            sourceUrl = this.currentBlobUrl;
            this.isOfflinePlayback = true;
        }

        const targetStart = (this.sabiMode && song.sabi && typeof song.sabi.start === 'number') ? song.sabi.start : 0;
        this._pendingStartTime = targetStart;

        const applyTargetStart = () => {
            if (this._pendingStartTime > 0) {
                try {
                    this.audio.currentTime = this._pendingStartTime;
                    this._pendingStartTime = 0;
                } catch (e) {}
            }
        };

        // 오프라인 곡인 경우 HTML5 오디오로 100% 오프라인 무버퍼링 즉시 재생
        if (this.isOfflinePlayback) {
            this.activeEngine = 'audio';
            try { this.silentAudio.pause(); } catch (e) {}
            if (this.ytPlayer && this.ytPlayer.stopVideo) {
                try { this.ytPlayer.stopVideo(); } catch (e) {}
            }
            this._stopYtTimer();

            if (window.AndroidBridge && typeof window.AndroidBridge.updatePlaybackState === 'function') {
                try {
                    const thumb = song.thumbUrl || `https://img.youtube.com/vi/${song.youtubeId}/hqdefault.jpg`;
                    window.AndroidBridge.updatePlaybackState(song.title, song.artist, true, thumb);
                } catch (e) {}
            }

            this.audio.addEventListener('loadedmetadata', applyTargetStart, { once: true });
            this.audio.addEventListener('canplay', applyTargetStart, { once: true });

            this.audio.src = sourceUrl;
            this._updateMediaSessionMetadata();

            try {
                this.audio.currentTime = targetStart;
            } catch (e) {}

            try {
                await this.audio.play();
            } catch (err) {
                if (isUserInitiated) console.warn('[Autoplay blocked]', err);
            }

            window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                detail: { song: this.currentSong, isOffline: true }
            }));
            return;
        }

        // 3. 오프라인 곡이 아닌 경우 (온라인 재생)
        if (!navigator.onLine) {
            window.dispatchEvent(new CustomEvent('mobileplayer:error', {
                detail: { message: `"${song.title}"은 오프라인에 저장되지 않아 네트워크 연결이 필요합니다.` }
            }));
            return;
        }

        // 네이티브 브리지가 연결되어 있다면 온라인 재생 위임
        if (window.AndroidBridge && typeof window.AndroidBridge.playIndexNative === 'function') {
            if (this.playerViewMode === 'video') {
                this._playWithYouTubeEngine(song);
                return;
            }
            this.activeEngine = 'native';
            this.isOfflinePlayback = false;
            this.nativeCurrentTime = 0;
            this.nativeDuration = song.duration || 0;
            try { this.audio.pause(); } catch (e) {}
            try { this.silentAudio.pause(); } catch (e) {}
            if (this.ytPlayer && this.ytPlayer.stopVideo) {
                try { this.ytPlayer.stopVideo(); } catch (e) {}
            }
            this._stopYtTimer();

            window.AndroidBridge.playIndexNative(this.queueIndex);

            window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                detail: { song: this.currentSong, isOffline: false }
            }));
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
                detail: { isPlaying: true }
            }));
            window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
                detail: {
                    currentTime: 0,
                    duration: this.nativeDuration,
                    progress: 0
                }
            }));
            return;
        }

        // PC 서버 IP(설정에서 지정) 또는 로컬 파이썬 서버(localhost:8000~8999)가 실행 중이면 Zero-Ad /api/audio 스트림 우선 시도
        const pcServer = (localStorage.getItem('stellplay_pc_server') || '').trim().replace(/\/+$/, '');
        const localPortNum = Number(window.location.port);
        const isLocalApi = ['localhost', '127.0.0.1'].includes(window.location.hostname) && localPortNum >= 8000 && localPortNum <= 8999;
        const effectiveServer = pcServer || (isLocalApi ? window.location.origin : '');
        if (effectiveServer) {
            this.activeEngine = 'audio';
            sourceUrl = `${effectiveServer}/api/audio?id=${song.youtubeId}`;
            this.audio.addEventListener('loadedmetadata', applyTargetStart, { once: true });
            this.audio.addEventListener('canplay', applyTargetStart, { once: true });
            this.audio.src = sourceUrl;
            this._updateMediaSessionMetadata();
            try { this.audio.currentTime = targetStart; } catch (e) {}
            try {
                await this.audio.play();
                window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                    detail: { song: this.currentSong, isOffline: false }
                }));
                return;
            } catch (err) {
                console.warn('[Server Audio Stream Failed, switching to direct YouTube engine]', err);
            }
        }

        // 웹 버전 환경: 항상 유튜브 엔진으로 다이렉트 스트리밍 (오프라인 제외)
        console.log('[MobilePlayer] Web mode: Playing directly via YouTube engine');
        this._playWithYouTubeEngine(song);
    }

    toggleOnlinePlayFromNative() {
        if ((this.playerViewMode === 'video' || this.activeEngine === 'youtube') && this.ytPlayer) {
            try {
                if (this.isPlaying) {
                    this.isUserPaused = true;
                    this.isPlaying = false;
                    if (typeof this.ytPlayer.pauseVideo === 'function') this.ytPlayer.pauseVideo();
                    this._releaseWakeLock();
                    try { this.silentAudio.pause(); } catch (e) {}
                    window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
                    if (window.AndroidBridge && typeof window.AndroidBridge.updatePlaybackState === 'function') {
                        try {
                            const thumb = this.currentSong?.thumbUrl || `https://img.youtube.com/vi/${this.currentSong?.youtubeId}/hqdefault.jpg`;
                            window.AndroidBridge.updatePlaybackState(this.currentSong?.title || '', this.currentSong?.artist || '', false, thumb);
                        } catch (e) {}
                    }
                } else {
                    this.isUserPaused = false;
                    this.isPlaying = true;
                    this._requestWakeLock();
                    try { this.silentAudio.play().catch(() => {}); } catch (e) {}
                    if (typeof this.ytPlayer.playVideo === 'function') this.ytPlayer.playVideo();
                    window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: true } }));
                    if (window.AndroidBridge && typeof window.AndroidBridge.updatePlaybackState === 'function') {
                        try {
                            const thumb = this.currentSong?.thumbUrl || `https://img.youtube.com/vi/${this.currentSong?.youtubeId}/hqdefault.jpg`;
                            window.AndroidBridge.updatePlaybackState(this.currentSong?.title || '', this.currentSong?.artist || '', true, thumb);
                        } catch (e) {}
                    }
                }
            } catch (e) {}
            return;
        }

        if (!this.audio.src) return;
        if (this.audio.paused) {
            this.isUserPaused = false;
            this.isPlaying = true;
            this._requestWakeLock();
            this.audio.play().catch(() => {});
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: true } }));
        } else {
            this.isUserPaused = true;
            this.isPlaying = false;
            this._releaseWakeLock();
            this.audio.pause();
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: false } }));
        }
    }

    togglePlay() {
        if (this.currentSong && !this._hasStartedPlayback) {
            const q = (this.queue && this.queue.length > 0) ? this.queue : [this.currentSong];
            const idx = (this.queue && this.queue.length > 0) ? (this.queueIndex || 0) : 0;
            this.setQueue(q, idx, true);
            return;
        }
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') {
            this.toggleOnlinePlayFromNative();
            return;
        }
        if (this.activeEngine === 'native' && window.AndroidBridge && typeof window.AndroidBridge.togglePlayNative === 'function') {
            this.isPlaying = !this.isPlaying;
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', { detail: { isPlaying: this.isPlaying } }));
            window.AndroidBridge.togglePlayNative();
            return;
        }

        if (!this.currentSong) {
            const list = (this.queue && this.queue.length > 0)
                ? this.queue
                : (typeof window.getAllSongs === 'function' ? window.getAllSongs() : []);
            if (list.length > 0) {
                this.setQueue(list, 0, true);
                return;
            }
        }

        this.toggleOnlinePlayFromNative();
    }

    playNext() {
        this.isUserPaused = false;
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') {
            if (this.queue.length === 0) return;
            if (this.isShuffle) {
                this.queueIndex = Math.floor(Math.random() * this.queue.length);
            } else {
                this.queueIndex = (this.queueIndex + 1) % this.queue.length;
            }
            this._playWithYouTubeEngine(this.queue[this.queueIndex]);
            if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
            }
            return;
        }

        if (this.activeEngine === 'native' && window.AndroidBridge && typeof window.AndroidBridge.playNextNative === 'function') {
            window.AndroidBridge.playNextNative();
            return;
        }

        if (this.queue.length === 0) return;

        if (this.isShuffle) {
            this.queueIndex = Math.floor(Math.random() * this.queue.length);
        } else {
            this.queueIndex = (this.queueIndex + 1) % this.queue.length;
        }

        this.playSong(this.queue[this.queueIndex]);
    }

    playPrev() {
        this.isUserPaused = false;
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') {
            if (this.queue.length === 0) return;
            const curTime = this.getCurrentTime();
            if (curTime > 3) {
                const startSec = this.sabiMode && this.currentSong?.sabi ? this.currentSong.sabi.start : 0;
                this.seek(startSec);
                return;
            }
            if (this.isShuffle) {
                this.queueIndex = Math.floor(Math.random() * this.queue.length);
            } else {
                this.queueIndex = (this.queueIndex - 1 + this.queue.length) % this.queue.length;
            }
            this._playWithYouTubeEngine(this.queue[this.queueIndex]);
            if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
            }
            return;
        }

        if (this.activeEngine === 'native' && window.AndroidBridge && typeof window.AndroidBridge.playPrevNative === 'function') {
            window.AndroidBridge.playPrevNative();
            return;
        }

        if (this.queue.length === 0) return;

        const curTime = this.activeEngine === 'youtube' && this.ytPlayer && this.ytPlayer.getCurrentTime
            ? this.ytPlayer.getCurrentTime()
            : this.audio.currentTime;

        // 3초 이상 재생 중이었으면 처음으로 리와인드
        if (curTime > 3) {
            const startSec = this.sabiMode && this.currentSong?.sabi ? this.currentSong.sabi.start : 0;
            this.seek(startSec);
            return;
        }

        if (this.isShuffle) {
            this.queueIndex = Math.floor(Math.random() * this.queue.length);
        } else {
            this.queueIndex = (this.queueIndex - 1 + this.queue.length) % this.queue.length;
        }

        this.playSong(this.queue[this.queueIndex]);
    }

    seek(seconds) {
        const targetSec = Math.max(0, Number(seconds) || 0);
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') {
            if (this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
                try {
                    this.ytPlayer.seekTo(targetSec, true);
                } catch (e) {}
            }
            return;
        }

        if (this.activeEngine === 'native' && window.AndroidBridge && typeof window.AndroidBridge.seekToNative === 'function') {
            window.AndroidBridge.seekToNative(Math.floor(targetSec));
            return;
        }

        try {
            if (this.audio.duration && !isNaN(this.audio.duration) && isFinite(this.audio.duration)) {
                this.audio.currentTime = Math.min(targetSec, this.audio.duration);
            } else {
                this.audio.currentTime = targetSec;
            }
        } catch (e) {
            console.warn('[MobilePlayer] Direct seek deferred:', e);
            const onCanPlay = () => {
                try { this.audio.currentTime = targetSec; } catch (err) {}
            };
            this.audio.addEventListener('canplay', onCanPlay, { once: true });
        }
    }

    getDuration() {
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') {
            if (this.ytPlayer && typeof this.ytPlayer.getDuration === 'function') {
                const yd = this.ytPlayer.getDuration();
                if (yd && yd > 0) return yd;
            }
            return this.currentSong?.duration || 0;
        }
        if (this.activeEngine === 'native') {
            return this.nativeDuration || this.currentSong?.duration || 0;
        }
        return this.audio.duration || this.currentSong?.duration || 0;
    }

    switchViewMode(mode) {
        if (!this.currentSong) return;
        if (this.playerViewMode === mode) return;
        this.playerViewMode = mode;

        if (mode === 'video') {
            // 영상 모드 전환: 네이티브 또는 일반 오디오가 재생 중이었다면 현재 위치를 유지하며 유튜브 영상 엔진으로 전환
            if (window.AndroidBridge && typeof window.AndroidBridge.setVideoModeNative === 'function') {
                try { window.AndroidBridge.setVideoModeNative(true); } catch (e) {}
            }
            let curSec = 0;
            if (this.activeEngine === 'native') {
                curSec = this.nativeCurrentTime || 0;
                if (window.AndroidBridge && typeof window.AndroidBridge.stopNativePlayback === 'function') {
                    try { window.AndroidBridge.stopNativePlayback(); } catch (e) {}
                }
                this._playWithYouTubeEngine(this.currentSong, curSec);
            } else if (this.activeEngine === 'audio') {
                curSec = this.audio.currentTime || 0;
                this.audio.pause();
                this._playWithYouTubeEngine(this.currentSong, curSec);
            } else if (this.activeEngine === 'youtube') {
                if (this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
                    try { this.ytPlayer.playVideo(); } catch (e) {}
                }
                if (this.ytPlayer && typeof this.ytPlayer.setPlaybackQuality === 'function') {
                    try { this.ytPlayer.setPlaybackQuality(this._getTargetVideoQuality()); } catch (e) {}
                }
            }
        } else if (mode === 'art') {
            if (this.ytPlayer && typeof this.ytPlayer.setPlaybackQuality === 'function') {
                try { this.ytPlayer.setPlaybackQuality('small'); } catch (e) {}
            }
            this.isAdShieldActive = false;
            window.dispatchEvent(new CustomEvent('mobileplayer:adShieldState', { detail: { isAd: false } }));
            window.dispatchEvent(new CustomEvent('mobileplayer:viewModeChanged', { detail: { mode: 'art' } }));

            // 앨범 아트(음성 모드) 전환:
            // 유튜브 영상 엔진으로 재생 중이었다면 현재 위치를 유지하며 네이티브 백그라운드 오디오 엔진으로 확실히 전환
            if (this.activeEngine === 'youtube') {
                let curSec = 0;
                if (this.ytPlayer && typeof this.ytPlayer.getCurrentTime === 'function') {
                    try { curSec = Math.floor(this.ytPlayer.getCurrentTime() || 0); } catch (e) {}
                }
                if (curSec <= 0 && this.lastYtCurrentTime > 0) {
                    curSec = Math.floor(this.lastYtCurrentTime);
                }
                if (curSec <= 0) {
                    curSec = Math.floor(this.getCurrentTime() || 0);
                }
                this.nativeCurrentTime = curSec;
                if (this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
                    try { this.ytPlayer.pauseVideo(); } catch (e) {}
                }
                if (window.AndroidBridge) {
                    this.activeEngine = 'native';
                    if (typeof window.AndroidBridge.setVideoModeNative === 'function') {
                        try { window.AndroidBridge.setVideoModeNative(false); } catch (e) {}
                    }
                    if (typeof window.AndroidBridge.playIndexWithSeekNative === 'function') {
                        try { window.AndroidBridge.playIndexWithSeekNative(this.queueIndex, curSec); } catch (e) {}
                    } else if (typeof window.AndroidBridge.playIndexNative === 'function') {
                        try { window.AndroidBridge.playIndexNative(this.queueIndex); } catch (e) {}
                    }
                } else if (this.audio) {
                    this.activeEngine = 'audio';
                    try {
                        this.audio.currentTime = curSec;
                        if (this.isPlaying) this.audio.play().catch(() => {});
                    } catch (e) {}
                }
            } else if (window.AndroidBridge && typeof window.AndroidBridge.setVideoModeNative === 'function') {
                try { window.AndroidBridge.setVideoModeNative(false); } catch (e) {}
            }
        }
        if (mode === 'video' && this.ytPlayer && typeof this.ytPlayer.setPlaybackQuality === 'function') {
            try { this.ytPlayer.setPlaybackQuality('default'); } catch (e) {}
        }
    }

    seekPercent(percent) {
        const dur = this.getDuration();
        if (dur > 0) {
            this.seek((percent / 100) * dur);
        }
    }

    setSabiMode(enabled) {
        this.sabiMode = !!enabled;
        if (window.AndroidBridge && typeof window.AndroidBridge.setSabiModeNative === 'function') {
            window.AndroidBridge.setSabiModeNative(this.sabiMode);
        }

        if (this.sabiMode && this.currentSong && this.currentSong.sabi && typeof this.currentSong.sabi.start === 'number') {
            const startSec = this.currentSong.sabi.start;
            this.seek(startSec);
            if (this.activeEngine === 'audio') {
                if (this.audio.paused && this.isPlaying) {
                    this.audio.play().catch(() => {});
                }
            } else if (this.activeEngine === 'youtube' && this.ytPlayer) {
                if (this.isPlaying && this.ytPlayer.playVideo) {
                    this.ytPlayer.playVideo();
                }
            }
        }
        window.dispatchEvent(new CustomEvent('mobileplayer:sabiModeChanged', {
            detail: { sabiMode: this.sabiMode }
        }));
        return this.sabiMode;
    }

    toggleSabiMode() {
        return this.setSabiMode(!this.sabiMode);
    }

    toggleShuffle() {
        this.isShuffle = !this.isShuffle;
        this._saveState();
        if (window.AndroidBridge && typeof window.AndroidBridge.setShuffleNative === 'function') {
            window.AndroidBridge.setShuffleNative(this.isShuffle);
        }
        window.dispatchEvent(new CustomEvent('mobileplayer:shuffleChanged', {
            detail: { isShuffle: this.isShuffle }
        }));
        return this.isShuffle;
    }

    toggleRepeat() {
        const modes = ['all', 'one', 'off'];
        const nextIdx = (modes.indexOf(this.repeatMode) + 1) % modes.length;
        this.repeatMode = modes[nextIdx];
        if (window.AndroidBridge && typeof window.AndroidBridge.setRepeatModeNative === 'function') {
            window.AndroidBridge.setRepeatModeNative(this.repeatMode);
        }
        window.dispatchEvent(new CustomEvent('mobileplayer:repeatChanged', {
            detail: { repeatMode: this.repeatMode }
        }));
        return this.repeatMode;
    }

    setQueue(songs, startIndex = 0, autoPlay = true) {
        if (!songs || songs.length === 0) return;
        this.queue = [...songs];
        this.queueIndex = Math.max(0, Math.min(startIndex, this.queue.length - 1));

        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));

        if (autoPlay) {
            this.playSong(this.queue[this.queueIndex], true, { forceSync: true });
            return;
        }

        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        this._saveState();
        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
        }
    }

    addToQueueNext(song) {
        if (!song) return;
        if (!this.queue || this.queue.length === 0) {
            this.setQueue([song], 0, true);
            return;
        }
        const insertIndex = Math.min(this.queue.length, this.queueIndex + 1);
        this.queue.splice(insertIndex, 0, song);
        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
        }
        this._saveState();
        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));
    }

    moveQueueItem(fromIndex, toIndex) {
        if (fromIndex < 0 || fromIndex >= this.queue.length || toIndex < 0 || toIndex >= this.queue.length) return;
        const currentPlaying = this.queue[this.queueIndex];
        const item = this.queue.splice(fromIndex, 1)[0];
        this.queue.splice(toIndex, 0, item);
        if (currentPlaying) {
            this.queueIndex = this.queue.indexOf(currentPlaying);
        }
        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex);
        }
        this._saveState();
        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));
    }

    removeFromQueue(index) {
        if (index < 0 || index >= this.queue.length) return;
        if (this.queue.length <= 1) {
            this.queue = [];
            this.queueIndex = 0;
            this.currentSong = null;
            this.audio.pause();
            this.audio.src = '';
            if (this.ytPlayer && this.ytPlayer.stopVideo) {
                try { this.ytPlayer.stopVideo(); } catch (e) {}
            }
            this._lastSyncedQueueSig = this._computeQueueSig(this.queue, 0);
            if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
                window.AndroidBridge.syncQueue(JSON.stringify(this.queue), 0);
            }
            this._saveState();
            window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
                detail: { queue: this.queue, index: this.queueIndex }
            }));
            return;
        }

        const isCurrent = index === this.queueIndex;
        this.queue.splice(index, 1);
        if (index < this.queueIndex) {
            this.queueIndex--;
        } else if (isCurrent) {
            if (this.queueIndex >= this.queue.length) this.queueIndex = 0;
            this.playSong(this.queue[this.queueIndex], true, { forceSync: true });
            return;
        }
        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex);
        }
        this._saveState();
        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));
    }

    clearQueue() {
        if (this.currentSong) {
            this.queue = [this.currentSong];
            this.queueIndex = 0;
        } else {
            this.queue = [];
            this.queueIndex = 0;
        }
        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex);
        }
        this._saveState();
        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));
    }

    playQueueIndex(index) {
        if (index < 0 || index >= this.queue.length) return;
        this.queueIndex = index;
        this.playSong(this.queue[this.queueIndex]);
    }

    playIndex(index) {
        this.playQueueIndex(index);
    }

    shuffleQueue() {
        if (!this.queue || this.queue.length <= 1) return;
        const currentSong = (this.queueIndex >= 0 && this.queueIndex < this.queue.length)
            ? this.queue[this.queueIndex]
            : this.queue[0];

        // 현재 재생 중인 곡을 제외한 나머지 대기열 곡들만 임의 셔플
        const remaining = this.queue.filter((_, idx) => idx !== this.queueIndex);
        for (let i = remaining.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [remaining[j], remaining[i]] = [remaining[i], remaining[j]];
        }

        // 현재 곡을 맨 앞에 배치하고 셔플된 나머지 곡들을 후속 대기열로 설정
        this.queue = [currentSong, ...remaining];
        this.queueIndex = 0;
        this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
        this._saveState();

        if (window.AndroidBridge && typeof window.AndroidBridge.syncQueue === 'function') {
            try { window.AndroidBridge.syncQueue(JSON.stringify(this.queue), this.queueIndex); } catch (e) {}
        }

        window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
            detail: { queue: this.queue, index: this.queueIndex }
        }));
    }

    // ===================================================================
    // AndroidBridge 네이티브 백그라운드 재생 서비스 실시간 수신 핸들러
    // ===================================================================
    playOnlineTrackFromNative(index) {
        if (!this.queue || this.queue.length === 0) return;
        if (document.hidden) {
            this.isPlaying = false;
            this._nativeFallbackActive = false;
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
                detail: { isPlaying: false }
            }));
            return;
        }
        if (index < 0 || index >= this.queue.length) index = 0;
        this.queueIndex = index;
        const song = this.queue[index];
        this.currentSong = song;
        this.isPlaying = true;
        this._nativeFallbackActive = true;
        if (window.StorageManager && this.currentSong && this.currentSong.id) {
            window.StorageManager.addToHistory(this.currentSong.id);
        }
        this._saveState();
        this._playWithYouTubeEngine(song);
        window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
            detail: { song: this.currentSong, isOffline: false }
        }));
        window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
            detail: { isPlaying: true }
        }));
    }

    onNativeTrackChanged(index) {
        if (this.playerViewMode === 'video') return;
        this._nativeFallbackActive = false;
        this.activeEngine = 'native';
        if (!this.queue || this.queue.length === 0) {
            this.syncFromNative();
            return;
        }
        if (index >= 0 && index < this.queue.length) {
            this.activeEngine = 'native';
            const isSameSong = (this.currentSong && this.queue[index] && this.currentSong.id === this.queue[index].id);
            this.queueIndex = index;
            this.currentSong = this.queue[index];
            this.isPlaying = true;

            // 안드로이드 네이티브 서비스에서 다음곡, 이전곡, 셔플, 자동 다음곡 등 재생 시 최근 감상 기록 실시간 저장
            if (window.StorageManager && this.currentSong && this.currentSong.id) {
                window.StorageManager.addToHistory(this.currentSong.id);
            }
            this._saveState();

            if (!isSameSong) {
                const startSec = (this.sabiMode && this.currentSong && this.currentSong.sabi && typeof this.currentSong.sabi.start === 'number')
                    ? this.currentSong.sabi.start
                    : 0;
                this.nativeCurrentTime = startSec;
                this.nativeDuration = this.currentSong ? (this.currentSong.duration || 0) : 0;
                const progress = this.nativeDuration > 0 ? (startSec / this.nativeDuration) * 100 : 0;
                window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
                    detail: {
                        currentTime: startSec,
                        duration: this.nativeDuration,
                        progress: progress
                    }
                }));
            }
            const isOffline = window.AndroidBridge && window.AndroidBridge.hasOfflineTrack ? window.AndroidBridge.hasOfflineTrack(this.currentSong.id, this.currentSong.youtubeId || '') : false;
            window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                detail: { song: this.currentSong, isOffline }
            }));
            window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
                detail: { isPlaying: true }
            }));
        }
    }

    onNativeStateChanged(isPlaying) {
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') return;
        this.activeEngine = 'native';
        this.isPlaying = !!isPlaying;
        window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
            detail: { isPlaying: this.isPlaying }
        }));
    }

    onNativeTimeUpdate(cur, dur) {
        if (this.playerViewMode === 'video' || this.activeEngine === 'youtube') return;
        this.activeEngine = 'native';
        this.nativeCurrentTime = Number(cur) || 0;
        this.nativeDuration = Number(dur) || 0;
        const progress = dur > 0 ? (cur / dur) * 100 : 0;
        window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
            detail: {
                currentTime: cur,
                duration: dur,
                progress: progress
            }
        }));
    }

    syncFromNative(forceAdoptQueue = false) {
        if ((this.playerViewMode === 'video' || this.activeEngine === 'youtube') && this.isPlaying) return false;
        if (!window.AndroidBridge || typeof window.AndroidBridge.getCurrentPlaybackState !== 'function') return false;
        try {
            const stateStr = window.AndroidBridge.getCurrentPlaybackState();
            const state = JSON.parse(stateStr);
            if (!state) return false;

            const nativeTrackId = state.trackId || state.currentTrackId || '';
            const curSongAtIdx = (this.queue && state.queueIndex >= 0 && state.queueIndex < this.queue.length)
                ? this.queue[state.queueIndex]
                : null;
            const trackMismatch = !!(nativeTrackId && (!curSongAtIdx || curSongAtIdx.id !== nativeTrackId));
            const shouldAdoptNativeQueue = !!(forceAdoptQueue || !this.queue || this.queue.length === 0 || trackMismatch);

            if (shouldAdoptNativeQueue && typeof window.AndroidBridge.getQueueJsonNative === 'function') {
                const qJson = window.AndroidBridge.getQueueJsonNative();
                if (qJson && qJson !== '[]') {
                    const parsedNativeQueue = JSON.parse(qJson);
                    if (Array.isArray(parsedNativeQueue) && parsedNativeQueue.length > 0) {
                        const allCatalog = (typeof window.getAllSongs === 'function') ? window.getAllSongs() : [];
                        const byId = new Map(allCatalog.map(s => [s.id, s]));
                        const byYt = new Map(allCatalog.map(s => [s.youtubeId, s]));
                        this.queue = parsedNativeQueue.map(nt => byId.get(nt.id) || (nt.youtubeId && byYt.get(nt.youtubeId)) || nt);
                    }
                }
            }

            let targetIdx = (typeof state.queueIndex === 'number') ? state.queueIndex : -1;
            if (nativeTrackId && this.queue && this.queue.length > 0) {
                if (targetIdx < 0 || targetIdx >= this.queue.length || this.queue[targetIdx]?.id !== nativeTrackId) {
                    const foundIdx = this.queue.findIndex(s => s && (s.id === nativeTrackId || s.youtubeId === nativeTrackId));
                    if (foundIdx >= 0) targetIdx = foundIdx;
                }
            }

            if (this.queue && targetIdx >= 0 && targetIdx < this.queue.length) {
                this.activeEngine = 'native';
                this.queueIndex = targetIdx;
                this.currentSong = this.queue[targetIdx];
                this.isPlaying = !!state.isPlaying;
                this.isUserPaused = !this.isPlaying;
                if (state.isPlaying || (state.position && state.position > 0)) {
                    this._hasStartedPlayback = true;
                }
                this._lastSyncedQueueSig = this._computeQueueSig(this.queue, this.queueIndex);
                this._saveState();

                if (state.isPlaying && window.StorageManager && this.currentSong && this.currentSong.id) {
                    window.StorageManager.addToHistory(this.currentSong.id);
                }

                window.dispatchEvent(new CustomEvent('mobileplayer:queueUpdated', {
                    detail: { queue: this.queue, index: this.queueIndex }
                }));

                const isOffline = window.AndroidBridge.hasOfflineTrack ? window.AndroidBridge.hasOfflineTrack(this.currentSong.id, this.currentSong.youtubeId || '') : false;
                this.isOfflinePlayback = !!isOffline;
                window.dispatchEvent(new CustomEvent('mobileplayer:trackChanged', {
                    detail: { song: this.currentSong, isOffline }
                }));
                window.dispatchEvent(new CustomEvent('mobileplayer:stateChanged', {
                    detail: { isPlaying: this.isPlaying }
                }));
                const cur = state.position || 0;
                const dur = state.duration || (this.currentSong ? this.currentSong.duration : 0);
                this.nativeCurrentTime = cur;
                this.nativeDuration = dur;
                const progress = dur > 0 ? (cur / dur) * 100 : 0;
                window.dispatchEvent(new CustomEvent('mobileplayer:timeUpdate', {
                    detail: { currentTime: cur, duration: dur, progress }
                }));
                return true;
            }
        } catch (e) {
            console.warn('[MobilePlayer] syncFromNative error:', e);
        }
        return false;
    }

    // 오디오 디스크 캐시 및 설정 연동
    getAudioCacheSize() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getAudioCacheSize === 'function') {
            try {
                return window.AndroidBridge.getAudioCacheSize();
            } catch (e) {
                return 0;
            }
        }
        return 0;
    }

    clearAudioCache() {
        if (window.AndroidBridge && typeof window.AndroidBridge.clearAudioCache === 'function') {
            try {
                window.AndroidBridge.clearAudioCache();
                return true;
            } catch (e) {
                return false;
            }
        }
        return false;
    }

    setCrossfadeEnabled(enabled) {
        const en = !!enabled;
        const savedSec = Math.max(3, Math.min(15, parseInt(localStorage.getItem('stellplay_crossfade_sec') || '5', 10) || 5));
        localStorage.setItem('stellplay_crossfade_enabled', en ? 'true' : 'false');
        if (window.AndroidBridge && typeof window.AndroidBridge.setCrossfadeEnabled === 'function') {
            try {
                window.AndroidBridge.setCrossfadeEnabled(en);
            } catch (e) {}
        }
        if (en && window.AndroidBridge && typeof window.AndroidBridge.setCrossfadeDuration === 'function') {
            try {
                window.AndroidBridge.setCrossfadeDuration(savedSec);
            } catch (e) {}
        }
        if (window.StorageManager && typeof window.StorageManager.setSetting === 'function') {
            try {
                window.StorageManager.setSetting('crossfade', en ? savedSec : 0);
            } catch (e) {}
        }
    }

    isCrossfadeEnabled() {
        if (window.AndroidBridge && typeof window.AndroidBridge.isCrossfadeEnabled === 'function') {
            try {
                return !!window.AndroidBridge.isCrossfadeEnabled();
            } catch (e) {}
        }
        return localStorage.getItem('stellplay_crossfade_enabled') !== 'false';
    }

    setCrossfade(sec) {
        const s = Math.max(3, Math.min(15, Number(sec) || 5));
        localStorage.setItem('stellplay_crossfade_sec', String(s));
        if (window.AndroidBridge && typeof window.AndroidBridge.setCrossfadeDuration === 'function') {
            try {
                window.AndroidBridge.setCrossfadeDuration(s);
            } catch (e) {}
        }
        if (this.isCrossfadeEnabled() && window.StorageManager && typeof window.StorageManager.setSetting === 'function') {
            try {
                window.StorageManager.setSetting('crossfade', s);
            } catch (e) {}
        }
    }

    getCrossfade() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getCrossfadeDuration === 'function') {
            try {
                return Math.max(3, Math.min(15, parseInt(window.AndroidBridge.getCrossfadeDuration(), 10) || 5));
            } catch (e) {}
        }
        return Math.max(3, Math.min(15, parseInt(localStorage.getItem('stellplay_crossfade_sec') || '5', 10) || 5));
    }

    setAudioQuality(mode) {
        const validModes = ['data_saver', 'wifi_only', 'high_always'];
        const m = validModes.includes(mode) ? mode : 'data_saver';
        localStorage.setItem('stellplay_audio_quality', m);
        if (window.AndroidBridge && typeof window.AndroidBridge.setAudioQualityMode === 'function') {
            try {
                window.AndroidBridge.setAudioQualityMode(m);
            } catch (e) {}
        }
    }

    getAudioQuality() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getAudioQualityMode === 'function') {
            try {
                return window.AndroidBridge.getAudioQualityMode();
            } catch (e) {}
        }
        return localStorage.getItem('stellplay_audio_quality') || 'data_saver';
    }

    setDataSaver(enabled) {
        this.setAudioQuality(enabled ? 'data_saver' : 'high_always');
    }

    isDataSaver() {
        return this.getAudioQuality() === 'data_saver';
    }

    showToast(message) {
        window.dispatchEvent(new CustomEvent('mobileplayer:toast', { detail: { message } }));
    }
}

window.MobilePlayer = MobilePlayer;
