import * as THREE from 'three';
import { CITY } from '../core/config.js';
import { treePlacements } from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';

export function buildStreetTrees() {
    const barkTex = UrbanTextureFactory.createBarkTextures();
    const trunkMat = new THREE.MeshStandardMaterial({
        map: barkTex.map,
        normalMap: barkTex.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughness: 0.92
    });
    const planterStoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.75 });
    const grateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.7 });

    const leafMatrices = [];
    const leafColors = [];
    const palette = [
        new THREE.Color(0x2d6a4f),
        new THREE.Color(0x40916c),
        new THREE.Color(0x52b788),
        new THREE.Color(0x74c69d),
        new THREE.Color(0x3a7d44)
    ];

    const dummy = new THREE.Object3D();

    treePlacements.forEach((pos, tIdx) => {
        const treeGroup = new THREE.Group();
        treeGroup.position.set(pos.x, CITY.sidewalkHeight, pos.z);

        const planter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.75), planterStoneMat);
        planter.position.y = 0.07;
        planter.receiveShadow = true;
        treeGroup.add(planter);

        const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.15, 16), grateMat);
        grate.position.y = 0.076;
        grate.receiveShadow = true;
        treeGroup.add(grate);

        const seed = tIdx * 13.7;
        const scaleH = 0.9 + (Math.sin(seed) * 0.5 + 0.5) * 0.35;
        const trunkH = 3.1 * scaleH;

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, trunkH, 8), trunkMat);
        trunk.position.y = trunkH / 2;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        treeGroup.add(trunk);

        const branchConfigs = [
            { yaw: 0.3,  tilt: 0.48, len: 2.3 * scaleH, yStart: trunkH * 0.78 },
            { yaw: 1.9,  tilt: 0.52, len: 2.2 * scaleH, yStart: trunkH * 0.82 },
            { yaw: 3.5,  tilt: 0.45, len: 2.4 * scaleH, yStart: trunkH * 0.75 },
            { yaw: 5.1,  tilt: 0.50, len: 2.1 * scaleH, yStart: trunkH * 0.85 },
            { yaw: 1.0,  tilt: 0.22, len: 2.5 * scaleH, yStart: trunkH * 0.90 }
        ];

        branchConfigs.forEach((b, bIdx) => {
            const branchHolder = new THREE.Group();
            branchHolder.position.y = b.yStart;
            branchHolder.rotation.y = b.yaw + (tIdx % 5) * 0.4;
            branchHolder.rotation.z = b.tilt;
            treeGroup.add(branchHolder);

            const branchMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.035, 0.085, b.len, 6),
                trunkMat
            );
            branchMesh.position.y = b.len / 2;
            branchMesh.castShadow = true;
            branchHolder.add(branchMesh);

            treeGroup.updateMatrixWorld(true);
            branchHolder.updateMatrixWorld(true);

            for (let l = 0; l < 18; l++) {
                const along = 0.35 + (l / 18) * 0.75;
                const spread = 0.85 + Math.sin(l * 2.1) * 0.45;
                const ang = l * 2.39996;

                const localPos = new THREE.Vector3(
                    Math.cos(ang) * spread,
                    b.len * along + 0.35,
                    Math.sin(ang) * spread
                );
                localPos.applyMatrix4(branchHolder.matrixWorld);

                dummy.position.copy(localPos);
                dummy.rotation.set(
                    (Math.random() - 0.5) * 1.4,
                    Math.random() * Math.PI * 2,
                    (Math.random() - 0.5) * 1.4
                );
                const s = 0.68 + Math.random() * 0.42;
                dummy.scale.set(s, s, s);
                dummy.updateMatrix();

                leafMatrices.push(dummy.matrix.clone());
                const col = palette[(tIdx + bIdx + l) % palette.length].clone();
                const heightTint = THREE.MathUtils.clamp((localPos.y - 3.0) / 4.5, 0.75, 1.25);
                col.multiplyScalar(heightTint);
                leafColors.push(col);
            }
        });

        worldGroup.add(treeGroup);
    });

    if (leafMatrices.length > 0) {
        const leafTex = UrbanTextureFactory.createLeafTexture();
        const leafGeo = new THREE.PlaneGeometry(0.85, 0.85);
        const leafMat = new THREE.MeshStandardMaterial({
            map: leafTex,
            alphaTest: 0.42,
            side: THREE.DoubleSide,
            roughness: 0.62,
            metalness: 0.02
        });

        const leafInstancedMesh = new THREE.InstancedMesh(leafGeo, leafMat, leafMatrices.length);
        leafInstancedMesh.castShadow = true;
        leafInstancedMesh.receiveShadow = true;

        for (let i = 0; i < leafMatrices.length; i++) {
            leafInstancedMesh.setMatrixAt(i, leafMatrices[i]);
            leafInstancedMesh.setColorAt(i, leafColors[i]);
        }
        leafInstancedMesh.instanceMatrix.needsUpdate = true;
        if (leafInstancedMesh.instanceColor) leafInstancedMesh.instanceColor.needsUpdate = true;
        worldGroup.add(leafInstancedMesh);
    }
}
