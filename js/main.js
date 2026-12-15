import * as THREE from 'three';
import './core/diagnostics.js';
import { state, MAX_PIXEL_RATIO } from './core/config.js';
import { controls, renderer, composer, cinemaPass, bloomPass, fxaaPass, camera, skyMesh } from './core/scene.js';
import { buildWorld, updateWorldAnimations } from './world/index.js';
import { buildVehicles, updateVehicles } from './vehicles/vehicles.js';
import { applyTimePreset } from './environment/lighting.js';
import { updateFirstPerson } from './player/physics.js';
import { bindControlPanel } from './ui/controlPanel.js';
import { initEngineUI } from './ui/engine.js';
import { reportDiagnostic } from './core/diagnostics.js';

buildWorld();
buildVehicles();
bindControlPanel();
initEngineUI();
applyTimePreset('afternoon');

controls.addEventListener('start', () => {
    state.isUserInteracting = true;
    state.isTransitioningCam = false;
    if (state.cameraMode === 'tour') {
        state.cameraMode = 'free';
        document.querySelectorAll('.cam-btn').forEach(btn => btn.classList.remove('btn-active'));
    }
});

controls.addEventListener('end', () => {
    state.isUserInteracting = false;
});

window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    fxaaPass.material.uniforms['resolution'].value.set(1 / (w * pr), 1 / (h * pr));
});

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    try {
        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        if (state.cameraMode === 'firstperson') {
            updateFirstPerson(delta);
        } else if (state.cameraMode === 'tour' && !state.isUserInteracting) {
            state.tourTime += delta * 0.14;
            const t = state.tourTime;
            const radius = 58 + Math.sin(t * 0.7) * 16;
            camera.position.set(
                Math.cos(t) * radius,
                18 + Math.sin(t * 1.3) * 11,
                Math.sin(t) * radius
            );
            controls.target.set(
                Math.cos(t * 0.5) * 14,
                14 + Math.cos(t * 0.8) * 6,
                Math.sin(t * 0.5) * 14
            );
            controls.update();
        } else if (state.isTransitioningCam && !state.isUserInteracting) {
            camera.position.lerp(state.targetCamPos, 1 - Math.exp(-5.0 * delta));
            controls.target.lerp(state.targetLookAt, 1 - Math.exp(-5.0 * delta));
            if (
                camera.position.distanceTo(state.targetCamPos) < 0.08 &&
                controls.target.distanceTo(state.targetLookAt) < 0.08
            ) {
                state.isTransitioningCam = false;
            }
            controls.update();
        } else {
            controls.update();
        }

        skyMesh.material.uniforms.uTime.value = elapsed;
        cinemaPass.uniforms.uTime.value = elapsed;

        updateWorldAnimations(elapsed, delta);
        updateVehicles(delta);

        composer.render();
    } catch (err) {
        reportDiagnostic(err);
    }
}

animate();
