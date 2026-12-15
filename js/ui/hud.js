import { state } from '../core/config.js';

const mobileControlsEl = document.getElementById('mobile-controls');

export function updateMobileControlsVisibility() {
    if (!mobileControlsEl) return;
    const show = state.cameraMode === 'firstperson' && !state.hudHidden;
    mobileControlsEl.style.display = show ? 'block' : 'none';
}

export function setHudHidden(hidden) {
    state.hudHidden = hidden;
    const uiLayer = document.getElementById('ui-layer');
    if (uiLayer) {
        uiLayer.classList.toggle('hud-hidden', hidden);
    }
    document.body.classList.toggle('hud-is-hidden', hidden);
    updateMobileControlsVisibility();
}
