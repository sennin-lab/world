import { state } from '../core/config.js';
import { renderer, bloomPass, scene, skyMesh } from '../core/scene.js';
import { applyTimePreset, setStreetLightsState, updateSunPosition } from '../environment/lighting.js';
import { setCameraMode } from './cameraModes.js';
import { setHudHidden } from './hud.js';

export function bindControlPanel() {
    const togglePanelBtn = document.getElementById('toggle-panel-btn');
    const controlPanel = document.getElementById('control-panel');
    const panelArrow = document.getElementById('panel-arrow');
    let panelOpen = true;
    togglePanelBtn?.addEventListener('click', () => {
        panelOpen = !panelOpen;
        if (controlPanel) controlPanel.style.display = panelOpen ? 'block' : 'none';
        if (panelArrow) panelArrow.textContent = panelOpen ? '▲' : '▼';
    });

    document.getElementById('toggle-hud-btn')?.addEventListener('click', () => {
        setHudHidden(!state.hudHidden);
    });
    document.getElementById('hud-restore-btn')?.addEventListener('click', () => {
        setHudHidden(false);
    });

    document.querySelectorAll('.time-btn').forEach(b => {
        b.addEventListener('click', () => applyTimePreset(b.dataset.time));
    });
    document.querySelectorAll('.cam-btn').forEach(b => {
        b.addEventListener('click', () => setCameraMode(b.dataset.cam));
    });
    document.getElementById('toggle-lights-btn')?.addEventListener('click', () => {
        setStreetLightsState(!state.streetLightsOn);
    });

    document.getElementById('sun-elev-slider')?.addEventListener('input', e => {
        state.sunElevation = parseFloat(e.target.value);
        const el = document.getElementById('sun-elev-val');
        if (el) el.textContent = state.sunElevation + '°';
        updateSunPosition();
    });
    document.getElementById('sun-azim-slider')?.addEventListener('input', e => {
        state.sunAzimuth = parseFloat(e.target.value);
        const el = document.getElementById('sun-azim-val');
        if (el) el.textContent = state.sunAzimuth + '°';
        updateSunPosition();
    });
    document.getElementById('cloud-slider')?.addEventListener('input', e => {
        const pct = parseFloat(e.target.value);
        state.cloudCover = pct / 100.0;
        skyMesh.material.uniforms.cloudCover.value = state.cloudCover;
        const el = document.getElementById('cloud-val');
        if (el) el.textContent = pct + '%';
    });
    document.getElementById('exposure-slider')?.addEventListener('input', e => {
        state.exposure = parseFloat(e.target.value);
        renderer.toneMappingExposure = state.exposure;
        const el = document.getElementById('exposure-val');
        if (el) el.textContent = state.exposure.toFixed(2);
    });
    document.getElementById('bloom-slider')?.addEventListener('input', e => {
        state.bloomStrength = parseFloat(e.target.value);
        bloomPass.strength = state.bloomStrength;
        const el = document.getElementById('bloom-val');
        if (el) el.textContent = state.bloomStrength.toFixed(2);
    });
    document.getElementById('fog-slider')?.addEventListener('input', e => {
        state.fogDensity = parseFloat(e.target.value);
        scene.fog.density = state.fogDensity;
        const el = document.getElementById('fog-val');
        if (el) el.textContent = state.fogDensity.toFixed(4);
    });

    window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyH') {
            setHudHidden(!state.hudHidden);
        }
    });
}
