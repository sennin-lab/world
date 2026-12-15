import { state, fpPlayer } from '../core/config.js';
import { renderer, controls } from '../core/scene.js';
import { getSupportHeightAt } from '../player/physics.js';
import { resetFirstPersonInputs } from '../player/input.js';
import { updateMobileControlsVisibility } from './hud.js';

const CAMERA_VIEWS = {
    overpass:  { pos: [11.5, 7.6, 14.5], target: [-12, 8.5, -24] },
    street:    { pos: [24, 2.0, 16],     target: [-10, 11, -31] },
    boulevard: { pos: [17.5, 2.3, 38],   target: [15, 7.5, -25] },
    rooftop:   { pos: [-22, 126, -18],   target: [15, 35, -30] },
    aerial:    { pos: [95, 115, 105],    target: [0, 15, -15] }
};

const crosshairEl = document.getElementById('crosshair');
const fpHintBannerEl = document.getElementById('fp-hint-banner');

export function setCameraMode(mode) {
    state.cameraMode = mode;
    document.querySelectorAll('.cam-btn').forEach(btn => {
        btn.classList.toggle('btn-active', btn.dataset.cam === mode);
    });

    if (mode === 'firstperson') {
        state.isTransitioningCam = false;
        controls.enabled = false;
        fpPlayer.position.set(14.0, getSupportHeightAt(14.0, 22.0, 0.5), 22.0);
        fpPlayer.velocityY = 0;
        fpPlayer.isGrounded = true;
        fpPlayer.yaw = -0.55;
        fpPlayer.pitch = 0.04;
        if (crosshairEl) crosshairEl.style.display = 'block';
        if (fpHintBannerEl) fpHintBannerEl.style.display = 'block';
        updateMobileControlsVisibility();
        return;
    }

    resetFirstPersonInputs();
    controls.enabled = true;
    if (crosshairEl) crosshairEl.style.display = 'none';
    if (fpHintBannerEl) fpHintBannerEl.style.display = 'none';
    updateMobileControlsVisibility();

    if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
    }

    if (mode === 'tour') {
        state.isTransitioningCam = false;
        return;
    }

    const view = CAMERA_VIEWS[mode];
    if (view) {
        state.targetCamPos.set(view.pos[0], view.pos[1], view.pos[2]);
        state.targetLookAt.set(view.target[0], view.target[1], view.target[2]);
        state.isTransitioningCam = true;
    }
}
