import * as THREE from 'three';
import { CITY, STEP, fpPlayer } from '../core/config.js';
import { camera } from '../core/scene.js';
import { walkableSurfaces, solidObstacles } from '../core/registry.js';

export function getSupportHeightAt(x, z, currentFeetY) {
    let bestY = 0.0;
    for (let i = 0; i < walkableSurfaces.length; i++) {
        const s = walkableSurfaces[i];
        if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
            if (s.topY <= currentFeetY + 0.65 && s.topY > bestY) {
                bestY = s.topY;
            }
        }
    }
    return bestY;
}

export function resolveHorizontalCollisions(pos, feetY, radius) {
    for (let i = 0; i < solidObstacles.length; i++) {
        const b = solidObstacles[i];
        if (feetY + 1.65 < b.bottomY || feetY > b.topY) continue;

        const closestX = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
        const closestZ = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
                const overlap = radius - dist;
                pos.x += (dx / dist) * overlap;
                pos.z += (dz / dist) * overlap;
            } else {
                const penLeft = Math.abs(pos.x - b.minX);
                const penRight = Math.abs(b.maxX - pos.x);
                const penTop = Math.abs(pos.z - b.minZ);
                const penBot = Math.abs(b.maxZ - pos.z);
                const minPen = Math.min(penLeft, penRight, penTop, penBot);
                if (minPen === penLeft) pos.x = b.minX - radius;
                else if (minPen === penRight) pos.x = b.maxX + radius;
                else if (minPen === penTop) pos.z = b.minZ - radius;
                else pos.z = b.maxZ + radius;
            }
        }
    }
}

export function updateFirstPerson(delta) {
    const moveForward = (fpPlayer.keys.forward ? 1 : 0) - (fpPlayer.keys.backward ? 1 : 0) - fpPlayer.stickMove.y;
    const moveRight = (fpPlayer.keys.right ? 1 : 0) - (fpPlayer.keys.left ? 1 : 0) + fpPlayer.stickMove.x;

    const isSprinting = fpPlayer.keys.sprint || fpPlayer.sprinting;
    const speed = isSprinting ? 10.5 : 5.4;

    const forwardVec = new THREE.Vector3(-Math.sin(fpPlayer.yaw), 0, -Math.cos(fpPlayer.yaw));
    const rightVec = new THREE.Vector3(Math.cos(fpPlayer.yaw), 0, -Math.sin(fpPlayer.yaw));

    const wishDir = new THREE.Vector3()
        .addScaledVector(forwardVec, moveForward)
        .addScaledVector(rightVec, moveRight);

    const horizSpeed = wishDir.length();
    if (horizSpeed > 0.001) {
        wishDir.normalize();
        const moveScale = Math.min(1.0, horizSpeed);
        fpPlayer.position.x += wishDir.x * speed * moveScale * delta;
        fpPlayer.position.z += wishDir.z * speed * moveScale * delta;
        fpPlayer.walkPhase += delta * (isSprinting ? 14.0 : 9.5) * moveScale;
    } else {
        fpPlayer.walkPhase = 0;
    }

    const maxBound = (CITY.gridRadius + 0.5) * STEP + 45;
    fpPlayer.position.x = THREE.MathUtils.clamp(fpPlayer.position.x, -maxBound, maxBound);
    fpPlayer.position.z = THREE.MathUtils.clamp(fpPlayer.position.z, -maxBound, maxBound);

    resolveHorizontalCollisions(fpPlayer.position, fpPlayer.position.y, fpPlayer.radius);

    fpPlayer.velocityY -= 16.5 * delta;
    fpPlayer.position.y += fpPlayer.velocityY * delta;

    const groundY = getSupportHeightAt(fpPlayer.position.x, fpPlayer.position.z, fpPlayer.position.y);
    if (fpPlayer.position.y <= groundY) {
        fpPlayer.position.y = groundY;
        fpPlayer.velocityY = 0;
        fpPlayer.isGrounded = true;
    } else {
        fpPlayer.isGrounded = false;
    }

    const bobOffset = fpPlayer.isGrounded && horizSpeed > 0.05
        ? Math.sin(fpPlayer.walkPhase) * (isSprinting ? 0.075 : 0.045)
        : 0;

    camera.position.set(
        fpPlayer.position.x,
        fpPlayer.position.y + fpPlayer.eyeHeight + bobOffset,
        fpPlayer.position.z
    );

    const euler = new THREE.Euler(fpPlayer.pitch, fpPlayer.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
}
