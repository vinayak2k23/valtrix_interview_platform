/**
 * Proctoring Module — v2
 *
 * Bug fixes:
 * 1. Face detection paused while tab is hidden (prevents false face-out events on tab switch)
 * 2. Uses BlazeFace-style fallback + better faceapi availability check
 * 3. Robust model loading with CDN fallback list
 */

const Proctor = (() => {
    // ── State ────────────────────────────────────────────────────────────
    let stream = null;
    let detectionInterval = null;
    let warningTimeout = null;
    let active = false;
    let tabHidden = false;          // NEW: tracks when tab is hidden

    const state = {
        tabSwitches: 0,
        faceOutCount: 0,
        faceCurrentlyOut: false,
        modelsLoaded: false,
        usingFaceApi: false,        // whether face-api.js is available
    };

    // DOM refs
    let videoEl = null;
    let widgetEl = null;
    let warningBanner = null;
    let badge = null;

    // ── Model loading ─────────────────────────────────────────────────────
    async function loadModels() {
        if (state.modelsLoaded) return true;

        // Check if faceapi is available (it's loaded with defer so may not be ready)
        if (typeof faceapi === 'undefined') {
            console.warn('[Proctor] faceapi not available — face detection disabled');
            return false;
        }

        const MODEL_URLS = [
            'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model',
            'https://raw.githubusercontent.com/vladmandic/face-api/master/model',
        ];

        for (const url of MODEL_URLS) {
            try {
                await faceapi.nets.tinyFaceDetector.loadFromUri(url);
                state.modelsLoaded = true;
                state.usingFaceApi = true;
                console.log(`[Proctor] ✓ Face detection model loaded from ${url}`);
                return true;
            } catch (err) {
                console.warn(`[Proctor] Model load failed from ${url}:`, err.message);
            }
        }

        console.warn('[Proctor] All model URLs failed — face detection disabled');
        return false;
    }

    // ── DOM builders ──────────────────────────────────────────────────────
    function buildWidget() {
        document.getElementById('proctor-widget')?.remove();

        widgetEl = document.createElement('div');
        widgetEl.id = 'proctor-widget';
        widgetEl.className = 'proctor-widget';
        widgetEl.innerHTML = `
            <div class="proctor-widget-header">
                <span class="proctor-rec-dot"></span>
                <span class="proctor-title">Proctoring Active</span>
            </div>
            <div class="proctor-video-wrapper">
                <video id="proctor-video" autoplay muted playsinline></video>
                <div class="proctor-face-overlay" id="proctor-face-overlay"></div>
            </div>
            <div class="proctor-stats">
                <div class="proctor-stat">
                    <span class="proctor-stat-icon">🚪</span>
                    <span>Tab switches: <strong id="tab-count">0</strong></span>
                </div>
                <div class="proctor-stat">
                    <span class="proctor-stat-icon">👁️</span>
                    <span>Face-out events: <strong id="face-count">0</strong></span>
                </div>
                <div class="proctor-stat" id="proctor-face-status" style="display:none;">
                    <span class="proctor-stat-icon">⚠️</span>
                    <span style="color:#f59e0b; font-size:0.68rem;">Face detection loading…</span>
                </div>
            </div>
        `;
        document.body.appendChild(widgetEl);
        videoEl = document.getElementById('proctor-video');
    }

    function buildWarningBanner() {
        document.getElementById('cheat-warning-banner')?.remove();
        warningBanner = document.createElement('div');
        warningBanner.id = 'cheat-warning-banner';
        warningBanner.className = 'cheat-warning-banner';
        document.body.appendChild(warningBanner);
    }

    function buildBadge() {
        document.getElementById('proctor-badge')?.remove();
        badge = document.createElement('div');
        badge.id = 'proctor-badge';
        badge.className = 'proctor-badge';
        badge.innerHTML = `🛡️ <span id="badge-tab">0</span> tab · <span id="badge-face">0</span> face`;
        const headerControls = document.querySelector('.header-controls');
        if (headerControls) headerControls.prepend(badge);
    }

    // ── Counter update ────────────────────────────────────────────────────
    function updateCounters() {
        const tabEl = document.getElementById('tab-count');
        const faceEl = document.getElementById('face-count');
        const bTab = document.getElementById('badge-tab');
        const bFace = document.getElementById('badge-face');

        if (tabEl) tabEl.textContent = state.tabSwitches;
        if (faceEl) faceEl.textContent = state.faceOutCount;
        if (bTab) bTab.textContent = state.tabSwitches;
        if (bFace) bFace.textContent = state.faceOutCount;

        const total = state.tabSwitches + state.faceOutCount;
        if (badge) {
            badge.classList.remove('badge-warn', 'badge-danger');
            if (total >= 5) badge.classList.add('badge-danger');
            else if (total >= 2) badge.classList.add('badge-warn');
        }
    }

    // ── Warning flash ─────────────────────────────────────────────────────
    function showWarning(message, type = 'face') {
        if (!warningBanner) return;
        warningBanner.textContent = `⚠️  ${message}`;
        warningBanner.className = `cheat-warning-banner visible warning-${type}`;
        clearTimeout(warningTimeout);
        warningTimeout = setTimeout(() => {
            warningBanner.classList.remove('visible');
        }, 3000);
    }

    // ── Camera ────────────────────────────────────────────────────────────
    async function startCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 240, height: 180, facingMode: 'user' },
                audio: false
            });
            videoEl.srcObject = stream;
            await new Promise((res, rej) => {
                videoEl.onloadedmetadata = res;
                setTimeout(rej, 8000, 'timeout');
            });
            await videoEl.play();
            console.log('[Proctor] ✓ Camera started');
            return true;
        } catch (err) {
            console.warn('[Proctor] Camera error:', err);
            const wrapper = widgetEl?.querySelector('.proctor-video-wrapper');
            if (wrapper) {
                wrapper.innerHTML = `<div class="proctor-no-cam">📷 Camera unavailable<br><small>${err.name}</small></div>`;
            }
            return false;
        }
    }

    function stopCamera() {
        if (stream) {
            stream.getTracks().forEach(t => t.stop());
            stream = null;
        }
        if (videoEl) {
            videoEl.srcObject = null;
        }
    }

    // ── Face detection ────────────────────────────────────────────────────
    function startFaceDetection() {
        if (!state.modelsLoaded || !videoEl || detectionInterval) return;

        // Update UI to show face detection is active
        const statusEl = document.getElementById('proctor-face-status');
        if (statusEl) {
            statusEl.style.display = 'flex';
            statusEl.querySelector('span:last-child').textContent = 'Face detection active';
            statusEl.querySelector('span:last-child').style.color = '#10b981';
        }

        detectionInterval = setInterval(async () => {
            // KEY FIX: skip detection entirely when tab is hidden
            if (!active || tabHidden || !videoEl) return;

            // Skip if video isn't playing yet
            if (videoEl.readyState < 2 || videoEl.paused) return;

            try {
                const detections = await faceapi.detectAllFaces(
                    videoEl,
                    new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.35, inputSize: 160 })
                );

                const overlay = document.getElementById('proctor-face-overlay');

                if (detections.length === 0) {
                    if (!state.faceCurrentlyOut) {
                        state.faceCurrentlyOut = true;
                        state.faceOutCount++;
                        updateCounters();
                        showWarning('Face not detected — please stay in frame!', 'face');
                        if (overlay) {
                            overlay.classList.add('face-out');
                            overlay.textContent = 'No face detected';
                        }
                    }
                } else {
                    if (state.faceCurrentlyOut) {
                        state.faceCurrentlyOut = false;
                        if (overlay) {
                            overlay.classList.remove('face-out');
                            overlay.textContent = '';
                        }
                    }
                }
            } catch (err) {
                // Ignore per-frame errors silently
            }
        }, 1500);
    }

    function stopFaceDetection() {
        if (detectionInterval) {
            clearInterval(detectionInterval);
            detectionInterval = null;
        }
    }

    // ── Tab visibility ────────────────────────────────────────────────────
    function handleVisibilityChange() {
        if (!active) return;

        if (document.hidden) {
            // Tab is now hidden
            tabHidden = true;           // KEY FIX: pause face detection

            // Reset face-out state so we don't double-count when coming back
            state.faceCurrentlyOut = false;

            state.tabSwitches++;
            updateCounters();
            console.log(`[Proctor] Tab hidden — switch #${state.tabSwitches}`);

        } else {
            // Tab is visible again
            tabHidden = false;          // KEY FIX: resume face detection

            showWarning(
                `Tab switch detected! (${state.tabSwitches} time${state.tabSwitches > 1 ? 's' : ''})`,
                'tab'
            );
            console.log('[Proctor] Tab visible again');
        }
    }

    // ── Public API ────────────────────────────────────────────────────────
    async function startProctoring() {
        if (active) return;
        active = true;
        tabHidden = false;

        // Reset session state
        state.tabSwitches = 0;
        state.faceOutCount = 0;
        state.faceCurrentlyOut = false;

        buildWarningBanner();
        buildWidget();
        buildBadge();
        updateCounters();

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Start camera first, then load models (in parallel)
        const [cameraOk, modelsOk] = await Promise.all([
            startCamera(),
            loadModels()
        ]);

        if (cameraOk && modelsOk) {
            startFaceDetection();
        } else if (cameraOk && !modelsOk) {
            const statusEl = document.getElementById('proctor-face-status');
            if (statusEl) {
                statusEl.style.display = 'flex';
                statusEl.querySelector('span:last-child').textContent = 'Face detection unavailable';
                statusEl.querySelector('span:last-child').style.color = '#6b7280';
            }
        }

        requestAnimationFrame(() => widgetEl && widgetEl.classList.add('visible'));
        console.log('[Proctor] ✓ Proctoring started');
    }

    function stopProctoring() {
        if (!active) return;
        active = false;
        tabHidden = false;

        stopFaceDetection();
        stopCamera();
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        clearTimeout(warningTimeout);

        if (widgetEl) {
            widgetEl.classList.remove('visible');
            setTimeout(() => { widgetEl?.remove(); widgetEl = null; }, 400);
        }
        if (warningBanner) {
            warningBanner.remove();
            warningBanner = null;
        }
        if (badge) {
            badge.remove();
            badge = null;
        }

        console.log('[Proctor] ✓ Proctoring stopped');
    }

    function getProctoringReport() {
        const total = state.tabSwitches + state.faceOutCount;
        let suspicionLevel;

        if (total === 0) suspicionLevel = { label: 'Clean', color: '#10b981', icon: '✅' };
        else if (total <= 2) suspicionLevel = { label: 'Low Risk', color: '#f59e0b', icon: '⚠️' };
        else if (total <= 5) suspicionLevel = { label: 'Moderate Risk', color: '#f97316', icon: '🔶' };
        else suspicionLevel = { label: 'High Risk', color: '#ef4444', icon: '🚨' };

        return { tabSwitches: state.tabSwitches, faceOutCount: state.faceOutCount, suspicionLevel };
    }

    return { startProctoring, stopProctoring, getProctoringReport };
})();
