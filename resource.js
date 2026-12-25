(() => {
  const isEn = document.documentElement.lang === 'en';
  const lang = isEn ? 'en' : 'zh';

  // 單元內某個主題的連結清單；還沒有內容的主題顯示「準備中」
  function renderTopicLinks(box, links) {
    box.innerHTML = '';
    if (!links || links.length === 0) {
      const p = document.createElement('p');
      p.textContent = isEn ? 'Content coming soon!' : '相關內容準備中，敬請期待！';
      box.appendChild(p);
      return;
    }

    const ul = document.createElement('ul');
    links.forEach(link => {
      const a = document.createElement('a');
      const isSimulation = link.url.startsWith('simulations/');
      a.href = isSimulation ? `${encodeURI(link.url)}?lang=${lang}` : link.url;
      a.target = '_blank';
      a.rel = 'noopener';
      const title = isEn ? (link.title_en || link.title_zh) : (link.title_zh || link.title_en);
      a.textContent = `${isSimulation ? '🧪' : '🔗'} ${title}`;

      const li = document.createElement('li');
      li.appendChild(a);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  function openUnitModal(name, options, topicLinks, selectedIndex) {
    if (!window.SiteModal) return;

    const selectList = document.createElement("select");
    selectList.className = "course-select";
    selectList.setAttribute('aria-label', isEn ? `Topic in ${name}` : `${name}的主題`);
    options.forEach((v, i) => {
      // defaultSelected writes the "selected" attribute, which outerHTML keeps
      selectList.add(new Option(v, i, i === selectedIndex));
    });

    window.SiteModal.open({
      name: name,
      infoHtml: `${selectList.outerHTML}<div class="unit-links" aria-live="polite"></div>`
    });

    const select = document.querySelector('#m-info .course-select');
    const box = document.querySelector('#m-info .unit-links');
    const update = () => renderTopicLinks(box, topicLinks[Number(select.value)]);
    select.addEventListener('change', update);
    update();
  }

  function createLinkCard(item) {
    const title = isEn ? (item.title_en || item.title_zh) : (item.title_zh || item.title_en);
    const a = document.createElement('a');
    a.className = 'course-button';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener';

    const strong = document.createElement('strong');
    strong.textContent = title;
    a.appendChild(strong);

    return a;
  }

  function createUnitCard(unit) {
    const name = isEn ? (unit.name_en || unit.name_zh) : (unit.name_zh || unit.name_en);
    const options = isEn ? (unit.options_en || unit.options_zh || []) : (unit.options_zh || unit.options_en || []);
    // resources.json 的 links 以主題的中文名稱對應
    const topicLinks = (unit.options_zh || []).map(topic => unit.links?.[topic] || []);
    const firstWithLinks = Math.max(0, topicLinks.findIndex(links => links.length > 0));

    const container = document.createElement('div');
    container.className = 'person-card dropdown-container';
    container.setAttribute('tabindex', '0');
    container.setAttribute('role', 'button');
    container.setAttribute('aria-haspopup', 'dialog');
    container.setAttribute('aria-label', name);

    const button = document.createElement('a');
    button.className = 'course-button';
    const strong = document.createElement('strong');
    strong.textContent = name;
    button.appendChild(strong);
    container.appendChild(button);

    const hoverDrop = document.createElement('div');
    hoverDrop.className = 'dropdown-content';

    options.forEach((opt, idx) => {
      const subItem = document.createElement('a');
      subItem.textContent = opt;
      subItem.href = 'javascript:void(0);';
      subItem.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        openUnitModal(name, options, topicLinks, idx);
      };
      hoverDrop.appendChild(subItem);
    });

    container.appendChild(hoverDrop);

    container.addEventListener('click', () => openUnitModal(name, options, topicLinks, firstWithLinks));
    container.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openUnitModal(name, options, topicLinks, firstWithLinks);
      }
    });

    return container;
  }

  async function loadResources() {
    const recommendedGrid = document.getElementById('recommended-sites-grid');
    const unitsGrid = document.getElementById('physics-units-grid');
    const otherGrid = document.getElementById('other-resources-grid');

    try {
      const res = await fetch('resources/resources.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Render Recommended Sites
      if (recommendedGrid && data.recommendedSites) {
        recommendedGrid.innerHTML = '';
        data.recommendedSites.forEach(item => {
          recommendedGrid.appendChild(createLinkCard(item));
        });
      }

      // Render Physics Units
      if (unitsGrid && data.physicsUnits) {
        unitsGrid.innerHTML = '';
        data.physicsUnits.forEach(unit => {
          unitsGrid.appendChild(createUnitCard(unit));
        });
      }

      // Render Other Resources
      if (otherGrid && data.otherResources) {
        otherGrid.innerHTML = '';
        data.otherResources.forEach(item => {
          otherGrid.appendChild(createLinkCard(item));
        });
      }

    } catch (err) {
      console.warn('Could not load resources/resources.json:', err);
      const warningContainer = recommendedGrid || document.querySelector('.photo-grid');
      if (warningContainer) {
        const warningText = isEn
          ? 'Unable to load resources. Please check resources/resources.json.'
          : '無法載入資源清單，請檢查 resources/resources.json 設定。';
        warningContainer.innerHTML = `<p style="text-align:center; padding: 2rem; color: #888; font-size: 15px;">⚠️ ${warningText}</p>`;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadResources);
  } else {
    loadResources();
  }
})();
