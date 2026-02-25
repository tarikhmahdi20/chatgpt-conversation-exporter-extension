function triggerExport(action) {
    const statusEl = document.getElementById('status');
    statusEl.innerText = `Initializing ${action.replace('EXPORT_', '').toLowerCase()}...`;

    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (!tab.url.includes('chatgpt.com')) {
            statusEl.innerText = 'Please open a ChatGPT page.';
            return;
        }

        statusEl.innerText = 'Exporting... Check your chat page.';

        chrome.tabs.sendMessage(tab.id, { action: action }, (response) => {
            if (chrome.runtime.lastError) {
                statusEl.innerText = 'Error: Reload ChatGPT and try again.';
            } else if (response && response.status === 'started') {
                window.close();
            }
        });
    });
}

document.getElementById('exportPdfBtn').addEventListener('click', () => triggerExport('EXPORT_PDF'));
document.getElementById('exportTxtBtn').addEventListener('click', () => triggerExport('EXPORT_TXT'));
