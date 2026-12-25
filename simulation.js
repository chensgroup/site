(() => {
  const isEn = document.documentElement.lang === 'en';

  function resolveSimUrl(item) {
    const file = item.file || item.url || '';
    if (!file) return '';
    if (file.startsWith('http://') || file.startsWith('https://') || file.startsWith('/') || file.startsWith('simulations/')) {
      return file;
    }
    // 帶上目前頁面語言，支援 ?lang= 的模擬會以相同語言開啟
    return `simulations/${file}${file.includes('?') ? '&' : '?'}lang=${isEn ? 'en' : 'zh'}`;
  }

  function guessThumbnail(file) {
    if (file.includes('SHM')) return 'shm.avif';
    if (file.includes('右手定則')) return 'right_hand.avif';
    if (file.includes('布魯斯特角')) return 'brewster.avif';
    if (file.includes('擺')) return 'coupled_pendulum.avif';
    if (file.includes('斜拋')) return 'projectile.avif';
    return '';
  }

  function resolveThumbnail(item) {
    const thumb = item.thumbnail || guessThumbnail(item.file || '');
    if (!thumb) return '';
    if (thumb.startsWith('http://') || thumb.startsWith('https://') || thumb.startsWith('/') || thumb.startsWith('simulations/')) {
      return thumb;
    }
    return `simulations/thumbnails/${thumb}`;
  }

  function createSimCard(item) {
    const title = isEn ? (item.title_en || item.title_zh || item.title || '') : (item.title_zh || item.title_en || item.title || '');
    const author = isEn ? (item.author_en || item.author_zh || item.author || '') : (item.author_zh || item.author_en || item.author || '');
    const authorSubtitle = author ? (isEn ? `Author: ${author}` : `作者：${author}`) : '';
    const url = resolveSimUrl(item);
    const thumbUrl = resolveThumbnail(item);

    const btn = document.createElement('a');
    btn.className = 'course-button simulation-card';
    btn.href = 'javascript:void(0);';

    const previewDiv = document.createElement('div');
    previewDiv.className = 'simulation-preview';
    if (thumbUrl) {
      const img = document.createElement('img');
      img.src = thumbUrl;
      img.alt = title;
      img.loading = 'lazy';
      previewDiv.appendChild(img);
    }

    const titleDiv = document.createElement('div');
    titleDiv.className = 'simulation-title';
    const strong = document.createElement('strong');
    strong.textContent = title;
    titleDiv.appendChild(strong);

    btn.appendChild(previewDiv);
    btn.appendChild(titleDiv);

    function openModal() {
      if (url && window.SiteModal) {
        window.SiteModal.open({
          name: title,
          title: authorSubtitle,
          isIframe: true,
          iframeUrl: url
        });
      }
    }

    btn.addEventListener('click', e => {
      e.preventDefault();
      openModal();
    });

    btn.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal();
      }
    });

    return btn;
  }

  async function loadSimulations() {
    const grid = document.getElementById('simulations-grid') || document.querySelector('.photo-grid');
    if (!grid) return;

    try {
      const res = await fetch('simulations/simulations.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();

      if (Array.isArray(list) && list.length > 0) {
        grid.innerHTML = '';
        list.forEach(item => {
          grid.appendChild(createSimCard(item));
        });
      } else {
        grid.innerHTML = `<p style="color:#888;">${isEn ? 'No simulations available.' : '目前尚無模擬實驗。'}</p>`;
      }
    } catch (err) {
      console.warn('Could not load simulations/simulations.json:', err);
      const warningText = isEn
        ? 'Unable to load simulations list. Please check simulations/simulations.json.'
        : '無法載入模擬實驗清單，請檢查 simulations/simulations.json 設定。';
      grid.innerHTML = `<p style="text-align:center; padding: 2rem; color: #888; font-size: 15px;">⚠️ ${warningText}</p>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSimulations);
  } else {
    loadSimulations();
  }
})();
