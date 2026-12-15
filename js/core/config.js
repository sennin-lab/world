import * as THREE from 'three';

export const CITY = {
    blockSize: 38,
    roadWidth: 14,
    sidewalkHeight: 0.24,
    gridRadius: 2
};

export const STEP = CITY.blockSize + CITY.roadWidth;

export const ROAD_COORDS = [];
for (let i = -CITY.gridRadius; i <= CITY.gridRadius + 1; i++) {
    ROAD_COORDS.push(i * STEP - STEP / 2);
}

export const state = {
    requestedEngine: 'webgl2',
    activeEngine: 'WebGL2',
    timeOfDay: 'afternoon',
    sunElevation: 52,
    sunAzimuth: 135,
    cloudCover: 0.42,
    streetLightsOn: false,
    exposure: 1.05,
    bloomStrength: 0.22,
    fogDensity: 0.0016,
    cameraMode: 'overpass',
    hudHidden: false,
    tourTime: 0,
    isUserInteracting: false,
    targetCamPos: new THREE.Vector3(11.5, 7.6, 14.5),
    targetLookAt: new THREE.Vector3(-12, 8.5, -24),
    isTransitioningCam: false
};

export const fpPlayer = {
    eyeHeight: 1.72,
    radius: 0.42,
    position: new THREE.Vector3(14.0, 0.24, 22.0),
    velocityY: 0,
    isGrounded: true,
    yaw: -0.55,
    pitch: 0.04,
    walkPhase: 0,
    sprinting: false,
    keys: {
        forward: false,
        backward: false,
        left: false,
        right: false,
        sprint: false,
        jump: false
    },
    stickMove: { x: 0, y: 0 }
};

export const IS_TOUCH = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
export const MAX_PIXEL_RATIO = IS_TOUCH ? 1.5 : 2;
