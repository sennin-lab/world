import * as THREE from 'three';
import { CITY, STEP, fpPlayer } from '../core/config.js';
import { camera } from '../core/scene.js';
import { walkableSurfaces, solidObstacles } from '../core/registry.js';
import { getVehicleBoxes } from '../vehicles/vehicles.js';

const HEAD_HEIGHT = 1.65;
const STEP_UP_LIMIT = 0.65;
const FALL_RESPAWN_Y = -20;
const SPAWN_X = 14;
const SPAWN_Z = 17;
const WALK_SPEED = 5.4;
const SPRINT_SPEED = 10.5;
const GRAVITY = 16.5;

export function getSupportHeightAt(x, z, currentFeetY) {
    let bestY = 0.0;
    for (let i = 0; i < walkableSurfaces.length; i++) {
        const s = walkableSurfaces[i];
        if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
            if (s.topY <= currentFeetY + STEP_UP_LIMIT && s.topY > bestY) {
                bestY = s.topY;
            }
        }
    }
    return bestY;
}

function pushOutOfBoxes(pos, feetY, radius, boxes) {
    for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (feetY + HEAD_HEIGHT < b.bottomY || feetY > b.topY) continue;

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

function isBlocked(x, z, feetY, radius, boxes) {
    for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (feetY + HEAD_HEIGHT < b.bottomY || feetY > b.topY) continue;
        const closestX = THREE.MathUtils.clamp(x, b.minX, b.maxX);
        const closestZ = THREE.MathUtils.clamp(z, b.minZ, b.maxZ);
        const dx = x - closestX;
        const dz = z - closestZ;
        if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
}

export function findSpawnPosition(startX, startZ) {
    const radius = fpPlayer.radius + 0.1;
    const vehicleBoxes = getVehicleBoxes();
    for (let ring = 0; ring <= 12; ring++) {
        const steps = ring === 0 ? 1 : ring * 8;
        for (let k = 0; k < steps; k++) {
            const ang = (k / steps) * Math.PI * 2;
            const x = startX + Math.cos(ang) * ring;
            const z = startZ + Math.sin(ang) * ring;
            const y = getSupportHeightAt(x, z, 0.5);
            if (y < 0.1) continue;
            if (!isBlocked(x, z, y, radius, solidObstacles) && !isBlocked(x, z, y, radius, vehicleBoxes)) {
                return { x, y, z };
            }
        }
    }
    return { x: startX, y: CITY.sidewalkHeight, z: startZ };
}

export function respawnFirstPerson() {
    const spawn = findSpawnPosition(SPAWN_X, SPAWN_Z);
    fpPlayer.position.set(spawn.x, spawn.y, spawn.z);
    fpPlayer.velocityY = 0;
    fpPlayer.isGrounded = true;
    fpPlayer.yaw = -0.55;
    fpPlayer.pitch = 0.04;
    fpPlayer.walkPhase = 0;
}

export function updateFirstPerson(delta) {
    const moveForward = (fpPlayer.keys.forward ? 1 : 0) - (fpPlayer.keys.backward ? 1 : 0) - fpPlayer.stickMove.y;
    const moveRight = (fpPlayer.keys.right ? 1 : 0) - (fpPlayer.keys.left ? 1 : 0) + fpPlayer.stickMove.x;

    const isSprinting = fpPlayer.keys.sprint || fpPlayer.sprinting;
    const speed = isSprinting ? SPRINT_SPEED : WALK_SPEED;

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

    const vehicleBoxes = getVehicleBoxes();
    pushOutOfBoxes(fpPlayer.position, fpPlayer.position.y, fpPlayer.radius, solidObstacles);
    pushOutOfBoxes(fpPlayer.position, fpPlayer.position.y, fpPlayer.radius, vehicleBoxes);

    fpPlayer.velocityY -= GRAVITY * delta;
    fpPlayer.position.y += fpPlayer.velocityY * delta;

    const groundY = getSupportHeightAt(fpPlayer.position.x, fpPlayer.position.z, fpPlayer.position.y);
    if (fpPlayer.position.y <= groundY) {
        fpPlayer.position.y = groundY;
        fpPlayer.velocityY = 0;
        fpPlayer.isGrounded = true;
    } else {
        fpPlayer.isGrounded = false;
    }

    if (fpPlayer.position.y < FALL_RESPAWN_Y) {
        respawnFirstPerson();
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
