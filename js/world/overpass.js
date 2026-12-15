import * as THREE from 'three';
import { CITY } from '../core/config.js';
import { registerSolidBox, registerWalkableSurface } from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';

export function buildPedestrianOverpass() {
    const bridgeGroup = new THREE.Group();
    const deckY = 5.4;
    const bridgeWidth = 3.4;
    const spanLen = 23.0;

    const steelGirderMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.34,
        metalness: 0.72
    });
    const concretePierMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.78
    });
    const deckSurfaceMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.72
    });
    const nosingYellowMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.45
    });
    const tactileTex = UrbanTextureFactory.createTactilePavingTexture();
    const tactileMat = new THREE.MeshStandardMaterial({
        map: tactileTex.map,
        normalMap: tactileTex.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.65
    });

    [-10.2, 10.2].forEach(px => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, deckY - 0.3, 2.8), concretePierMat);
        pier.position.set(px, (deckY - 0.3) / 2, 0);
        pier.castShadow = true;
        pier.receiveShadow = true;
        bridgeGroup.add(pier);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 3.2), concretePierMat);
        cap.position.set(px, deckY - 0.45, 0);
        cap.castShadow = true;
        bridgeGroup.add(cap);
    });

    const girder = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.55, bridgeWidth), steelGirderMat);
    girder.position.set(0, deckY - 0.25, 0);
    girder.castShadow = true;
    girder.receiveShadow = true;
    bridgeGroup.add(girder);

    const walkDeck = new THREE.Mesh(new THREE.BoxGeometry(spanLen - 0.2, 0.12, bridgeWidth - 0.4), deckSurfaceMat);
    walkDeck.position.set(0, deckY + 0.06, 0);
    walkDeck.receiveShadow = true;
    bridgeGroup.add(walkDeck);

    const deckTactile = new THREE.Mesh(new THREE.PlaneGeometry(spanLen - 1.0, 0.36), tactileMat);
    deckTactile.rotation.x = -Math.PI / 2;
    deckTactile.position.set(0, deckY + 0.125, 0);
    bridgeGroup.add(deckTactile);

    [-bridgeWidth / 2 + 0.12, bridgeWidth / 2 - 0.12].forEach(rz => {
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.07, 0.07), steelGirderMat);
        topRail.position.set(0, deckY + 1.25, rz);
        topRail.castShadow = true;
        bridgeGroup.add(topRail);

        const midRail = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.05, 0.05), steelGirderMat);
        midRail.position.set(0, deckY + 0.72, rz);
        bridgeGroup.add(midRail);

        const barCount = 34;
        for (let i = 0; i <= barCount; i++) {
            const bx = -spanLen / 2 + (i / barCount) * spanLen;
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6), steelGirderMat);
            bar.position.set(bx, deckY + 0.66, rz);
            bridgeGroup.add(bar);
        }
    });

    const buildStairFlight = (startX, startY, startZ, endX, endY, endZ, width, stepCount) => {
        const flight = new THREE.Group();
        const dx = endX - startX;
        const dy = endY - startY;
        const dz = endZ - startZ;
        const horizLen = Math.hypot(dx, dz);
        const slopeLen = Math.hypot(horizLen, dy);
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.atan2(dy, horizLen);

        flight.position.set(startX, startY, startZ);
        flight.rotation.y = yaw;

        const stringerGroup = new THREE.Group();
        stringerGroup.rotation.x = -pitch;
        flight.add(stringerGroup);

        [-width / 2 + 0.08, width / 2 - 0.08].forEach(sx => {
            const str = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, slopeLen), steelGirderMat);
            str.position.set(sx, -0.1, slopeLen / 2);
            str.castShadow = true;
            stringerGroup.add(str);

            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, slopeLen), steelGirderMat);
            rail.position.set(sx, 1.05, slopeLen / 2);
            stringerGroup.add(rail);
        });

        for (let i = 1; i <= stepCount; i++) {
            const t = i / stepCount;
            const stepY = t * dy;
            const stepZ = t * horizLen;

            const tread = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.06, horizLen / stepCount + 0.06), deckSurfaceMat);
            tread.position.set(0, stepY, stepZ);
            tread.castShadow = true;
            tread.receiveShadow = true;
            flight.add(tread);

            const nosing = new THREE.Mesh(new THREE.BoxGeometry(width - 0.28, 0.065, 0.05), nosingYellowMat);
            nosing.position.set(0, stepY + 0.003, stepZ + (horizLen / stepCount) * 0.45);
            flight.add(nosing);
        }

        bridgeGroup.add(flight);
    };

    const landingY = deckY / 2;
    buildStairFlight(11.5, landingY, -1.6, 11.5, deckY, 6.2, 2.2, 14);
    buildStairFlight(11.5, CITY.sidewalkHeight, 6.2, 11.5, landingY, -1.6, 2.2, 14);

    const landing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 3.2), concretePierMat);
    landing.position.set(11.5, landingY - 0.15, -1.6);
    landing.castShadow = true;
    bridgeGroup.add(landing);

    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, landingY, 10), concretePierMat);
    lPost.position.set(11.5, landingY / 2, -1.6);
    lPost.castShadow = true;
    bridgeGroup.add(lPost);

    const nameplateTex = UrbanTextureFactory.createDaylightShopSignTexture('中央横断歩道橋', 'CHUO PEDESTRIAN BRIDGE', '#1e293b', '#f8fafc');
    const nameplate = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.55, 0.08),
        new THREE.MeshStandardMaterial({ map: nameplateTex, roughness: 0.4 })
    );
    nameplate.position.set(9.8, deckY - 0.25, bridgeWidth / 2 + 0.05);
    bridgeGroup.add(nameplate);

    bridgeGroup.position.set(6, 0, 14);
    bridgeGroup.rotation.y = Math.PI / 2;
    worldGroup.add(bridgeGroup);

    const bridgeWorldOrigin = new THREE.Vector3(6, 0, 14);
    const localToWorldXZ = (lx, lz) => ({
        x: bridgeWorldOrigin.x + lz,
        z: bridgeWorldOrigin.z - lx
    });

    [-10.2, 10.2].forEach(px => {
        const wp = localToWorldXZ(px, 0);
        registerSolidBox(wp.x - 1.5, wp.x + 1.5, wp.z - 0.7, wp.z + 0.7, 0, deckY);
    });
    registerSolidBox(
        localToWorldXZ(11.5, -1.6).x - 0.3,
        localToWorldXZ(11.5, -1.6).x + 0.3,
        localToWorldXZ(11.5, -1.6).z - 0.3,
        localToWorldXZ(11.5, -1.6).z + 0.3,
        0,
        landingY
    );

    const deckA = localToWorldXZ(-spanLen / 2, -bridgeWidth / 2 + 0.2);
    const deckB = localToWorldXZ(spanLen / 2, bridgeWidth / 2 - 0.2);
    registerWalkableSurface(
        Math.min(deckA.x, deckB.x),
        Math.max(deckA.x, deckB.x),
        Math.min(deckA.z, deckB.z),
        Math.max(deckA.z, deckB.z),
        deckY + 0.12
    );

    for (let s = 0; s < 14; s++) {
        const t0 = s / 14;
        const t1 = (s + 1) / 14;
        const yMid = CITY.sidewalkHeight + ((t0 + t1) / 2) * (landingY - CITY.sidewalkHeight);
        const z0 = 6.2 + t0 * (-1.6 - 6.2);
        const z1 = 6.2 + t1 * (-1.6 - 6.2);
        const p0 = localToWorldXZ(11.5 - 1.0, z0);
        const p1 = localToWorldXZ(11.5 + 1.0, z1);
        registerWalkableSurface(
            Math.min(p0.x, p1.x),
            Math.max(p0.x, p1.x),
            Math.min(p0.z, p1.z),
            Math.max(p0.z, p1.z),
            yMid
        );

        const uMid = landingY + ((t0 + t1) / 2) * (deckY - landingY);
        const uz0 = -1.6 + t0 * (6.2 - (-1.6));
        const uz1 = -1.6 + t1 * (6.2 - (-1.6));
        const up0 = localToWorldXZ(11.5 - 1.0, uz0);
        const up1 = localToWorldXZ(11.5 + 1.0, uz1);
        registerWalkableSurface(
            Math.min(up0.x, up1.x),
            Math.max(up0.x, up1.x),
            Math.min(up0.z, up1.z),
            Math.max(up0.z, up1.z),
            uMid
        );
    }
}
