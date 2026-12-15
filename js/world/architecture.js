import * as THREE from 'three';
import { CITY, STEP } from '../core/config.js';
import {
    registerSolidBox,
    buildingGlassMaterials,
    rooftopFans,
    aviationBeacons
} from '../core/registry.js';
import { worldGroup } from '../core/scene.js';
import { UrbanTextureFactory } from '../textures/urbanTextures.js';

export function buildArchitecture() {
    const glassBlue = UrbanTextureFactory.createGlassCurtainWallTextures('blue');
    const glassGreen = UrbanTextureFactory.createGlassCurtainWallTextures('green');
    const glassBronze = UrbanTextureFactory.createGlassCurtainWallTextures('bronze');

    const makeCurtainMat = (texSet, repeatX = 2, repeatY = 3) => {
        const m = texSet.map.clone();
        const r = texSet.roughnessMap.clone();
        const n = texSet.normalMap.clone();
        const e = texSet.emissiveMap.clone();
        [m, r, n, e].forEach(t => {
            t.needsUpdate = true;
            t.repeat.set(repeatX, repeatY);
        });
        const mat = new THREE.MeshStandardMaterial({
            map: m,
            roughnessMap: r,
            normalMap: n,
            normalScale: new THREE.Vector2(0.85, 0.85),
            emissiveMap: e,
            emissive: new THREE.Color(0xfffbeb),
            emissiveIntensity: 0.0,
            roughness: 0.14,
            metalness: 0.72,
            envMapIntensity: 1.75
        });
        buildingGlassMaterials.push(mat);
        return mat;
    };

    const texBeige = UrbanTextureFactory.createConcreteBuildingTexture('#e5e0d8', false);
    const concreteBeige = new THREE.MeshStandardMaterial({
        map: texBeige.map,
        normalMap: texBeige.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.72,
        metalness: 0.08
    });

    const texArchConcrete = UrbanTextureFactory.createConcreteBuildingTexture('#cbd5e1', true);
    const concreteGray = new THREE.MeshStandardMaterial({
        map: texArchConcrete.map,
        normalMap: texArchConcrete.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.68,
        metalness: 0.1
    });

    const stonePodiumMat = new THREE.MeshStandardMaterial({
        color: 0xd6d3d1,
        roughness: 0.62,
        metalness: 0.06
    });
    const darkAlumMat = new THREE.MeshStandardMaterial({
        color: 0x27303f,
        roughness: 0.35,
        metalness: 0.78
    });
    const roofConcreteMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.85
    });
    const balconyGlassMat = new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.45,
        envMapIntensity: 1.5
    });
    const aoShadowMat = new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.22,
        depthWrite: false
    });

    const addRooftopDetails = (group, w, d, topY, hasHelipad = false) => {
        const pH = 1.15;
        const pThick = 0.45;
        const pN = new THREE.Mesh(new THREE.BoxGeometry(w, pH, pThick), stonePodiumMat);
        pN.position.set(0, topY + pH / 2, -d / 2 + pThick / 2);
        group.add(pN);
        const pS = pN.clone(); pS.position.z = d / 2 - pThick / 2; group.add(pS);
        const pE = new THREE.Mesh(new THREE.BoxGeometry(pThick, pH, d), stonePodiumMat);
        pE.position.set(w / 2 - pThick / 2, topY + pH / 2, 0);
        group.add(pE);
        const pW = pE.clone(); pW.position.x = -w / 2 + pThick / 2; group.add(pW);

        const phW = w * 0.35, phD = d * 0.35, phH = 3.8;
        const pent = new THREE.Mesh(new THREE.BoxGeometry(phW, phH, phD), roofConcreteMat);
        pent.position.set(-w * 0.18, topY + phH / 2, -d * 0.18);
        pent.castShadow = true;
        group.add(pent);

        for (let i = 0; i < 3; i++) {
            const hx = w * 0.2;
            const hz = -d * 0.25 + i * 2.1;
            const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 1.3), darkAlumMat);
            hvac.position.set(hx, topY + 0.68, hz);
            hvac.castShadow = true;
            group.add(hvac);

            const fanRotor = new THREE.Mesh(
                new THREE.BoxGeometry(0.95, 0.05, 0.16),
                new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 })
            );
            fanRotor.position.set(hx, topY + 1.38, hz);
            group.add(fanRotor);
            rooftopFans.push(fanRotor);
        }

        const rodH = hasHelipad ? 11 : 7;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, rodH, 8), darkAlumMat);
        rod.position.set(-w * 0.18, topY + phH + rodH / 2, -d * 0.18);
        group.add(rod);

        if (topY > 65) {
            const beaconMat = new THREE.MeshStandardMaterial({
                color: 0xef4444,
                emissive: new THREE.Color(0xff1111),
                emissiveIntensity: 2.5
            });
            const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), beaconMat);
            beacon.position.set(-w * 0.18, topY + phH + rodH + 0.15, -d * 0.18);
            group.add(beacon);
            aviationBeacons.push(beaconMat);
        }

        if (hasHelipad && w > 14 && d > 14) {
            const pad = new THREE.Mesh(
                new THREE.CylinderGeometry(5.2, 5.2, 0.15, 24),
                new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
            );
            pad.position.set(w * 0.12, topY + 0.08, d * 0.14);
            group.add(pad);

            const ring = new THREE.Mesh(
                new THREE.RingGeometry(4.2, 4.7, 24),
                new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(w * 0.12, topY + 0.16, d * 0.14);
            group.add(ring);
        }
    };

    const shopSigns = [
        { t: '東京中央銀行', s: 'TOKYO CENTRAL BANK', bg: '#1e3a8a', fg: '#ffffff' },
        { t: 'CAFE & BAKERY', s: 'ARTISAN COFFEE ROASTERS', bg: '#f8fafc', fg: '#334155' },
        { t: '丸の内クリニック', s: 'INTERNAL MEDICINE & DENTAL', bg: '#0f766e', fg: '#ffffff' },
        { t: 'BOOK & STATIONERY', s: 'MARUZEN OFFICE SUPPLIES', bg: '#78350f', fg: '#fef3c7' }
    ];

    const addGroundFloorRetail = (group, w, d, baseY) => {
        const aoPlane = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.8, d + 1.8), aoShadowMat);
        aoPlane.rotation.x = -Math.PI / 2;
        aoPlane.position.y = baseY + 0.012;
        group.add(aoPlane);

        const lobbyH = 4.6;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, lobbyH, d + 0.3), stonePodiumMat);
        podium.position.y = baseY + lobbyH / 2;
        podium.castShadow = true;
        podium.receiveShadow = true;
        group.add(podium);

        const winGlass = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.36, 3.1, d + 0.36),
            makeCurtainMat(glassBlue, 4, 1)
        );
        winGlass.position.y = baseY + 2.1;
        group.add(winGlass);

        const sCfg = shopSigns[Math.floor(Math.random() * shopSigns.length)];
        const sTex = UrbanTextureFactory.createDaylightShopSignTexture(sCfg.t, sCfg.s, sCfg.bg, sCfg.fg);
        const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.4 });

        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.7, 9), 1.0, 0.18), sMat);
        signBoard.position.set(0, baseY + lobbyH - 0.4, d / 2 + 0.25);
        group.add(signBoard);
    };

    const createSetbackTower = (w, d, totalH, glassSet) => {
        const g = new THREE.Group();
        addGroundFloorRetail(g, w, d, 0);

        const tier1H = totalH * 0.52;
        const t1 = new THREE.Mesh(
            new THREE.BoxGeometry(w, tier1H, d),
            makeCurtainMat(glassSet, Math.max(2, Math.round(w / 6)), Math.max(3, Math.round(tier1H / 14)))
        );
        t1.position.y = tier1H / 2;
        t1.castShadow = true;
        t1.receiveShadow = true;
        g.add(t1);

        const w2 = w * 0.76, d2 = d * 0.76, tier2H = totalH * 0.32;
        const t2 = new THREE.Mesh(
            new THREE.BoxGeometry(w2, tier2H, d2),
            makeCurtainMat(glassSet, Math.max(2, Math.round(w2 / 6)), Math.max(2, Math.round(tier2H / 14)))
        );
        t2.position.y = tier1H + tier2H / 2;
        t2.castShadow = true;
        t2.receiveShadow = true;
        g.add(t2);

        const w3 = w * 0.54, d3 = d * 0.54, tier3H = totalH * 0.16;
        const t3 = new THREE.Mesh(
            new THREE.BoxGeometry(w3, tier3H, d3),
            makeCurtainMat(glassSet, 2, 2)
        );
        t3.position.y = tier1H + tier2H + tier3H / 2;
        t3.castShadow = true;
        t3.receiveShadow = true;
        g.add(t3);

        const finCount = Math.min(8, Math.max(4, Math.floor(w / 3.2)));
        for (let i = 0; i < finCount; i++) {
            const fx = -w / 2 + 0.8 + (i / Math.max(1, finCount - 1)) * (w - 1.6);
            const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, tier1H - 3, 0.55), darkAlumMat);
            fin.position.set(fx, tier1H / 2 + 1.5, d / 2 + 0.25);
            g.add(fin);
        }

        addRooftopDetails(g, w3, d3, totalH, totalH > 95);
        return { group: g, footprintW: w + 0.4, footprintD: d + 0.4, height: totalH };
    };

    const createChamferedLandmarkTower = (radius, height) => {
        const g = new THREE.Group();
        addGroundFloorRetail(g, radius * 1.65, radius * 1.65, 0);

        const shaftGeo = new THREE.CylinderGeometry(radius * 0.84, radius, height, 8);
        const shaft = new THREE.Mesh(shaftGeo, makeCurtainMat(glassGreen, 3, 5));
        shaft.position.y = height / 2;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        g.add(shaft);

        const crown = new THREE.Mesh(
            new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, 2.6, 8),
            darkAlumMat
        );
        crown.position.y = height + 1.3;
        g.add(crown);

        addRooftopDetails(g, radius * 1.2, radius * 1.2, height + 2.6, true);
        return { group: g, footprintW: radius * 1.85, footprintD: radius * 1.85, height: height + 2.6 };
    };

    const createBalconyApartment = (w, d, floors, isConcrete) => {
        const g = new THREE.Group();
        const floorH = 3.2;
        const totalH = floors * floorH;

        addGroundFloorRetail(g, w, d, 0);

        const core = new THREE.Mesh(
            new THREE.BoxGeometry(w, totalH, d),
            isConcrete ? concreteGray : concreteBeige
        );
        core.position.y = totalH / 2;
        core.castShadow = true;
        core.receiveShadow = true;
        g.add(core);

        for (let f = 1; f < floors; f++) {
            const by = f * floorH;
            const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.24, d + 0.9), stonePodiumMat);
            slab.position.y = by;
            slab.castShadow = true;
            g.add(slab);

            const railFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.95, 0.08), balconyGlassMat);
            railFront.position.set(0, by + 0.55, d / 2 + 0.4);
            g.add(railFront);
        }

        addRooftopDetails(g, w * 0.85, d * 0.85, totalH, false);
        return { group: g, footprintW: w + 1.0, footprintD: d + 1.0, height: totalH };
    };

    const placeBuilding = (spec, wx, wz) => {
        spec.group.position.set(wx, CITY.sidewalkHeight, wz);
        worldGroup.add(spec.group);
        registerSolidBox(
            wx - spec.footprintW / 2,
            wx + spec.footprintW / 2,
            wz - spec.footprintD / 2,
            wz + spec.footprintD / 2,
            0,
            CITY.sidewalkHeight + spec.height
        );
    };

    const glassSets = [glassBlue, glassGreen, glassBronze];

    for (let gx = -CITY.gridRadius; gx <= CITY.gridRadius; gx++) {
        for (let gz = -CITY.gridRadius; gz <= CITY.gridRadius; gz++) {
            const bx = gx * STEP;
            const bz = gz * STEP;
            const distFromCenter = Math.hypot(gx, gz);
            const seed = Math.abs(gx * 31 + gz * 17);

            if (gx === 0 && gz === 0) {
                placeBuilding(createSetbackTower(13.5, 13.5, 118, glassBlue), bx - 8.5, bz - 8.5);
                placeBuilding(createChamferedLandmarkTower(8.6, 102), bx + 9.0, bz - 8.0);
                placeBuilding(createBalconyApartment(14.5, 10.5, 11, true), bx - 7.5, bz + 9.5);
                placeBuilding(createSetbackTower(10.5, 10.5, 56, glassBronze), bx + 9.5, bz + 9.5);
                continue;
            }

            const quadrantConfigs = [
                { ox: -8.5, oz: -8.5, w: 12, d: 12 },
                { ox:  8.5, oz: -8.5, w: 11.5, d: 12 },
                { ox: -8.5, oz:  8.5, w: 12, d: 11.5 },
                { ox:  8.5, oz:  8.5, w: 11, d: 11 }
            ];

            quadrantConfigs.forEach((q, qIdx) => {
                const pattern = (seed + qIdx * 3) % 4;
                let bSpec;

                if (distFromCenter <= 1.5 && pattern === 0) {
                    const h = 76 + ((seed + qIdx * 19) % 48);
                    bSpec = createSetbackTower(q.w, q.d, h, glassSets[(seed + qIdx) % glassSets.length]);
                } else if (distFromCenter <= 1.5 && pattern === 1) {
                    const h = 64 + ((seed + qIdx * 13) % 36);
                    bSpec = createChamferedLandmarkTower(q.w * 0.56, h);
                } else if (pattern === 2) {
                    const floors = 8 + ((seed + qIdx) % 7);
                    bSpec = createBalconyApartment(q.w + 1.2, q.d * 0.86, floors, (seed + qIdx) % 2 === 0);
                } else {
                    const h = 34 + ((seed + qIdx * 11) % 32);
                    bSpec = createSetbackTower(q.w, q.d, h, glassSets[(seed + qIdx + 1) % glassSets.length]);
                }

                placeBuilding(bSpec, bx + q.ox, bz + q.oz);
            });
        }
    }
}

export function updateArchitectureAnimations(elapsed, delta) {
    for (let i = 0; i < rooftopFans.length; i++) {
        rooftopFans[i].rotation.y += delta * 9.5;
    }
    const beaconPulse = Math.pow(Math.sin(elapsed * 3.2) * 0.5 + 0.5, 3.0);
    for (let i = 0; i < aviationBeacons.length; i++) {
        aviationBeacons[i].emissiveIntensity = 0.2 + beaconPulse * 3.8;
    }
}
