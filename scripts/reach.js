/* ════════════════════════════════════════
   REACH — "Where can you find me?" section
   Leaflet mini-maps · present/absent game
════════════════════════════════════════ */
(function initReach() {
  if (typeof L === 'undefined') return;

  /* ── Tile layers (Esri grey canvas, no API key needed) ── */
  const TILE_DARK  = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
  const TILE_LIGHT = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';

  /* ── Location data with per-card panel HTML ── */
  const locations = [
    {
      id      : 'rm-tirupati',
      cardId  : 'rc-tirupati',
      lat     : 13.74672,
      lng     : 79.59534,
      zoom    : 14,
      mapsUrl : 'https://maps.google.com/?q=13.74672,79.59534',
      presentHtml: `
        <p class="reach-status reach-status--present">&#x1F7E2;&nbsp; I&rsquo;m here right now!</p>
        <p class="reach-inst-name">IISER Tirupati</p>
        <p class="reach-inst-sub">BS&ndash;MS Programme &middot; 2020&ndash;2025</p>
        <p class="reach-inst-sub">Department of Biology &middot; Yerpedu, Tirupati</p>
        <p class="reach-inst-sub" style="margin-top:6px">Feel free to connect via any of the social links above&nbsp;&#x1F44B;</p>
        <a href="https://maps.google.com/?q=13.74672,79.59534" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
      absentHtml: `
        <p class="reach-status reach-status--absent">&#x1F534;&nbsp; Oops! You can&rsquo;t find me here at the moment.</p>
        <p class="reach-inst-name">IISER Tirupati</p>
        <p class="reach-inst-sub">BS&ndash;MS Programme &middot; 2020&ndash;2025</p>
        <p class="reach-inst-sub">Department of Biology &middot; Yerpedu, Tirupati</p>
        <a href="https://maps.google.com/?q=13.74672,79.59534" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
    },
    {
      id      : 'rm-kolkata',
      cardId  : 'rc-kolkata',
      lat     : 22.5778807,
      lng     : 88.4092447,
      zoom    : 15,
      mapsUrl : 'https://maps.google.com/?q=22.5778807,88.4092447',
      presentHtml: `
        <p class="reach-status reach-status--present">&#x1F7E2;&nbsp; I&rsquo;m here right now!</p>
        <p class="reach-inst-name">Bidhannagar, Kolkata</p>
        <p class="reach-inst-sub">Home &middot; West Bengal, India</p>
        <p class="reach-inst-sub">Back home for a couple of weeks before heading to the USA &#x2708;&#xFE0F;</p>
        <p class="reach-inst-sub" style="margin-top:6px">Feel free to connect via any of the social links above&nbsp;&#x1F44B;</p>
        <a href="https://maps.google.com/?q=22.5778807,88.4092447" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
      absentHtml: `
        <p class="reach-status reach-status--absent">&#x1F534;&nbsp; Oops! You can&rsquo;t find me here at the moment.</p>
        <p class="reach-inst-name">Bidhannagar, Kolkata</p>
        <p class="reach-inst-sub">Home &middot; West Bengal, India</p>
        <a href="https://maps.google.com/?q=22.5778807,88.4092447" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
    },
    {
      id      : 'rm-delhi',
      cardId  : 'rc-delhi',
      lat     : 28.64039913532222,
      lng     : 77.16226722593373,
      zoom    : 16,
      mapsUrl : 'https://maps.google.com/?q=28.64039913532222,77.16226722593373',
      presentHtml: `
        <p class="reach-status reach-status--present">&#x1F7E2;&nbsp; I&rsquo;m here right now!</p>
        <p class="reach-inst-name">ICAR&ndash;IARI, New Delhi</p>
        <p class="reach-inst-sub">Senior Research Fellow &middot; Jan&ndash;Dec 2026</p>
        <p class="reach-inst-sub">Plant Molecular Physiology Lab &middot; Lab 106, Pusa Campus</p>
        <p class="reach-inst-sub" style="margin-top:6px">Feel free to connect via any of the social links above&nbsp;&#x1F44B;</p>
        <a href="https://maps.google.com/?q=28.64039913532222,77.16226722593373" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
      absentHtml: `
        <p class="reach-status reach-status--absent">&#x1F534;&nbsp; Oops! You can&rsquo;t find me here at the moment.</p>
        <p class="reach-inst-name">ICAR&ndash;IARI, New Delhi</p>
        <p class="reach-inst-sub">Senior Research Fellow &middot; Jan&ndash;Dec 2026</p>
        <p class="reach-inst-sub">Plant Molecular Physiology Lab &middot; Pusa Campus</p>
        <a href="https://maps.google.com/?q=28.64039913532222,77.16226722593373" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
    },
    {
      id      : 'rm-fargo',
      cardId  : 'rc-fargo',
      lat     : 46.903626,
      lng     : -96.7970586,
      zoom    : 15,
      mapsUrl : 'https://maps.app.goo.gl/hVTCKhNpJFWXKztV7',
      presentHtml: `
        <p class="reach-status reach-status--present">&#x1F7E2;&nbsp; I&rsquo;m here right now!</p>
        <p class="reach-inst-name">North Dakota State University</p>
        <p class="reach-inst-sub">PhD Student &middot; Microbiology &middot; Geddes Lab</p>
        <p class="reach-inst-sub">Fargo, North Dakota, USA</p>
        <p class="reach-inst-sub" style="margin-top:6px">Feel free to connect via any of the social links above&nbsp;&#x1F44B;</p>
        <a href="https://maps.app.goo.gl/hVTCKhNpJFWXKztV7" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
      absentHtml: `
        <p class="reach-status reach-status--absent">&#x1F534;&nbsp; Not yet! See you here in Spring 2027.</p>
        <p class="reach-inst-name">North Dakota State University</p>
        <p class="reach-inst-sub">Incoming PhD Student &middot; Geddes Lab</p>
        <p class="reach-inst-sub">Fargo, North Dakota, USA</p>
        <a href="https://maps.app.goo.gl/hVTCKhNpJFWXKztV7" target="_blank" rel="noopener" class="reach-directions">&#x2197; Open in Google Maps</a>
      `,
    },
  ];

  /* ── Update which card is "present" ── */
  function applyPresence(presentCardId) {
    locations.forEach(loc => {
      const card = document.getElementById(loc.cardId);
      if (!card) return;
      const isPresent = loc.cardId === presentCardId;
      card.dataset.present = isPresent ? 'true' : 'false';

      // Update dot style
      const dot = card.querySelector('.reach-dot');
      if (dot) {
        isPresent
          ? dot.classList.add('reach-dot--present')
          : dot.classList.remove('reach-dot--present');
      }

      // Update panel content (only if panel is currently closed)
      const panel = card.querySelector('.reach-details-panel');
      if (panel && !card.classList.contains('is-open')) {
        panel.innerHTML = isPresent ? loc.presentHtml : loc.absentHtml;
      }
    });
  }

  /* ── Marker icon factory ── */
  function makeIcon(color) {
    return L.divIcon({
      className : '',
      html      : `<div style="
        width:12px;height:12px;border-radius:50%;
        background:${color};
        box-shadow:0 0 0 4px ${color}44,0 0 16px ${color}99;
        animation:reach-pulse 2s ease-in-out infinite;
      "></div>`,
      iconSize  : [12, 12],
      iconAnchor: [6, 6],
    });
  }

  /* ── Build maps ── */
  const tileLayers = [];

  function getTileUrl() {
    return document.documentElement.getAttribute('data-theme') === 'dark'
      ? TILE_DARK : TILE_LIGHT;
  }

  locations.forEach(({ id, lat, lng, zoom }) => {
    const el = document.getElementById(id);
    if (!el) return;

    const map = L.map(el, {
      center            : [lat, lng],
      zoom,
      zoomControl       : false,
      dragging          : false,
      scrollWheelZoom   : false,
      doubleClickZoom   : false,
      keyboard          : false,
      attributionControl: true,
    });
    map.attributionControl.setPrefix(false);
    map.attributionControl.setPosition('topright');

    const tl = L.tileLayer(getTileUrl(), {
      maxNativeZoom: 16,
      maxZoom      : 19,
      attribution  : 'Tiles &copy; Esri',
    }).addTo(map);

    L.marker([lat, lng], { icon: makeIcon('#5eead4') }).addTo(map);
    tileLayers.push(tl);
  });

  /* ── Swap tiles on theme toggle ── */
  document.getElementById('themeToggle')?.addEventListener('click', () => {
    setTimeout(() => {
      const url = getTileUrl();
      tileLayers.forEach(tl => tl.setUrl(url));
    }, 60);
  });

  /* ── Wire up card click interaction ── */
  function setupCards() {
    document.querySelectorAll('.reach-card').forEach(card => {
      const panel = card.querySelector('.reach-details-panel');
      const btn   = card.querySelector('.reach-reveal-btn');

      card.addEventListener('click', (e) => {
        if (e.target.closest('.reach-directions')) return;

        const isPresent   = card.dataset.present === 'true';
        const alreadyOpen = card.classList.contains('is-open');

        // Close card
        if (alreadyOpen) {
          card.classList.remove('is-open', 'is-present', 'is-absent');
          btn.setAttribute('aria-expanded', 'false');
          panel.setAttribute('aria-hidden', 'true');
          return;
        }

        // Refresh panel content
        const loc = locations.find(l => l.cardId === card.id);
        if (loc) panel.innerHTML = isPresent ? loc.presentHtml : loc.absentHtml;

        // Open card
        card.classList.add('is-open');
        card.classList.add(isPresent ? 'is-present' : 'is-absent');
        btn.setAttribute('aria-expanded', 'true');
        panel.setAttribute('aria-hidden', 'false');

        // Auto-dismiss absent cards after 3 s
        if (!isPresent) {
          setTimeout(() => {
            card.classList.remove('is-open', 'is-absent');
            btn.setAttribute('aria-expanded', 'false');
            panel.setAttribute('aria-hidden', 'true');
          }, 3000);
        }
      });
    });
  }

  /* ── City key → card ID map ── */
  const CITY_MAP = {
    delhi    : 'rc-delhi',
    kolkata  : 'rc-kolkata',
    tirupati : 'rc-tirupati',
    fargo    : 'rc-fargo',
    ndsu     : 'rc-fargo',
    usa      : 'rc-fargo',
  };

  /* ── Load location.json and apply presence ── */
  fetch('assets/location.json?v=' + Date.now())
    .then(r => r.json())
    .then(data => {
      const city       = (data.city || '').toLowerCase().trim();
      const presentId  = CITY_MAP[city] || 'rc-kolkata';
      applyPresence(presentId);
    })
    .catch(() => {
      // Fallback: use data-present from HTML as-is
      locations.forEach(loc => {
        const card = document.getElementById(loc.cardId);
        if (!card) return;
        const isPresent = card.dataset.present === 'true';
        const panel = card.querySelector('.reach-details-panel');
        if (panel) panel.innerHTML = isPresent ? loc.presentHtml : loc.absentHtml;
      });
    })
    .finally(() => setupCards());

})();
