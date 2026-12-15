import { state, IS_TOUCH } from '../core/config.js';

const mobileControlsEl = document.getElementById('mobile-controls');
const fpTouchHintEl = document.getElementById('fp-touch-hint');
const rotateHintEl = document.getElementById('rotate-hint');
let rotateHintDismissed = false;

rotateHintEl?.addEventListener('click', () => {
    rotateHintDismissed = true;
    updateMobileControlsVisibility();
});

export function updateMobileControlsVisibility() {
    const touchFp = state.cameraMode === 'firstperson' && IS_TOUCH;
    const showTouchUi = touchFp && !state.hudHidden;
    document.body.classList.toggle('fp-touch', touchFp);
    if (mobileControlsEl) {
        mobileControlsEl.style.display = showTouchUi ? 'block' : 'none';
    }
    fpTouchHintEl?.classList.toggle('is-visible', showTouchUi);
    const portrait = window.innerHeight > window.innerWidth;
    rotateHintEl?.classList.toggle('is-visible', showTouchUi && portrait && !rotateHintDismissed);
}

window.addEventListener('resize', updateMobileControlsVisibility);

export function setHudHidden(hidden) {
    state.hudHidden = hidden;
    const uiLayer = document.getElementById('ui-layer');
    if (uiLayer) {
        uiLayer.classList.toggle('hud-hidden', hidden);
    }
    document.body.classList.toggle('hud-is-hidden', hidden);
    updateMobileControlsVisibility();
}
