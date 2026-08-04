// State Management for Pemdes Tasahea Studio
const state = {
  ratio: '4:5', // Default to 4:5 portrait (best for Instagram)
  template: 'berita', // 'berita', 'pengumuman', 'transparansi', 'greeting', 'minimalist'
  bgImage: null,
  logoImage: null,
  zoom: 1,
  offsetX: 0,
  offsetY: 0
};

// Official Pemdes Tasahea Branding Palette (Navy Blue & Red Accent)
const theme = {
  primary: '#dc2626',      // Red Accent
  primaryDark: '#b91c1c',  
  secondary: '#1e3a8a',    // Navy Blue
  bgGradStart: '#0f172a',
  textAccent: '#ef4444',   // Light Red
  cardBg: 'rgba(15, 23, 42, 0.94)'
};

// Canvas DOM
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');

// Initialize Icons & Event Listeners
window.addEventListener('load', () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // Generate official emblem logo for Pemdes Tasahea
  generatePemdesTasaheaLogo();

  // Load sample background photo
  loadDefaultBackground();

  // Initial resolution setup (4:5)
  setRatio('4:5');

  // Setup Canvas Touch Drag & Pinch Gestures
  initCanvasTouchGestures();

  // Initial mobile view setup
  switchMobileTab('edit');
});

// Touch & Mouse Drag/Zoom Handler for Canvas
function initCanvasTouchGestures() {
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let initialOffsetX = 0;
  let initialOffsetY = 0;
  let initialPinchDistance = 0;
  let initialZoom = 1;

  // Touch Start
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      isDragging = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      initialOffsetX = parseFloat(document.getElementById('imgOffsetX').value) || 0;
      initialOffsetY = parseFloat(document.getElementById('imgOffsetY').value) || 0;
    } else if (e.touches.length === 2) {
      isDragging = false;
      initialPinchDistance = getPinchDistance(e.touches);
      initialZoom = parseFloat(document.getElementById('imgZoom').value) || 1;
    }
  }, { passive: false });

  // Touch Move
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault(); // Prevent scrolling page when interacting with canvas
    if (e.touches.length === 1 && isDragging) {
      const deltaX = e.touches[0].clientX - startX;
      const deltaY = e.touches[0].clientY - startY;

      // Calculate canvas scale factor to match screen size
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      const newX = Math.round(initialOffsetX + (deltaX * scaleX));
      const newY = Math.round(initialOffsetY + (deltaY * scaleY));

      const inputX = document.getElementById('imgOffsetX');
      const inputY = document.getElementById('imgOffsetY');

      if (inputX && inputY) {
        inputX.value = Math.max(-300, Math.min(300, newX));
        inputY.value = Math.max(-300, Math.min(300, newY));
        renderCanvas();
      }
    } else if (e.touches.length === 2) {
      const currentPinchDistance = getPinchDistance(e.touches);
      if (initialPinchDistance > 0) {
        const scale = currentPinchDistance / initialPinchDistance;
        const newZoom = Math.max(0.5, Math.min(2.5, initialZoom * scale));
        const inputZoom = document.getElementById('imgZoom');
        if (inputZoom) {
          inputZoom.value = newZoom.toFixed(2);
          renderCanvas();
        }
      }
    }
  }, { passive: false });

  // Touch End
  canvas.addEventListener('touchend', () => {
    isDragging = false;
    initialPinchDistance = 0;
  });

  // Mouse drag support for desktop live preview canvas dragging
  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    initialOffsetX = parseFloat(document.getElementById('imgOffsetX').value) || 0;
    initialOffsetY = parseFloat(document.getElementById('imgOffsetY').value) || 0;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const newX = Math.round(initialOffsetX + (deltaX * scaleX));
    const newY = Math.round(initialOffsetY + (deltaY * scaleY));

    const inputX = document.getElementById('imgOffsetX');
    const inputY = document.getElementById('imgOffsetY');

    if (inputX && inputY) {
      inputX.value = Math.max(-300, Math.min(300, newX));
      inputY.value = Math.max(-300, Math.min(300, newY));
      renderCanvas();
    }
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });
}

function getPinchDistance(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

// Load default sample photo
function loadDefaultBackground() {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  // High quality sample photo of village community / gotong royong
  img.src = 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80';
  img.onload = () => {
    state.bgImage = img;
    renderCanvas();
  };
}

// Generate Official Emblem Logo for PEMDES TASAHEA
function generatePemdesTasaheaLogo() {
  const logoCanvas = document.createElement('canvas');
  logoCanvas.width = 140;
  logoCanvas.height = 140;
  const lctx = logoCanvas.getContext('2d');

  // Outer Shield Body (Navy Blue)
  lctx.fillStyle = '#0f172a';
  lctx.beginPath();
  lctx.moveTo(70, 8);
  lctx.lineTo(130, 38);
  lctx.lineTo(130, 85);
  lctx.bezierCurveTo(130, 120, 70, 134, 70, 134);
  lctx.bezierCurveTo(70, 134, 10, 120, 10, 85);
  lctx.lineTo(10, 38);
  lctx.closePath();
  lctx.fill();

  // Outer Border (Red Accent)
  lctx.strokeStyle = '#dc2626';
  lctx.lineWidth = 6;
  lctx.stroke();

  // Inner Fill Banner (Red Accent Top)
  lctx.fillStyle = '#dc2626';
  lctx.beginPath();
  lctx.moveTo(70, 16);
  lctx.lineTo(122, 42);
  lctx.lineTo(122, 60);
  lctx.lineTo(18, 60);
  lctx.lineTo(18, 42);
  lctx.closePath();
  lctx.fill();

  // Center Emblem Symbol (Gold Star)
  lctx.fillStyle = '#f59e0b';
  drawStar(lctx, 70, 85, 5, 20, 9);

  // Inner Gold Ring
  lctx.strokeStyle = '#f59e0b';
  lctx.lineWidth = 3;
  lctx.beginPath();
  lctx.arc(70, 85, 26, 0, Math.PI * 2);
  lctx.stroke();

  const logoImg = new Image();
  logoImg.src = logoCanvas.toDataURL();
  logoImg.onload = () => {
    state.logoImage = logoImg;
    renderCanvas();
  };
}

// Draw Star Helper
function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
  let rot = Math.PI / 2 * 3;
  let x = cx;
  let y = cy;
  let step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fill();
}

// Switch Canvas Aspect Ratio
function setRatio(ratio) {
  state.ratio = ratio;

  const r45 = document.getElementById('ratio45');
  const r916 = document.getElementById('ratio916');
  if (r45) r45.classList.toggle('active', ratio === '4:5');
  if (r916) r916.classList.toggle('active', ratio === '9:16');

  if (ratio === '9:16') {
    canvas.width = 1080;
    canvas.height = 1920;
    document.getElementById('resBadge').innerText = '1080 x 1920 px (9:16)';
  } else {
    canvas.width = 1080;
    canvas.height = 1350;
    document.getElementById('resBadge').innerText = '1080 x 1350 px (4:5)';
  }
  renderCanvas();
}

// Switch Template Layout
function setTemplate(tpl) {
  state.template = tpl;
  document.querySelectorAll('.template-card').forEach(card => card.classList.remove('active'));
  const targetCard = document.getElementById('tpl-' + tpl);
  if (targetCard) targetCard.classList.add('active');
  renderCanvas();
}

// Upload Image
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      state.bgImage = img;
      renderCanvas();
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

// Upload Custom Logo
function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      state.logoImage = img;
      renderCanvas();
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

// Helper to format ISO date string (YYYY-MM-DD) into readable Indonesian string
function formatIndonesianDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const dateObj = new Date(year, month, day);
  if (isNaN(dateObj.getTime())) return dateStr;

  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const dayName = days[dateObj.getDay()];
  const monthName = months[dateObj.getMonth()];

  return `${dayName}, ${day} ${monthName} ${year}`;
}

// CORE CANVAS RENDERER
function renderCanvas() {
  const w = canvas.width;
  const h = canvas.height;

  const zoom = parseFloat(document.getElementById('imgZoom').value);
  const offsetX = parseFloat(document.getElementById('imgOffsetX').value);
  const offsetY = parseFloat(document.getElementById('imgOffsetY').value);

  const namaDesa = document.getElementById('inputNamaDesa').value.toUpperCase();
  const kecKab = document.getElementById('inputKecKab').value;
  const judulText = document.getElementById('inputJudul').value;
  const rawTanggal = document.getElementById('inputTanggal').value;
  const tanggalText = formatIndonesianDate(rawTanggal);
  const lokasiText = document.getElementById('inputLokasi').value;
  const taglineText = document.getElementById('inputTagline').value;

  // Clear Canvas
  ctx.clearRect(0, 0, w, h);

  // 1. Draw Background Image
  if (state.bgImage) {
    ctx.save();
    const imgRatio = state.bgImage.width / state.bgImage.height;
    const canvasRatio = w / h;
    let renderW, renderH;

    if (imgRatio > canvasRatio) {
      renderH = h * zoom;
      renderW = renderH * imgRatio;
    } else {
      renderW = w * zoom;
      renderH = renderW / imgRatio;
    }

    const posX = (w - renderW) / 2 + offsetX;
    const posY = (h - renderH) / 2 + offsetY;

    ctx.drawImage(state.bgImage, posX, posY, renderW, renderH);
    ctx.restore();
  } else {
    // Navy Background Fallback
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Render Template Selected
  if (state.template === 'greeting') {
    renderGreetingTemplate(w, h, theme, judulText, tanggalText, lokasiText, taglineText);
  } else {
    renderBeritaTemplate(w, h, theme, judulText, tanggalText, lokasiText, taglineText);
  }

  // 3. Render Top Header Watermark (Navy & Red Branding for Pemdes Tasahea)
  renderTopHeaderBranding(w, h, theme, namaDesa, kecKab);
}

// Top Header Branding Component
function renderTopHeaderBranding(w, h, theme, namaDesa, kecKab) {
  // Linear Gradient Header Overlay
  const topGrad = ctx.createLinearGradient(0, 0, 0, 200);
  topGrad.addColorStop(0, 'rgba(15, 23, 42, 0.95)');
  topGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.7)');
  topGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, 200);

  // Top Red Accent Line
  ctx.fillStyle = theme.primary; // Red Accent
  ctx.fillRect(0, 0, w, 8);

  // Logo Emblem Position
  const logoSize = 72;
  const logoX = 54;
  const logoY = 40;

  if (state.logoImage) {
    ctx.drawImage(state.logoImage, logoX, logoY, logoSize, logoSize);
  }

  // Text Branding
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(namaDesa, logoX + logoSize + 18, logoY + 32);

  ctx.fillStyle = theme.textAccent;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(kecKab, logoX + logoSize + 18, logoY + 58);
}

// Template 1: Liputan Berita & Dokumentasi
function renderBeritaTemplate(w, h, theme, judulText, tanggalText, lokasiText, taglineText) {
  // Bottom Dark Overlay
  const bottomGrad = ctx.createLinearGradient(0, h * 0.3, 0, h);
  bottomGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  bottomGrad.addColorStop(0.45, 'rgba(15, 23, 42, 0.75)');
  bottomGrad.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, h * 0.3, w, h * 0.7);

  const margin = 54;
  let curY = h - 65;

  // Tagline
  if (taglineText) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(taglineText, margin, curY);
    curY -= 38;
  }

  // Red Separator Bar
  ctx.fillStyle = theme.primary;
  ctx.fillRect(margin, curY - 24, w - (margin * 2), 3);

  // Date & Location
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`📅  ${tanggalText}   📍  ${lokasiText}`, margin, curY - 36);
  curY -= 70;

  // Headline Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px "Outfit", sans-serif';
  drawWrappedText(ctx, judulText, margin, curY, w - (margin * 2), 48, 'bottom');
}

// Template 2: Ucapan Hari Besar & Banner
function renderGreetingTemplate(w, h, theme, judulText, tanggalText, lokasiText, taglineText) {
  // Border Frame
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, w - 92, h - 92);

  // Dark Overlay
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.7)');
  grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.5)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Center Align
  ctx.textAlign = 'center';

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Outfit", sans-serif';
  drawWrappedTextCenter(ctx, judulText, w / 2, h / 2 - 20, w - 220, 56);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(taglineText, w / 2, h - 170);

  // Footer Date
  ctx.fillStyle = theme.textAccent;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${lokasiText}, ${tanggalText}`, w / 2, h - 120);
}

// Template 5: Minimalist Watermark Frame
function renderMinimalistTemplate(w, h, theme, judulText, tanggalText, lokasiText, taglineText) {
  // Subtle Bottom Gradient
  const grad = ctx.createLinearGradient(0, h * 0.55, 0, h);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  const margin = 50;

  // Title Bottom
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Outfit", sans-serif';
  let curY = drawWrappedText(ctx, judulText, margin, h - 120, w - (margin * 2), 44, 'bottom');

  ctx.fillStyle = theme.textAccent;
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${tanggalText} | ${lokasiText}`, margin, h - 60);
}

// Helper: Wrapped Text Left
function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, anchor = 'top') {
  const words = text.split(' ');
  let line = '';
  const lines = [];

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      lines.push(line);
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line);

  let startY = y;
  if (anchor === 'bottom') {
    startY = y - (lines.length - 1) * lineHeight;
  }

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, startY + (i * lineHeight));
  }

  return startY + (lines.length * lineHeight);
}

// Helper: Wrapped Text Center
function drawWrappedTextCenter(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  const lines = [];

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      lines.push(line);
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line);

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + (i * lineHeight));
  }
}

// Helper: Rounded Rect
function drawRoundedRect(ctx, x, y, width, height, radius) {
  if (typeof radius === 'number') {
    radius = { tl: radius, tr: radius, br: radius, bl: radius };
  }
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + width - radius.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
  ctx.lineTo(x + radius.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
}

// Export HD PNG Image Download
function downloadImage() {
  const link = document.createElement('a');
  const timestamp = Date.now();
  link.download = `feed_pemdes_tasahea_${timestamp}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
  showToast('Gambar HD Berhasil Di-download!');
}

// Mobile Tab Switcher
function switchMobileTab(tab) {
  const appLayout = document.querySelector('.app-layout');
  const tabEdit = document.getElementById('tabEdit');
  const tabPreview = document.getElementById('tabPreview');

  if (!appLayout) return;

  if (tab === 'edit') {
    appLayout.classList.add('mobile-view-edit');
    appLayout.classList.remove('mobile-view-preview');
    if (tabEdit) tabEdit.classList.add('active');
    if (tabPreview) tabPreview.classList.remove('active');
  } else {
    appLayout.classList.add('mobile-view-preview');
    appLayout.classList.remove('mobile-view-edit');
    if (tabPreview) tabPreview.classList.add('active');
    if (tabEdit) tabEdit.classList.remove('active');
  }
}

// Accordion Section Toggle
function toggleSection(headerElement) {
  const section = headerElement.closest('.panel-section');
  if (section) {
    section.classList.toggle('collapsed');
  }
}

// Reset Photo Transform
function resetPhotoTransform() {
  document.getElementById('imgZoom').value = 1;
  document.getElementById('imgOffsetX').value = 0;
  document.getElementById('imgOffsetY').value = 0;
  renderCanvas();
  showToast('Posisi & Zoom Foto Di-reset');
}

// Share Modal Operations
function openShareModal() {
  const modal = document.getElementById('shareModal');
  if (modal) {
    updateCaptionPreview();
    modal.classList.add('active');
  }
}

function closeShareModal() {
  const modal = document.getElementById('shareModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function closeShareModalOnBackdrop(e) {
  if (e.target.classList.contains('modal-overlay')) {
    closeShareModal();
  }
}

// Auto-generated Instagram Caption Builder
function generateCaptionText() {
  const judul = document.getElementById('inputJudul').value;
  const rawTanggal = document.getElementById('inputTanggal').value;
  const tanggal = formatIndonesianDate(rawTanggal);
  const lokasi = document.getElementById('inputLokasi').value;
  const tagline = document.getElementById('inputTagline').value;
  const namaDesa = document.getElementById('inputNamaDesa').value;
  const kecKab = document.getElementById('inputKecKab').value;

  return `${judul}

📌 Informasi Kegiatan:
📅 Tanggal: ${tanggal}
📍 Lokasi: ${lokasi}

"${tagline}"

---
🏛️ ${namaDesa}
📍 ${kecKab}

#PemdesTasahea #DesaTasahea #KolakaTimur #Tirawuta #InfoDesa #PemerintahDesa`;
}

function updateCaptionPreview() {
  const textArea = document.getElementById('captionTextArea');
  if (textArea) {
    textArea.value = generateCaptionText();
  }
}

// Copy Caption to Clipboard
function copyCaptionText() {
  const text = generateCaptionText();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Caption Instagram Berhasil Disalin!');
    }).catch(() => {
      fallbackCopyText(text);
    });
  } else {
    fallbackCopyText(text);
  }
}

function fallbackCopyText(text) {
  const textArea = document.getElementById('captionTextArea');
  if (textArea) {
    textArea.select();
    document.execCommand('copy');
    showToast('Caption Instagram Berhasil Disalin!');
  }
}

// Native Web Share API (Files + PNG share for Mobile)
function shareNativeWebShare() {
  if (!canvas) return;

  canvas.toBlob((blob) => {
    if (!blob) {
      showToast('Gagal memproses gambar PNG');
      return;
    }

    const file = new File([blob], 'feed_pemdes_tasahea.png', { type: 'image/png' });
    const caption = generateCaptionText();

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        title: 'Feed Pemdes Tasahea Studio',
        text: caption,
        files: [file]
      }).then(() => {
        showToast('Berhasil dibagikan!');
        closeShareModal();
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Share error:', err);
          showToast('Silakan gunakan opsi salin caption / WhatsApp');
        }
      });
    } else if (navigator.share) {
      // Fallback native share without direct file payload
      navigator.share({
        title: 'Feed Pemdes Tasahea Studio',
        text: caption,
        url: window.location.href
      }).catch(() => {});
    } else {
      showToast('Gunakan tombol Salin Caption / WhatsApp di bawah');
    }
  }, 'image/png', 1.0);
}

// Share to WhatsApp
function shareToWhatsApp() {
  const caption = encodeURIComponent(generateCaptionText());
  const waUrl = `https://api.whatsapp.com/send?text=${caption}`;
  window.open(waUrl, '_blank');
}

// Floating Toast Notification
function showToast(message) {
  const toast = document.getElementById('toastBar');
  const toastMsg = document.getElementById('toastMessage');
  if (!toast || !toastMsg) return;

  toastMsg.innerText = message;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

