import * as THREE from 'three';
import { state } from '../core/config.js';
import {
    scene,
    skyMesh,
    sunLight,
    hemiLight,
    pmremGenerator
} from '../core/scene.js';
import {
    buildingGlassMaterials,
    streetLampBulbs,
    streetLampGlows,
    vehicleHeadlights,
    vehicleTaillights
} from '../core/registry.js';

export const TIME_CONFIGS = {
    afternoon: {
        label: '昼下がり',
        elevation: 52,
        azimuth: 135,
        zenith: 0x185abc,
        horizon: 0xb8dcf5,
        ground: 0xdbeafe,
        sunCol: 0xfffdf5,
        sunInt: 3.1,
        hemiSky: 0xdbeafe,
        hemiGnd: 0x64748b,
        fogCol: 0xc4e0f5,
        mie: 0.014,
        autoLights: false
    },
    morning: {
        label: '朝の光',
        elevation: 24,
        azimuth: 95,
        zenith: 0x2563eb,
        horizon: 0xdbeafe,
        ground: 0xe2e8f0,
        sunCol: 0xfff7ed,
        sunInt: 2.75,
        hemiSky: 0xe0f2fe,
        hemiGnd: 0x64748b,
        fogCol: 0xdbeafe,
        mie: 0.022,
        autoLights: false
    },
    golden: {
        label: '夕方',
        elevation: 11,
        azimuth: 245,
        zenith: 0x1e3a8a,
        horizon: 0xfdba74,
        ground: 0x78350f,
        sunCol: 0xffedd5,
        sunInt: 3.35,
        hemiSky: 0xfed7aa,
        hemiGnd: 0x451a03,
        fogCol: 0xfed7aa,
        mie: 0.038,
        autoLights: true
    },
    twilight: {
        label: '薄暮',
        elevation: 4,
        azimuth: 258,
        zenith: 0x0f172a,
        horizon: 0xf97316,
        ground: 0x1e293b,
        sunCol: 0xfb923c,
        sunInt: 1.35,
        hemiSky: 0x3b82f6,
        hemiGnd: 0x1e293b,
        fogCol: 0x475569,
        mie: 0.055,
        autoLights: true
    }
};

let currentEnvRenderTarget = null;

export function updateEnvironmentReflections(zenithHex, horizonHex, groundHex) {
    const envScene = new THREE.Scene();

    const envDome = new THREE.Mesh(
        new THREE.SphereGeometry(80, 24, 16),
        new THREE.MeshBasicMaterial({ color: horizonHex, side: THREE.BackSide })
    );
    envScene.add(envDome);

    const skyCap = new THREE.Mesh(
        new THREE.CircleGeometry(75, 24),
        new THREE.MeshBasicMaterial({ color: zenithHex })
    );
    skyCap.rotation.x = Math.PI / 2;
    skyCap.position.y = 32;
    envScene.add(skyCap);

    const cloudPatchMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
    for (let c = 0; c < 16; c++) {
        const ang = (c / 16) * Math.PI * 2;
        const rad = 35 + (c % 3) * 14;
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), cloudPatchMat);
        patch.position.set(Math.cos(ang) * rad, 22 + (c % 4) * 5, Math.sin(ang) * rad);
        patch.lookAt(0, 0, 0);
        envScene.add(patch);
    }

    const silhouetteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(groundHex).multiplyScalar(0.75) });
    for (let b = 0; b < 20; b++) {
        const ang = (b / 20) * Math.PI * 2;
        const bh = 18 + (b % 5) * 9;
        const bMesh = new THREE.Mesh(new THREE.BoxGeometry(10, bh, 10), silhouetteMat);
        bMesh.position.set(Math.cos(ang) * 65, bh / 2 - 8, Math.sin(ang) * 65);
        envScene.add(bMesh);
    }

    const groundPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 160),
        new THREE.MeshBasicMaterial({ color: groundHex })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -15;
    envScene.add(groundPlane);

    const rt = pmremGenerator.fromScene(envScene, 0.025);
    if (currentEnvRenderTarget) {
        currentEnvRenderTarget.dispose();
    }
    currentEnvRenderTarget = rt;
    scene.environment = rt.texture;
}

export function setStreetLightsState(on) {
    state.streetLightsOn = on;
    const btn = document.getElementById('toggle-lights-btn');
    if (btn) {
        if (on) {
            btn.textContent = 'ON (点灯中)';
            btn.className = 'px-3 py-1.5 rounded-lg bg-amber-500 text-white text-[11px] font-bold shadow-sm transition';
        } else {
            btn.textContent = 'OFF (消灯)';
            btn.className = 'px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold transition';
        }
    }

    streetLampBulbs.forEach(mat => {
        mat.emissiveIntensity = on ? 3.2 : 0.0;
    });
    streetLampGlows.forEach(spr => {
        spr.material.opacity = on ? 0.78 : 0.0;
    });
    buildingGlassMaterials.forEach(mat => {
        mat.emissiveIntensity = on ? (state.timeOfDay === 'twilight' ? 0.95 : 0.35) : 0.0;
    });
    vehicleHeadlights.forEach(mat => {
        mat.emissiveIntensity = on ? 3.5 : 0.15;
    });
    vehicleTaillights.forEach(mat => {
        mat.emissiveIntensity = on ? 2.4 : 0.45;
    });
}

export function updateSunPosition() {
    const phi = THREE.MathUtils.degToRad(90 - state.sunElevation);
    const theta = THREE.MathUtils.degToRad(state.sunAzimuth);

    const dir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    skyMesh.material.uniforms.sunDirection.value.copy(dir);
    sunLight.position.copy(dir).multiplyScalar(280);
}

export function applyTimePreset(key) {
    const c = TIME_CONFIGS[key];
    if (!c) return;
    state.timeOfDay = key;
    state.sunElevation = c.elevation;
    state.sunAzimuth = c.azimuth;

    const timeDisp = document.getElementById('time-display');
    const elevSlider = document.getElementById('sun-elev-slider');
    const elevVal = document.getElementById('sun-elev-val');
    const azimSlider = document.getElementById('sun-azim-slider');
    const azimVal = document.getElementById('sun-azim-val');

    if (timeDisp) timeDisp.textContent = c.label;
    if (elevSlider) elevSlider.value = c.elevation;
    if (elevVal) elevVal.textContent = c.elevation + '°';
    if (azimSlider) azimSlider.value = c.azimuth;
    if (azimVal) azimVal.textContent = c.azimuth + '°';

    skyMesh.material.uniforms.zenithColor.value.setHex(c.zenith);
    skyMesh.material.uniforms.horizonColor.value.setHex(c.horizon);
    skyMesh.material.uniforms.groundColor.value.setHex(c.ground);
    skyMesh.material.uniforms.sunColor.value.setHex(c.sunCol);
    skyMesh.material.uniforms.mieCoefficient.value = c.mie;

    sunLight.color.setHex(c.sunCol);
    sunLight.intensity = c.sunInt;
    hemiLight.color.setHex(c.hemiSky);
    hemiLight.groundColor.setHex(c.hemiGnd);
    scene.fog.color.setHex(c.fogCol);

    updateSunPosition();
    updateEnvironmentReflections(c.zenith, c.horizon, c.ground);
    setStreetLightsState(c.autoLights);

    document.querySelectorAll('.time-btn').forEach(btn => {
        btn.classList.toggle('btn-active', btn.dataset.time === key);
    });
}
