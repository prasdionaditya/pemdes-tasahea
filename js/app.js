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

// Initialize Icons & Event Listeners
window.addEventListener('load', () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // Register Service Worker for PWA Offline Support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then((reg) => {
        reg.update();
        console.log('[ServiceWorker] Registered successfully with scope:', reg.scope);
      })
      .catch((err) => console.warn('[ServiceWorker] Registration failed:', err));
  }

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

  ctx.clearRect(0, 0, w, h);

  if (state.ratio === '9:16') {
    renderStoryCanvas(w, h, zoom, offsetX, offsetY);
  } else {
    renderFeedCanvas(w, h, zoom, offsetX, offsetY);
  }
}

// Helper: Render Text Overlay for 4:5 Feed Mode in bottom navy space
function renderFeedTextOverlay(ctx, scaleX, scaleY) {
  const judul = document.getElementById('inputJudul').value.trim();
  const tagline = document.getElementById('inputTagline').value.trim();
  const rawTanggal = document.getElementById('inputTanggal').value;
  const tanggal = formatIndonesianDate(rawTanggal);
  const lokasi = document.getElementById('inputLokasi').value.trim();

  if (!judul && !tagline && !tanggal && !lokasi) return;

  ctx.save();
  const leftX = 52 * scaleX;
  const maxW = 664 * scaleX;
  let currentY = 790 * scaleY;

  // 1. Judul Kegiatan (Bold White)
  if (judul) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${23 * scaleX}px "Outfit", sans-serif`;
    ctx.textAlign = 'left';
    currentY = drawWrappedTextLeft(ctx, judul, leftX, currentY, maxW, 32 * scaleY);
    currentY += 4 * scaleY;
  }

  // 2. Sub-judul / Tagline (Amber Gold)
  if (tagline) {
    ctx.fillStyle = '#FBBF24';
    ctx.font = `600 ${15 * scaleX}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    currentY = drawWrappedTextLeft(ctx, tagline, leftX, currentY, maxW, 22 * scaleY);
    currentY += 4 * scaleY;
  }

  // 3. Tanggal & Lokasi info (Light Slate Gray)
  let infoParts = [];
  if (tanggal) infoParts.push(`📅 ${tanggal}`);
  if (lokasi) infoParts.push(`📍 ${lokasi}`);

  if (infoParts.length > 0) {
    const infoText = infoParts.join('   |   ');
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 ${13 * scaleX}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    drawWrappedTextLeft(ctx, infoText, leftX, currentY, maxW, 19 * scaleY);
  }

  ctx.restore();
}

// Render Feed Template (4:5 Ratio)
function renderFeedCanvas(w, h, zoom, offsetX, offsetY) {
  // 1. BASE ROYAL NAVY BACKGROUND FILL (Layer 1 - Bottom)
  ctx.fillStyle = '#1B2B52';
  ctx.fillRect(0, 0, w, h);

  const scaleX = w / 768;
  const scaleY = h / 1024;

  const photoX = 52 * scaleX;
  const photoY = 132 * scaleY;
  const photoW = 664 * scaleX;
  const photoH = 648 * scaleY; // Extends down to Y: 780 to seamlessly overlap behind template navy area

  // 2. RAW PHOTO OR VIDEO (Layer 2 - Middle, UNDERNEATH Template Overlay)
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
    // Clip photo to upper region (Y: 0..780 * scaleY) so photo extends seamlessly 35px under template navy bottom area
    ctx.beginPath();
    ctx.rect(photoX, 0, photoW, 780 * scaleY);
    ctx.clip();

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
    ctx.restore();
  }

  // 3. TEMPLATE FEED PNG (Layer 3 - Drawn ON TOP of Photo so flowers overlap photo)
  if (templateImages.feed && templateImages.feed.complete) {
    ctx.drawImage(templateImages.feed, 0, 0, w, h);
  }

  // 4. TEXT OVERLAY (Layer 4 - Rendered ON TOP of template navy bottom space)
  renderFeedTextOverlay(ctx, scaleX, scaleY);
}

// Render Story Template (9:16 Ratio)
function renderStoryCanvas(w, h, zoom, offsetX, offsetY) {
  // 1. BASE ROYAL NAVY BACKGROUND FILL (Layer 1 - Bottom)
  ctx.fillStyle = '#1B2B52';
  ctx.fillRect(0, 0, w, h);

  const scaleX = w / 576;
  const scaleY = h / 1024;

  // 2. RAW PHOTO OR VIDEO (Layer 2 - Middle, UNDERNEATH Template)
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

  // 3. TEMPLATE STORY PNG (Layer 3 - TOPMOST, NOTHING OVERLAPS ON TOP)
  if (templateImages.story && templateImages.story.complete) {
    ctx.drawImage(templateImages.story, 0, 0, w, h);
  }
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

// Export HD PNG Image or Video Download
function downloadImage() {
  if (state.mediaType === 'video' && state.videoElement) {
    downloadVideo();
    return;
  }
  const link = document.createElement('a');
  const timestamp = Date.now();
  link.download = `feed_pemdes_tasahea_${timestamp}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
  showToast('Gambar HD Berhasil Di-download!');
}

// Export HD Canvas Video MP4 (Accelerated Instant Rendering Process)
function downloadVideo() {
  if (!canvas || !state.videoElement) {
    showToast('Video belum dimuat');
    return;
  }

  const video = state.videoElement;
  try {
    video.currentTime = 0;
  } catch (e) { }

  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      state.isVideoPlaying = true;
      startVideoLoop();
      executeVideoRendering();
    }).catch((err) => {
      console.warn('Playback error during export attempt:', err);
      executeVideoRendering();
    });
  } else {
    executeVideoRendering();
  }
}

function executeVideoRendering() {
  const videoElem = state.videoElement;

  // 1. Calculate video duration (max 60 seconds = 1 minute)
  let videoDurationMs = 60000;
  if (videoElem && videoElem.duration && !isNaN(videoElem.duration) && videoElem.duration > 0) {
    videoDurationMs = Math.min(Math.ceil(videoElem.duration * 1000), 60000);
  }
  const videoDurationSec = Math.round(videoDurationMs / 1000);

  // 2. Playback Rate at normal speed (1.0x - NO FAST FORWARD)
  try {
    videoElem.playbackRate = 1.0;
  } catch (e) { }

  // 3. Show Rendering Loading Overlay UI
  const overlay = document.getElementById('renderOverlay');
  const pBar = document.getElementById('renderProgressBar');
  const pTxt = document.getElementById('renderPercentageText');
  const statusTxt = document.getElementById('renderStatusText');

  if (pBar) pBar.style.width = '0%';
  if (pTxt) pTxt.innerText = '0%';
  if (statusTxt) statusTxt.innerText = `Mengomposisi bingkai canvas, teks & audio (${videoDurationSec}s)...`;
  if (overlay) overlay.classList.add('active');
  if (window.lucide) lucide.createIcons();

  let elapsedMs = 0;
  const updateProgressInterval = setInterval(() => {
    elapsedMs += 200;
    const pct = Math.min(99, Math.round((elapsedMs / videoDurationMs) * 100));
    if (pBar) pBar.style.width = pct + '%';
    if (pTxt) pTxt.innerText = pct + '%';
  }, 200);

  const cleanupOverlay = () => {
    clearInterval(updateProgressInterval);
    if (pBar) pBar.style.width = '100%';
    if (pTxt) pTxt.innerText = '100%';
    setTimeout(() => {
      if (overlay) overlay.classList.remove('active');
    }, 400);
  };

  try {
    const canvasStream = canvas.captureStream ? canvas.captureStream(60) : (canvas.mozCaptureStream ? canvas.mozCaptureStream(60) : null);

    if (!canvasStream) {
      cleanupOverlay();
      showToast('Browser tidak mendukung ekspor video. Mengunduh HD PNG...');
      downloadImageSnapshot();
      return;
    }

    // Combine Canvas Video Track + Original Video Audio Track
    const combinedStream = new MediaStream();
    canvasStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));

    try {
      videoElem.muted = false;
      const elemStream = videoElem.captureStream ? videoElem.captureStream() : (videoElem.mozCaptureStream ? videoElem.mozCaptureStream() : null);
      if (elemStream && elemStream.getAudioTracks().length > 0) {
        elemStream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
      }
    } catch (aErr) {
      console.warn('Audio capture stream fallback:', aErr);
    }

    const mp4MimeTypes = [
      'video/mp4;codecs=h264,aac',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm'
    ];

    let selectedMime = '';
    if (typeof MediaRecorder !== 'undefined') {
      for (const mime of mp4MimeTypes) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) {
          selectedMime = mime;
          break;
        }
      }
    }

    const renderChunks = [];
    let mediaEncoder;

    if (selectedMime) {
      mediaEncoder = new MediaRecorder(combinedStream, { mimeType: selectedMime });
    } else if (typeof MediaRecorder !== 'undefined') {
      mediaEncoder = new MediaRecorder(combinedStream);
    } else {
      cleanupOverlay();
      showToast('Browser tidak mendukung ekspor video. Mengunduh HD PNG...');
      downloadImageSnapshot();
      return;
    }

    mediaEncoder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        renderChunks.push(event.data);
      }
    };

    mediaEncoder.onstop = () => {
      cleanupOverlay();
      // Restore video playback settings
      try {
        videoElem.muted = true;
        videoElem.currentTime = 0;
      } catch (e) { }

      if (renderChunks.length === 0) {
        showToast('Gagal rendering video MP4. Mengunduh HD PNG...');
        downloadImageSnapshot();
        return;
      }

      // Export strictly as MP4 file format
      const blob = new Blob(renderChunks, { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = Date.now();
      link.download = `feed_video_pemdes_tasahea_${timestamp}.mp4`;
      link.href = url;
      link.click();
      showToast(`🎬 Render Video MP4 (${videoDurationSec}s) Berhasil Di-download!`);
    };

    // Start rendering chunks with 100ms timeslice
    mediaEncoder.start(100);

    // Stop rendering after video duration
    setTimeout(() => {
      if (mediaEncoder && mediaEncoder.state !== 'inactive') {
        mediaEncoder.stop();
      }
    }, videoDurationMs);

  } catch (err) {
    console.error('Error rendering video:', err);
    cleanupOverlay();
    try {
      videoElem.muted = true;
    } catch (e) { }
    showToast('Gagal rendering video. Mengunduh HD PNG...');
    downloadImageSnapshot();
  }
}

function downloadImageSnapshot() {
  const link = document.createElement('a');
  const timestamp = Date.now();
  link.download = `feed_pemdes_tasahea_${timestamp}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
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
      }).catch(() => { });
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
