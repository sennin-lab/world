import * as THREE from 'three';
import { state } from '../core/config.js';

export function createPhysicalSky() {
    const geo = new THREE.SphereGeometry(1400, 64, 40);
    const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
            zenithColor: { value: new THREE.Color(0x185abc) },
            horizonColor: { value: new THREE.Color(0xb8dcf5) },
            groundColor: { value: new THREE.Color(0xdbeafe) },
            sunDirection: { value: new THREE.Vector3(0.5, 0.7, -0.5).normalize() },
            sunColor: { value: new THREE.Color(0xfffbeb) },
            mieCoefficient: { value: 0.015 },
            cloudCover: { value: state.cloudCover },
            uTime: { value: 0.0 }
        },
        vertexShader: `
            varying vec3 vWorldPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform vec3 zenithColor;
            uniform vec3 horizonColor;
            uniform vec3 groundColor;
            uniform vec3 sunDirection;
            uniform vec3 sunColor;
            uniform float mieCoefficient;
            uniform float cloudCover;
            uniform float uTime;
            varying vec3 vWorldPos;

            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }
            float fbm(vec2 p) {
                float v = 0.0;
                float a = 0.5;
                mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
                for (int i = 0; i < 5; i++) {
                    v += a * noise(p);
                    p = rot * p * 2.04 + vec2(1.7, 9.2);
                    a *= 0.5;
                }
                return v;
            }

            void main() {
                vec3 dir = normalize(vWorldPos);
                float y = dir.y;

                vec3 sky = mix(horizonColor, zenithColor, pow(max(y, 0.0), 0.50));
                sky = mix(sky, groundColor, pow(max(-y, 0.0), 0.4));

                float cosTheta = max(dot(dir, sunDirection), 0.0);
                float mieHalo = pow(cosTheta, 7.0) * mieCoefficient * 15.0;
                float mieCorona = pow(cosTheta, 64.0) * 0.45;
                float sunDisk = smoothstep(0.9993, 0.9998, cosTheta) * 5.0;

                sky += sunColor * (mieHalo + mieCorona + sunDisk);

                if (y > 0.015 && cloudCover > 0.01) {
                    vec2 cloudUV = dir.xz / (y + 0.14) * 1.45;
                    vec2 wind = vec2(uTime * 0.012, uTime * 0.005);

                    float n1 = fbm(cloudUV + wind);
                    float n2 = fbm(cloudUV * 2.3 - wind * 0.6 + vec2(3.1, 4.7));
                    float density = n1 * 0.72 + n2 * 0.28;

                    float threshold = mix(0.82, 0.34, cloudCover);
                    float cloudAlpha = smoothstep(threshold, threshold + 0.24, density);

                    vec2 sunStep = sunDirection.xz * 0.09;
                    float shadowSample = fbm(cloudUV + wind + sunStep) * 0.72 + fbm((cloudUV + sunStep) * 2.3 - wind * 0.6 + vec2(3.1, 4.7)) * 0.28;
                    float litFactor = clamp(1.0 - (shadowSample - density) * 3.8, 0.35, 1.15);

                    float silverLining = pow(cosTheta, 6.0) * (1.0 - cloudAlpha * 0.6) * 0.65;

                    vec3 cloudShadowCol = mix(horizonColor * 0.78, vec3(0.45, 0.52, 0.62), 0.45);
                    vec3 cloudLitCol = mix(vec3(0.98, 0.99, 1.0), sunColor, 0.55) * (litFactor + silverLining);
                    vec3 cloudColor = mix(cloudShadowCol, cloudLitCol, clamp(litFactor * 0.85, 0.0, 1.0));

                    float horizonFade = smoothstep(0.015, 0.16, y);
                    sky = mix(sky, cloudColor, cloudAlpha * horizonFade * 0.92);
                }

                gl_FragColor = vec4(sky, 1.0);
            }
        `
    });
    return new THREE.Mesh(geo, mat);
}
