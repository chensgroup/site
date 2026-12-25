(() => {
  let slideIndex = 0;
  let slideTimeout;
  // 使用者的系統設定為「減少動態效果」時，一開始不自動播放
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICONS = {
    pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>'
  };

  function resolveImagePath(item) {
    const src = typeof item === 'string' ? item : item?.src;
    if (!src) return '';
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/') || src.startsWith('index/')) {
      return src;
    }
    return `index/${src}`;
  }

  async function loadImages() {
    try {
      const response = await fetch('index/images.json');
      if (!response.ok) {
        throw new Error(`Failed to load index/images.json: ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map(resolveImagePath).filter(Boolean);
      }
      return [];
    } catch (err) {
      console.warn('Could not load index/images.json.', err);
      return null;
    }
  }

  async function initSlideshow() {
    const container = document.getElementById('slideshow-container');
    if (!container) return;

    const images = await loadImages();
    const isEn = document.documentElement.lang === 'en';

    if (images === null || images.length === 0) {
      const warningText = isEn
        ? 'Unable to load slideshow images. Please check index/images.json.'
        : '無法載入輪播圖片，請檢查 index/images.json 設定。';
      container.innerHTML = `<p style="text-align: center; padding: 2rem; color: #888; font-size: 15px;">⚠️ ${warningText}</p>`;
      return;
    }

    container.innerHTML = '';

    images.forEach((src, idx) => {
      const slide = document.createElement('div');
      slide.className = `slide${idx === 0 ? ' active' : ''}`;
      
      const img = document.createElement('img');
      img.dataset.src = src;
      img.alt = isEn ? `Slideshow photo ${idx + 1}` : `輪播照片 ${idx + 1}`;
      
      slide.appendChild(img);
      container.appendChild(slide);
    });

    // Fetch the first photo alone, then the second one ready for the first change
    const firstImg = container.querySelector('.slide img');
    const loadSecond = () => loadSlide(1);
    firstImg.addEventListener('load', loadSecond, { once: true });
    firstImg.addEventListener('error', loadSecond, { once: true });
    loadSlide(0);

    if (images.length > 1) {
      const prevBtn = document.createElement('button');
      prevBtn.className = 'slideshow-prev';
      prevBtn.innerHTML = '&#10094;';
      prevBtn.setAttribute('aria-label', isEn ? 'Previous Slide' : '上一張');
      prevBtn.onclick = () => showSlide(slideIndex - 1);
      
      const nextBtn = document.createElement('button');
      nextBtn.className = 'slideshow-next';
      nextBtn.innerHTML = '&#10095;';
      nextBtn.setAttribute('aria-label', isEn ? 'Next Slide' : '下一張');
      nextBtn.onclick = () => showSlide(slideIndex + 1);

      const pauseBtn = document.createElement('button');
      pauseBtn.type = 'button';
      pauseBtn.className = 'slideshow-pause';
      const updatePauseBtn = () => {
        const label = paused ? (isEn ? 'Play slideshow' : '播放輪播') : (isEn ? 'Pause slideshow' : '暫停輪播');
        pauseBtn.innerHTML = paused ? ICONS.play : ICONS.pause;
        pauseBtn.setAttribute('aria-label', label);
        pauseBtn.title = label;
      };
      pauseBtn.onclick = () => {
        paused = !paused;
        updatePauseBtn();
        scheduleNext();
      };
      updatePauseBtn();

      container.appendChild(pauseBtn);
      container.appendChild(prevBtn);
      container.appendChild(nextBtn);

      const dotsContainer = document.createElement('div');
      dotsContainer.className = 'slideshow-dots';
      
      images.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `dot${idx === 0 ? ' active' : ''}`;
        dot.setAttribute('aria-label', isEn ? `Slide ${idx + 1}` : `第 ${idx + 1} 張`);
        dot.onclick = () => showSlide(idx);
        dotsContainer.appendChild(dot);
      });

      container.appendChild(dotsContainer);

      scheduleNext();
    }
  }

  function loadSlide(n) {
    const img = document.querySelectorAll('.slide img')[n];
    if (img && !img.hasAttribute('src')) img.src = img.dataset.src;
  }

  function scheduleNext() {
    clearTimeout(slideTimeout);
    if (paused) return;
    slideTimeout = setTimeout(() => showSlide(slideIndex + 1), 5000);
  }

  function showSlide(n) {
    const slides = document.querySelectorAll('.slide');
    const dots = document.querySelectorAll('.dot');
    if (slides.length === 0) return;

    slideIndex = (n + slides.length) % slides.length;
    loadSlide(slideIndex);
    loadSlide((slideIndex + 1) % slides.length);

    slides.forEach((slide, i) => slide.classList.toggle('active', i === slideIndex));
    dots.forEach((dot, i) => dot.classList.toggle('active', i === slideIndex));

    scheduleNext();
  }

  async function loadNews() {
    const newsList = document.getElementById('news-list');
    if (!newsList) return;

    try {
      const response = await fetch('index/news.json');
      if (!response.ok) throw new Error(`Failed to load index/news.json: ${response.status}`);
      const newsData = await response.json();
      const isEn = document.documentElement.lang === 'en';

      if (Array.isArray(newsData) && newsData.length > 0) {
        newsList.innerHTML = '';
        newsData.forEach(item => {
          const date = isEn ? (item.date_en || item.date_zh || '') : (item.date_zh || item.date_en || '');
          const text = isEn ? (item.text_en || item.text_zh || '') : (item.text_zh || item.text_en || '');
          const li = document.createElement('li');
          li.textContent = `${date}：${text}`;
          newsList.appendChild(li);
        });
      }
    } catch (err) {
      console.warn('Could not load index/news.json.', err);
    }
  }

  function initPage() {
    initSlideshow();
    loadNews();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
  } else {
    initPage();
  }
})();
