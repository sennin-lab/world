import { state } from '../core/config.js';
import { reportDiagnostic } from '../core/diagnostics.js';

const badgeEl = document.getElementById('engine-status-badge');
const engineNoteEl = document.getElementById('engine-note');
const webgl2Btn = document.getElementById('mode-webgl2-btn');
const webgpuBtn = document.getElementById('mode-webgpu-btn');

function updateEngineButtonsUI() {
    webgl2Btn?.classList.toggle('btn-active', state.requestedEngine === 'webgl2');
    webgpuBtn?.classList.toggle('btn-active', state.requestedEngine === 'webgpu');
    if (badgeEl) {
        badgeEl.textContent = state.activeEngine;
    }
    if (engineNoteEl) {
        engineNoteEl.textContent = state.activeEngine === 'WebGPU (Fallback)'
            ? 'WebGPU非対応のためWebGL2動作'
            : (state.activeEngine === 'WebGPU' ? 'WebGPUパイプライン' : 'WebGL2 + ポスト処理');
    }
}

async function selectEngineMode(mode) {
    state.requestedEngine = mode;
    if (mode === 'webgl2') {
        state.activeEngine = 'WebGL2';
        updateEngineButtonsUI();
        return;
    }

    try {
        if (typeof navigator === 'undefined' || !navigator.gpu) {
            state.activeEngine = 'WebGL2 (Fallback)';
            updateEngineButtonsUI();
            reportDiagnostic('このブラウザでは navigator.gpu が利用できないため、安定した WebGL2 パイプラインで継続動作しています。');
            return;
        }
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) {
            state.activeEngine = 'WebGL2 (Fallback)';
            updateEngineButtonsUI();
            reportDiagnostic('WebGPU アダプターを取得できなかったため、WebGL2 パイプラインで継続動作しています。');
            return;
        }
        const device = await adapter.requestDevice();
        if (device && typeof device.destroy === 'function') {
            device.destroy();
        }
        state.activeEngine = 'WebGPU';
        updateEngineButtonsUI();
    } catch (err) {
        state.activeEngine = 'WebGL2 (Fallback)';
        updateEngineButtonsUI();
        reportDiagnostic('WebGPU 初期化を安全に回避し、WebGL2 パイプラインへフォールバックしました:\n' + (err.message || err));
    }
}

export function initEngineUI() {
    webgl2Btn?.addEventListener('click', () => {
        selectEngineMode('webgl2').catch(reportDiagnostic);
    });
    webgpuBtn?.addEventListener('click', () => {
        selectEngineMode('webgpu').catch(reportDiagnostic);
    });
    updateEngineButtonsUI();
}
