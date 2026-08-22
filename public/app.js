(() => {
  'use strict';

  const MAX_IMAGES = 2;
  const POLL_INTERVAL = 3000;

  // ── Style catalog ──────────────────────────────────────────────────
  const STYLES = [
    {
      id: 'chiste1',
      title: 'Borracho llega a un bar, el bartender lo echa',
      subtitle: 'Escena cómica en un bar con dos personajes',
      tag: 'Comedia',
      thumb: 'radial-gradient(120% 80% at 20% 100%,#FF2BD6 0%,transparent 55%),radial-gradient(100% 80% at 100% 0%,#2BE1E1 0%,transparent 50%),linear-gradient(180deg,#1A0B3A 0%,#0B0520 100%)',
    },
    {
      id: 'tarde',
      title: 'Hombre llega tarde al trabajo',
      subtitle: 'Oficina de lujo con jefe y empleado',
      tag: 'Oficina',
      thumb: 'radial-gradient(100% 80% at 50% 0%,#00F0FF 0%,transparent 50%),linear-gradient(180deg,#0B0520 0%,#2B0B5A 100%)',
    },
    {
      id: 'olimpiadas',
      title: 'Olimpiadas: Tirada de martillo',
      subtitle: 'Atletismo olímpico con un giro inesperado',
      tag: 'Deportes',
      thumb: 'radial-gradient(80% 80% at 80% 40%,#39FF6A 0%,transparent 55%),radial-gradient(80% 80% at 20% 80%,#FF2BD6 0%,transparent 55%),linear-gradient(180deg,#0B0520 0%,#1A0B3A 100%)',
    },
    {
      id: 'dancecrazy',
      title: 'Dance Crazy — Discoteca de los 70',
      subtitle: 'Escena en discoteca estilo cine italiano de los 70',
      tag: 'Baile',
      thumb: 'radial-gradient(90% 80% at 50% 110%,#FF8A00 0%,transparent 60%),linear-gradient(180deg,#FF2BD6 0%,#7B5CFF 100%)',
    },
    {
      id: 'costamedical',
      title: 'Costa Medical — Actúa en tu propia serie médica',
      subtitle: 'Tráiler de drama médico cinematográfico',
      tag: 'Drama',
      thumb: 'radial-gradient(100% 80% at 50% 0%,#FF4040 0%,transparent 55%),linear-gradient(180deg,#1A0000 0%,#0B0520 100%)',
    },
    {
      id: 'timefreeze',
      title: 'Time Freeze — Congela el tiempo en una discoteca',
      subtitle: 'El tiempo se congela en un bar lleno de gente',
      tag: 'Sci-Fi',
      thumb: 'radial-gradient(80% 80% at 50% 40%,#A0D8FF 0%,transparent 55%),linear-gradient(180deg,#0A0A2A 0%,#0B1020 100%)',
    },
    {
      id: 'famoso',
      title: 'Famoso por 15 segundos',
      subtitle: 'Sal de un hotel de lujo en Nueva York rodeado de fans y paparazzi',
      tag: 'Fama',
      thumb: 'radial-gradient(80% 80% at 50% 0%,#FFD700 0%,transparent 50%),radial-gradient(60% 60% at 20% 100%,#FF2BD6 0%,transparent 55%),linear-gradient(180deg,#0A0A0A 0%,#0B0520 100%)',
    },
    {
      id: 'melodrama',
      title: 'Melodrama corporativo — Actúa en tu propia telenovela',
      subtitle: 'Drama de oficina con tensión, lágrimas y piano melancólico',
      tag: 'Drama',
      thumb: 'radial-gradient(100% 80% at 50% 0%,#B0C8FF 0%,transparent 50%),radial-gradient(60% 60% at 80% 100%,#7B5CFF 0%,transparent 55%),linear-gradient(180deg,#08101A 0%,#0B0520 100%)',
    },
    {
      id: 'mixologo',
      title: 'El Mixólogo — Para impresionar a alguien',
      subtitle: 'Flair de bar estilo combate en speakeasy de lujo',
      tag: 'Estilo',
      thumb: 'radial-gradient(80% 80% at 50% 100%,#FF8A00 0%,transparent 55%),radial-gradient(60% 60% at 80% 20%,#FFC857 0%,transparent 50%),linear-gradient(180deg,#1A0800 0%,#0B0520 100%)',
    },
    {
      id: 'escape',
      title: 'El gran escape',
      subtitle: 'Una persona escapa de la forma más alagartada',
      tag: 'Acción',
      thumb: 'radial-gradient(80% 80% at 30% 80%,#39FF6A 0%,transparent 55%),radial-gradient(80% 80% at 80% 20%,#FF8A00 0%,transparent 55%),linear-gradient(180deg,#0A1A0A 0%,#0B0520 100%)',
    },
    {
      id: 'motorizado',
      title: 'Conviértete en un motorizado de Pedidos Ya!',
      subtitle: 'Video de acción de entrega sincronizado al ritmo',
      tag: 'Acción',
      thumb: 'radial-gradient(80% 80% at 50% 0%,#FFC857 0%,transparent 55%),radial-gradient(60% 60% at 100% 100%,#FF8A00 0%,transparent 55%),linear-gradient(180deg,#1A0B00 0%,#0B0520 100%)',
    },
    {
      id: 'ride',
      title: 'The Ride',
      subtitle: '¿Qué harías si te ofrecen un ride?',
      tag: 'Comedia',
      thumb: 'radial-gradient(90% 80% at 50% 100%,#FFD23F 0%,transparent 55%),radial-gradient(70% 60% at 80% 15%,#7B5CFF 0%,transparent 50%),linear-gradient(180deg,#0B0520 0%,#1A0B3A 100%)',
    },
  ];

  const STYLE_MAP = Object.fromEntries(STYLES.map(s => [s.id, s]));

  // ── DOM refs ──────────────────────────────────────────────────────
  const viewTabs             = document.getElementById('view-tabs');
  const tabCreate            = document.getElementById('tab-create');
  const tabHistory           = document.getElementById('tab-history');
  const createView           = document.getElementById('create-view');
  const historyView          = document.getElementById('history-view');
  const historyGrid          = document.getElementById('history-grid');
  const historyEmpty         = document.getElementById('history-empty');
  const historyLoading       = document.getElementById('history-loading');
  const ctaBar               = document.getElementById('cta-bar');

  const fileInput           = document.getElementById('file-input');
  const dropZone            = document.getElementById('drop-zone');
  const dropLink            = document.getElementById('drop-link');
  const photoGrid           = document.getElementById('photo-grid');
  const photoDots           = document.getElementById('photo-dots');
  const dot0                = document.getElementById('dot-0');
  const dot1                = document.getElementById('dot-1');
  const dotStatus           = document.getElementById('dot-status');
  const templatesList       = document.getElementById('templates-list');
  const generateBtn         = document.getElementById('generate-btn');
  const ctaText             = document.getElementById('cta-text');
  const ctaArrow            = document.getElementById('cta-arrow');

  // Overlays
  const generatingOverlay   = document.getElementById('generating-overlay');
  const resultOverlay       = document.getElementById('result-overlay');
  const errorOverlay        = document.getElementById('error-overlay');

  // Generating
  const ringArc             = document.getElementById('ring-arc');
  const genPct              = document.getElementById('gen-pct');
  const genStep             = document.getElementById('gen-step');
  const genChip             = document.getElementById('gen-chip');
  const genChipThumb        = document.getElementById('gen-chip-thumb');
  const genChipLabel        = document.getElementById('gen-chip-label');

  // Result
  const resultBack          = document.getElementById('result-back');
  const resultVideo         = document.getElementById('result-video');
  const downloadBtn         = document.getElementById('download-btn');
  const copyUrlBtn          = document.getElementById('copy-url-btn');
  const copyIcon            = document.getElementById('copy-icon');
  const copyCheck           = document.getElementById('copy-check');
  const copyUrlText         = document.getElementById('copy-url-text');
  const newBtn              = document.getElementById('new-btn');

  // Error
  const errorMessage        = document.getElementById('error-message');
  const retryBtn            = document.getElementById('retry-btn');

  // Source sheet
  const sheetBackdrop       = document.getElementById('sheet-backdrop');
  const sheetGallery        = document.getElementById('sheet-gallery');
  const sheetFiles          = document.getElementById('sheet-files');
  const sheetCancel         = document.getElementById('sheet-cancel');

  // ── State ─────────────────────────────────────────────────────────
  let files = [null, null]; // slot 0 and slot 1
  let selectedStyle = null;
  let isGenerating = false;
  let pollTimer = null;
  let activeSlot = 0; // which slot is being filled next

  // ── Build style cards ─────────────────────────────────────────────
  STYLES.forEach(s => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'tpl-card';
    card.dataset.id = s.id;
    card.innerHTML = `
      <div class="tpl-thumb" style="background:${s.thumb}">
        <div class="tpl-tag">${s.tag}</div>
        <div class="tpl-play">
          <div class="tpl-play-circle">
            <div class="tpl-play-triangle"></div>
          </div>
        </div>
        <div class="tpl-duration-pill">0:15</div>
      </div>
      <div class="tpl-info">
        <div>
          <div class="tpl-title">${s.title}</div>
          <div class="tpl-subtitle">${s.subtitle}</div>
        </div>
        <div class="tpl-selector">
          <div class="tpl-radio">
            <svg class="tpl-check" width="10" height="10" viewBox="0 0 10 10" style="display:none">
              <path d="M2 5l2 2 4-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="tpl-selector-text">Elegir</div>
        </div>
      </div>
    `;
    card.addEventListener('click', () => {
      if (isGenerating) return;
      selectStyle(s.id);
    });
    templatesList.appendChild(card);
  });

  function selectStyle(id) {
    selectedStyle = id;
    document.querySelectorAll('.tpl-card').forEach(card => {
      const active = card.dataset.id === id;
      card.classList.toggle('selected', active);
      card.querySelector('.tpl-selector-text').textContent = active ? 'Seleccionado' : 'Elegir';
      const check = card.querySelector('.tpl-check');
      if (check) check.style.display = active ? 'block' : 'none';
    });
    updateCta();
  }

  // ── Photo handling ────────────────────────────────────────────────

  function getFilledCount() {
    return files.filter(Boolean).length;
  }

  function updatePhotoUI() {
    const filled = getFilledCount();
    const anyFilled = filled > 0;

    // Toggle drop zone vs photo grid
    dropZone.hidden  = anyFilled;
    photoGrid.hidden = !anyFilled;
    photoDots.hidden = !anyFilled;

    // Update both slots
    [0, 1].forEach(i => {
      const slot = document.getElementById(`slot-${i}`);
      const f = files[i];
      if (f) {
        // Show image
        if (!slot.querySelector('img')) {
          slot.innerHTML = '';
          const img = document.createElement('img');
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = 'cover';
          img.style.display = 'block';
          img.alt = `Personaje ${i + 1}`;
          slot.appendChild(img);

          const pill = document.createElement('div');
          pill.className = 'slot-pill';
          pill.textContent = `P${i + 1}`;
          slot.appendChild(pill);

          const removeBtn = document.createElement('button');
          removeBtn.className = 'slot-remove-btn';
          removeBtn.type = 'button';
          removeBtn.innerHTML = '✕';
          removeBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!isGenerating) {
              files[i] = null;
              updatePhotoUI();
            }
          });
          slot.appendChild(removeBtn);
        }
        const img = slot.querySelector('img');
        img.src = URL.createObjectURL(f);
        slot.classList.add('has-photo');
        slot.onclick = null;
      } else {
        // Show empty state
        slot.innerHTML = `
          <div class="slot-empty-inner">
            <div class="slot-plus">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 3v12M3 9h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
              </svg>
            </div>
            <span class="slot-label-text">${i === 0 ? 'Personaje 1' : 'Personaje 2'}</span>
          </div>
        `;
        slot.classList.remove('has-photo');
        slot.onclick = () => {
          if (!isGenerating && getFilledCount() < MAX_IMAGES) {
            activeSlot = i;
            openSheet();
          }
        };
      }
    });

    // Dot indicators
    dot0.classList.toggle('active', !!files[0]);
    dot1.classList.toggle('active', !!files[1]);
    if (filled === 0) {
      dotStatus.textContent = '1 foto mínimo';
    } else if (filled === 1) {
      dotStatus.textContent = 'Lista — añade otra (opcional)';
    } else {
      dotStatus.textContent = '2 personajes listos';
    }

    updateCta();
  }

  function addFilesToSlots(newFiles) {
    const imgs = Array.from(newFiles).filter(f => f.type.startsWith('image/'));
    let slotIdx = activeSlot;
    for (const img of imgs) {
      // Find next empty slot starting from activeSlot
      while (slotIdx < MAX_IMAGES && files[slotIdx]) slotIdx++;
      if (slotIdx >= MAX_IMAGES) break;
      files[slotIdx] = img;
      slotIdx++;
    }
    updatePhotoUI();
  }

  // ── Source sheet / file picker ─────────────────────────────────────

  function openSheet() {
    sheetBackdrop.hidden = false;
  }

  function closeSheet() {
    sheetBackdrop.hidden = true;
  }

  sheetBackdrop.addEventListener('click', e => {
    if (e.target === sheetBackdrop) closeSheet();
  });
  sheetCancel.addEventListener('click', closeSheet);
  sheetGallery.addEventListener('click', () => { closeSheet(); fileInput.click(); });
  sheetFiles.addEventListener('click',   () => { closeSheet(); fileInput.click(); });

  // Drop zone interactions
  dropZone.addEventListener('click', () => {
    if (!isGenerating) { activeSlot = 0; openSheet(); }
  });
  dropLink.addEventListener('click', e => {
    e.stopPropagation();
    if (!isGenerating) { activeSlot = 0; openSheet(); }
  });

  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    activeSlot = 0;
    addFilesToSlots(e.dataTransfer.files);
  });

  fileInput.addEventListener('change', () => {
    addFilesToSlots(fileInput.files);
    fileInput.value = '';
  });

  // ── CTA logic ─────────────────────────────────────────────────────

  function updateCta() {
    const filled = getFilledCount();
    const ready = filled > 0 && !!selectedStyle && !isGenerating;

    generateBtn.disabled = !ready;

    if (ready) {
      ctaText.textContent = 'Generar video';
      ctaArrow.hidden = false;
    } else if (filled < 1) {
      ctaText.textContent = 'Añade 1 o 2 fotos de tus personajes';
      ctaArrow.hidden = true;
    } else {
      ctaText.textContent = 'Elige una plantilla';
      ctaArrow.hidden = true;
    }
  }

  // ── Generate ──────────────────────────────────────────────────────

  generateBtn.addEventListener('click', async () => {
    if (generateBtn.disabled || isGenerating) return;

    const style = selectedStyle;
    const selectedTpl = STYLES.find(s => s.id === style);
    isGenerating = true;
    generateBtn.disabled = true;
    ctaArrow.hidden = true;
    ctaText.textContent = 'Generando…';

    // Show generating overlay
    errorOverlay.hidden = true;
    resultOverlay.hidden = true;
    generatingOverlay.hidden = false;
    setRingProgress(0);
    genStep.textContent = 'Subiendo imágenes…';

    if (selectedTpl) {
      genChipThumb.style.background = selectedTpl.thumb;
      genChipLabel.textContent = selectedTpl.tag;
    }

    const formData = new FormData();
    files.filter(Boolean).forEach(f => formData.append('images', f));
    formData.append('style', style);

    let taskId;
    try {
      setRingProgress(15);
      genStep.textContent = 'Subiendo imágenes…';

      const res = await fetch('/api/generate', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al iniciar la generación');

      taskId = data.taskId;
      setRingProgress(30);
      genStep.textContent = 'Generación iniciada…';
      pollTask(taskId);
    } catch (err) {
      showError(err.message);
    }
  });

  // ── Polling ───────────────────────────────────────────────────────

  function pollTask(id) {
    const steps = [
      { text: 'Analizando personajes',  at: .25 },
      { text: 'Construyendo escena',    at: .50 },
      { text: 'Renderizando video',     at: .75 },
      { text: 'Finalizando…',           at: .95 },
    ];
    let msgIdx = 0;
    let fakeProgress = 0.30;
    let startTime = Date.now();

    pollTimer = setInterval(async () => {
      // Advance fake progress slowly toward 95%
      const elapsed = (Date.now() - startTime) / 1000;
      fakeProgress = Math.min(0.95, 0.30 + elapsed / 600);
      setRingProgress(Math.round(fakeProgress * 100));
      const stepIdx = steps.findIndex(s => fakeProgress <= s.at);
      genStep.textContent = steps[Math.max(0, stepIdx === -1 ? steps.length - 1 : stepIdx)].text;

      try {
        const res = await fetch(`/api/status/${id}`);
        const data = await res.json();

        if (data.status === 'succeeded') {
          clearInterval(pollTimer);
          setRingProgress(100);
          genStep.textContent = '¡Listo!';
          const videoUrl = Array.isArray(data.output) ? data.output[0] : data.output;
          setTimeout(() => showVideo(videoUrl), 500);

        } else if (data.status === 'failed' || data.status === 'canceled') {
          clearInterval(pollTimer);
          const msg = data.error || (data.status === 'failed' ? 'La generación falló' : 'Generación cancelada');
          showError(msg);

        }
        // else: still running, keep polling
      } catch (err) {
        console.warn('Poll error:', err);
      }
    }, POLL_INTERVAL);
  }

  // ── Ring progress ─────────────────────────────────────────────────

  function setRingProgress(pct) {
    const circumference = 440;
    const filled = (pct / 100) * circumference;
    ringArc.setAttribute('stroke-dasharray', `${filled} ${circumference}`);
    genPct.textContent = pct;
  }

  // ── Show states ───────────────────────────────────────────────────

  function showVideo(url) {
    isGenerating = false;
    generatingOverlay.hidden = true;
    errorOverlay.hidden = true;
    resultVideo.src = url;
    downloadBtn.href = url;
    downloadBtn.removeAttribute('disabled');
    newBtn.removeAttribute('disabled');
    resultOverlay.hidden = false;
  }

  function showError(msg) {
    isGenerating = false;
    generatingOverlay.hidden = true;
    resultOverlay.hidden = true;
    errorMessage.textContent = msg;
    errorOverlay.hidden = false;
    updateCta();
  }

  function resetToIdle() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    isGenerating = false;
    generatingOverlay.hidden = true;
    resultOverlay.hidden = true;
    errorOverlay.hidden = true;
    updateCta();
  }

  // ── Result / back / retry ─────────────────────────────────────────

  copyUrlBtn.addEventListener('click', async () => {
    const url = resultVideo.src;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      copyIcon.hidden = true;
      copyCheck.hidden = false;
      copyUrlText.textContent = '¡Copiado!';
      setTimeout(() => {
        copyIcon.hidden = false;
        copyCheck.hidden = true;
        copyUrlText.textContent = 'Copiar URL';
      }, 2500);
    } catch {
      // Fallback for browsers that block clipboard without HTTPS
      prompt('Copia este enlace:', url);
    }
  });

  resultBack.addEventListener('click', () => {
    resultVideo.pause();
    resultVideo.src = '';
    resetToIdle();
  });

  newBtn.addEventListener('click', () => {
    resultVideo.pause();
    resultVideo.src = '';
    // Clear photos and selection
    files = [null, null];
    selectedStyle = null;
    document.querySelectorAll('.tpl-card').forEach(c => {
      c.classList.remove('selected');
      c.querySelector('.tpl-selector-text').textContent = 'Elegir';
      const check = c.querySelector('.tpl-check');
      if (check) check.style.display = 'none';
    });
    resetToIdle();
    updatePhotoUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  retryBtn.addEventListener('click', () => {
    resetToIdle();
  });

  // ── View tabs (Crear / Historial) ────────────────────────────────

  function setView(view) {
    const isHistory = view === 'history';
    createView.hidden = isHistory;
    historyView.hidden = !isHistory;
    ctaBar.hidden = isHistory;
    tabCreate.classList.toggle('active', !isHistory);
    tabHistory.classList.toggle('active', isHistory);
    if (isHistory) loadHistory();
  }

  tabCreate.addEventListener('click', () => setView('create'));
  tabHistory.addEventListener('click', () => setView('history'));

  // ── History ───────────────────────────────────────────────────────

  function formatHistoryDate(iso) {
    try {
      const d = new Date(iso);
      const datePart = d.toLocaleDateString('es-PA', { day: 'numeric', month: 'short' });
      const timePart = d.toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' });
      return `${datePart} · ${timePart}`;
    } catch {
      return '';
    }
  }

  function renderHistory(videos) {
    historyGrid.innerHTML = '';
    if (!videos.length) {
      historyEmpty.hidden = false;
      return;
    }
    historyEmpty.hidden = true;

    videos.forEach(v => {
      const meta = STYLE_MAP[v.style];
      const card = document.createElement('div');
      card.className = 'history-card';
      card.innerHTML = `
        <div class="history-card-video-wrap">
          <video src="${v.videoUrl}" class="history-card-video" controls preload="metadata" playsinline muted></video>
        </div>
        <div class="history-card-info">
          <div class="history-card-top">
            <span class="history-tag">${(meta && meta.tag) || 'Video'}</span>
            <span class="history-date">${formatHistoryDate(v.createdAt)}</span>
          </div>
          <div class="history-card-title">${(meta && meta.title) || 'Video generado'}</div>
          <a href="${v.videoUrl}" download="gaggly-video.mp4" class="history-download-btn">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M3 8v5a1 1 0 001 1h8a1 1 0 001-1V8M8 2v8M5 7l3 3 3-3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Guardar
          </a>
        </div>
      `;
      historyGrid.appendChild(card);
    });
  }

  async function loadHistory() {
    historyLoading.hidden = false;
    historyEmpty.hidden = true;
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      renderHistory(data.videos || []);
    } catch (err) {
      console.warn('History load error:', err);
      renderHistory([]);
    } finally {
      historyLoading.hidden = true;
    }
  }

  // ── Init ──────────────────────────────────────────────────────────
  updatePhotoUI();
  updateCta();
})();

