import * as THREE from 'three';
import { CITY, STEP } from '../core/config.js';
import { registerSolidBox, registerWalkableSurface, treePlacements } from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';
import {
    createUtilityPole,
    createGuardRailSegment,
    createTrafficSignal,
    createStreetLamp
} from './streetFurniture.js';

export function buildBlocks() {
    const sidewalkTex = UrbanTextureFactory.createSidewalkTextures();
    const sidewalkMat = new THREE.MeshStandardMaterial({
        map: sidewalkTex.map,
        normalMap: sidewalkTex.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.78,
        metalness: 0.05
    });
    const curbMat = new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        roughness: 0.68
    });
    const tactileTex = UrbanTextureFactory.createTactilePavingTexture();
    const tactileMat = new THREE.MeshStandardMaterial({
        map: tactileTex.map,
        normalMap: tactileTex.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.65
    });

    const registerStreetTree = (x, z) => {
        treePlacements.push({ x, z });
        registerSolidBox(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, 8);
    };

    for (let gx = -CITY.gridRadius; gx <= CITY.gridRadius; gx++) {
        for (let gz = -CITY.gridRadius; gz <= CITY.gridRadius; gz++) {
            const bx = gx * STEP;
            const bz = gz * STEP;
            const half = CITY.blockSize / 2;

            const sw = new THREE.Mesh(
                new THREE.BoxGeometry(CITY.blockSize, CITY.sidewalkHeight, CITY.blockSize),
                sidewalkMat
            );
            sw.position.set(bx, CITY.sidewalkHeight / 2, bz);
            sw.receiveShadow = true;
            sw.castShadow = true;
            worldGroup.add(sw);
            registerWalkableSurface(bx - half, bx + half, bz - half, bz + half, CITY.sidewalkHeight);

            const curbThick = 0.22;
            const curbH = CITY.sidewalkHeight + 0.02;
            const cN = new THREE.Mesh(new THREE.BoxGeometry(CITY.blockSize, curbH, curbThick), curbMat);
            cN.position.set(bx, curbH / 2, bz - half + curbThick / 2);
            cN.receiveShadow = true;
            worldGroup.add(cN);

            const cS = cN.clone();
            cS.position.z = bz + half - curbThick / 2;
            worldGroup.add(cS);

            const cE = new THREE.Mesh(new THREE.BoxGeometry(curbThick, curbH, CITY.blockSize), curbMat);
            cE.position.set(bx + half - curbThick / 2, curbH / 2, bz);
            cE.receiveShadow = true;
            worldGroup.add(cE);

            const cW = cE.clone();
            cW.position.x = bx - half + curbThick / 2;
            worldGroup.add(cW);

            const tacY = CITY.sidewalkHeight + 0.008;
            const tacN = new THREE.Mesh(new THREE.PlaneGeometry(CITY.blockSize - 2.4, 0.42), tactileMat);
            tacN.rotation.x = -Math.PI / 2;
            tacN.position.set(bx, tacY, bz - half + 0.85);
            worldGroup.add(tacN);

            const tacS = tacN.clone();
            tacS.position.z = bz + half - 0.85;
            worldGroup.add(tacS);

            const tacE = new THREE.Mesh(new THREE.PlaneGeometry(0.42, CITY.blockSize - 2.4), tactileMat);
            tacE.rotation.x = -Math.PI / 2;
            tacE.position.set(bx + half - 0.85, tacY, bz);
            worldGroup.add(tacE);

            const tacW = tacE.clone();
            tacW.position.x = bx - half + 0.85;
            worldGroup.add(tacW);

            const railInset = 0.45;
            const railSpan = CITY.blockSize - 11.0;
            createGuardRailSegment(bx - railSpan / 2, bz - half + railInset, bx + railSpan / 2, bz - half + railInset);
            createGuardRailSegment(bx - railSpan / 2, bz + half - railInset, bx + railSpan / 2, bz + half - railInset);
            createGuardRailSegment(bx - half + railInset, bz - railSpan / 2, bx - half + railInset, bz + railSpan / 2);
            createGuardRailSegment(bx + half - railInset, bz - railSpan / 2, bx + half - railInset, bz + railSpan / 2);

            const treeOffsets = [-12, 0, 12];
            treeOffsets.forEach(tOff => {
                registerStreetTree(bx + tOff, bz - half + 1.9);
                registerStreetTree(bx + tOff, bz + half - 1.9);
                if (tOff !== 0) {
                    registerStreetTree(bx - half + 1.9, bz + tOff);
                    registerStreetTree(bx + half - 1.9, bz + tOff);
                }
            });

            createUtilityPole(bx - 16.5, bz + half - 0.9);
            createUtilityPole(bx + 16.5, bz - half + 0.9);

            createStreetLamp(bx - 14, bz - half + 0.7, -Math.PI / 2);
            createStreetLamp(bx + 14, bz - half + 0.7, -Math.PI / 2);
            createStreetLamp(bx - 14, bz + half - 0.7, Math.PI / 2);
            createStreetLamp(bx + 14, bz + half - 0.7, Math.PI / 2);

            const cornerInset = half - 1.2;
            createTrafficSignal(bx + cornerInset, bz + cornerInset, Math.PI, 0);
            createTrafficSignal(bx - cornerInset, bz - cornerInset, 0, 1);
        }
    }
}
