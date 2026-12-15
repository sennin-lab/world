import * as THREE from 'three';

export class UrbanTextureFactory {
    static heightToNormalTexture(heightCanvas, strength = 2.5, repeatX = 1, repeatY = 1) {
        const w = heightCanvas.width;
        const h = heightCanvas.height;
        const srcCtx = heightCanvas.getContext('2d');
        const srcData = srcCtx.getImageData(0, 0, w, h).data;

        const normCanvas = document.createElement('canvas');
        normCanvas.width = w;
        normCanvas.height = h;
        const dstCtx = normCanvas.getContext('2d');
        const dstImg = dstCtx.createImageData(w, h);
        const dst = dstImg.data;

        const getH = (x, y) => {
            const wx = (x + w) % w;
            const wy = (y + h) % h;
            return srcData[(wy * w + wx) * 4] / 255.0;
        };

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const tl = getH(x - 1, y - 1);
                const t  = getH(x,     y - 1);
                const tr = getH(x + 1, y - 1);
                const l  = getH(x - 1, y);
                const r  = getH(x + 1, y);
                const bl = getH(x - 1, y + 1);
                const b  = getH(x,     y + 1);
                const br = getH(x + 1, y + 1);

                const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
                const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

                let nx = -dX * strength;
                let ny = -dY * strength;
                let nz = 1.0;
                const invLen = Math.hypot(nx, ny, nz) || 1.0;
                nx /= invLen; ny /= invLen; nz /= invLen;

                const idx = (y * w + x) * 4;
                dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
                dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
                dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
                dst[idx + 3] = 255;
            }
        }
        dstCtx.putImageData(dstImg, 0, 0);

        const tex = new THREE.CanvasTexture(normCanvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = 8;
        return tex;
    }

    static createAsphaltTextures() {
        const size = 512;
        const diff = document.createElement('canvas');
        diff.width = size; diff.height = size;
        const dCtx = diff.getContext('2d');

        const rough = document.createElement('canvas');
        rough.width = size; rough.height = size;
        const rCtx = rough.getContext('2d');

        const height = document.createElement('canvas');
        height.width = size; height.height = size;
        const hCtx = height.getContext('2d');

        dCtx.fillStyle = '#454a52';
        dCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = '#c4c4c4';
        rCtx.fillRect(0, 0, size, size);
        hCtx.fillStyle = '#808080';
        hCtx.fillRect(0, 0, size, size);

        for (let i = 0; i < 45000; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            const grain = Math.random();
            const shade = 52 + Math.floor(grain * 48);
            dCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
            dCtx.fillRect(x, y, 2, 2);

            const rShade = 165 + Math.floor((1 - grain) * 75);
            rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
            rCtx.fillRect(x, y, 2, 2);

            const hShade = 100 + Math.floor(grain * 60);
            hCtx.fillStyle = `rgb(${hShade},${hShade},${hShade})`;
            hCtx.fillRect(x, y, 2, 2);
        }

        dCtx.strokeStyle = 'rgba(24, 26, 30, 0.5)';
        dCtx.lineWidth = 2;
        for (let c = 0; c < 5; c++) {
            let cx = Math.random() * size;
            let cy = Math.random() * size;
            dCtx.beginPath();
            dCtx.moveTo(cx, cy);
            for (let s = 0; s < 10; s++) {
                cx += (Math.random() - 0.5) * 28;
                cy += 14 + Math.random() * 18;
                dCtx.lineTo(cx, cy);
            }
            dCtx.stroke();
        }

        const lanes = [0.16, 0.36, 0.64, 0.84];
        lanes.forEach(lx => {
            const grad = dCtx.createLinearGradient((lx - 0.06) * size, 0, (lx + 0.06) * size, 0);
            grad.addColorStop(0, 'rgba(28,31,36,0)');
            grad.addColorStop(0.5, 'rgba(28,31,36,0.22)');
            grad.addColorStop(1, 'rgba(28,31,36,0)');
            dCtx.fillStyle = grad;
            dCtx.fillRect((lx - 0.06) * size, 0, 0.12 * size, size);

            const rGrad = rCtx.createLinearGradient((lx - 0.05) * size, 0, (lx + 0.05) * size, 0);
            rGrad.addColorStop(0, 'rgba(130,130,130,0)');
            rGrad.addColorStop(0.5, 'rgba(110,110,110,0.42)');
            rGrad.addColorStop(1, 'rgba(130,130,130,0)');
            rCtx.fillStyle = rGrad;
            rCtx.fillRect((lx - 0.05) * size, 0, 0.1 * size, size);
        });

        const map = new THREE.CanvasTexture(diff);
        const roughnessMap = new THREE.CanvasTexture(rough);
        const normalMap = this.heightToNormalTexture(height, 1.8, 18, 18);

        [map, roughnessMap].forEach(t => {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(18, 18);
            t.anisotropy = 8;
        });
        map.colorSpace = THREE.SRGBColorSpace;
        return { map, roughnessMap, normalMap };
    }

    static createSidewalkTextures() {
        const size = 512;
        const diff = document.createElement('canvas');
        diff.width = size; diff.height = size;
        const ctx = diff.getContext('2d');

        const height = document.createElement('canvas');
        height.width = size; height.height = size;
        const hCtx = height.getContext('2d');

        ctx.fillStyle = '#aeb5bf';
        ctx.fillRect(0, 0, size, size);
        hCtx.fillStyle = '#303030';
        hCtx.fillRect(0, 0, size, size);

        const tiles = 8;
        const step = size / tiles;
        for (let y = 0; y < tiles; y++) {
            for (let x = 0; x < tiles; x++) {
                const v = 176 + Math.floor((Math.random() - 0.5) * 18);
                ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
                ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);

                hCtx.fillStyle = '#d8d8d8';
                hCtx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
            }
        }

        for (let i = 0; i < 10000; i++) {
            const px = Math.random() * size;
            const py = Math.random() * size;
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
            ctx.fillRect(px, py, 2, 2);
        }

        const map = new THREE.CanvasTexture(diff);
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(12, 12);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;

        const normalMap = this.heightToNormalTexture(height, 2.2, 12, 12);
        return { map, normalMap };
    }

    static createTactilePavingTexture() {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');

        const height = document.createElement('canvas');
        height.width = size; height.height = size;
        const hCtx = height.getContext('2d');

        ctx.fillStyle = '#eab308';
        ctx.fillRect(0, 0, size, size);
        hCtx.fillStyle = '#505050';
        hCtx.fillRect(0, 0, size, size);

        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, size - 4, size - 4);

        const grid = 4;
        const cell = size / grid;
        for (let r = 0; r < grid; r++) {
            for (let c = 0; c < grid; c++) {
                const cx = (c + 0.5) * cell;
                const cy = (r + 0.5) * cell;
                ctx.fillStyle = '#a16207';
                ctx.beginPath(); ctx.arc(cx + 1.5, cy + 2, 7, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();

                hCtx.fillStyle = '#ffffff';
                hCtx.beginPath(); hCtx.arc(cx, cy, 7, 0, Math.PI * 2); hCtx.fill();
            }
        }

        const map = new THREE.CanvasTexture(canvas);
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.colorSpace = THREE.SRGBColorSpace;
        const normalMap = this.heightToNormalTexture(height, 3.0, 1, 1);
        return { map, normalMap };
    }

    static createRoadSignTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0f52ba';
        ctx.fillRect(0, 0, 512, 256);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 492, 236);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 46px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('丸の内・銀座方面', 256, 78);

        ctx.font = 'bold 24px Inter, sans-serif';
        ctx.fillText('Marunouchi / Ginza', 256, 114);

        ctx.font = 'bold 34px "Noto Sans JP", sans-serif';
        ctx.fillText('← 新宿    東京駅 ↑    品川 →', 256, 194);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
    }

    static createGlassCurtainWallTextures(tint = 'blue') {
        const w = 512, h = 1024;
        const diff = document.createElement('canvas');
        diff.width = w; diff.height = h;
        const ctx = diff.getContext('2d');

        const rough = document.createElement('canvas');
        rough.width = w; rough.height = h;
        const rCtx = rough.getContext('2d');

        const height = document.createElement('canvas');
        height.width = w; height.height = h;
        const hCtx = height.getContext('2d');

        const emissive = document.createElement('canvas');
        emissive.width = w; emissive.height = h;
        const eCtx = emissive.getContext('2d');

        ctx.fillStyle = tint === 'bronze' ? '#36322e' : '#2c3847';
        ctx.fillRect(0, 0, w, h);

        rCtx.fillStyle = '#5a5a5a';
        rCtx.fillRect(0, 0, w, h);

        hCtx.fillStyle = '#ffffff';
        hCtx.fillRect(0, 0, w, h);

        eCtx.fillStyle = '#000000';
        eCtx.fillRect(0, 0, w, h);

        const cols = 8;
        const rows = 24;
        const cw = w / cols;
        const ch = h / rows;

        for (let r = 0; r < rows; r++) {
            const isSpandrel = (r % 3 === 2);
            const floorLitProb = (r % 7 === 0) ? 0.15 : 0.68;

            for (let c = 0; c < cols; c++) {
                const x = c * cw + 3;
                const y = r * ch + 3;
                const gw = cw - 6;
                const gh = ch - 6;

                hCtx.fillStyle = '#888888';
                hCtx.fillRect(x - 1.5, y - 1.5, gw + 3, gh + 3);

                if (isSpandrel) {
                    ctx.fillStyle = tint === 'bronze' ? '#24201d' : '#182232';
                    ctx.fillRect(x, y, gw, gh);
                    rCtx.fillStyle = '#222222';
                    rCtx.fillRect(x, y, gw, gh);
                    hCtx.fillStyle = '#303030';
                    hCtx.fillRect(x, y, gw, gh);
                } else {
                    const baseCol = tint === 'bronze' ? '#57534e' : (tint === 'green' ? '#335352' : '#334d68');
                    const grad = ctx.createLinearGradient(x, y, x, y + gh);
                    grad.addColorStop(0.0, '#cbd5e1');
                    grad.addColorStop(0.22, '#64748b');
                    grad.addColorStop(0.45, baseCol);
                    grad.addColorStop(0.82, '#1e293b');
                    grad.addColorStop(1.0, '#0f172a');
                    ctx.fillStyle = grad;
                    ctx.fillRect(x, y, gw, gh);

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
                    ctx.fillRect(x + gw * 0.15, y + gh * 0.55, gw * 0.7, gh * 0.45);

                    ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
                    ctx.fillRect(x + gw * 0.18, y + gh * 0.08, gw * 0.64, gh * 0.07);

                    if (Math.random() > 0.35) {
                        const bHeight = gh * (0.25 + Math.random() * 0.65);
                        ctx.fillStyle = 'rgba(226, 232, 240, 0.38)';
                        ctx.fillRect(x, y, gw, bHeight);
                        ctx.fillStyle = 'rgba(51, 65, 85, 0.25)';
                        for (let sy = y + 2; sy < y + bHeight; sy += 3) {
                            ctx.fillRect(x, sy, gw, 1);
                        }
                    }

                    rCtx.fillStyle = '#070707';
                    rCtx.fillRect(x, y, gw, gh);
                    hCtx.fillStyle = '#101010';
                    hCtx.fillRect(x, y, gw, gh);

                    if (Math.random() < floorLitProb) {
                        const warm = Math.random() > 0.75;
                        const eGrad = eCtx.createLinearGradient(x, y, x, y + gh);
                        eGrad.addColorStop(0, warm ? '#fde68a' : '#e0f2fe');
                        eGrad.addColorStop(0.5, warm ? '#f59e0b' : '#bae6fd');
                        eGrad.addColorStop(1, '#1e293b');
                        eCtx.fillStyle = eGrad;
                        eCtx.fillRect(x + 1, y + 1, gw - 2, gh - 2);
                    }
                }
            }
        }

        const map = new THREE.CanvasTexture(diff);
        const roughnessMap = new THREE.CanvasTexture(rough);
        const emissiveMap = new THREE.CanvasTexture(emissive);
        const normalMap = this.heightToNormalTexture(height, 2.0, 1, 1);

        [map, roughnessMap, emissiveMap].forEach(t => {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = 8;
        });
        map.colorSpace = THREE.SRGBColorSpace;
        emissiveMap.colorSpace = THREE.SRGBColorSpace;
        return { map, roughnessMap, normalMap, emissiveMap };
    }

    static createConcreteBuildingTexture(wallHex = '#d6d3d1', isArchitecturalConcrete = false) {
        const w = 512, h = 512;
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');

        const height = document.createElement('canvas');
        height.width = w; height.height = h;
        const hCtx = height.getContext('2d');

        ctx.fillStyle = wallHex;
        ctx.fillRect(0, 0, w, h);
        hCtx.fillStyle = '#909090';
        hCtx.fillRect(0, 0, w, h);

        for (let i = 0; i < 12000; i++) {
            const px = Math.random() * w;
            const py = Math.random() * h;
            const a = Math.random() * 0.09;
            ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(30,30,35,${a})`;
            ctx.fillRect(px, py, 2, 2);
        }

        const stepY = isArchitecturalConcrete ? 64 : 16;
        const stepX = isArchitecturalConcrete ? 128 : 32;
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 1.5;
        hCtx.strokeStyle = '#353535';
        hCtx.lineWidth = 2;

        for (let y = 0; y < h; y += stepY) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            hCtx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); hCtx.stroke();
        }
        for (let x = 0; x < w; x += stepX) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
            hCtx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); hCtx.stroke();
        }

        if (isArchitecturalConcrete) {
            for (let y = 16; y < h; y += 64) {
                for (let x = 24; x < w; x += 64) {
                    ctx.fillStyle = 'rgba(50,55,60,0.45)';
                    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
                    hCtx.fillStyle = '#151515';
                    hCtx.beginPath(); hCtx.arc(x, y, 3.5, 0, Math.PI * 2); hCtx.fill();
                }
            }
        }

        const cols = 4, rows = 8;
        const cw = w / cols, ch = h / rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const wx = c * cw + 15;
                const wy = r * ch + 10;
                const ww = cw - 30;
                const wh = ch - 20;

                const stainGrad = ctx.createLinearGradient(0, wy + wh, 0, wy + wh + 14);
                stainGrad.addColorStop(0, 'rgba(30, 35, 40, 0.18)');
                stainGrad.addColorStop(1, 'rgba(30, 35, 40, 0)');
                ctx.fillStyle = stainGrad;
                ctx.fillRect(wx, wy + wh, ww, 14);

                ctx.fillStyle = '#334155';
                ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
                hCtx.fillStyle = '#d0d0d0';
                hCtx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

                const grad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
                grad.addColorStop(0, '#94a3b8');
                grad.addColorStop(0.4, '#475569');
                grad.addColorStop(1, '#0f172a');
                ctx.fillStyle = grad;
                ctx.fillRect(wx, wy, ww, wh);
                hCtx.fillStyle = '#202020';
                hCtx.fillRect(wx, wy, ww, wh);
            }
        }

        const map = new THREE.CanvasTexture(canvas);
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;

        const normalMap = this.heightToNormalTexture(height, 2.2, 1, 1);
        return { map, normalMap };
    }

    static createDaylightShopSignTexture(title, subtitle, bgColor = '#ffffff', fgColor = '#1e293b') {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, 512, 128);

        ctx.strokeStyle = fgColor;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, 500, 116);
        ctx.globalAlpha = 1.0;

        ctx.fillStyle = fgColor;
        ctx.font = 'bold 38px "Noto Sans JP", Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, 256, 62);

        ctx.font = '600 18px Inter, sans-serif';
        ctx.fillText(subtitle, 256, 98);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
    }

    static createBarkTextures() {
        const w = 256, h = 512;
        const diff = document.createElement('canvas');
        diff.width = w; diff.height = h;
        const ctx = diff.getContext('2d');

        const height = document.createElement('canvas');
        height.width = w; height.height = h;
        const hCtx = height.getContext('2d');

        ctx.fillStyle = '#4e3b31';
        ctx.fillRect(0, 0, w, h);
        hCtx.fillStyle = '#808080';
        hCtx.fillRect(0, 0, w, h);

        for (let i = 0; i < 1000; i++) {
            const x = Math.random() * w;
            const y = Math.random() * h;
            const len = 18 + Math.random() * 55;
            const dark = Math.random() > 0.45;
            ctx.fillStyle = dark ? 'rgba(32, 22, 17, 0.55)' : 'rgba(115, 95, 80, 0.35)';
            ctx.fillRect(x, y, 2 + Math.random() * 2, len);

            hCtx.fillStyle = dark ? '#252525' : '#d5d5d5';
            hCtx.fillRect(x, y, 2.5, len);
        }

        const map = new THREE.CanvasTexture(diff);
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.colorSpace = THREE.SRGBColorSpace;
        const normalMap = this.heightToNormalTexture(height, 3.2, 1, 2);
        return { map, normalMap };
    }

    static createLeafTexture() {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, size, size);

        const drawLeaf = (cx, cy, angle, scaleX, scaleY, col1, col2) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);

            const grad = ctx.createLinearGradient(0, -scaleY, 0, scaleY);
            grad.addColorStop(0, col1);
            grad.addColorStop(1, col2);
            ctx.fillStyle = grad;

            ctx.beginPath();
            ctx.moveTo(0, -scaleY);
            ctx.bezierCurveTo(scaleX, -scaleY * 0.4, scaleX, scaleY * 0.5, 0, scaleY);
            ctx.bezierCurveTo(-scaleX, scaleY * 0.5, -scaleX, -scaleY * 0.4, 0, -scaleY);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(220, 252, 231, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -scaleY * 0.85);
            ctx.lineTo(0, scaleY * 0.9);
            ctx.stroke();

            ctx.restore();
        };

        drawLeaf(64, 48, 0.0, 22, 42, '#4ade80', '#166534');
        drawLeaf(36, 76, -0.58, 19, 36, '#22c55e', '#14532d');
        drawLeaf(92, 76, 0.58, 19, 36, '#4ade80', '#15803d');

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
}
