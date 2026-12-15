import * as THREE from 'three';
import { CITY, STEP, ROAD_COORDS } from '../core/config.js';
import { vehicleHeadlights, vehicleTaillights } from '../core/registry.js';
import { worldGroup } from '../core/scene.js';

const vehicles = [];

export function buildVehicles() {
    const limit = (CITY.gridRadius + 0.5) * STEP + 40;

    const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.08,
        metalness: 0.9,
        envMapIntensity: 1.6
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });

    const carPalettes = [
        { type: 'sedan', color: 0xf8fafc, w: 1.8, h: 1.45, l: 4.5 },
        { type: 'sedan', color: 0x1e293b, w: 1.8, h: 1.45, l: 4.5 },
        { type: 'sedan', color: 0x94a3b8, w: 1.8, h: 1.45, l: 4.5 },
        { type: 'taxi',  color: 0x0f172a, w: 1.8, h: 1.5,  l: 4.5 },
        { type: 'van',   color: 0xffffff, w: 1.85, h: 1.95, l: 4.7 },
        { type: 'bus',   color: 0xe2e8f0, w: 2.45, h: 3.1,  l: 10.2 }
    ];

    const createVehicleMesh = (spec) => {
        const car = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({
            color: spec.color,
            roughness: 0.18,
            metalness: 0.55,
            envMapIntensity: 1.4
        });

        if (spec.type === 'bus') {
            const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h - 0.35, spec.l), bodyMat);
            body.position.y = (spec.h - 0.35) / 2 + 0.35;
            body.castShadow = true;
            car.add(body);

            const stripe = new THREE.Mesh(
                new THREE.BoxGeometry(spec.w + 0.04, 0.35, spec.l + 0.02),
                new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 })
            );
            stripe.position.y = 1.1;
            car.add(stripe);

            const win = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.03, 1.05, spec.l - 0.6), glassMat);
            win.position.y = 2.15;
            car.add(win);
        } else if (spec.type === 'van') {
            const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h - 0.3, spec.l), bodyMat);
            body.position.y = (spec.h - 0.3) / 2 + 0.3;
            body.castShadow = true;
            car.add(body);

            const win = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.03, 0.65, spec.l * 0.45), glassMat);
            win.position.set(0, 1.4, spec.l * 0.22);
            car.add(win);
        } else {
            const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.68, spec.l), bodyMat);
            lower.position.y = 0.62;
            lower.castShadow = true;
            car.add(lower);

            const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.86, 0.56, spec.l * 0.54), glassMat);
            cabin.position.set(0, 1.2, -0.15);
            cabin.castShadow = true;
            car.add(cabin);

            const roof = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.82, 0.08, spec.l * 0.48), bodyMat);
            roof.position.set(0, 1.49, -0.15);
            car.add(roof);

            if (spec.type === 'taxi') {
                const lantern = new THREE.Mesh(
                    new THREE.BoxGeometry(0.45, 0.16, 0.22),
                    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
                );
                lantern.position.set(0, 1.6, -0.1);
                car.add(lantern);
            }
        }

        const hlMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(0xfffbeb),
            emissiveIntensity: 0.2
        });
        const tlMat = new THREE.MeshStandardMaterial({
            color: 0x991b1b,
            emissive: new THREE.Color(0xef4444),
            emissiveIntensity: 0.5
        });
        [-spec.w * 0.34, spec.w * 0.34].forEach(lx => {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.05), hlMat);
            hl.position.set(lx, 0.68, spec.l / 2 + 0.01);
            car.add(hl);

            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.05), tlMat);
            tl.position.set(lx, 0.72, -spec.l / 2 - 0.01);
            car.add(tl);
        });
        vehicleHeadlights.push(hlMat);
        vehicleTaillights.push(tlMat);

        const wheels = [];
        const wheelZ = spec.l * 0.32;
        const wheelX = spec.w * 0.48;
        [[-wheelX, wheelZ], [wheelX, wheelZ], [-wheelX, -wheelZ], [wheelX, -wheelZ]].forEach(([wx, wz]) => {
            const wGroup = new THREE.Group();
            wGroup.position.set(wx, 0.35, wz);

            const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14), tireMat);
            tire.rotation.z = Math.PI / 2;
            wGroup.add(tire);

            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 10), wheelMat);
            rim.rotation.z = Math.PI / 2;
            wGroup.add(rim);

            car.add(wGroup);
            wheels.push(wGroup);
        });

        return { car, wheels };
    };

    for (let i = 0; i < 42; i++) {
        const spec = carPalettes[i % carPalettes.length];
        const { car: mesh, wheels } = createVehicleMesh(spec);

        const rc = ROAD_COORDS[Math.floor(Math.random() * ROAD_COORDS.length)];
        const alongX = Math.random() > 0.5;
        const dir = Math.random() > 0.5 ? 1 : -1;
        const lane = (Math.random() > 0.5 ? 2.2 : 6.1) * dir;

        if (alongX) {
            mesh.position.set((Math.random() - 0.5) * limit * 1.8, 0, rc - lane);
            mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
            mesh.position.set(rc + lane, 0, (Math.random() - 0.5) * limit * 1.8);
            mesh.rotation.y = dir > 0 ? 0 : Math.PI;
        }

        worldGroup.add(mesh);
        vehicles.push({
            mesh,
            wheels,
            alongX,
            dir,
            maxSpeed: spec.type === 'bus' ? 10 : (13 + Math.random() * 5),
            limit,
            halfW: spec.w / 2,
            halfL: spec.l / 2,
            height: spec.h
        });
    }
}

export function updateVehicles(delta) {
    for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const stepDist = v.maxSpeed * delta;
        if (v.alongX) {
            v.mesh.position.x += v.dir * stepDist;
            if (v.mesh.position.x > v.limit) v.mesh.position.x = -v.limit;
            if (v.mesh.position.x < -v.limit) v.mesh.position.x = v.limit;
        } else {
            v.mesh.position.z += v.dir * stepDist;
            if (v.mesh.position.z > v.limit) v.mesh.position.z = -v.limit;
            if (v.mesh.position.z < -v.limit) v.mesh.position.z = v.limit;
        }
        for (let w = 0; w < v.wheels.length; w++) {
            v.wheels[w].rotation.x += stepDist / 0.35;
        }
    }
}

const vehicleBoxes = [];

export function getVehicleBoxes() {
    vehicleBoxes.length = 0;
    for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const x = v.mesh.position.x;
        const z = v.mesh.position.z;
        const hx = v.alongX ? v.halfL : v.halfW;
        const hz = v.alongX ? v.halfW : v.halfL;
        vehicleBoxes.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, bottomY: 0, topY: v.height });
    }
    return vehicleBoxes;
}
