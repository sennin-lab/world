import * as THREE from 'three';
import { state, fpPlayer } from '../core/config.js';
import { renderer } from '../core/scene.js';

const moveStickEl = document.getElementById('move-stick');
const moveKnobEl = document.getElementById('move-knob');
const mobileJumpBtn = document.getElementById('mobile-jump-btn');
const mobileSprintBtn = document.getElementById('mobile-sprint-btn');
const stickMaxRadius = 34;

let movePointerId = null;
let lookTouchId = null;
let lastLookX = 0;
let lastLookY = 0;

let isDraggingFpLook = false;
let lastFpMouseX = 0;
let lastFpMouseY = 0;

export function updateStickKnob(dx, dy) {
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, stickMaxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    if (moveKnobEl) {
        moveKnobEl.style.transform = `translate(${kx}px, ${ky}px)`;
    }
    fpPlayer.stickMove.x = dist > 0 ? kx / stickMaxRadius : 0;
    fpPlayer.stickMove.y = dist > 0 ? ky / stickMaxRadius : 0;
}

export function resetFirstPersonInputs() {
    fpPlayer.keys.forward = false;
    fpPlayer.keys.backward = false;
    fpPlayer.keys.left = false;
    fpPlayer.keys.right = false;
    fpPlayer.keys.sprint = false;
    fpPlayer.stickMove.x = 0;
    fpPlayer.stickMove.y = 0;
    updateStickKnob(0, 0);
}

function stickFromPointer(e) {
    if (!moveStickEl) return;
    const rect = moveStickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    updateStickKnob(e.clientX - cx, e.clientY - cy);
}

function jump() {
    if (fpPlayer.isGrounded) {
        fpPlayer.velocityY = 6.2;
        fpPlayer.isGrounded = false;
    }
}

function bindKeyboard() {
    window.addEventListener('keydown', (e) => {
        if (state.cameraMode !== 'firstperson') return;

        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                fpPlayer.keys.forward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                fpPlayer.keys.backward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                fpPlayer.keys.left = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                fpPlayer.keys.right = true;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                fpPlayer.keys.sprint = true;
                break;
            case 'Space':
                jump();
                break;
        }
    });

    window.addEventListener('keyup', (e) => {
        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                fpPlayer.keys.forward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                fpPlayer.keys.backward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                fpPlayer.keys.left = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                fpPlayer.keys.right = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                fpPlayer.keys.sprint = false;
                break;
        }
    });

    window.addEventListener('blur', resetFirstPersonInputs);
}

function bindMouseLook() {
    renderer.domElement.addEventListener('mousedown', (e) => {
        if (state.cameraMode !== 'firstperson' || e.button !== 0) return;
        isDraggingFpLook = true;
        lastFpMouseX = e.clientX;
        lastFpMouseY = e.clientY;
        if (document.pointerLockElement !== renderer.domElement && renderer.domElement.requestPointerLock) {
            try {
                renderer.domElement.requestPointerLock();
            } catch (_) {
            }
        }
    });

    window.addEventListener('mouseup', () => {
        isDraggingFpLook = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        const sensitivity = 0.0022;
        if (document.pointerLockElement === renderer.domElement) {
            fpPlayer.yaw -= e.movementX * sensitivity;
            fpPlayer.pitch = THREE.MathUtils.clamp(
                fpPlayer.pitch - e.movementY * sensitivity,
                -Math.PI * 0.47,
                Math.PI * 0.47
            );
        } else if (isDraggingFpLook) {
            const dx = e.clientX - lastFpMouseX;
            const dy = e.clientY - lastFpMouseY;
            lastFpMouseX = e.clientX;
            lastFpMouseY = e.clientY;
            fpPlayer.yaw -= dx * sensitivity * 1.4;
            fpPlayer.pitch = THREE.MathUtils.clamp(
                fpPlayer.pitch - dy * sensitivity * 1.4,
                -Math.PI * 0.47,
                Math.PI * 0.47
            );
        }
    });
}

function bindStick() {
    moveStickEl?.addEventListener('pointerdown', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        e.preventDefault();
        movePointerId = e.pointerId;
        try { moveStickEl.setPointerCapture(e.pointerId); } catch (_) {}
        stickFromPointer(e);
    });

    moveStickEl?.addEventListener('pointermove', (e) => {
        if (e.pointerId !== movePointerId) return;
        e.preventDefault();
        stickFromPointer(e);
    });

    const releaseStick = (e) => {
        if (e.pointerId !== movePointerId) return;
        movePointerId = null;
        try { moveStickEl.releasePointerCapture(e.pointerId); } catch (_) {}
        updateStickKnob(0, 0);
    };
    moveStickEl?.addEventListener('pointerup', releaseStick);
    moveStickEl?.addEventListener('pointercancel', releaseStick);
    moveStickEl?.addEventListener('lostpointercapture', releaseStick);
}

function bindTouchLook() {
    renderer.domElement.addEventListener('touchstart', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (lookTouchId === null) {
                lookTouchId = t.identifier;
                lastLookX = t.clientX;
                lastLookY = t.clientY;
            }
        }
    }, { passive: true });

    renderer.domElement.addEventListener('touchmove', (e) => {
        if (state.cameraMode !== 'firstperson' || lookTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === lookTouchId) {
                const dx = t.clientX - lastLookX;
                const dy = t.clientY - lastLookY;
                lastLookX = t.clientX;
                lastLookY = t.clientY;
                fpPlayer.yaw -= dx * 0.0055;
                fpPlayer.pitch = THREE.MathUtils.clamp(
                    fpPlayer.pitch - dy * 0.0055,
                    -Math.PI * 0.47,
                    Math.PI * 0.47
                );
            }
        }
    }, { passive: true });

    const clearLookTouch = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === lookTouchId) {
                lookTouchId = null;
            }
        }
    };
    renderer.domElement.addEventListener('touchend', clearLookTouch);
    renderer.domElement.addEventListener('touchcancel', clearLookTouch);
}

function bindActionButtons() {
    mobileJumpBtn?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (state.cameraMode === 'firstperson') jump();
    });

    mobileSprintBtn?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        fpPlayer.sprinting = !fpPlayer.sprinting;
        mobileSprintBtn.classList.toggle('active-btn', fpPlayer.sprinting);
    });
}

bindKeyboard();
bindMouseLook();
bindStick();
bindTouchLook();
bindActionButtons();
