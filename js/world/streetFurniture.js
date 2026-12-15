import * as THREE from 'three';
import { CITY } from '../core/config.js';
import {
    registerSolidBox,
    trafficLights,
    streetLampBulbs,
    streetLampGlows
} from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';

const metalPoleMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.32,
    metalness: 0.8
});
const guardRailMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.32,
    metalness: 0.6
});
const lampBodyMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.85
});
const concreteMatForPole = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.82 });

const glowCanvas = document.createElement('canvas');
glowCanvas.width = 64; glowCanvas.height = 64;
const gCtx = glowCanvas.getContext('2d');
const gGrad = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
gGrad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
gGrad.addColorStop(0.35, 'rgba(253, 224, 150, 0.45)');
gGrad.addColorStop(1, 'rgba(253, 224, 150, 0)');
gCtx.fillStyle = gGrad;
gCtx.fillRect(0, 0, 64, 64);
const glowTex = new THREE.CanvasTexture(glowCanvas);

const flagTex = UrbanTextureFactory.createDaylightShopSignTexture('TOKYO', 'CHUO-DORI', '#0284c7', '#ffffff');
const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.5, side: THREE.DoubleSide });

export function createUtilityPole(x, z) {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(x, CITY.sidewalkHeight, z);

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 10.5, 10),
        concreteMatForPole
    );
    pole.position.y = 5.25;
    pole.castShadow = true;
    poleGroup.add(pole);

    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), metalPoleMat);
    crossArm.position.set(0, 9.6, 0);
    poleGroup.add(crossArm);

    const subArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.08), metalPoleMat);
    subArm.position.set(0, 8.6, 0);
    poleGroup.add(subArm);

    worldGroup.add(poleGroup);
    registerSolidBox(x - 0.2, x + 0.2, z - 0.2, z + 0.2, CITY.sidewalkHeight, CITY.sidewalkHeight + 10.5);
}

export function createGuardRailSegment(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;

    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, CITY.sidewalkHeight, (z1 + z2) / 2);
    seg.rotation.y = Math.atan2(dx, dz);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, len), guardRailMat);
    topBar.position.y = 0.76;
    topBar.castShadow = true;
    seg.add(topBar);

    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, len), guardRailMat);
    midBar.position.y = 0.44;
    seg.add(midBar);

    const postCount = Math.max(2, Math.floor(len / 2.2) + 1);
    for (let i = 0; i < postCount; i++) {
        const pz = -len / 2 + (i / Math.max(1, postCount - 1)) * len;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.8, 8), guardRailMat);
        post.position.set(0, 0.4, pz);
        post.castShadow = true;
        seg.add(post);
    }
    worldGroup.add(seg);

    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const halfX = Math.max(0.18, Math.abs(dx) / 2);
    const halfZ = Math.max(0.18, Math.abs(dz) / 2);
    registerSolidBox(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ, CITY.sidewalkHeight, CITY.sidewalkHeight + 1.0);
}

export function createTrafficSignal(x, z, rotY, phaseGroup = 0) {
    const sig = new THREE.Group();
    sig.position.set(x, CITY.sidewalkHeight, z);
    sig.rotation.y = rotY;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 10), metalPoleMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    sig.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.2, 10), metalPoleMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(1.5, 4.9, 0);
    arm.castShadow = true;
    sig.add(arm);

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.36, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    box.position.set(2.5, 4.9, 0.15);
    box.castShadow = true;
    sig.add(box);

    const colors = [0x10b981, 0xf59e0b, 0xef4444];
    const lenses = colors.map((col, idx) => {
        const mat = new THREE.MeshStandardMaterial({
            color: col,
            emissive: new THREE.Color(col),
            emissiveIntensity: idx === 0 ? 2.0 : 0.05,
            roughness: 0.2
        });
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), mat);
        lens.position.set(2.16 + idx * 0.34, 4.9, 0.32);
        sig.add(lens);
        return mat;
    });

    trafficLights.push({ lenses, phaseGroup });
    worldGroup.add(sig);
    registerSolidBox(x - 0.25, x + 0.25, z - 0.25, z + 0.25, CITY.sidewalkHeight, CITY.sidewalkHeight + 5.2);
}

export function createStreetLamp(x, z, rotY) {
    const lamp = new THREE.Group();
    lamp.position.set(x, CITY.sidewalkHeight, z);
    lamp.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 12), lampBodyMat);
    base.position.y = 0.225;
    base.castShadow = true;
    lamp.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.14, 8.2, 12), lampBodyMat);
    pole.position.y = 4.1;
    pole.castShadow = true;
    lamp.add(pole);

    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.28), metalPoleMat);
    hatch.position.set(0, 1.1, 0);
    lamp.add(hatch);

    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 7.2, 0),
        new THREE.Vector3(0.45, 7.85, 0),
        new THREE.Vector3(1.25, 8.25, 0),
        new THREE.Vector3(2.1, 8.32, 0)
    ]);
    const armGeo = new THREE.TubeGeometry(curve, 12, 0.048, 8, false);
    const arm = new THREE.Mesh(armGeo, lampBodyMat);
    arm.castShadow = true;
    lamp.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.11, 0.38), lampBodyMat);
    head.position.set(2.35, 8.32, 0);
    head.castShadow = true;
    lamp.add(head);

    const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: new THREE.Color(0xfff3d1),
        emissiveIntensity: 0.0,
        roughness: 0.15
    });
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.28), bulbMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(2.35, 8.26, 0);
    lamp.add(lens);
    streetLampBulbs.push(bulbMat);

    const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }));
    glowSprite.position.set(2.35, 8.1, 0);
    glowSprite.scale.set(4.5, 4.5, 1);
    lamp.add(glowSprite);
    streetLampGlows.push(glowSprite);

    const subArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.75, 8), lampBodyMat);
    subArm.rotation.z = Math.PI / 2;
    subArm.position.set(-0.38, 4.4, 0);
    lamp.add(subArm);

    const subHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), lampBodyMat);
    subHead.position.set(-0.7, 4.4, 0);
    lamp.add(subHead);

    const subLens = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), bulbMat);
    subLens.rotation.x = Math.PI / 2;
    subLens.position.set(-0.7, 4.35, 0);
    lamp.add(subLens);

    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.35), flagMat);
    flag.position.set(-0.36, 5.6, 0);
    lamp.add(flag);

    worldGroup.add(lamp);
    registerSolidBox(x - 0.28, x + 0.28, z - 0.28, z + 0.28, CITY.sidewalkHeight, CITY.sidewalkHeight + 8.3);
}

export function buildRoadSignBoard() {
    const signTex = UrbanTextureFactory.createRoadSignTexture();
    const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 2.2, 0.14),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
    );
    signBoard.position.set(7.5, 6.2, 7.5);
    signBoard.rotation.y = -0.35;
    signBoard.castShadow = true;
    worldGroup.add(signBoard);

    [-1.7, 1.7].forEach(ox => {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 6.2, 8), metalPoleMat);
        sp.position.set(7.5 + ox, 3.1, 7.5);
        sp.castShadow = true;
        worldGroup.add(sp);
        registerSolidBox(7.5 + ox - 0.2, 7.5 + ox + 0.2, 7.3, 7.7, 0, 6.2);
    });
}

export function updateTrafficLights(elapsed) {
    const cycle = elapsed % 16;
    trafficLights.forEach(tl => {
        const phase = tl.phaseGroup === 0 ? cycle : (cycle + 8) % 16;
        tl.lenses[0].emissiveIntensity = phase < 6.5 ? 2.0 : 0.05;
        tl.lenses[1].emissiveIntensity = (phase >= 6.5 && phase < 8.0) ? 2.0 : 0.05;
        tl.lenses[2].emissiveIntensity = phase >= 8.0 ? 2.0 : 0.05;
    });
}
