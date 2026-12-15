const diagBanner = document.getElementById('diagnostic-banner');
const diagText = document.getElementById('diagnostic-text');

document.getElementById('dismiss-diag-btn')?.addEventListener('click', () => {
    if (diagBanner) diagBanner.style.display = 'none';
});

export function reportDiagnostic(errOrMsg) {
    try {
        const msg = errOrMsg && (errOrMsg.stack || errOrMsg.message)
            ? (errOrMsg.stack || errOrMsg.message)
            : String(errOrMsg);
        if (diagText && diagBanner) {
            diagText.textContent = msg;
            diagBanner.style.display = 'block';
        }
        console.error(errOrMsg);
    } catch (_) {
    }
}

window.addEventListener('error', (event) => {
    reportDiagnostic(event.error || event.message || 'Unknown error');
});

window.addEventListener('unhandledrejection', (event) => {
    reportDiagnostic(event.reason || 'Unhandled promise rejection');
});
