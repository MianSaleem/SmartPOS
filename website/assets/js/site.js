/* SmartPOS.co — small, dependency-free enhancements. The page works without it. */
(function () {
  'use strict';

  var REPO = 'MianSaleem/SmartPOS';
  var RELEASES = 'https://github.com/' + REPO + '/releases/latest';
  var API = 'https://api.github.com/repos/' + REPO + '/releases/latest';
  var root = document.documentElement;

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
  }

  /* ---------- theme toggle ---------- */
  function systemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function currentTheme() {
    return root.getAttribute('data-theme') || (systemDark() ? 'dark' : 'light');
  }
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store('theme', next);
    });
  });

  /* ---------- header border on scroll ----------
     An 8px marker at the top of the page: once it leaves the viewport, the page has scrolled. The observer
     reports this during the browser's own rendering, so we never read scrollY (which forces a layout on
     load) and run nothing on every scroll event. */
  var header = document.querySelector('.site-header');
  if (header && 'IntersectionObserver' in window) {
    var marker = document.createElement('div');
    marker.setAttribute('aria-hidden', 'true');
    marker.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
    document.body.prepend(marker);
    new IntersectionObserver(function (entries) {
      header.classList.toggle('scrolled', !entries[entries.length - 1].isIntersecting);
    }).observe(marker);
  }

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- gallery tabs ---------- */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        select(tab);
      });
      tab.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
  });

  /* ---------- OS detection ---------- */
  function detectOS() {
    var ua = navigator.userAgent || '';
    var p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/iPhone|iPad|iPod|Android/i.test(ua)) return null; // desktop app only
    if (/Mac/i.test(p) || /Mac OS X/i.test(ua)) return 'mac';
    if (/Win/i.test(p) || /Windows/i.test(ua)) return 'windows';
    if (/Linux|X11|CrOS/i.test(p) || /Linux/i.test(ua)) return 'linux';
    return null;
  }
  var OS_NAME = { mac: 'macOS', windows: 'Windows', linux: 'Linux' };
  var os = detectOS();
  if (os) {
    document.querySelectorAll('[data-os-label]').forEach(function (el) {
      el.textContent = 'Download for ' + OS_NAME[os];
    });
    var card = document.querySelector('.dl[data-os="' + os + '"]');
    if (card) card.classList.add('is-current');
  }

  /* ---------- latest release from GitHub ---------- */
  // tauri-action asset names, e.g. SmartPOS_1.2.0_universal.dmg, SmartPOS_1.2.0_x64-setup.exe,
  // SmartPOS_1.2.0_x64_en-US.msi, SmartPOS_1.2.0_amd64.AppImage / .deb, SmartPOS-1.2.0-1.x86_64.rpm
  var KINDS = [
    { os: 'mac', test: /\.dmg$/i, label: 'Disk image (.dmg)', order: 1 },
    { os: 'windows', test: /-setup\.exe$/i, label: 'Installer (.exe)', order: 1 },
    { os: 'windows', test: /\.msi$/i, label: 'MSI package (.msi)', order: 2 },
    { os: 'linux', test: /\.AppImage$/i, label: 'AppImage', order: 1 },
    { os: 'linux', test: /\.deb$/i, label: 'Debian / Ubuntu (.deb)', order: 2 },
    { os: 'linux', test: /\.rpm$/i, label: 'Fedora / RHEL (.rpm)', order: 3 }
  ];
  var DL_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14"/></svg>';

  function mb(bytes) {
    return (bytes / 1048576).toFixed(bytes > 104857600 ? 0 : 1) + ' MB';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render(release) {
    var assets = (release.assets || []).filter(function (a) {
      return !/\.sig$|\.tar\.gz$|\.json$/i.test(a.name);
    });
    var byOS = { mac: [], windows: [], linux: [] };
    assets.forEach(function (a) {
      for (var i = 0; i < KINDS.length; i++) {
        if (KINDS[i].test.test(a.name)) {
          byOS[KINDS[i].os].push({ a: a, k: KINDS[i] });
          break;
        }
      }
    });
    Object.keys(byOS).forEach(function (key) {
      var list = document.querySelector('.dl[data-os="' + key + '"] .files');
      var items = byOS[key].sort(function (x, y) {
        return x.k.order - y.k.order;
      });
      if (!list || !items.length) return;
      list.innerHTML = items
        .map(function (it) {
          return (
            '<li><a href="' + esc(it.a.browser_download_url) + '" rel="nofollow">' +
            '<span class="k">' + esc(it.k.label) + '</span>' +
            '<span class="s">' + mb(it.a.size) + '</span>' + DL_ICON + '</a></li>'
          );
        })
        .join('');
    });

    var version = (release.tag_name || '').replace(/^v/, '');
    if (version) {
      var date = release.published_at ? new Date(release.published_at) : null;
      var when = date
        ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
        : '';
      document.querySelectorAll('[data-version]').forEach(function (el) {
        el.textContent = 'v' + version;
      });
      document.querySelectorAll('[data-release-line]').forEach(function (el) {
        el.innerHTML =
          'Latest release <b>v' + esc(version) + '</b>' + (when ? ' · ' + esc(when) : '') +
          ' · <a href="' + esc(release.html_url || RELEASES) + '">Release notes</a>';
      });
      document.querySelectorAll('[data-version-badge]').forEach(function (el) {
        el.hidden = false;
      });
    }
  }

  if (document.querySelector('.dl') && window.fetch) {
    var cached = null;
    try {
      cached = JSON.parse(sessionStorage.getItem('smartpos-release') || 'null');
    } catch (e) {}
    if (cached) render(cached);
    else
      fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(function (rel) {
          try {
            sessionStorage.setItem('smartpos-release', JSON.stringify({
              tag_name: rel.tag_name,
              published_at: rel.published_at,
              html_url: rel.html_url,
              assets: (rel.assets || []).map(function (a) {
                return { name: a.name, size: a.size, browser_download_url: a.browser_download_url };
              })
            }));
          } catch (e) {}
          render(rel);
        })
        .catch(function () {
          /* keep the static fallback links to the GitHub releases page */
        });
  }

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window) {
    root.classList.add('js');
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    document.querySelectorAll('.reveal').forEach(function (el) {
      io.observe(el);
    });
  }
})();
