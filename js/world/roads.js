import * as THREE from 'three';
import { CITY, STEP, ROAD_COORDS } from '../core/config.js';
import { registerWalkableSurface } from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';

export function buildRoads() {
    const totalSpan = STEP * (CITY.gridRadius * 2 + 1) + 260;

    const asphalt = UrbanTextureFactory.createAsphaltTextures();
    const roadMat = new THREE.MeshStandardMaterial({
        map: asphalt.map,
        roughnessMap: asphalt.roughnessMap,
        normalMap: asphalt.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.86,
        metalness: 0.06
    });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(totalSpan, totalSpan), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    worldGroup.add(roadMesh);
    registerWalkableSurface(-totalSpan / 2, totalSpan / 2, -totalSpan / 2, totalSpan / 2, 0.0);

    const markingMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.65,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
    });
    const yellowLineMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.65,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
    });
    const manholeMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.45,
        metalness: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
    });

    const addFlatMarking = (w, d, x, z, mat = markingMat, rotY = 0) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = rotY;
        m.position.set(x, 0.015, z);
        m.receiveShadow = true;
        worldGroup.add(m);
    };

    ROAD_COORDS.forEach(rc => {
        addFlatMarking(totalSpan, 0.18, 0, rc - 0.16, yellowLineMat);
        addFlatMarking(totalSpan, 0.18, 0, rc + 0.16, yellowLineMat);
        addFlatMarking(totalSpan, 0.22, 0, rc - CITY.roadWidth / 2 + 0.4, markingMat);
        addFlatMarking(totalSpan, 0.22, 0, rc + CITY.roadWidth / 2 - 0.4, markingMat);

        addFlatMarking(0.18, totalSpan, rc - 0.16, 0, yellowLineMat);
        addFlatMarking(0.18, totalSpan, rc + 0.16, 0, yellowLineMat);
        addFlatMarking(0.22, totalSpan, rc - CITY.roadWidth / 2 + 0.4, 0, markingMat);
        addFlatMarking(0.22, totalSpan, rc + CITY.roadWidth / 2 - 0.4, 0, markingMat);

        for (let pos = -totalSpan / 2; pos < totalSpan / 2; pos += 10) {
            const nearIntersection = ROAD_COORDS.some(ic => Math.abs(pos - ic) < CITY.roadWidth * 0.85);
            if (!nearIntersection) {
                addFlatMarking(4.2, 0.16, pos, rc - 4.3, markingMat);
                addFlatMarking(4.2, 0.16, pos, rc + 4.3, markingMat);
                addFlatMarking(0.16, 4.2, rc - 4.3, pos, markingMat);
                addFlatMarking(0.16, 4.2, rc + 4.3, pos, markingMat);

                if (Math.abs(pos % 30) < 5) {
                    const mh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), manholeMat);
                    mh.rotation.x = -Math.PI / 2;
                    mh.position.set(pos + 2, 0.02, rc + 2.5);
                    worldGroup.add(mh);
                }
            }
        }
    });

    ROAD_COORDS.forEach(ix => {
        ROAD_COORDS.forEach(iz => {
            const halfRoad = CITY.roadWidth / 2;
            const cwOffset = halfRoad + 2.2;
            const stripeCount = 8;
            const stripeGap = (CITY.roadWidth - 2.0) / stripeCount;

            for (let s = 0; s < stripeCount; s++) {
                const off = -halfRoad + 1.0 + (s + 0.5) * stripeGap;
                addFlatMarking(0.55, 3.6, ix + off, iz - cwOffset, markingMat);
                addFlatMarking(0.55, 3.6, ix + off, iz + cwOffset, markingMat);
                addFlatMarking(3.6, 0.55, ix - cwOffset, iz + off, markingMat);
                addFlatMarking(3.6, 0.55, ix + cwOffset, iz + off, markingMat);
            }

            const stopDist = cwOffset + 2.8;
            addFlatMarking(CITY.roadWidth / 2 - 0.8, 0.45, ix - CITY.roadWidth / 4, iz - stopDist, markingMat);
            addFlatMarking(CITY.roadWidth / 2 - 0.8, 0.45, ix + CITY.roadWidth / 4, iz + stopDist, markingMat);
            addFlatMarking(0.45, CITY.roadWidth / 2 - 0.8, ix + stopDist, iz - CITY.roadWidth / 4, markingMat);
            addFlatMarking(0.45, CITY.roadWidth / 2 - 0.8, ix - stopDist, iz + CITY.roadWidth / 4, markingMat);
        });
    });
}
