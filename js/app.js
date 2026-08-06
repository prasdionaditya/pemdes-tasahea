// State Management for Pemdes Tasahea Studio
const state = {
  ratio: '4:5', // Default to 4:5 portrait feed
  template: 'official', // 'official' or 'minimalist'
  mediaType: 'image', // 'image' or 'video'
  bgImage: null,
  videoElement: null,
  isVideoPlaying: false,
  animationFrameId: null,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  templatesLoaded: false
};

// Official Pemdes Tasahea Branding Defaults
const brandingDefaults = {
  namaDesa: 'PEMERINTAH DESA TASAHEA',
  kecKab: 'Kecamatan Tirawuta | Kabupaten Kolaka Timur',
  socialHandle: 'Pemdes Tasahea'
};

// Canvas DOM
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');

// Image assets for official templates sent by user
const templateImages = {
  feed: new Image(),
  story: new Image(),
  processedFeed: null,
  processedStory: null
};

let loadedTemplatesCount = 0;
function onTemplateLoaded() {
  loadedTemplatesCount++;
  if (loadedTemplatesCount >= 2) {
    processTemplates();
    state.templatesLoaded = true;
    renderCanvas();
  }
}

templateImages.feed.crossOrigin = 'anonymous';
templateImages.feed.src = 'images/template_feed.png';
templateImages.feed.onload = onTemplateLoaded;

templateImages.story.crossOrigin = 'anonymous';
templateImages.story.src = 'images/template_story.png';
templateImages.story.onload = onTemplateLoaded;

// Pre-process user template images to create transparent photo cutout
function processTemplates() {
  try {
    // 1. Process Feed Template (768 x 1024)
    const feedImg = templateImages.feed;
    const feedCanvas = document.createElement('canvas');
    feedCanvas.width = feedImg.width;   // 768
    feedCanvas.height = feedImg.height; // 1024
    const fctx = feedCanvas.getContext('2d');

    // Draw full template_feed.png
    fctx.drawImage(feedImg, 0, 0);

    // Clear ONLY inner photo region to transparent (X: 52, Y: 132, W: 664, H: 588)
    // Layer order: RAW PHOTO > TEMPLATE FEED PNG > TEXT OVERLAY
    fctx.clearRect(52, 132, 664, 588);

    templateImages.processedFeed = feedCanvas;

    // 2. Process Story Template (576 x 1024)
    const storyImg = templateImages.story;
    const storyCanvas = document.createElement('canvas');
    storyCanvas.width = storyImg.width;   // 576
    storyCanvas.height = storyImg.height; // 1024
    const sctx = storyCanvas.getContext('2d');

    sctx.drawImage(storyImg, 0, 0);
    templateImages.processedStory = storyCanvas;
  } catch (err) {
    console.error('Error processing template overlays:', err);
  }
}

// Initialize Icons & Event Listeners
window.addEventListener('load', () => {
  if (window.lucide) {
    lucide.createIcons();
  }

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
      initialOffsetX = state.offsetX || 0;
      initialOffsetY = state.offsetY || 0;
    } else if (e.touches.length === 2) {
      isDragging = false;
      initialPinchDistance = getPinchDistance(e.touches);
      initialZoom = parseFloat(document.getElementById('imgZoom').value) || 1;
    }
  }, { passive: false });

  // Touch Move
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDragging) {
      const deltaX = e.touches[0].clientX - startX;
      const deltaY = e.touches[0].clientY - startY;

      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      state.offsetX = Math.max(-300, Math.min(300, Math.round(initialOffsetX + (deltaX * scaleX))));
      state.offsetY = Math.max(-300, Math.min(300, Math.round(initialOffsetY + (deltaY * scaleY))));
      renderCanvas();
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

  // Mouse drag support for desktop live preview canvas
  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    initialOffsetX = state.offsetX || 0;
    initialOffsetY = state.offsetY || 0;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    state.offsetX = Math.max(-300, Math.min(300, Math.round(initialOffsetX + (deltaX * scaleX))));
    state.offsetY = Math.max(-300, Math.min(300, Math.round(initialOffsetY + (deltaY * scaleY))));
    renderCanvas();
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
  state.mediaType = 'image';
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80';
  img.onload = () => {
    state.bgImage = img;
    renderCanvas();
  };
}

// Handle Photo or Video File Upload
function handleMediaUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const btnPlay = document.getElementById('btnTogglePlay');

  if (file.type.startsWith('video/')) {
    // Media is Video
    state.mediaType = 'video';

    if (!state.videoElement) {
      state.videoElement = document.createElement('video');
    }

    const video = state.videoElement;
    video.autoplay = true;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;

    const videoURL = URL.createObjectURL(file);
    video.src = videoURL;

    video.onloadeddata = () => {
      video.play().then(() => {
        state.isVideoPlaying = true;
        if (btnPlay) btnPlay.style.display = 'inline-flex';
        startVideoLoop();
      }).catch(err => {
        console.warn('Video playback autoplay error:', err);
      });
    };
  } else {
    // Media is Image
    state.mediaType = 'image';
    stopVideoLoop();

    if (btnPlay) btnPlay.style.display = 'none';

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
}

// Toggle Video Play/Pause
function toggleVideoPlayback() {
  if (state.mediaType !== 'video' || !state.videoElement) return;

  const video = state.videoElement;
  const icon = document.getElementById('iconPlayPause');
  const text = document.getElementById('textPlayPause');

  if (video.paused) {
    video.play();
    state.isVideoPlaying = true;
    if (text) text.innerText = 'Pause Video';
    if (icon) icon.setAttribute('data-lucide', 'pause');
    startVideoLoop();
  } else {
    video.pause();
    state.isVideoPlaying = false;
    if (text) text.innerText = 'Play Video';
    if (icon) icon.setAttribute('data-lucide', 'play');
    stopVideoLoop();
    renderCanvas();
  }

  if (window.lucide) lucide.createIcons();
}

// Continuous Animation Loop for Video Rendering
function startVideoLoop() {
  stopVideoLoop();
  function loop() {
    if (state.mediaType === 'video' && state.videoElement && !state.videoElement.paused) {
      renderCanvas();
      state.animationFrameId = requestAnimationFrame(loop);
    }
  }
  state.animationFrameId = requestAnimationFrame(loop);
}

function stopVideoLoop() {
  if (state.animationFrameId) {
    cancelAnimationFrame(state.animationFrameId);
    state.animationFrameId = null;
  }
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
    document.getElementById('resBadge').innerText = '1080 x 1920 px (9:16 Story)';
  } else {
    canvas.width = 1080;
    canvas.height = 1440;
    document.getElementById('resBadge').innerText = '1080 x 1440 px (4:5 Feed)';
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
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const zoom = parseFloat(document.getElementById('imgZoom').value) || 1;
  const offsetX = state.offsetX || 0;
  const offsetY = state.offsetY || 0;

  const judulText = document.getElementById('inputJudul').value;

  ctx.clearRect(0, 0, w, h);

  if (state.ratio === '9:16') {
    renderStoryCanvas(w, h, zoom, offsetX, offsetY);
  } else {
    renderFeedCanvas(w, h, judulText, zoom, offsetX, offsetY);
  }
}

// Render Feed Template (4:5 Ratio)
function renderFeedCanvas(w, h, judulText, zoom, offsetX, offsetY) {
  const scaleX = w / 768;
  const scaleY = h / 1024;

  // 1. BASE NAVY BACKGROUND FILL
  ctx.fillStyle = '#1B2B52';
  ctx.fillRect(0, 0, w, h);

  // Exact Photo Window Cutout Coordinates in template_feed.png (768 x 1024 base)
  const photoX = 52 * scaleX;
  const photoY = 132 * scaleY;
  const photoW = 664 * scaleX;
  const photoH = 588 * scaleY;

  // 2. LAYER 1: RAW PHOTO / VIDEO (Drawn UNDERNEATH Template Feed PNG)
  ctx.save();
  ctx.beginPath();
  ctx.rect(photoX, photoY, photoW, photoH);
  ctx.clip();

  let mediaSource = null;
  let mediaW = 0, mediaH = 0;

  if (state.mediaType === 'video' && state.videoElement && state.videoElement.readyState >= 2) {
    mediaSource = state.videoElement;
    mediaW = state.videoElement.videoWidth;
    mediaH = state.videoElement.videoHeight;
  } else if (state.bgImage) {
    mediaSource = state.bgImage;
    mediaW = state.bgImage.width;
    mediaH = state.bgImage.height;
  }

  if (mediaSource && mediaW > 0 && mediaH > 0) {
    const mediaRatio = mediaW / mediaH;
    const boxRatio = photoW / photoH;
    let renderW, renderH;

    if (mediaRatio > boxRatio) {
      renderH = photoH * zoom;
      renderW = renderH * mediaRatio;
    } else {
      renderW = photoW * zoom;
      renderH = renderW / mediaRatio;
    }

    const posX = photoX + (photoW - renderW) / 2 + (offsetX * scaleX);
    const posY = photoY + (photoH - renderH) / 2 + (offsetY * scaleY);

    ctx.drawImage(mediaSource, posX, posY, renderW, renderH);
  } else {
    // Placeholder inside frame if media not ready
    ctx.fillStyle = '#162447';
    ctx.fillRect(photoX, photoY, photoW, photoH);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${22 * scaleX}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Pilih / Unggah Foto atau Video Kegiatan', photoX + photoW / 2, photoY + photoH / 2);
  }
  ctx.restore();

  // 3. LAYER 2: TEMPLATE FEED PNG (Drawn directly ON TOP of Raw Photo / Video)
  if (templateImages.processedFeed) {
    ctx.drawImage(templateImages.processedFeed, 0, 0, w, h);
  } else if (templateImages.feed && templateImages.feed.complete) {
    ctx.drawImage(templateImages.feed, 0, 0, w, h);
  }

  // 4. LAYER 3: TEXT OVERLAY (LEFT-ALIGNED MARGIN MATCHING THE LOREM IPSUM TEMPLATE DESIGN)
  if (judulText) {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${25 * scaleX}px "Outfit", sans-serif`;
    ctx.textAlign = 'left';

    const textLeftX = 52 * scaleX;       // Left aligned with white box frame left margin
    const textStartY = 752 * scaleY;     // Top of text section below frame
    const maxTextWidth = 664 * scaleX;   // Width matching the frame width

    drawWrappedTextLeft(ctx, judulText, textLeftX, textStartY, maxTextWidth, 38 * scaleY);
    ctx.restore();
  }
}

// Render Story Template (9:16 Ratio) - PURE TEMPLATE OVERLAY WITHOUT POST TEXT
function renderStoryCanvas(w, h, zoom, offsetX, offsetY) {
  // 1. BASE DARK NAVY BACKGROUND FILL
  ctx.fillStyle = '#101A36';
  ctx.fillRect(0, 0, w, h);

  const scaleX = w / 576;
  const scaleY = h / 1024;

  // 2. LAYER 1: RAW PHOTO OR VIDEO (Drawn UNDERNEATH Story Overlay)
  let mediaSource = null;
  let mediaW = 0, mediaH = 0;

  if (state.mediaType === 'video' && state.videoElement && state.videoElement.readyState >= 2) {
    mediaSource = state.videoElement;
    mediaW = state.videoElement.videoWidth;
    mediaH = state.videoElement.videoHeight;
  } else if (state.bgImage) {
    mediaSource = state.bgImage;
    mediaW = state.bgImage.width;
    mediaH = state.bgImage.height;
  }

  if (mediaSource && mediaW > 0 && mediaH > 0) {
    ctx.save();
    const mediaRatio = mediaW / mediaH;
    const canvasRatio = w / h;
    let renderW, renderH;

    if (mediaRatio > canvasRatio) {
      renderH = h * zoom;
      renderW = renderH * mediaRatio;
    } else {
      renderW = w * zoom;
      renderH = renderW / mediaRatio;
    }

    const posX = (w - renderW) / 2 + (offsetX * scaleX);
    const posY = (h - renderH) / 2 + (offsetY * scaleY);

    ctx.drawImage(mediaSource, posX, posY, renderW, renderH);
    ctx.restore();
  }

  // 3. LAYER 2: STORY TEMPLATE FRAME PNG (Drawn directly ON TOP of Raw Photo / Video)
  if (templateImages.processedStory) {
    ctx.drawImage(templateImages.processedStory, 0, 0, w, h);
  } else if (templateImages.story && templateImages.story.complete) {
    ctx.drawImage(templateImages.story, 0, 0, w, h);
  }

  // NO POST TEXT RENDERED FOR STORY MODE
}

// Helper: Wrapped Text Left Aligned
function drawWrappedTextLeft(ctx, text, x, y, maxWidth, lineHeight) {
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

  return y + (lines.length * lineHeight);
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

// Reset Photo / Video Transform
function resetPhotoTransform() {
  document.getElementById('imgZoom').value = 1;
  state.offsetX = 0;
  state.offsetY = 0;
  renderCanvas();
  showToast('Posisi & Zoom Media Di-reset');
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

  return `${judul}

📌 Informasi Kegiatan:
📅 Tanggal: ${tanggal}
📍 Lokasi: ${lokasi}

"${tagline}"

---
🏛️ ${brandingDefaults.namaDesa}
📍 ${brandingDefaults.kecKab}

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
