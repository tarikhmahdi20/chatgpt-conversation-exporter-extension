/**
 * ChatGPT PDF Exporter - Content Script v2.0 (Text Extraction Approach)
 */

function injectExportButton() {
  if (document.querySelector('.pdf-container-wrapper')) return;

  // Create container for button and menu
  const container = document.createElement('div');
  container.className = 'pdf-container-wrapper';
  container.style.position = 'relative';
  container.style.display = 'inline-block';

  const btn = document.createElement('button');
  btn.className = 'pdf-export-btn';
  btn.title = 'Export Options';
  btn.style.position = 'static'; // Allow wrapper to handle positioning
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
      <polyline points="7 10 12 15 17 10"></polyline>
      <line x1="12" y1="15" x2="12" y2="3"></line>
    </svg>
    <span>Export PDF/Text</span>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 12px; height: 12px; margin-left: 4px;">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  `;

  // Create Menu
  const menu = document.createElement('div');
  menu.className = 'pdf-menu-container';
  menu.innerHTML = `
    <button class="pdf-menu-item" id="menu-pdf">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
      Download PDF
    </button>
    <button class="pdf-menu-item" id="menu-txt">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
      Download Text
    </button>
  `;

  btn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isVisible = menu.style.display === 'flex';
    menu.style.display = isVisible ? 'none' : 'flex';
  };

  menu.querySelector('#menu-pdf').onclick = async (e) => {
    e.stopPropagation();
    menu.style.display = 'none';
    await exportChatToPDF();
  };

  menu.querySelector('#menu-txt').onclick = (e) => {
    e.stopPropagation();
    menu.style.display = 'none';
    exportChatToTXT();
  };

  // Close menu on outside click
  document.addEventListener('click', () => {
    menu.style.display = 'none';
  });

  container.appendChild(btn);
  container.appendChild(menu);

  // Force fixed positioning to the top right for reliability
  container.style.position = 'fixed';
  container.style.top = '12px';
  container.style.right = '160px'; // Distance from right side to avoid overlapping other icons
  container.style.zIndex = '9999';

  // Optional: If we find the "Share" button group, we can adjust right offset
  const shareBtn = document.querySelector('button[data-testid*="share"]');
  if (shareBtn) {
    // If share button is found, we might want to be slightly more to the left of it or right of it
    // But fixed positioning is safest.
  }

  document.body.appendChild(container);
}

async function exportChatToPDF() {
  const loading = document.createElement('div');
  loading.className = 'pdf-loading-overlay';
  loading.innerHTML = `
    <div style="text-align: center;">
      <div class="pdf-loading-spinner" style="margin: 0 auto 15px;"></div>
      <div style="font-weight: 600; font-size: 18px; margin-bottom: 5px;">Generating PDF...</div>
      <div style="font-size: 14px; opacity: 0.8;">Extracting conversation text...</div>
    </div>
  `;
  document.body.appendChild(loading);

  try {
    // 1. Identify all message blocks
    const articles = document.querySelectorAll('article');
    const messages = [];

    articles.forEach((article) => {
      // Find the message text content
      // User messages vs Assistant messages usually have different backgrounds or classes
      const isUser = !!article.querySelector('div[data-testid*="user"]'); // This test ID might vary
      const contentEl = article.querySelector('.prose') || article.querySelector('.flex-col.overflow-hidden');

      if (contentEl) {
        messages.push({
          role: isUser ? 'User' : 'ChatGPT',
          content: contentEl.innerHTML
        });
      }
    });

    if (messages.length === 0) {
      // Fallback: Try a generic selector if articles aren't found
      const genericMessages = document.querySelectorAll('.whitespace-pre-wrap');
      genericMessages.forEach((el, index) => {
        messages.push({
          role: index % 2 === 0 ? 'User' : 'ChatGPT',
          content: el.innerHTML
        });
      });
    }

    if (messages.length === 0) {
      throw new Error('No messages found to export.');
    }

    // 2. Build a clean HTML template
    const chatTitle = document.title.replace(' - ChatGPT', '') || 'ChatGPT Conversation';
    const cleanDoc = document.createElement('div');
    cleanDoc.style.padding = '40px';
    cleanDoc.style.backgroundColor = '#ffffff';

    let htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1a1a1a; line-height: 1.6; max-width: 800px; margin: 0 auto;">
        <h1 style="color: #10a37f; border-bottom: 2px solid #10a37f; padding-bottom: 10px; margin-bottom: 30px;">${chatTitle}</h1>
        <p style="font-size: 12px; color: #666; margin-top: -20px; margin-bottom: 30px;">Exported on: ${new Date().toLocaleString()}</p>
    `;

    messages.forEach((msg) => {
      const bgColor = msg.role === 'User' ? '#f7f7f8' : '#ffffff';
      const indicator = msg.role === 'User' ? '🧑 <b>User</b>' : '🤖 <b>ChatGPT</b>';

      htmlContent += `
        <div style="margin-bottom: 25px; padding: 15px; background-color: ${bgColor}; border-radius: 8px; border: 1px solid #e5e5e5; page-break-inside: avoid;">
          <div style="font-size: 12px; text-transform: uppercase; color: #10a37f; margin-bottom: 10px;">${indicator}</div>
          <div class="msg-content" style="font-size: 14px; color: #333;">
            ${msg.content}
          </div>
        </div>
      `;
    });

    htmlContent += `
        <div style="text-align: center; margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; font-size: 10px; color: #999;">
          Generated by ChatGPT PDF Exporter v2.0
        </div>
      </div>
      <style>
        .msg-content pre { background: #1e1e1e !important; color: #d4d4d4 !important; padding: 15px; border-radius: 5px; overflow-x: auto; white-space: pre-wrap; font-family: monospace; }
        .msg-content code { font-family: monospace; background: #f0f0f0; padding: 2px 4px; border-radius: 3px; }
        .msg-content blockquote { border-left: 4px solid #10a37f; padding-left: 15px; margin: 10px 0; color: #555; font-style: italic; }
        .msg-content img { max-width: 100%; height: auto; border-radius: 5px; }
        .msg-content table { border-collapse: collapse; width: 100%; margin: 10px 0; }
        .msg-content th, .msg-content td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .msg-content th { background-color: #f2f2f2; }
      </style>
    `;

    cleanDoc.innerHTML = htmlContent;

    // 3. Set PDF options (Clean and safe)
    const options = {
      margin: 10,
      filename: `${chatTitle.substring(0, 30)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // 5. Generate PDF from the CLEAN template
    await html2pdf().set(options).from(cleanDoc).save();

  } catch (error) {
    console.error('PDF Export Error:', error);
    alert('Export Error: ' + error.message);
  } finally {
    loading.remove();
  }
}

async function exportChatToTXT() {
  const chatTitle = document.title.replace(' - ChatGPT', '') || 'ChatGPT Conversation';

  try {
    const articles = document.querySelectorAll('article');
    let textContent = `${chatTitle}\n`;
    textContent += `Exported on: ${new Date().toLocaleString()}\n`;
    textContent += `==========================================\n\n`;

    articles.forEach((article) => {
      const isUser = !!article.querySelector('div[data-testid*="user"]');
      const contentEl = article.querySelector('.prose') || article.querySelector('.flex-col.overflow-hidden');

      if (contentEl) {
        const role = isUser ? 'USER' : 'CHATGPT';
        // Use innerText to get clean text without HTML tags
        const text = contentEl.innerText.trim();
        textContent += `[${role}]\n${text}\n\n`;
        textContent += `------------------------------------------\n\n`;
      }
    });

    // Create blobs and download
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chatTitle.substring(0, 30)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

  } catch (error) {
    console.error('TXT Export Error:', error);
    alert('Export Error: ' + error.message);
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'EXPORT_PDF') {
    exportChatToPDF();
    sendResponse({ status: 'started' });
  } else if (request.action === 'EXPORT_TXT') {
    exportChatToTXT();
    sendResponse({ status: 'started' });
  }
  return true;
});

// Initial check and periodic re-check for SPA navigation
injectExportButton();
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.addedNodes.length) {
      injectExportButton();
      break;
    }
  }
});

observer.observe(document.body, { childList: true, subtree: true });
