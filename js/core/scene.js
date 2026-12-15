import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { state, IS_TOUCH, MAX_PIXEL_RATIO } from './config.js';
import { createPhysicalSky } from '../sky/physicalSky.js';

const container = document.getElementById('canvas-container');
if (!container) {
    throw new Error('Canvas container element not found.');
}

export const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = state.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc4e0f5, state.fogDensity);

export const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.2,
    2200
);
camera.position.copy(state.targetCamPos);

export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.492;
controls.minDistance = 2.0;
controls.maxDistance = 360;
controls.target.copy(state.targetLookAt);
controls.update();

export const skyMesh = createPhysicalSky();
scene.add(skyMesh);

export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

export const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    state.bloomStrength,
    0.45,
    0.90
);
composer.addPass(bloomPass);

const CinemaGradeShader = {
    uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0.0 },
        uChromaticAberration: { value: 0.0006 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform float uChromaticAberration;
        varying vec2 vUv;

        void main() {
            vec2 centerOffset = vUv - vec2(0.5);
            float dist = length(centerOffset);
            vec2 dir = dist > 0.0001 ? centerOffset / dist : vec2(0.0);
            float caOffset = uChromaticAberration * pow(dist * 1.6, 1.5);

            float r = texture2D(tDiffuse, vUv + dir * caOffset).r;
            float g = texture2D(tDiffuse, vUv).g;
            float b = texture2D(tDiffuse, vUv - dir * caOffset).b;
            vec3 col = vec3(r, g, b);

            col = mix(col, smoothstep(0.0, 1.0, col), 0.12);

            vec2 vigUv = vUv * (1.0 - vUv.yx);
            float vig = pow(max(vigUv.x * vigUv.y * 16.0, 0.0001), 0.08);
            col *= mix(0.88, 1.0, clamp(vig, 0.0, 1.0));

            gl_FragColor = vec4(col, 1.0);
        }
    `
};
export const cinemaPass = new ShaderPass(CinemaGradeShader);
composer.addPass(cinemaPass);

composer.addPass(new OutputPass());

export const fxaaPass = new ShaderPass(FXAAShader);
const initPixelRatio = renderer.getPixelRatio();
fxaaPass.material.uniforms['resolution'].value.set(
    1 / (window.innerWidth * initPixelRatio),
    1 / (window.innerHeight * initPixelRatio)
);
composer.addPass(fxaaPass);

export const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

export const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x64748b, 1.15);
scene.add(hemiLight);

export const sunLight = new THREE.DirectionalLight(0xfffdf5, 3.1);
sunLight.castShadow = true;
const shadowRes = IS_TOUCH ? 2048 : 4096;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 650;
const shadowExtent = 135;
sunLight.shadow.camera.left = -shadowExtent;
sunLight.shadow.camera.right = shadowExtent;
sunLight.shadow.camera.top = shadowExtent;
sunLight.shadow.camera.bottom = -shadowExtent;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

export const worldGroup = new THREE.Group();
scene.add(worldGroup);
