import * as THREE from 'three';
import { state, fpPlayer } from '../core/config.js';
import { renderer } from '../core/scene.js';

const STICK_TRAVEL = 34;
const STICK_DEAD_ZONE = 0.12;
const MOUSE_LOCKED_SENSITIVITY = 0.0022;
const MOUSE_DRAG_SENSITIVITY = 0.0031;
const TOUCH_LOOK_SENSITIVITY = 0.0055;
const PITCH_LIMIT = Math.PI * 0.47;
const JUMP_SPEED = 6.2;

const moveStickEl = document.getElementById('move-stick');
const moveKnobEl = document.getElementById('move-knob');
const mobileJumpBtn = document.getElementById('mobile-jump-btn');
const mobileSprintBtn = document.getElementById('mobile-sprint-btn');

let stickPointerId = null;
let stickCenterX = 0;
let stickCenterY = 0;
let lookPointerId = null;
let lastLookX = 0;
let lastLookY = 0;

function applyLook(dx, dy, sensitivity) {
    fpPlayer.yaw -= dx * sensitivity;
    fpPlayer.pitch = THREE.MathUtils.clamp(fpPlayer.pitch - dy * sensitivity, -PITCH_LIMIT, PITCH_LIMIT);
}

function setStick(dx, dy) {
    let nx = dx / STICK_TRAVEL;
    let ny = dy / STICK_TRAVEL;
    const len = Math.hypot(nx, ny);
    if (len > 1) {
        nx /= len;
        ny /= len;
    }
    const mag = Math.hypot(nx, ny);
    let mx = 0;
    let my = 0;
    if (mag > STICK_DEAD_ZONE) {
        const k = ((mag - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE)) / mag;
        mx = nx * k;
        my = ny * k;
    }
    fpPlayer.stickMove.x = mx;
    fpPlayer.stickMove.y = my;
    if (moveKnobEl) {
        moveKnobEl.style.transform = `translate(${nx * STICK_TRAVEL}px, ${ny * STICK_TRAVEL}px)`;
    }
}

function jump() {
    if (fpPlayer.isGrounded) {
        fpPlayer.velocityY = JUMP_SPEED;
        fpPlayer.isGrounded = false;
    }
}

export function resetFirstPersonInputs() {
    fpPlayer.keys.forward = false;
    fpPlayer.keys.backward = false;
    fpPlayer.keys.left = false;
    fpPlayer.keys.right = false;
    fpPlayer.keys.sprint = false;
    fpPlayer.sprinting = false;
    mobileSprintBtn?.classList.remove('active-btn');
    setStick(0, 0);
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
                e.preventDefault();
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

function bindLook() {
    const canvas = renderer.domElement;

    canvas.addEventListener('pointerdown', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (lookPointerId !== null) return;
        lookPointerId = e.pointerId;
        lastLookX = e.clientX;
        lastLookY = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
            try { canvas.requestPointerLock(); } catch (_) {}
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        if (e.pointerId !== lookPointerId || state.cameraMode !== 'firstperson') return;
        if (e.pointerType === 'mouse' && document.pointerLockElement === canvas) return;
        const sensitivity = e.pointerType === 'touch' ? TOUCH_LOOK_SENSITIVITY : MOUSE_DRAG_SENSITIVITY;
        applyLook(e.clientX - lastLookX, e.clientY - lastLookY, sensitivity);
        lastLookX = e.clientX;
        lastLookY = e.clientY;
    });

    const endLook = (e) => {
        if (e.pointerId !== lookPointerId) return;
        lookPointerId = null;
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    canvas.addEventListener('pointerup', endLook);
    canvas.addEventListener('pointercancel', endLook);
    canvas.addEventListener('lostpointercapture', endLook);

    window.addEventListener('mousemove', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        if (document.pointerLockElement === canvas) {
            applyLook(e.movementX, e.movementY, MOUSE_LOCKED_SENSITIVITY);
        }
    });
}

function bindStick() {
    if (!moveStickEl) return;

    moveStickEl.addEventListener('pointerdown', (e) => {
        if (state.cameraMode !== 'firstperson') return;
        e.preventDefault();
        stickPointerId = e.pointerId;
        const rect = moveStickEl.getBoundingClientRect();
        stickCenterX = rect.left + rect.width / 2;
        stickCenterY = rect.top + rect.height / 2;
        try { moveStickEl.setPointerCapture(e.pointerId); } catch (_) {}
        setStick(e.clientX - stickCenterX, e.clientY - stickCenterY);
    });

    moveStickEl.addEventListener('pointermove', (e) => {
        if (e.pointerId !== stickPointerId) return;
        e.preventDefault();
        setStick(e.clientX - stickCenterX, e.clientY - stickCenterY);
    });

    const endStick = (e) => {
        if (e.pointerId !== stickPointerId) return;
        stickPointerId = null;
        try { moveStickEl.releasePointerCapture(e.pointerId); } catch (_) {}
        setStick(0, 0);
    };
    moveStickEl.addEventListener('pointerup', endStick);
    moveStickEl.addEventListener('pointercancel', endStick);
    moveStickEl.addEventListener('lostpointercapture', endStick);
}

function bindActionButtons() {
    mobileJumpBtn?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (state.cameraMode === 'firstperson') jump();
    });

    if (mobileSprintBtn) {
        const startSprint = (e) => {
            e.preventDefault();
            fpPlayer.sprinting = true;
            mobileSprintBtn.classList.add('active-btn');
        };
        const stopSprint = () => {
            fpPlayer.sprinting = false;
            mobileSprintBtn.classList.remove('active-btn');
        };
        mobileSprintBtn.addEventListener('pointerdown', startSprint);
        mobileSprintBtn.addEventListener('pointerup', stopSprint);
        mobileSprintBtn.addEventListener('pointercancel', stopSprint);
        mobileSprintBtn.addEventListener('pointerleave', stopSprint);
    }
}

function bindContextMenu() {
    document.addEventListener('contextmenu', (e) => {
        if (state.cameraMode === 'firstperson') e.preventDefault();
    });
}

bindKeyboard();
bindLook();
bindStick();
bindActionButtons();
bindContextMenu();
