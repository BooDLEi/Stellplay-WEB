/**
 * StellPlay - 로컬 스토리지 관리 모듈
 * 즐겨찾기(하트), 플레이리스트 생성/편집, 최근 재생 기록, 플레이어 설정
 */

const STORAGE_KEYS = {
    FAVORITES: 'stellplay_favorites',
    PLAYLISTS: 'stellplay_playlists',
    HISTORY: 'stellplay_history',
    SETTINGS: 'stellplay_settings',
    LAST_STATE: 'stellplay_last_state',
    SONG_OVERRIDES: 'stellplay_song_overrides',
    AUTO_SONGS: 'stellplay_auto_songs',
    LAST_SYNC: 'stellplay_last_sync'
};

const StorageManager = {
    // 인메모리 캐시 (매 프레임/렌더링마다 localStorage JSON.parse 반복 호출 완벽 제거)
    _memCache: {
        favorites: null,
        playlists: null,
        history: null,
        settings: null,
        customSabis: null,
        customSongs: null,
        songOverrides: null,
        autoSongs: null,
        hiddenSongs: null
    },

    _invalidate(cacheKey, affectsCatalog = false) {
        if (cacheKey && Object.prototype.hasOwnProperty.call(this._memCache, cacheKey)) {
            this._memCache[cacheKey] = null;
        }
        if (affectsCatalog && typeof window !== 'undefined' && typeof window.invalidateSongsCache === 'function') {
            window.invalidateSongsCache();
        }
    },

    // --- 즐겨찾기 (Favorites) ---
    getFavorites() {
        if (this._memCache.favorites !== null) return this._memCache.favorites;
        try {
            const data = localStorage.getItem(STORAGE_KEYS.FAVORITES);
            this._memCache.favorites = data ? JSON.parse(data) : [];
        } catch (e) {
            this._memCache.favorites = [];
        }
        return this._memCache.favorites;
    },

    isFavorite(songId) {
        const favs = this.getFavorites();
        return favs.includes(songId);
    },

    toggleFavorite(songId) {
        const favs = [...this.getFavorites()];
        const index = favs.indexOf(songId);
        let isFav = false;
        if (index > -1) {
            favs.splice(index, 1);
            isFav = false;
        } else {
            favs.unshift(songId);
            isFav = true;
        }
        this._memCache.favorites = favs;
        localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
        window.dispatchEvent(new CustomEvent('stellplay:favoritesUpdated', { detail: { songId, isFavorite: isFav } }));
        this.triggerServerBackup();
        return isFav;
    },

    // --- 플레이리스트 (Playlists) & 최근 감상한 곡 기록 ---
    getHistoryPlaylist() {
        const hist = this.getHistory();
        return {
            id: 'pl-history',
            name: '최근 감상한 곡',
            isHistory: true,
            isPermanent: true,
            createdAt: null,
            songIds: hist
        };
    },

    getPlaylists(includeHistory = true) {
        try {
            let userLists = this._memCache.playlists;
            if (userLists === null) {
                const data = localStorage.getItem(STORAGE_KEYS.PLAYLISTS);
                if (!data) {
                    // 기본 추천 플레이리스트 자동 초기화 (이모지 미포함)
                    userLists = [
                        {
                            id: 'pl-originals',
                            name: '스텔라이브 명곡 오리지널선',
                            createdAt: new Date().toISOString(),
                            songIds: ['stel-milkyway', 'yuni-how-to-be-mine', 'kanna-the-last-flower', 'stel-stars-align', 'stel-our-tales', 'stel-hit-on-shot']
                        },
                        {
                            id: 'pl-chill',
                            name: '감성 충만 힐링 트랙',
                            createdAt: new Date().toISOString(),
                            songIds: ['stel-dear-my-fairy', 'hina-dream-signal', 'mashiro-spring-dream', 'tabi-journey', 'stel-heart-score']
                        }
                    ];
                    localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(userLists));
                } else {
                    const rawParsed = JSON.parse(data);
                    const parsedArr = Array.isArray(rawParsed) ? rawParsed : [];
                    userLists = parsedArr
                        .filter(p => p && typeof p === 'object' && p.id && p.id !== 'pl-history' && !p.isHistory)
                        .map(p => ({
                            ...p,
                            name: String(p.name || '이름 없는 플레이리스트').trim() || '이름 없는 플레이리스트',
                            songIds: Array.isArray(p.songIds) ? p.songIds.filter(Boolean) : []
                        }));
                    let healed = !Array.isArray(rawParsed);
                    userLists.forEach(p => {
                        if (p.id === 'pl-originals' && typeof p.name === 'string' && /^✨\s*/.test(p.name)) {
                            p.name = p.name.replace(/^✨\s*/, '').trim() || '스텔라이브 명곡 오리지널선';
                            healed = true;
                        } else if (p.id === 'pl-chill' && typeof p.name === 'string' && /^🌙\s*/.test(p.name)) {
                            p.name = p.name.replace(/^🌙\s*/, '').trim() || '감성 충만 힐링 트랙';
                            healed = true;
                        }
                    });
                    if (healed) {
                        try { localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(userLists)); } catch (_) {}
                    }
                }
                this._memCache.playlists = userLists;
            }

            if (includeHistory) {
                return [this.getHistoryPlaylist(), ...userLists];
            }
            return [...userLists];
        } catch (e) {
            if (includeHistory) return [this.getHistoryPlaylist()];
            return [];
        }
    },

    createPlaylist(name, songIds = []) {
        if (!name || !name.trim()) return null;
        const playlists = [...this.getPlaylists(false)];
        const newPlaylist = {
            id: 'pl-' + Date.now(),
            name: name.trim(),
            createdAt: new Date().toISOString(),
            songIds: Array.isArray(songIds) ? [...songIds] : []
        };
        playlists.push(newPlaylist);
        this._memCache.playlists = playlists;
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        this.triggerServerBackup();
        return newPlaylist;
    },

    deletePlaylist(playlistId) {
        if (playlistId === 'pl-history') return false; // 최근 감상 기록은 영구 고정으로 삭제 불가
        let playlists = this.getPlaylists(false).filter(p => p.id !== playlistId);
        this._memCache.playlists = playlists;
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        this.triggerServerBackup();
        return true;
    },

    addSongToPlaylist(playlistId, songId) {
        return this.addSongsToPlaylist(playlistId, [songId]) > 0;
    },

    addSongsToPlaylist(playlistId, newSongIds) {
        if (playlistId === 'pl-history') return 0; // 기록용 재생목록에는 외부에서 임의 추가 불가
        if (!Array.isArray(newSongIds) || newSongIds.length === 0) return 0;

        if (playlistId === 'pl-favorites') {
            const favs = [...this.getFavorites()];
            let added = 0;
            newSongIds.forEach(id => {
                if (!favs.includes(id)) {
                    favs.unshift(id);
                    added++;
                }
            });
            if (added > 0) {
                this._memCache.favorites = favs;
                localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
                window.dispatchEvent(new CustomEvent('stellplay:favoritesUpdated'));
                this.triggerServerBackup();
            }
            return added;
        }

        const playlists = this.getPlaylists(false);
        const pl = playlists.find(p => p.id === playlistId);
        if (pl) {
            if (!Array.isArray(pl.songIds)) pl.songIds = [];
            let addedCount = 0;
            newSongIds.forEach(id => {
                if (id && !pl.songIds.includes(id)) {
                    pl.songIds.push(id);
                    addedCount++;
                }
            });
            if (addedCount > 0) {
                this._memCache.playlists = playlists;
                localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
                window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
                this.triggerServerBackup();
            }
            return addedCount;
        }
        return 0;
    },

    removeSongFromPlaylist(playlistId, songId) {
        if (playlistId === 'pl-history') {
            return this.removeFromHistory(songId);
        }
        if (playlistId === 'pl-favorites' || playlistId === 'card-playlist-favorites') {
            if (this.isFavorite(songId)) {
                this.toggleFavorite(songId);
                return true;
            }
            return false;
        }
        const playlists = this.getPlaylists(false);
        const pl = playlists.find(p => p.id === playlistId);
        if (pl) {
            pl.songIds = (Array.isArray(pl.songIds) ? pl.songIds : []).filter(id => id !== songId);
            this._memCache.playlists = playlists;
            localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
            window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
            this.triggerServerBackup();
            return true;
        }
        return false;
    },

    reorderPlaylistSongs(playlistId, fromIndex, toIndex) {
        if (playlistId === 'pl-favorites' || playlistId === 'card-playlist-favorites') {
            const favs = [...this.getFavorites()];
            if (fromIndex >= 0 && fromIndex < favs.length && toIndex >= 0 && toIndex < favs.length) {
                const [moved] = favs.splice(fromIndex, 1);
                favs.splice(toIndex, 0, moved);
                this._memCache.favorites = favs;
                localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
                window.dispatchEvent(new CustomEvent('stellplay:favoritesUpdated'));
                this.triggerServerBackup();
                return true;
            }
            return false;
        }
        const playlists = this.getPlaylists(false);
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl || !Array.isArray(pl.songIds)) return false;
        if (fromIndex >= 0 && fromIndex < pl.songIds.length && toIndex >= 0 && toIndex < pl.songIds.length) {
            const [moved] = pl.songIds.splice(fromIndex, 1);
            pl.songIds.splice(toIndex, 0, moved);
            this._memCache.playlists = playlists;
            localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
            window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
            this.triggerServerBackup();
            return true;
        }
        return false;
    },

    renamePlaylist(playlistId, newName) {
        if (!playlistId || playlistId === 'pl-history') return false;
        const trimmed = typeof newName === 'string' ? newName.trim() : '';
        if (!trimmed) return false;
        const playlists = this.getPlaylists(false);
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl) return false;
        pl.name = trimmed;
        this._memCache.playlists = playlists;
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        this.triggerServerBackup();
        return true;
    },

    reorderPlaylistSongsById(playlistId, fromSongId, toSongId, insertAfter = false) {
        if (!playlistId || !fromSongId || !toSongId || fromSongId === toSongId) return false;
        const playlists = this.getPlaylists(false);
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl || !Array.isArray(pl.songIds)) return false;
        const fromIdx = pl.songIds.indexOf(fromSongId);
        if (fromIdx === -1 || !pl.songIds.includes(toSongId)) return false;
        const [moved] = pl.songIds.splice(fromIdx, 1);
        const targetIdx = pl.songIds.indexOf(toSongId);
        if (targetIdx === -1) {
            pl.songIds.splice(fromIdx, 0, moved);
            return false;
        }
        pl.songIds.splice(targetIdx + (insertAfter ? 1 : 0), 0, moved);
        this._memCache.playlists = playlists;
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        this.triggerServerBackup();
        return true;
    },

    // --- 최근 재생 기록 (History, 최대 100곡) ---
    getHistory() {
        if (this._memCache.history !== null) return this._memCache.history;
        try {
            const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
            this._memCache.history = data ? JSON.parse(data) : [];
        } catch (e) {
            this._memCache.history = [];
        }
        return this._memCache.history;
    },

    addToHistory(songId) {
        if (!songId) return;
        let hist = this.getHistory().filter(id => id !== songId);
        hist.unshift(songId);
        if (hist.length > 100) hist = hist.slice(0, 100); // 최대 100곡 보관
        this._memCache.history = hist;
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(hist));
        window.dispatchEvent(new CustomEvent('stellplay:historyUpdated', { detail: { songId, history: hist } }));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        this.triggerServerBackup();
    },

    removeFromHistory(songId) {
        const prev = this.getHistory();
        const hist = prev.filter(id => id !== songId);
        if (hist.length !== prev.length) {
            this._memCache.history = hist;
            localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(hist));
            window.dispatchEvent(new CustomEvent('stellplay:historyUpdated', { detail: { removedSongId: songId, history: hist } }));
            window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
            return true;
        }
        return false;
    },

    clearHistory() {
        this._memCache.history = [];
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify([]));
        window.dispatchEvent(new CustomEvent('stellplay:historyUpdated', { detail: { history: [] } }));
        window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
        return true;
    },

    normalizeCrossfadeSec(val) {
        const n = Number(val);
        if (!Number.isFinite(n) || n <= 0) return 0;
        return Math.max(3, Math.min(15, Math.round(n)));
    },

    // --- 플레이어 설정 및 상태 (Settings) ---
    getSettings() {
        if (this._memCache.settings !== null) return this._memCache.settings;
        try {
            const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            this._memCache.settings = data ? JSON.parse(data) : {
                volume: 50,
                repeatMode: 'all', // 'off', 'all', 'one'
                isShuffle: false,
                sabiMode: false,
                crossfade: 5,
                engineMode: 'audio',
                sabiDuration: 35,
                activeMemberTheme: 'all',
                theme: 'dark'
            };
        } catch (e) {
            this._memCache.settings = {
                volume: 50,
                repeatMode: 'all',
                isShuffle: false,
                sabiMode: false,
                crossfade: 5,
                engineMode: 'audio',
                sabiDuration: 35,
                activeMemberTheme: 'all',
                theme: 'dark'
            };
        }
        return this._memCache.settings;
    },

    saveSettings(partialSettings) {
        try {
            const current = this.getSettings();
            const updated = { ...current, ...partialSettings };
            this._memCache.settings = updated;
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
            this.triggerServerBackup();
            return updated;
        } catch (e) {
            return null;
        }
    },

    setSetting(key, value) {
        return this.saveSettings({ [key]: value });
    },

    // --- 사용자 맞춤 사비 (Custom Sabi) ---
    getCustomSabis() {
        if (this._memCache.customSabis !== null) return this._memCache.customSabis;
        try {
            const data = localStorage.getItem('stellplay_custom_sabi');
            const parsed = data ? JSON.parse(data) : {};
            const sabis = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
            // 레거시 오타 키(stellplay_custom_sabis) 1회 안전 병합 및 제거
            const legacyRaw = localStorage.getItem('stellplay_custom_sabis');
            if (legacyRaw) {
                try {
                    const legacyObj = JSON.parse(legacyRaw);
                    if (legacyObj && typeof legacyObj === 'object' && !Array.isArray(legacyObj)) {
                        let merged = false;
                        for (const k of Object.keys(legacyObj)) {
                            if (!Object.prototype.hasOwnProperty.call(sabis, k)) {
                                sabis[k] = legacyObj[k];
                                merged = true;
                            }
                        }
                        if (merged) {
                            localStorage.setItem('stellplay_custom_sabi', JSON.stringify(sabis));
                        }
                    }
                } catch (_) {}
                localStorage.removeItem('stellplay_custom_sabis');
            }
            this._memCache.customSabis = sabis;
        } catch (e) {
            this._memCache.customSabis = {};
        }
        return this._memCache.customSabis;
    },

    saveCustomSabi(songId, sabiObj) {
        try {
            const sabis = { ...this.getCustomSabis(), [songId]: sabiObj };
            this._memCache.customSabis = sabis;
            localStorage.setItem('stellplay_custom_sabi', JSON.stringify(sabis));
            if (typeof window !== 'undefined' && typeof window.invalidateSongsCache === 'function') {
                window.invalidateSongsCache();
            }
            window.dispatchEvent(new CustomEvent('stellplay:sabiUpdated', { detail: { songId, sabi: sabiObj } }));
            this.triggerServerBackup();
            return sabiObj;
        } catch (e) {
            console.error('Failed to save custom sabi', e);
            return null;
        }
    },

    deleteCustomSabi(songId) {
        try {
            const sabis = { ...this.getCustomSabis() };
            if (Object.prototype.hasOwnProperty.call(sabis, songId)) {
                delete sabis[songId];
            }
            this._memCache.customSabis = sabis;
            localStorage.setItem('stellplay_custom_sabi', JSON.stringify(sabis));
            if (typeof window !== 'undefined' && typeof window.invalidateSongsCache === 'function') {
                window.invalidateSongsCache();
            }
            window.dispatchEvent(new CustomEvent('stellplay:sabiUpdated', { detail: { songId, sabi: null } }));
            this.triggerServerBackup();
            return true;
        } catch (e) {
            console.error('Failed to delete custom sabi', e);
            return false;
        }
    },

    // --- 사용자 직접 추가 곡 (Custom Songs) ---
    getCustomSongs() {
        if (this._memCache.customSongs !== null) return this._memCache.customSongs;
        try {
            const data = localStorage.getItem('stellplay_custom_songs');
            this._memCache.customSongs = data ? JSON.parse(data) : [];
        } catch (e) {
            this._memCache.customSongs = [];
        }
        return this._memCache.customSongs;
    },

    addCustomSong(song) {
        try {
            const songs = [song, ...this.getCustomSongs()];
            this._memCache.customSongs = songs;
            localStorage.setItem('stellplay_custom_songs', JSON.stringify(songs));
            this._invalidate(null, true);
            this.triggerServerBackup();
            return true;
        } catch (e) {
            console.error('Failed to save custom song', e);
            return false;
        }
    },

    deleteCustomSong(songId) {
        try {
            const songs = this.getCustomSongs().filter(s => s.id !== songId);
            this._memCache.customSongs = songs;
            localStorage.setItem('stellplay_custom_songs', JSON.stringify(songs));
            this._invalidate(null, true);
            this.triggerServerBackup();
            return true;
        } catch (e) {
            return false;
        }
    },

    // --- 곡 정보 사용자 직접 수정 (Song Metadata Overrides) ---
    getSongOverrides() {
        if (this._memCache.songOverrides !== null) return this._memCache.songOverrides;
        try {
            const data = localStorage.getItem(STORAGE_KEYS.SONG_OVERRIDES);
            const parsed = data ? JSON.parse(data) : {};
            let healed = false;
            for (const k of Object.keys(parsed)) {
                const ov = parsed[k];
                if (ov && typeof ov.title === 'string') {
                    if (/打上花火\s*\(\s*쏘아올린\s*불꽃\s*\)|^쏘아올린\s*불꽃$|^타상연화$/i.test(ov.title.trim())) {
                        ov.title = '打上花火 (타상연화)';
                        healed = true;
                    } else if (/^혁명도중$|^革命道中$/i.test(ov.title.trim())) {
                        ov.title = '革命道中 (혁명도중)';
                        healed = true;
                    }
                }
            }
            if (healed) {
                try { localStorage.setItem(STORAGE_KEYS.SONG_OVERRIDES, JSON.stringify(parsed)); } catch (e) {}
            }
            this._memCache.songOverrides = parsed;
            return parsed;
        } catch (e) {
            this._memCache.songOverrides = {};
            return {};
        }
    },

    saveSongOverride(songId, overrideData) {
        try {
            const overrides = { ...this.getSongOverrides() };
            overrides[songId] = { ...(overrides[songId] || {}), ...overrideData };
            this._memCache.songOverrides = overrides;
            localStorage.setItem(STORAGE_KEYS.SONG_OVERRIDES, JSON.stringify(overrides));
            this._invalidate(null, true);
            window.dispatchEvent(new CustomEvent('stellplay:songOverrideUpdated', {
                detail: { songId, override: overrides[songId] }
            }));
            this.triggerServerBackup();
            return overrides[songId];
        } catch (e) {
            console.error('Failed to save song override', e);
            return null;
        }
    },

    resetSongOverride(songId) {
        try {
            const overrides = { ...this.getSongOverrides() };
            if (overrides[songId]) {
                delete overrides[songId];
                this._memCache.songOverrides = overrides;
                localStorage.setItem(STORAGE_KEYS.SONG_OVERRIDES, JSON.stringify(overrides));
                this._invalidate(null, true);
                window.dispatchEvent(new CustomEvent('stellplay:songOverrideReset', {
                    detail: { songId }
                }));
                this.triggerServerBackup();
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    // --- 백그라운드 자동 감지 신곡 (Auto-Detected Songs) ---
    getAutoDetectedSongs() {
        if (this._memCache.autoSongs !== null) return this._memCache.autoSongs;
        try {
            const data = localStorage.getItem(STORAGE_KEYS.AUTO_SONGS);
            if (!data) {
                this._memCache.autoSongs = [];
                return [];
            }
            let songs = JSON.parse(data);
            if (!Array.isArray(songs)) {
                this._memCache.autoSongs = [];
                return [];
            }
            songs = songs.map(s => {
                if (s && s.title && (s.title.includes('Where Stars Begin') || s.title.includes('Where stars begin') || s.id === 'auto-EKEts5IShas')) {
                    s.title = '별이 시작되는 곳';
                } else if (s && s.title && typeof window !== 'undefined' && typeof window.cleanAndKoreanizeTitle === 'function') {
                    s.title = window.cleanAndKoreanizeTitle(s.title, s.rawTitle || '');
                } else if (s && s.title && /타상연화|打上花火|쏘아올린\s*불꽃/i.test(s.title)) {
                    s.title = '打上花火 (타상연화)';
                } else if (s && s.title && /혁명도중|革命道中/i.test(s.title)) {
                    s.title = '革命道中 (혁명도중)';
                }
                return s;
            });

            const isNonMusicTrack = (s) => {
                if (!s) return true;
                const dur = parseInt(s.duration, 10) || 0;
                if (dur > 600) return true;
                const title = (s.title || '').toLowerCase();
                const rawTitle = (s.rawTitle || '').toLowerCase();
                const combined = `${title} ${rawTitle}`;
                const nonSongKeywords = [
                    'hot clip', 'hotclip', 'hot-clip', 'stellar hot', 'stella hot', 'stellive hot',
                    '핫클립', '[클립]', '(클립)', 'clip]', '[clip',
                    '주년', '기념 방송', '기념방송', '다시보기', '풀영상', '풀버전', '잡담', '공지', '안내',
                    '하이라이트', 'highlight', '비하인드', 'behind', 'q&a', 'qna', 'vlog', '브이로그',
                    'asmr', '라디오', '전야제', '콘서트', '신규 의상', '신의상', '수영복', '여름 휴가',
                    '여름휴가', '의상 공개', '티저', 'teaser', 'trailer', '트레일러'
                ];
                return nonSongKeywords.some(kw => combined.includes(kw));
            };

            const defaultYtIds = (typeof window !== 'undefined' && Array.isArray(window.DEFAULT_SONGS))
                ? new Set(window.DEFAULT_SONGS.map(s => s.youtubeId).filter(Boolean))
                : null;
            const defaultIds = (typeof window !== 'undefined' && Array.isArray(window.DEFAULT_SONGS))
                ? new Set(window.DEFAULT_SONGS.map(s => s.id).filter(Boolean))
                : null;
            const seenYt = new Set();
            const filtered = songs.filter(s => {
                if (isNonMusicTrack(s)) return false;
                const ytid = s.youtubeId || (s.id && s.id.startsWith('auto-') ? s.id.replace('auto-', '') : null);
                if (ytid && defaultYtIds && defaultYtIds.has(ytid)) return false;
                if (s.id && defaultIds && defaultIds.has(s.id)) return false;
                if (ytid && seenYt.has(ytid)) return false;
                if (ytid) seenYt.add(ytid);
                return true;
            });
            if (filtered.length !== songs.length) {
                localStorage.setItem(STORAGE_KEYS.AUTO_SONGS, JSON.stringify(filtered));
                songs = filtered;
            }
            this._memCache.autoSongs = songs;
            return songs;
        } catch (e) {
            this._memCache.autoSongs = [];
            return [];
        }
    },

    addAutoDetectedSongs(newSongs) {
        if (!newSongs || newSongs.length === 0) return [];
        try {
            const isNonMusicTrack = (s) => {
                if (!s) return true;
                const dur = parseInt(s.duration, 10) || 0;
                if (dur > 600) return true;
                const title = (s.title || '').toLowerCase();
                const rawTitle = (s.rawTitle || '').toLowerCase();
                const combined = `${title} ${rawTitle}`;
                const nonSongKeywords = [
                    'hot clip', 'hotclip', 'hot-clip', 'stellar hot', 'stella hot', 'stellive hot',
                    '핫클립', '[클립]', '(클립)', 'clip]', '[clip',
                    '주년', '기념 방송', '기념방송', '다시보기', '풀영상', '풀버전', '잡담', '공지', '안내',
                    '하이라이트', 'highlight', '비하인드', 'behind', 'q&a', 'qna', 'vlog', '브이로그',
                    'asmr', '라디오', '전야제', '콘서트', '신규 의상', '신의상', '수영복', '여름 휴가',
                    '여름휴가', '의상 공개', '티저', 'teaser', 'trailer', '트레일러'
                ];
                return nonSongKeywords.some(kw => combined.includes(kw));
            };

            const current = this.getAutoDetectedSongs();
            const existingIds = new Set(current.map(s => s.id));
            const existingYtIds = new Set(current.map(s => s.youtubeId).filter(Boolean));

            if (typeof window !== 'undefined' && Array.isArray(window.DEFAULT_SONGS)) {
                window.DEFAULT_SONGS.forEach(s => {
                    if (s.id) existingIds.add(s.id);
                    if (s.youtubeId) existingYtIds.add(s.youtubeId);
                });
            }

            const toAdd = [];
            for (const s of newSongs) {
                if (isNonMusicTrack(s)) continue;
                const ytid = s.youtubeId || (s.id && s.id.startsWith('auto-') ? s.id.replace('auto-', '') : s.id);
                const sid = s.id || `auto-${ytid}`;
                if (!existingIds.has(sid) && (!ytid || !existingYtIds.has(ytid))) {
                    existingIds.add(sid);
                    if (ytid) existingYtIds.add(ytid);
                    toAdd.push({ ...s, id: sid, youtubeId: ytid, isAutoAdded: true });
                }
            }
            if (toAdd.length > 0) {
                const updated = [...toAdd, ...current];
                this._memCache.autoSongs = updated;
                localStorage.setItem(STORAGE_KEYS.AUTO_SONGS, JSON.stringify(updated));
                this._invalidate(null, true);
                window.dispatchEvent(new CustomEvent('stellplay:newSongsAdded', {
                    detail: { addedSongs: toAdd }
                }));
            }
            return toAdd;
        } catch (e) {
            console.error('Failed to save auto-detected songs', e);
            return [];
        }
    },

    // --- 동기화 쿨다운 타임스탬프 (12시간) ---
    getLastSyncTime() {
        try {
            const t = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
            return t ? parseInt(t, 10) : 0;
        } catch (e) {
            return 0;
        }
    },

    setLastSyncTime(timestamp = Date.now()) {
        try {
            localStorage.setItem(STORAGE_KEYS.LAST_SYNC, timestamp.toString());
        } catch (e) {}
    },

    // --- 숨긴 곡 목록 (Hidden / Deleted Songs) ---
    getHiddenSongs() {
        if (this._memCache.hiddenSongs !== null) return this._memCache.hiddenSongs;
        try {
            const data = localStorage.getItem('stellplay_hidden_songs');
            this._memCache.hiddenSongs = data ? JSON.parse(data) : [];
        } catch (e) {
            this._memCache.hiddenSongs = [];
        }
        return this._memCache.hiddenSongs;
    },

    hideSong(songId) {
        try {
            const list = [...this.getHiddenSongs()];
            if (!list.includes(songId)) {
                list.push(songId);
                this._memCache.hiddenSongs = list;
                localStorage.setItem('stellplay_hidden_songs', JSON.stringify(list));
                this._invalidate(null, true);
                window.dispatchEvent(new CustomEvent('stellplay:songHidden', { detail: { songId } }));
                this.triggerServerBackup();
            }
            return true;
        } catch (e) {
            return false;
        }
    },

    unhideSong(songId) {
        try {
            const list = this.getHiddenSongs().filter(id => id !== songId);
            this._memCache.hiddenSongs = list;
            localStorage.setItem('stellplay_hidden_songs', JSON.stringify(list));
            this._invalidate(null, true);
            window.dispatchEvent(new CustomEvent('stellplay:songUnhidden', { detail: { songId } }));
            this.triggerServerBackup();
            return true;
        } catch (e) {
            return false;
        }
    },

    restoreAllHiddenSongs() {
        try {
            this._memCache.hiddenSongs = [];
            localStorage.removeItem('stellplay_hidden_songs');
            this._invalidate(null, true);
            window.dispatchEvent(new CustomEvent('stellplay:allHiddenSongsRestored'));
            this.triggerServerBackup();
            return true;
        } catch (e) {
            return false;
        }
    },

    // --- 서버 파일 동기화 & 영구 백업 (/api/health, /api/user-data) ---
    _backupTimer: null,
    _localServerAvailable: null,
    _localServerProbePromise: null,
    _localServerHealth: null,
    _initialServerUserData: null,
    _serverSyncReady: false,
    _pendingBackupAfterSync: false,
    _sessionToken: null,
    _pywebviewTokenHookBound: false,

    _bindPywebviewTokenHook() {
        if (this._pywebviewTokenHookBound || typeof window === 'undefined') return;
        this._pywebviewTokenHookBound = true;
        const readBridgeToken = () => {
            try {
                if (window.pywebview && window.pywebview.api && typeof window.pywebview.api.get_session_token === 'function') {
                    Promise.resolve(window.pywebview.api.get_session_token()).then((tok) => {
                        if (typeof tok === 'string' && tok.trim() && !this._sessionToken) {
                            this._sessionToken = tok.trim();
                        }
                    }).catch(() => {});
                }
            } catch (_) {}
        };
        if (window.pywebview) readBridgeToken();
        window.addEventListener('pywebviewready', readBridgeToken);
    },

    getLocalSessionToken() {
        if (this._sessionToken) return this._sessionToken;
        try {
            if (typeof document !== 'undefined') {
                const meta = document.querySelector('meta[name="stellplay-session-token"]');
                const val = meta ? (meta.getAttribute('content') || '').trim() : '';
                if (val) {
                    this._sessionToken = val;
                    return val;
                }
            }
        } catch (_) {}
        this._bindPywebviewTokenHook();
        return null;
    },

    getLocalAuthHeaders(extra = {}) {
        const headers = { ...extra };
        const token = this.getLocalSessionToken();
        if (token) {
            headers['X-StellPlay-Token'] = token;
        }
        return headers;
    },

    isLocalServerConfirmed() {
        return this._localServerAvailable === true;
    },

    markLocalServerUnavailable() {
        this._localServerAvailable = false;
        this._localServerHealth = null;
        this._initialServerUserData = null;
        this._serverSyncReady = true;
    },

    async recheckLocalServerHealth() {
        const host = window.location.hostname;
        const proto = window.location.protocol;
        const isLocalOrigin = (proto === 'http:' || proto === 'https:') && (host === 'localhost' || host === '127.0.0.1');
        if (!isLocalOrigin) {
            this.markLocalServerUnavailable();
            return false;
        }
        try {
            const fetchOpts = { cache: 'no-store' };
            if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
                fetchOpts.signal = AbortSignal.timeout(2000);
            }
            const resp = await fetch('/api/health', fetchOpts);
            const ctype = (resp.headers.get('content-type') || '').toLowerCase();
            if (resp.ok && ctype.includes('application/json')) {
                const data = await resp.json();
                if (data && data.ok === true) {
                    this._localServerHealth = data;
                    this._localServerAvailable = true;
                    return true;
                }
            }
            if (resp.status === 404) {
                // 구버전 서버 호환: /api/user-data로 생존 확인
                const r2 = await fetch('/api/user-data', fetchOpts);
                const ct2 = (r2.headers.get('content-type') || '').toLowerCase();
                if (r2.ok && ct2.includes('application/json')) {
                    this._localServerAvailable = true;
                    return true;
                }
            }
        } catch (_) {}
        this.markLocalServerUnavailable();
        return false;
    },

    async probeLocalServer(force = false) {
        if (force) {
            this._localServerAvailable = null;
        }
        if (this._localServerAvailable !== null) {
            return this._localServerAvailable;
        }
        if (this._localServerProbePromise) {
            return this._localServerProbePromise;
        }
        const host = window.location.hostname;
        const proto = window.location.protocol;
        const isLocalOrigin = (proto === 'http:' || proto === 'https:') && (host === 'localhost' || host === '127.0.0.1');
        if (!isLocalOrigin) {
            this._localServerAvailable = false;
            this._serverSyncReady = true;
            return false;
        }

        this._localServerProbePromise = (async () => {
            try {
                const fetchOpts = { cache: 'no-store' };
                if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
                    fetchOpts.signal = AbortSignal.timeout(2500);
                }

                // 1순위: 경량 헬스체크 (/api/health)
                let fallbackToUserData = false;
                try {
                    const healthResp = await fetch('/api/health', fetchOpts);
                    const hCtype = (healthResp.headers.get('content-type') || '').toLowerCase();
                    if (healthResp.ok && hCtype.includes('application/json')) {
                        const healthData = await healthResp.json();
                        if (healthData && typeof healthData === 'object' && healthData.ok === true) {
                            this._localServerHealth = healthData;
                            this._localServerAvailable = true;
                            try {
                                window.dispatchEvent(new CustomEvent('stellplay:localServerDetected', { detail: { available: true, health: healthData } }));
                            } catch (_) {}
                            return true;
                        }
                    } else if (healthResp.status === 404 || !hCtype.includes('application/json')) {
                        fallbackToUserData = true;
                    }
                } catch (_) {
                    fallbackToUserData = true;
                }

                if (!fallbackToUserData) {
                    this._localServerAvailable = false;
                    this._serverSyncReady = true;
                    return false;
                }

                // 2순위 (구버전 서버 호환): /api/user-data
                const resp = await fetch('/api/user-data', fetchOpts);
                const ctype = (resp.headers.get('content-type') || '').toLowerCase();
                if (!resp.ok || !ctype.includes('application/json')) {
                    this._localServerAvailable = false;
                    this._serverSyncReady = true;
                    return false;
                }
                const data = await resp.json();
                if (!data || typeof data !== 'object' || Array.isArray(data)) {
                    this._localServerAvailable = false;
                    this._serverSyncReady = true;
                    return false;
                }
                this._localServerAvailable = true;
                this._initialServerUserData = data;
                try {
                    window.dispatchEvent(new CustomEvent('stellplay:localServerDetected', { detail: { available: true } }));
                } catch (_) {}
                return true;
            } catch (_) {
                this._localServerAvailable = false;
                this._serverSyncReady = true;
                return false;
            } finally {
                this._localServerProbePromise = null;
            }
        })();

        return this._localServerProbePromise;
    },

    triggerServerBackup() {
        if (this._backupTimer) clearTimeout(this._backupTimer);
        this._backupTimer = setTimeout(() => {
            this.saveToServer();
        }, 1000);
    },

    async saveToServer() {
        if (!this.isLocalServerConfirmed()) return;
        if (!this._serverSyncReady) {
            this._pendingBackupAfterSync = true;
            return;
        }
        try {
            let customArtistGroups = [];
            let tabColorOverrides = {};
            try {
                const rawGroups = localStorage.getItem('stellplay_custom_artist_groups');
                const parsedGroups = rawGroups ? JSON.parse(rawGroups) : [];
                if (Array.isArray(parsedGroups)) customArtistGroups = parsedGroups;
            } catch (_) {}
            try {
                const rawColors = localStorage.getItem('stellplay_tab_color_overrides');
                const parsedColors = rawColors ? JSON.parse(rawColors) : {};
                if (parsedColors && typeof parsedColors === 'object' && !Array.isArray(parsedColors)) tabColorOverrides = parsedColors;
            } catch (_) {}
            const settings = this.getSettings();
            const theme = (settings && settings.theme) || localStorage.getItem('stellplay_theme') || 'dark';
            const payload = {
                favorites: this.getFavorites(),
                playlists: this.getPlaylists(false),
                history: this.getHistory(),
                settings,
                customSabis: this.getCustomSabis(),
                customSongs: this.getCustomSongs(),
                songOverrides: this.getSongOverrides(),
                hiddenSongs: this.getHiddenSongs(),
                customArtistGroups,
                tabColorOverrides,
                theme,
                updatedAt: new Date().toISOString()
            };
            const resp = await fetch('/api/user-data', {
                method: 'POST',
                headers: this.getLocalAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(payload)
            });
            // 403은 세션 토큰 불일치(인증 오류)이므로 서버 부재로 마킹하지 않음
            if (resp && (resp.status === 404 || resp.status === 405 || resp.status === 501)) {
                this.markLocalServerUnavailable();
            }
        } catch (e) {
            // 오프라인이거나 서버 없을 시 정상 패스
        }
    },

    async syncWithServer() {
        try {
            const available = await this.probeLocalServer();
            if (!available) return;
            let data = this._initialServerUserData;
            this._initialServerUserData = null;
            if (!data) {
                const resp = await fetch('/api/user-data', { cache: 'no-store' });
                if (!resp.ok) {
                    if (resp.status === 404 || resp.status === 405 || resp.status === 501) {
                        this.markLocalServerUnavailable();
                    }
                    return;
                }
                const ctype = (resp.headers.get('content-type') || '').toLowerCase();
                if (!ctype.includes('application/json')) {
                    this.markLocalServerUnavailable();
                    return;
                }
                data = await resp.json();
            }
            if (!data || Object.keys(data).length === 0) return;

            const defaultIds = new Set(['pl-originals', 'pl-chill']);
            let localPlArr = [];
            try {
                const parsedLocalPl = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAYLISTS) || '[]');
                if (Array.isArray(parsedLocalPl)) localPlArr = parsedLocalPl;
            } catch (_) {}
            let localFavCount = 0;
            try {
                const parsedFav = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || '[]');
                if (Array.isArray(parsedFav)) localFavCount = parsedFav.length;
            } catch (_) {}
            let localHistCount = 0;
            try {
                const parsedHist = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
                if (Array.isArray(parsedHist)) localHistCount = parsedHist.length;
            } catch (_) {}
            const isFreshOrigin = !localStorage.getItem(STORAGE_KEYS.SETTINGS) &&
                localPlArr.every(p => p && defaultIds.has(p.id)) &&
                localFavCount === 0 &&
                localHistCount === 0;

            let needReload = false;
            let settingsHydrated = false;

            // 1. 플레이리스트 복원 / 병합 (개인 커스텀 플리 보존)
            if (Array.isArray(data.playlists) && data.playlists.length > 0) {
                const serverPlaylists = data.playlists
                    .filter(p => p && typeof p === 'object' && p.id && p.id !== 'pl-history' && !p.isHistory)
                    .map(p => ({
                        ...p,
                        name: String(p.name || '이름 없는 플레이리스트').trim() || '이름 없는 플레이리스트',
                        songIds: Array.isArray(p.songIds) ? p.songIds.filter(Boolean) : []
                    }));
                if (serverPlaylists.length > 0) {
                    const localRaw = localStorage.getItem(STORAGE_KEYS.PLAYLISTS);
                    if (!localRaw || isFreshOrigin) {
                        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(serverPlaylists));
                        this._memCache.playlists = null;
                        needReload = true;
                    } else {
                        const localOnlyDefaults = localPlArr.every(p => p && defaultIds.has(p.id));
                        const serverHasCustom = serverPlaylists.some(p => !defaultIds.has(p.id));
                        if (localOnlyDefaults && serverHasCustom) {
                            const localIds = new Set(localPlArr.map(p => p && p.id).filter(Boolean));
                            const merged = [...localPlArr];
                            serverPlaylists.forEach(sp => {
                                if (!localIds.has(sp.id)) {
                                    merged.push(sp);
                                }
                            });
                            localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(merged));
                            this._memCache.playlists = null;
                            needReload = true;
                        }
                    }
                }
            }

            // 1.1 최근 감상 기록 복원
            if (Array.isArray(data.history) && data.history.length > 0) {
                if (isFreshOrigin || localHistCount === 0) {
                    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(data.history));
                    this._memCache.history = null;
                    needReload = true;
                }
            }

            // 2. 즐겨찾기 복원
            if (Array.isArray(data.favorites) && data.favorites.length > 0) {
                if (isFreshOrigin || localFavCount === 0) {
                    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(data.favorites));
                    this._memCache.favorites = null;
                    needReload = true;
                }
            }

            // 3. 설정 복원
            if (data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)) {
                const local = localStorage.getItem(STORAGE_KEYS.SETTINGS);
                if (!local || isFreshOrigin) {
                    const restored = { ...data.settings };
                    if (typeof data.theme === 'string' && (data.theme === 'dark' || data.theme === 'light')) {
                        restored.theme = data.theme;
                    }
                    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(restored));
                    this._memCache.settings = null;
                    settingsHydrated = true;
                }
            }

            // 4. 사비 / 곡 수정 / 숨긴 곡 / 커스텀 그룹 / 탭 색상 / 테마 복원
            if (data.customSabis && typeof data.customSabis === 'object' && !Array.isArray(data.customSabis)) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_custom_sabi')) {
                    localStorage.setItem('stellplay_custom_sabi', JSON.stringify(data.customSabis));
                    this._memCache.customSabis = null;
                }
            }
            if (data.songOverrides && typeof data.songOverrides === 'object' && !Array.isArray(data.songOverrides)) {
                if (isFreshOrigin || !localStorage.getItem(STORAGE_KEYS.SONG_OVERRIDES)) {
                    localStorage.setItem(STORAGE_KEYS.SONG_OVERRIDES, JSON.stringify(data.songOverrides));
                    this._memCache.songOverrides = null;
                }
            }
            if (Array.isArray(data.customSongs)) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_custom_songs')) {
                    localStorage.setItem('stellplay_custom_songs', JSON.stringify(data.customSongs));
                    this._memCache.customSongs = null;
                }
            }
            if (Array.isArray(data.hiddenSongs)) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_hidden_songs')) {
                    localStorage.setItem('stellplay_hidden_songs', JSON.stringify(data.hiddenSongs));
                    this._memCache.hiddenSongs = null;
                    needReload = true;
                }
            }
            if (Array.isArray(data.customArtistGroups)) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_custom_artist_groups')) {
                    localStorage.setItem('stellplay_custom_artist_groups', JSON.stringify(data.customArtistGroups));
                    needReload = true;
                }
            }
            if (data.tabColorOverrides && typeof data.tabColorOverrides === 'object' && !Array.isArray(data.tabColorOverrides)) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_tab_color_overrides')) {
                    localStorage.setItem('stellplay_tab_color_overrides', JSON.stringify(data.tabColorOverrides));
                    needReload = true;
                }
            }
            if (typeof data.theme === 'string' && (data.theme === 'dark' || data.theme === 'light')) {
                if (isFreshOrigin || !localStorage.getItem('stellplay_theme')) {
                    localStorage.setItem('stellplay_theme', data.theme);
                    settingsHydrated = true;
                }
            }

            this._invalidate(null, true);
            if (needReload) {
                window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
                window.dispatchEvent(new CustomEvent('stellplay:favoritesUpdated', { detail: {} }));
            }
            if (settingsHydrated) {
                window.dispatchEvent(new CustomEvent('stellplay:settingsUpdated', { detail: this.getSettings() }));
            }
        } catch (e) {
            // 오프라인 패스
        } finally {
            this._serverSyncReady = true;
            if (this._pendingBackupAfterSync) {
                this._pendingBackupAfterSync = false;
                this.triggerServerBackup();
            }
        }
    },

    // --- 전체 사용자 데이터 JSON 백업 / 복원 (stellplay-backup-v1, 모바일 100% 호환) ---
    exportBackupData() {
        let customArtistGroups = [];
        let tabColorOverrides = {};
        try {
            const raw = localStorage.getItem('stellplay_custom_artist_groups');
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) customArtistGroups = parsed;
        } catch (_) {}
        try {
            const raw = localStorage.getItem('stellplay_tab_color_overrides');
            const parsed = raw ? JSON.parse(raw) : {};
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) tabColorOverrides = parsed;
        } catch (_) {}
        const settings = this.getSettings();
        const theme = (settings && settings.theme) || localStorage.getItem('stellplay_theme') || 'dark';
        return {
            schema: 'stellplay-backup-v1',
            exportedAt: new Date().toISOString(),
            data: {
                favorites: this.getFavorites(),
                playlists: this.getPlaylists(false),
                history: this.getHistory(),
                settings,
                customSabis: this.getCustomSabis(),
                songOverrides: this.getSongOverrides(),
                customSongs: this.getCustomSongs(),
                hiddenSongs: this.getHiddenSongs(),
                customArtistGroups,
                tabColorOverrides,
                theme
            }
        };
    },

    importBackupData(parsed) {
        if (!parsed || typeof parsed !== 'object' || parsed.schema !== 'stellplay-backup-v1' || !parsed.data || typeof parsed.data !== 'object') {
            return { ok: false, error: '지원하지 않거나 손상된 StellPlay 백업 파일입니다.' };
        }
        const d = parsed.data;
        const counts = {};
        try {
            if (Array.isArray(d.favorites)) {
                localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(d.favorites));
                counts.favorites = d.favorites.length;
            }
            if (Array.isArray(d.playlists)) {
                const cleanPl = d.playlists.filter(p => p && p.id && p.id !== 'pl-history' && !p.isHistory);
                localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(cleanPl));
                counts.playlists = cleanPl.length;
            }
            if (Array.isArray(d.history)) {
                localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(d.history.slice(0, 100)));
                counts.history = Math.min(d.history.length, 100);
            }
            if (d.settings && typeof d.settings === 'object' && !Array.isArray(d.settings)) {
                const restoredSettings = { ...d.settings };
                if (restoredSettings.crossfade !== undefined && restoredSettings.crossfade !== null && restoredSettings.crossfade !== '') {
                    restoredSettings.crossfade = this.normalizeCrossfadeSec(restoredSettings.crossfade);
                }
                if (!restoredSettings.engineMode && restoredSettings.engine) {
                    restoredSettings.engineMode = restoredSettings.engine;
                }
                if (typeof d.theme === 'string' && (d.theme === 'dark' || d.theme === 'light')) {
                    restoredSettings.theme = d.theme;
                }
                localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(restoredSettings));
            }
            if (d.customSabis && typeof d.customSabis === 'object' && !Array.isArray(d.customSabis)) {
                localStorage.setItem('stellplay_custom_sabi', JSON.stringify(d.customSabis));
                localStorage.removeItem('stellplay_custom_sabis');
                counts.customSabis = Object.keys(d.customSabis).length;
            }
            if (d.songOverrides && typeof d.songOverrides === 'object' && !Array.isArray(d.songOverrides)) {
                localStorage.setItem(STORAGE_KEYS.SONG_OVERRIDES, JSON.stringify(d.songOverrides));
                counts.songOverrides = Object.keys(d.songOverrides).length;
            }
            if (Array.isArray(d.customSongs)) {
                localStorage.setItem('stellplay_custom_songs', JSON.stringify(d.customSongs));
                counts.customSongs = d.customSongs.length;
            }
            if (Array.isArray(d.hiddenSongs)) {
                localStorage.setItem('stellplay_hidden_songs', JSON.stringify(d.hiddenSongs));
                counts.hiddenSongs = d.hiddenSongs.length;
            }
            if (Array.isArray(d.customArtistGroups)) {
                localStorage.setItem('stellplay_custom_artist_groups', JSON.stringify(d.customArtistGroups));
                counts.customArtistGroups = d.customArtistGroups.length;
            }
            if (d.tabColorOverrides && typeof d.tabColorOverrides === 'object' && !Array.isArray(d.tabColorOverrides)) {
                localStorage.setItem('stellplay_tab_color_overrides', JSON.stringify(d.tabColorOverrides));
            }
            if (typeof d.theme === 'string' && (d.theme === 'dark' || d.theme === 'light')) {
                localStorage.setItem('stellplay_theme', d.theme);
                try {
                    const rawS = localStorage.getItem(STORAGE_KEYS.SETTINGS);
                    const sObj = rawS ? JSON.parse(rawS) : {};
                    if (sObj && typeof sObj === 'object' && !Array.isArray(sObj) && sObj.theme !== d.theme) {
                        sObj.theme = d.theme;
                        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(sObj));
                    }
                } catch (_) {}
            }

            Object.keys(this._memCache).forEach(k => { this._memCache[k] = null; });
            if (typeof window !== 'undefined' && typeof window.invalidateSongsCache === 'function') {
                window.invalidateSongsCache();
            }
            window.dispatchEvent(new CustomEvent('stellplay:favoritesUpdated', { detail: {} }));
            window.dispatchEvent(new CustomEvent('stellplay:playlistsUpdated'));
            window.dispatchEvent(new CustomEvent('stellplay:historyUpdated', { detail: { history: this.getHistory() } }));
            this.triggerServerBackup();
            return { ok: true, counts };
        } catch (e) {
            return { ok: false, error: '복원 중 오류 발생: ' + (e && e.message ? e.message : '알 수 없는 오류') };
        }
    },

    // --- auto-{ytId} ↔ stel-{ytId} ID 자동 마이그레이션 ---
    migrateSongIds(allSongs) {
        if (!Array.isArray(allSongs) || allSongs.length === 0) {
            return { migratedCount: 0 };
        }
        const validIds = new Set();
        const byYoutubeId = new Map();
        const stripPrefix = (id) => (typeof id === 'string' ? id.replace(/^(?:auto-|stel-)/, '') : '');

        for (const s of allSongs) {
            if (!s || !s.id) continue;
            validIds.add(s.id);
            const ytId = s.youtubeId || stripPrefix(s.id);
            if (ytId && !byYoutubeId.has(ytId)) {
                byYoutubeId.set(ytId, s.id);
            }
        }

        const resolveId = (id) => {
            if (typeof id !== 'string' || !id) return id;
            if (validIds.has(id)) return id;
            const ytId = stripPrefix(id);
            if (ytId && byYoutubeId.has(ytId)) {
                return byYoutubeId.get(ytId);
            }
            return id;
        };

        let migratedCount = 0;

        const migrateIdArray = (arr) => {
            if (!Array.isArray(arr)) return { changed: false, list: arr };
            let changed = false;
            const seen = new Set();
            const out = [];
            for (const item of arr) {
                const resolved = resolveId(item);
                if (resolved !== item) {
                    changed = true;
                    migratedCount++;
                }
                if (typeof resolved === 'string' && resolved) {
                    if (seen.has(resolved)) {
                        changed = true;
                        continue;
                    }
                    seen.add(resolved);
                    out.push(resolved);
                }
            }
            return { changed, list: out };
        };

        const migrateKeyedObject = (storageKey) => {
            try {
                const raw = localStorage.getItem(storageKey);
                if (!raw) return false;
                const obj = JSON.parse(raw);
                if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
                let changed = false;
                const nextObj = {};
                for (const key of Object.keys(obj)) {
                    const resolved = resolveId(key);
                    if (resolved !== key) {
                        changed = true;
                        migratedCount++;
                        if (!Object.prototype.hasOwnProperty.call(nextObj, resolved)
                                && !Object.prototype.hasOwnProperty.call(obj, resolved)) {
                            nextObj[resolved] = obj[key];
                        }
                    } else {
                        nextObj[key] = obj[key];
                    }
                }
                if (changed) {
                    localStorage.setItem(storageKey, JSON.stringify(nextObj));
                }
                return changed;
            } catch (_) {
                return false;
            }
        };

        let anyChanged = false;

        try {
            const rawFav = localStorage.getItem(STORAGE_KEYS.FAVORITES);
            if (rawFav) {
                const res = migrateIdArray(JSON.parse(rawFav));
                if (res.changed) {
                    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(res.list));
                    anyChanged = true;
                }
            }
        } catch (_) {}

        try {
            const rawPl = localStorage.getItem(STORAGE_KEYS.PLAYLISTS);
            if (rawPl) {
                const pls = JSON.parse(rawPl);
                if (Array.isArray(pls)) {
                    let plChanged = false;
                    for (const pl of pls) {
                        if (pl && Array.isArray(pl.songIds)) {
                            const res = migrateIdArray(pl.songIds);
                            if (res.changed) {
                                pl.songIds = res.list;
                                plChanged = true;
                            }
                        }
                    }
                    if (plChanged) {
                        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(pls));
                        anyChanged = true;
                    }
                }
            }
        } catch (_) {}

        try {
            const rawHist = localStorage.getItem(STORAGE_KEYS.HISTORY);
            if (rawHist) {
                const res = migrateIdArray(JSON.parse(rawHist));
                if (res.changed) {
                    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(res.list));
                    anyChanged = true;
                }
            }
        } catch (_) {}

        try {
            const rawHidden = localStorage.getItem('stellplay_hidden_songs');
            if (rawHidden) {
                const res = migrateIdArray(JSON.parse(rawHidden));
                if (res.changed) {
                    localStorage.setItem('stellplay_hidden_songs', JSON.stringify(res.list));
                    anyChanged = true;
                }
            }
        } catch (_) {}

        if (migrateKeyedObject('stellplay_custom_sabi')) anyChanged = true;
        if (migrateKeyedObject(STORAGE_KEYS.SONG_OVERRIDES)) anyChanged = true;

        if (anyChanged) {
            Object.keys(this._memCache).forEach(k => { this._memCache[k] = null; });
            if (typeof window !== 'undefined' && typeof window.invalidateSongsCache === 'function') {
                window.invalidateSongsCache();
            }
        }

        return { migratedCount };
    }
};

window.StorageManager = StorageManager;

if (typeof window !== 'undefined') {
    window.addEventListener('storage', () => {
        Object.keys(StorageManager._memCache).forEach(k => { StorageManager._memCache[k] = null; });
        if (typeof window.invalidateSongsCache === 'function') window.invalidateSongsCache();
    });
}

// 백그라운드 서버 데이터 동기화 자동 시작
try {
    StorageManager.syncWithServer();
} catch (e) {}
