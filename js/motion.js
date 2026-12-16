import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

(function initMotion() {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const headerEl = document.getElementById('siteHeader');
  const modalEl = document.getElementById('actionModal');

  let lenis = null;
  let tickerCallback = null;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function getHeaderOffset(targetId) {
    if (!targetId || targetId === 'top') return 0;
    const headerHeight = headerEl ? Math.min(headerEl.offsetHeight || 64, 76) : 64;
    return -(headerHeight + 12);
  }

  function startLenis() {
    if (lenis || reducedMotionQuery.matches) return;

    lenis = new Lenis({
      duration: 1.05,
      easing: easeOutExpo,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.0,
      anchors: false,
    });

    lenis.on('scroll', ScrollTrigger.update);

    tickerCallback = (time) => {
      if (lenis) lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    if (modalEl && modalEl.classList.contains('open')) {
      lenis.stop();
    }

    ScrollTrigger.refresh();
  }

  function destroyLenis() {
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback);
      tickerCallback = null;
    }
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    ScrollTrigger.refresh();
  }

  function scrollToTarget(targetOrId, options = {}) {
    const isTop = targetOrId === '#top' || targetOrId === 'top' || targetOrId === '#' || targetOrId === 0;
    const id = typeof targetOrId === 'string' ? targetOrId.replace(/^#/, '') : '';
    const targetEl = isTop ? null : typeof targetOrId === 'string' ? document.getElementById(id) : targetOrId;

    if (!isTop && !targetEl) return false;

    const offset = options.offset !== undefined ? options.offset : getHeaderOffset(isTop ? 'top' : id);

    if (lenis && !reducedMotionQuery.matches) {
      lenis.scrollTo(isTop ? 0 : targetEl, {
        offset,
        duration: options.immediate ? 0 : (options.duration || 1.0),
        easing: easeOutCubic,
        immediate: Boolean(options.immediate),
      });
    } else {
      const top = isTop
        ? 0
        : Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY + offset);
      window.scrollTo({ top, behavior: 'auto' });
    }

    return true;
  }

  // Handle all internal anchor links through Lenis
  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    const handled = scrollToTarget(href);
    if (!handled) return;

    event.preventDefault();

    if (href === '#top') {
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname + window.location.search);
      }
    } else if (window.location.hash !== href) {
      history.pushState(null, '', href);
    }
  });

  // Handle browser back/forward hash changes
  window.addEventListener('hashchange', () => {
    if (window.location.hash) {
      scrollToTarget(window.location.hash);
    } else {
      scrollToTarget('#top');
    }
  });

  // Pause Lenis background scroll while modal is open
  if (modalEl && 'MutationObserver' in window) {
    const modalObserver = new MutationObserver(() => {
      if (modalEl.classList.contains('open')) {
        if (lenis) lenis.stop();
        if (!reducedMotionQuery.matches) {
          const modalCard = document.getElementById('modalCard');
          if (modalCard) composeBlock(modalCard, { immediate: true });
        }
      } else {
        if (lenis) lenis.start();
      }
    });
    modalObserver.observe(modalEl, { attributes: true, attributeFilter: ['class'] });
  }

  // Respect prefers-reduced-motion changes dynamically
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', (event) => {
      if (event.matches) {
        destroyComposeSystem();
        destroyCoreStory();
        destroyLenis();
        premiumMotion.destroy();
      } else {
        startLenis();
        initCoreStory();
        initComposeSystem();
        premiumMotion.init();
      }
    });
  }

  // =======================================================================
  // DATA-COMPOSE COMPOSITION SYSTEM (R4)
  // =======================================================================
  const phoneQuery = window.matchMedia('(max-width: 640px)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  let composeTimelines = [];
  let heroTimeline = null;
  let brandHoverBound = false;
  let brandAnimating = false;

  function parseDirVector(dirStr) {
    if (!dirStr) return { x: 0, y: 1 };
    const parts = dirStr.split(',').map(Number);
    return {
      x: Number.isFinite(parts[0]) ? parts[0] : 0,
      y: Number.isFinite(parts[1]) ? parts[1] : 0,
    };
  }

  function animateNavLogo(isReplay) {
    const brandPieces = document.querySelectorAll('#navBrand [data-brand-piece]');
    if (!brandPieces.length || reducedMotionQuery.matches) return;
    if (isReplay && brandAnimating) return;

    brandAnimating = true;
    const dist = isReplay ? 10 : 22;
    const durBase = isReplay ? 0.42 : 0.62;
    const tierGap = isReplay ? 0.1 : 0.18;

    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: () => {
        brandAnimating = false;
        gsap.set(brandPieces, { clearProps: 'transform,opacity' });
      },
    });

    brandPieces.forEach((piece) => {
      const dir = parseDirVector(piece.getAttribute('data-dir'));
      const tier = Number(piece.getAttribute('data-tier') || 0);
      const delay = tier * tierGap;
      const duration = durBase + tier * (isReplay ? 0.08 : 0.1);

      tl.fromTo(
        piece,
        {
          x: dir.x * dist,
          y: dir.y * dist,
          opacity: isReplay ? 0.35 : 0,
        },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration,
        },
        delay
      );
    });

    if (!isReplay) {
      composeTimelines.push(tl);
    }
  }

  function bindNavBrandHover() {
    if (brandHoverBound) return;
    const navBrand = document.getElementById('navBrand');
    if (!navBrand) return;
    brandHoverBound = true;

    navBrand.addEventListener('mouseenter', () => {
      if (reducedMotionQuery.matches || phoneQuery.matches || coarsePointerQuery.matches) return;
      animateNavLogo(true);
    });
  }

  function buildElementFromVars(el, isPhone) {
    const mode = el.getAttribute('data-compose') || 'up';
    const dist = isPhone ? 14 : 26;

    if (mode === 'draw') {
      if (typeof el.getTotalLength === 'function') {
        const len = el.getTotalLength();
        return {
          from: { strokeDasharray: len, strokeDashoffset: len, opacity: 1 },
          to: { strokeDashoffset: 0, opacity: 1, clearProps: 'strokeDashoffset,strokeDasharray,opacity' },
        };
      }
      const axis = el.getAttribute('data-compose-axis') === 'y' ? 'y' : 'x';
      const fromClip = axis === 'y' ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)';
      return {
        from: { clipPath: fromClip, opacity: 0 },
        to: { clipPath: 'inset(0 0% 0 0)', opacity: 1, clearProps: 'clipPath,opacity' },
      };
    }

    if (mode === 'count') {
      return {
        from: { y: isPhone ? 8 : 12, opacity: 0 },
        to: { y: 0, opacity: 1, clearProps: 'transform,opacity' },
        isCount: true,
      };
    }

    if (isPhone || mode === 'up') {
      if (el.parentElement && el.parentElement.classList.contains('line-clip')) {
        return {
          from: { yPercent: 108, opacity: 0 },
          to: { yPercent: 0, opacity: 1, clearProps: 'transform,opacity' },
        };
      }
      return {
        from: { y: dist, opacity: 0 },
        to: { y: 0, opacity: 1, clearProps: 'transform,opacity' },
      };
    }

    if (mode === 'left') {
      return {
        from: { x: -dist, opacity: 0 },
        to: { x: 0, opacity: 1, clearProps: 'transform,opacity' },
      };
    }

    if (mode === 'right') {
      return {
        from: { x: dist, opacity: 0 },
        to: { x: 0, opacity: 1, clearProps: 'transform,opacity' },
      };
    }

    if (mode === 'diag') {
      const dir = el.getAttribute('data-compose-dir') || 'sw';
      const d = 22;
      const map = {
        ne: { x: d, y: -d },
        se: { x: d, y: d },
        sw: { x: -d, y: d },
        nw: { x: -d, y: -d },
      };
      const vec = map[dir] || map.sw;
      return {
        from: { x: vec.x, y: vec.y, opacity: 0 },
        to: { x: 0, y: 0, opacity: 1, clearProps: 'transform,opacity' },
      };
    }

    return {
      from: { y: dist, opacity: 0 },
      to: { y: 0, opacity: 1, clearProps: 'transform,opacity' },
    };
  }

  function addComposeTween(tl, el, offsetSec, durationSec, isPhone) {
    const spec = buildElementFromVars(el, isPhone);

    if (spec.isCount) {
      const raw = el.textContent || '';
      const match = raw.match(/^(.*?)([-+]?\d+(?:\.\d+)?)(.*)$/);
      if (match) {
        const prefix = match[1];
        const target = parseFloat(match[2]);
        const decimals = (match[2].split('.')[1] || '').length;
        const suffix = match[3];
        const counter = { val: 0 };

        tl.fromTo(el, spec.from, { ...spec.to, duration: durationSec }, offsetSec);
        tl.to(
          counter,
          {
            val: target,
            duration: durationSec,
            ease: 'expo.out',
            onUpdate: () => {
              el.textContent = prefix + counter.val.toFixed(decimals) + suffix;
            },
            onComplete: () => {
              el.textContent = raw;
            },
          },
          offsetSec
        );
        return;
      }
    }

    tl.fromTo(el, spec.from, { ...spec.to, duration: durationSec }, offsetSec);
  }

  function composeBlock(block, options = {}) {
    if (!block || reducedMotionQuery.matches) return null;

    const items = Array.from(block.querySelectorAll('[data-compose]'));
    if (!items.length) return null;

    const isPhone = phoneQuery.matches;
    const isImmediate = options.immediate || block.getAttribute('data-compose-immediate') === 'true';
    const blockName = block.getAttribute('data-compose-block') || '';
    const duration = isPhone ? 0.68 : 0.78;
    const staggerStep = 0.075;
    const baseDelay = options.baseDelay !== undefined ? options.baseDelay : blockName === 'hero' ? 0.16 : 0;

    // Group items by data-compose-order and cap timeline span at 1.6s
    const sorted = items.slice().sort((a, b) => {
      return Number(a.getAttribute('data-compose-order') || 0) - Number(b.getAttribute('data-compose-order') || 0);
    });

    const uniqueOrders = [];
    sorted.forEach((el) => {
      const order = Number(el.getAttribute('data-compose-order') || 0);
      if (!uniqueOrders.includes(order)) uniqueOrders.push(order);
    });

    const maxOffset = Math.max(0, 1.6 - duration - baseDelay);
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      scrollTrigger: isImmediate
        ? undefined
        : {
            trigger: block,
            start: 'top 84%',
            once: true,
          },
    });

    sorted.forEach((el) => {
      const order = Number(el.getAttribute('data-compose-order') || 0);
      const tierIdx = uniqueOrders.indexOf(order);
      const rawOffset = baseDelay + tierIdx * staggerStep;
      const offset = Math.min(rawOffset, baseDelay + maxOffset);
      addComposeTween(tl, el, offset, duration, isPhone);
    });

    composeTimelines.push(tl);
    return tl;
  }

  function createHeroTimeline() {
    const heroEl = document.querySelector('.hero');
    if (!heroEl || reducedMotionQuery.matches) return null;

    const isPhone = phoneQuery.matches;
    const floorGlow = heroEl.querySelector('.floor-glow');
    const badge = heroEl.querySelector('.badge');
    const headlineLines = Array.from(heroEl.querySelectorAll('.headline .line-text'));
    const subline = heroEl.querySelector('.subline');
    const buttons = Array.from(heroEl.querySelectorAll('.cta-row .btn'));

    const markState = {
      upper: 0,
      lower: 0,
      chevron: 0,
      shadow: 0,
      settled: 0,
    };
    window.__iyaalHeroAssembly = markState;

    function pushMarkState() {
      const sceneApi = window.__iyaalScene;
      if (sceneApi && typeof sceneApi.setAssemblyState === 'function') {
        sceneApi.setAssemblyState(markState);
      }
    }

    const domTargets = [floorGlow, badge, ...headlineLines, subline, ...buttons].filter(Boolean);

    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onUpdate: pushMarkState,
      onComplete: () => {
        pushMarkState();
        if (domTargets.length) {
          gsap.set(domTargets, { clearProps: 'transform,opacity,clipPath' });
        }
      },
    });

    // 1. Mark assembles (0.00s -> 0.96s): upper blades, lower blades, chevrons, contact shadow
    tl.to(markState, { upper: 1, duration: 0.7 }, 0)
      .to(markState, { lower: 1, duration: 0.72 }, 0.12)
      .to(markState, { chevron: 1, duration: 0.72 }, 0.24)
      .to(markState, { shadow: 1, duration: 0.76 }, 0.2)
      .to(markState, { settled: 1, duration: 0.55, ease: 'power2.inOut' }, 0.62);

    if (floorGlow) {
      tl.fromTo(floorGlow, { opacity: 0.2 }, { opacity: 1, duration: 0.95 }, 0.04);
    }

    // 2. Headline lines rise from mask (preceded cleanly by the eyebrow badge)
    if (badge) {
      tl.fromTo(
        badge,
        { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
        { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.66 },
        0.66
      );
    }

    headlineLines.forEach((line, index) => {
      tl.fromTo(
        line,
        { yPercent: 108, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: isPhone ? 0.72 : 0.8 },
        0.74 + index * 0.12
      );
    });

    // 3. Subline enters after headline begins rising
    if (subline) {
      tl.fromTo(
        subline,
        { y: isPhone ? 12 : 18, opacity: 0 },
        { y: 0, opacity: 1, duration: isPhone ? 0.68 : 0.76 },
        1.08
      );
    }

    // 4. Buttons complete the ~2.0s hero cadence
    buttons.forEach((btn, index) => {
      tl.fromTo(
        btn,
        { y: isPhone ? 10 : 14, opacity: 0 },
        { y: 0, opacity: 1, duration: isPhone ? 0.62 : 0.68 },
        1.28 + index * 0.08
      );
    });

    pushMarkState();

    // If loaded mid-scroll, snap hero immediately to its settled state
    if (window.scrollY > (window.innerHeight || 800) * 0.45) {
      tl.progress(1);
    }

    heroTimeline = tl;
    return tl;
  }

  function destroyComposeSystem() {
    if (heroTimeline) {
      heroTimeline.kill();
      heroTimeline = null;
    }
    composeTimelines.forEach((tl) => {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
    });
    composeTimelines = [];
    const allTargets = document.querySelectorAll(
      '.hero .floor-glow, .hero .badge, .hero .line-text, .hero .subline, .hero .cta-row .btn, [data-compose], [data-brand-piece]'
    );
    if (allTargets.length) {
      gsap.set(allTargets, { clearProps: 'transform,opacity,clipPath,strokeDashoffset,strokeDasharray' });
    }
  }

  function initComposeSystem() {
    if (reducedMotionQuery.matches) return;
    destroyComposeSystem();

    // 1. Nav logo 2D SVG assembly + hover replay
    animateNavLogo(false);
    bindNavBrandHover();

    // 2. Unified ~2s Hero Timeline (replaces generic compose tweens on hero)
    createHeroTimeline();

    // 3. Composed blocks (immediate nav + scroll-triggered blocks; hero & workspace handled separately)
    const composedSet = new Set();
    document.querySelectorAll('[data-compose-block]').forEach((block) => {
      const name = block.getAttribute('data-compose-block');
      if (name === 'hero' || name === 'workspace') {
        block.querySelectorAll('[data-compose]').forEach((el) => composedSet.add(el));
        return;
      }
      const baseDelay = name === 'nav' ? 0.2 : 0;
      composeBlock(block, { baseDelay });
      block.querySelectorAll('[data-compose]').forEach((el) => composedSet.add(el));
    });

    // 4. Standalone [data-compose] elements outside a block
    const isPhone = phoneQuery.matches;
    document.querySelectorAll('[data-compose]').forEach((el) => {
      if (composedSet.has(el)) return;
      const tl = gsap.timeline({
        defaults: { ease: 'expo.out' },
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      });
      addComposeTween(tl, el, 0, isPhone ? 0.68 : 0.78, isPhone);
      composeTimelines.push(tl);
    });
  }

  // Scroll-linked story (Mark travel, Workspace opening & desktop pin, pipeline connector)
  const TAB_KEYS = ['chat', 'agents', 'research', 'mcp'];
  const desktopPinQuery = window.matchMedia('(min-width: 1100px)');
  let storyTweens = [];
  let storyTriggers = [];
  let tabListenersBound = false;
  let lastScrollTabIndex = 0;

  function resolveInitialTabKey() {
    const activeTab = document.querySelector('[data-ws-tab][aria-selected="true"]');
    return activeTab ? activeTab.getAttribute('data-ws-tab') || 'chat' : 'chat';
  }

  function activateWorkspaceTab(key, source) {
    if (!key) return;
    const currentActive = document.querySelector('[data-ws-tab][aria-selected="true"]');
    const currentKey = currentActive ? currentActive.getAttribute('data-ws-tab') : '';
    if (source === 'scroll' && currentKey === key) return;

    if (typeof window.__iyaalSetWorkspaceTab === 'function') {
      window.__iyaalSetWorkspaceTab(key);
    }

    const sceneApi = window.__iyaalScene;
    if (sceneApi && typeof sceneApi.setActiveTab === 'function') {
      sceneApi.setActiveTab(key);
    }

    if (!reducedMotionQuery.matches) {
      const panel = document.getElementById('ws-panel-' + key);
      if (panel) {
        gsap.killTweensOf(panel);
        gsap.fromTo(
          panel,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.34, ease: 'power2.inOut', clearProps: 'transform,opacity' }
        );
      }
    }
  }

  function bindWorkspaceTabs() {
    if (tabListenersBound) return;
    tabListenersBound = true;
    document.querySelectorAll('[data-ws-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.getAttribute('data-ws-tab');
        if (key) activateWorkspaceTab(key, 'click');
      });
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function evaluateMarkStory(seg, m) {
    let stageX = m.heroX;
    let stageY = m.heroY;
    let stageScale = m.heroScale;
    let bladeSpread = 0;
    let chevronSpread = 0;
    let dimFactor = 1;
    let tabGlowStrength = 0;
    let connectionStrength = 0;
    let scrollYaw = 0;
    let scrollPitch = 0;
    let phase = 'hero';

    if (seg.hideToFinal > 0.001) {
      const t = seg.hideToFinal;
      phase = t > 0.45 ? 'final' : 'hidden';
      stageX = lerp(m.asideX, m.finalX, t);
      stageY = lerp(m.hiddenY, m.finalY, t);
      stageScale = lerp(m.hiddenScale, m.finalScale, t);
      bladeSpread = lerp(0.08, 0, t);
      chevronSpread = lerp(0.1, 0, t);
      dimFactor = lerp(0, 1, t);
      connectionStrength = 0;
      scrollYaw = -Math.sin(t * Math.PI) * 0.14;
      scrollPitch = Math.sin(t * Math.PI) * 0.06;
    } else if (seg.featToHide > 0.001) {
      const t = seg.featToHide;
      phase = t > 0.5 ? 'hidden' : 'features';
      stageX = m.asideX;
      stageY = lerp(m.featuresY, m.hiddenY, t);
      stageScale = lerp(m.featuresScale, m.hiddenScale, t);
      bladeSpread = lerp(0.12, 0.08, t);
      chevronSpread = lerp(0.16, 0.1, t);
      dimFactor = lerp(0.36, 0, t);
      tabGlowStrength = lerp(0.15, 0, t);
      connectionStrength = lerp(1, 0, t);
    } else if (seg.wsToFeat > 0.001) {
      const t = seg.wsToFeat;
      phase = t > 0.45 ? 'features' : 'workspace';
      stageX = lerp(m.workspaceX, m.asideX, t);
      stageY = lerp(m.workspaceY, m.featuresY, t);
      stageScale = lerp(m.workspaceScale, m.featuresScale, t);
      bladeSpread = lerp(0.24, 0.12, t);
      chevronSpread = lerp(0.34, 0.16, t);
      dimFactor = lerp(0.95, 0.36, t);
      tabGlowStrength = lerp(1.0, 0.15, t);
      connectionStrength = 1;
      scrollYaw = Math.sin(t * Math.PI) * 0.16;
      scrollPitch = -Math.sin(t * Math.PI) * 0.05;
    } else if (seg.heroToWs > 0.001) {
      const t = seg.heroToWs;
      phase = t > 0.55 ? 'workspace' : 'hero';
      stageX = lerp(m.heroX, m.workspaceX, t);
      stageY = lerp(m.heroY, m.workspaceY, t);
      stageScale = lerp(m.heroScale, m.workspaceScale, t);
      bladeSpread = lerp(0, 0.24, t);
      chevronSpread = lerp(0, 0.34, t);
      dimFactor = t < 0.6 ? lerp(1.0, 0.42, t / 0.6) : lerp(0.42, 0.85, (t - 0.6) / 0.4);
      tabGlowStrength = lerp(0, 1.0, t);
      connectionStrength = Math.max(0, Math.min(1, (t - 0.15) / 0.65));
      scrollYaw = Math.sin(t * Math.PI) * 0.14;
      scrollPitch = Math.sin(t * Math.PI) * 0.07;
    }

    return {
      phase,
      stageX,
      stageY,
      stageScale,
      bladeSpread,
      chevronSpread,
      dimFactor,
      tabGlowStrength,
      connectionStrength,
      scrollYaw,
      scrollPitch,
    };
  }

  let applyMarkStory = null;

  function destroyCoreStory() {
    storyTweens.forEach((tw) => {
      if (tw.scrollTrigger) tw.scrollTrigger.kill();
      tw.kill();
    });
    storyTweens = [];
    storyTriggers.forEach((t) => t.kill());
    storyTriggers = [];
    applyMarkStory = null;

    const workspaceShell = document.querySelector('.workspace-shell');
    if (workspaceShell) {
      gsap.set(workspaceShell, { clearProps: 'transform,opacity' });
    }
    const pipelineGrid = document.querySelector('.pipeline-grid');
    if (pipelineGrid) {
      pipelineGrid.style.removeProperty('--pipeline-line');
    }
    if (window.__iyaalScene && typeof window.__iyaalScene.setScrollDriven === 'function') {
      window.__iyaalScene.setScrollDriven(false);
    }
  }

  function initCoreStory(attempt = 0) {
    if (reducedMotionQuery.matches) return;

    const hasWebGL = !document.documentElement.classList.contains('no-webgl');
    const sceneApi = window.__iyaalScene;
    if (hasWebGL && !sceneApi && attempt < 120) {
      requestAnimationFrame(() => initCoreStory(attempt + 1));
      return;
    }

    destroyCoreStory();
    bindWorkspaceTabs();

    const initialKey = resolveInitialTabKey();
    const initialIdx = TAB_KEYS.indexOf(initialKey);
    lastScrollTabIndex = initialIdx >= 0 ? initialIdx : 0;

    const ecosystemSection = document.getElementById('start');
    const servicesSection = document.getElementById('services');
    const workspaceSection = document.querySelector('section[aria-labelledby="workspace-heading"]');
    const workspaceShell = document.querySelector('.workspace-shell');
    const featuresSection = document.getElementById('features');
    const pipelineGrid = document.querySelector('.pipeline-grid');
    const pricingSection = document.getElementById('pricing');
    const finalCtaSection = document.querySelector('section[aria-labelledby="final-cta-heading"]');

    // 1. Scroll-linked Workspace opening (scrub 1)
    if (workspaceShell) {
      const wsOpenTween = gsap.fromTo(
        workspaceShell,
        { y: 40, scale: 0.96, opacity: 0.15 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: workspaceShell,
            start: 'top 94%',
            end: 'top 22%',
            scrub: 1,
            invalidateOnRefresh: true,
          },
        }
      );
      storyTweens.push(wsOpenTween);
    }

    // 2. Desktop-only: pin Workspace for ~1.5 screens and step through the 4 tabs
    const isDesktopPin =
      desktopPinQuery.matches &&
      (window.innerHeight || 0) >= 600 &&
      workspaceShell &&
      workspaceShell.offsetHeight + 124 <= (window.innerHeight || 0);
    if (workspaceShell && isDesktopPin) {
      const pinTrigger = ScrollTrigger.create({
        trigger: workspaceShell,
        start: 'top 104px',
        end: () => '+=' + Math.round((window.innerHeight || 900) * 1.5),
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.min(TAB_KEYS.length - 1, Math.floor(self.progress * TAB_KEYS.length));
          if (idx !== lastScrollTabIndex) {
            lastScrollTabIndex = idx;
            activateWorkspaceTab(TAB_KEYS[idx], 'scroll');
          }
        },
        onLeave: () => {
          lastScrollTabIndex = TAB_KEYS.length - 1;
        },
        onLeaveBack: () => {
          lastScrollTabIndex = 0;
        },
      });
      storyTriggers.push(pinTrigger);
    } else if (hasWebGL && sceneApi && typeof sceneApi.setActiveNode === 'function' && (servicesSection || featuresSection)) {
      const hostingScrollTrigger = ScrollTrigger.create({
        trigger: servicesSection || workspaceSection || featuresSection,
        endTrigger: featuresSection || workspaceSection || servicesSection,
        start: 'top 75%',
        end: 'bottom 40%',
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 4));
          if (idx !== lastScrollTabIndex) {
            lastScrollTabIndex = idx;
            sceneApi.setActiveNode(idx);
          }
        },
      });
      storyTriggers.push(hostingScrollTrigger);
    }

    // 3. Scroll-linked pipeline connector line (scrub 1)
    if (pipelineGrid) {
      const lineTween = gsap.fromTo(
        pipelineGrid,
        { '--pipeline-line': 0 },
        {
          '--pipeline-line': 1,
          ease: 'none',
          scrollTrigger: {
            trigger: pipelineGrid,
            start: 'top 84%',
            end: 'center 42%',
            scrub: 1,
            invalidateOnRefresh: true,
          },
        }
      );
      storyTweens.push(lineTween);
    }

    // 4. Scroll-linked Mark travel between sections (scrub 1)
    if (hasWebGL && sceneApi && typeof sceneApi.setStoryState === 'function') {
      sceneApi.setActiveTab(initialKey);
      sceneApi.setScrollDriven(true);

      const seg = {
        heroToWs: 0,
        wsToFeat: 0,
        featToHide: 0,
        hideToFinal: 0,
      };

      applyMarkStory = () => {
        const metrics = sceneApi.getStageMetrics ? sceneApi.getStageMetrics() : null;
        if (!metrics) return;
        sceneApi.setStoryState(evaluateMarkStory(seg, metrics));
      };

      function addMarkSegment(key, triggerEl, start, end, endTriggerEl) {
        if (!triggerEl) return;
        const stConfig = {
          trigger: triggerEl,
          start,
          end,
          scrub: 1,
          invalidateOnRefresh: true,
        };
        if (endTriggerEl) stConfig.endTrigger = endTriggerEl;

        const tw = gsap.to(seg, {
          [key]: 1,
          ease: 'none',
          scrollTrigger: stConfig,
          onUpdate: applyMarkStory,
        });
        storyTweens.push(tw);
      }

      addMarkSegment('heroToWs', ecosystemSection || workspaceSection, 'top 92%', 'top 36%', workspaceShell || workspaceSection);
      addMarkSegment('wsToFeat', featuresSection, 'top 92%', 'top 30%');
      addMarkSegment('featToHide', pricingSection, 'top 96%', 'top 72%');
      addMarkSegment('hideToFinal', finalCtaSection, 'top 90%', 'top 36%');

      ScrollTrigger.refresh();
      applyMarkStory();
    } else {
      ScrollTrigger.refresh();
    }
  }

  // Keep ScrollTrigger aligned after assets/fonts settle
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    if (window.location.hash) {
      scrollToTarget(window.location.hash, { immediate: reducedMotionQuery.matches });
    }
    if (!reducedMotionQuery.matches && typeof applyMarkStory === 'function') {
      applyMarkStory();
    }
  });

  let wasDesktopPin = desktopPinQuery.matches;
  let resizeTimer = 0;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const nowDesktopPin = desktopPinQuery.matches;
        if (nowDesktopPin !== wasDesktopPin) {
          wasDesktopPin = nowDesktopPin;
          if (!reducedMotionQuery.matches) initCoreStory();
        } else {
          ScrollTrigger.refresh();
          if (!reducedMotionQuery.matches && typeof applyMarkStory === 'function') {
            applyMarkStory();
          }
        }
      }, 140);
    },
    { passive: true }
  );

  // Shared premium-motion utility: one easing/duration system for the whole page.
  const premiumMotion = (() => {
    const EASE = 'expo.out';
    const STATE_EASE = 'power2.inOut';
    const REVEAL = 0.82;
    const HOVER = 0.32;
    const STAGGER = 0.08;
    const cleanups = [];
    const triggers = [];

    function onPointer(el, handler) {
      el.addEventListener('pointermove', handler, { passive: true });
      cleanups.push(() => el.removeEventListener('pointermove', handler));
    }

    function onLeave(el, handler) {
      el.addEventListener('pointerleave', handler, { passive: true });
      cleanups.push(() => el.removeEventListener('pointerleave', handler));
    }

    function revealHeadings() {
      gsap.utils.toArray('.section-title, .final-cta-title').forEach((heading) => {
        gsap.set(heading, { overflow: 'hidden' });
        const tween = gsap.fromTo(
          heading,
          { clipPath: 'inset(0 0 100% 0)', y: 18, opacity: 0 },
          {
            clipPath: 'inset(0 0 0% 0)',
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: EASE,
            scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function revealContentAndCards() {
      const containers = [
        '.ecosystem-pills',
        '.services-grid',
        '.bento-grid',
        '.pipeline-grid',
        '.resources-grid',
        '.pricing-grid',
        '.faq-list',
        '.footer-grid',
        '.final-cta-actions',
      ];

      containers.forEach((selector) => {
        gsap.utils.toArray(selector).forEach((container) => {
          const targets = Array.from(container.children).filter((el) => el.classList?.length);
          if (!targets.length) return;
          const tween = gsap.fromTo(
            targets,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: REVEAL,
              stagger: STAGGER,
              ease: EASE,
              scrollTrigger: { trigger: container, start: 'top 88%', once: true },
            }
          );
          if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
        });
      });

      gsap.utils.toArray(
        '.section-desc, .bento-desc, .resource-desc, .plan-tagline, .step-desc, .faq-answer, .footer-tagline'
      ).forEach((paragraph) => {
        const tween = gsap.fromTo(
          paragraph,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: REVEAL,
            ease: EASE,
            scrollTrigger: { trigger: paragraph, start: 'top 92%', once: true },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function revealMedia() {
      gsap.utils.toArray(
        '.hero-mark-fallback img, .footer-brand-mark, .bento-card img, .resource-card img, .service-card img'
      ).forEach((image) => {
        const tween = gsap.fromTo(
          image,
          { clipPath: 'inset(8% 8% 8% 8%)', scale: 1.04, opacity: 0 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
            opacity: 1,
            duration: 0.9,
            ease: EASE,
            scrollTrigger: { trigger: image, start: 'top 90%', once: true },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function revealDeployEstimatorAndLists() {
      gsap.utils.toArray(
        '.deploy-controls, .deploy-output, .cost-estimator, .pipeline-request, .plan-features, .route-node, .mcp-chip, .faq-trigger, .footer-bottom'
      ).forEach((element) => {
        const tween = gsap.fromTo(
          element,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: REVEAL,
            ease: EASE,
            scrollTrigger: { trigger: element, start: 'top 92%', once: true },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });

      gsap.utils.toArray(
        '.plan-features, .routing-visual, .mcp-chips, .footer-links'
      ).forEach((list) => {
        const items = Array.from(list.children);
        if (!items.length) return;
        const tween = gsap.fromTo(
          items,
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: REVEAL,
            stagger: STAGGER,
            ease: EASE,
            scrollTrigger: { trigger: list, start: 'top 92%', once: true },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function bindGentleParallax() {
      if (phoneQuery.matches || coarsePointerQuery.matches) return;
      gsap.utils.toArray('.footer-brand-mark, .hero-mark-fallback img').forEach((image) => {
        const tween = gsap.fromTo(
          image,
          { yPercent: -3 },
          {
            yPercent: 3,
            ease: 'none',
            scrollTrigger: {
              trigger: image,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          }
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function bindCostCounter() {
      const output = document.getElementById('costTotal');
      if (!output) return;
      let previous = '';
      let counting = false;
      const observer = new MutationObserver(() => {
        if (reducedMotionQuery.matches || counting) return;
        const text = output.textContent || '';
        if (text === previous) return;
        previous = text;
        const match = text.match(/\$([0-9]+(?:\.[0-9]+)?)/);
        if (!match) return;
        const target = parseFloat(match[1]);
        const counter = { value: 0 };
        counting = true;
        gsap.to(counter, {
          value: target,
          duration: 0.64,
          ease: EASE,
          onUpdate: () => {
            output.textContent = 'TODO: $' + counter.value.toFixed(2) + ' / ' +
              text.replace(/^.*\/\s*/, '');
          },
          onComplete: () => {
            counting = false;
            previous = output.textContent || '';
          },
        });
      });
      observer.observe(output, { childList: true, characterData: true, subtree: true });
      cleanups.push(() => observer.disconnect());
    }

    function bindNavbarHide() {
      const nav = document.getElementById('siteHeader');
      if (!nav) return;
      let lastY = window.scrollY;
      const onScroll = () => {
        const y = window.scrollY;
        if (y > lastY + 6 && y > 120) {
          gsap.to(nav, { y: -nav.offsetHeight - 16, duration: HOVER, ease: EASE });
        } else if (y < lastY - 6) {
          gsap.to(nav, { y: 0, duration: HOVER, ease: EASE });
        }
        lastY = y;
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener('scroll', onScroll));
    }

    function bindMagnetic() {
      if (phoneQuery.matches || coarsePointerQuery.matches) return;
      gsap.utils.toArray(
        '.btn, .plan-cta, .service-deploy, .btn-lg-primary, .btn-lg-glass, .modal-submit, .resource-link'
      ).forEach((button) => {
        const move = (event) => {
          const rect = button.getBoundingClientRect();
          const x = Math.max(-4, Math.min(4, ((event.clientX - rect.left) / rect.width - 0.5) * 8));
          const y = Math.max(-4, Math.min(4, ((event.clientY - rect.top) / rect.height - 0.5) * 8));
          gsap.to(button, { x, y, duration: HOVER, ease: EASE });
        };
        const reset = () => gsap.to(button, { x: 0, y: 0, duration: HOVER, ease: EASE });
        onPointer(button, move);
        onLeave(button, reset);
      });
    }

    function bindCardViewLabels() {
      if (phoneQuery.matches || coarsePointerQuery.matches) return;
      const bindCards = () => gsap.utils.toArray('.resource-card, .service-card').forEach((card) => {
        if (card.dataset.premiumBound === 'true') return;
        card.dataset.premiumBound = 'true';
        if (!card.querySelector('.motion-view-label')) {
          const label = document.createElement('span');
          label.className = 'motion-view-label';
          label.setAttribute('aria-hidden', 'true');
          label.textContent = 'View';
          card.appendChild(label);
        }
        const label = card.querySelector('.motion-view-label');
        const move = (event) => {
          const rect = card.getBoundingClientRect();
          gsap.set(label, {
            x: event.clientX - rect.left - 22,
            y: event.clientY - rect.top - 22,
          });
        };
        const enter = () => gsap.to(label, { opacity: 1, scale: 1, duration: 0.24, ease: EASE });
        const leave = () => gsap.to(label, { opacity: 0, scale: 0.86, duration: 0.24, ease: EASE });
        onPointer(card, move);
        card.addEventListener('pointerenter', enter);
        card.addEventListener('pointerleave', leave);
        cleanups.push(() => {
          card.removeEventListener('pointerenter', enter);
          card.removeEventListener('pointerleave', leave);
        });
      });
      bindCards();
      const servicesGrid = document.getElementById('servicesGrid');
      if (servicesGrid) {
        const observer = new MutationObserver(() => {
          gsap.fromTo(
            gsap.utils.toArray(servicesGrid.children),
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: REVEAL, stagger: STAGGER, ease: EASE }
          );
          bindCards();
        });
        observer.observe(servicesGrid, { childList: true });
        cleanups.push(() => observer.disconnect());
      }
    }

    function bindMarquee() {
      if (phoneQuery.matches || coarsePointerQuery.matches) return;
      const container = document.querySelector('.ecosystem-pills');
      if (!container || container.querySelector('.ecosystem-pills-track')) return;
      const originalItems = Array.from(container.children);
      if (!originalItems.length) return;
      const track = document.createElement('div');
      track.className = 'ecosystem-pills-track';
      originalItems.forEach((item) => track.appendChild(item));
      originalItems.forEach((item) => {
        const clone = item.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
      });
      container.appendChild(track);
    }

    function countVisibleNumbers() {
      gsap.utils.toArray('.plan-price').forEach((element) => {
        if (element.dataset.motionCounted === 'true') return;
        const raw = element.textContent || '';
        const match = raw.match(/^\s*\$([0-9]+(?:\.[0-9]+)?)/);
        if (!match) return;
        element.dataset.motionCounted = 'true';
        element.textContent = '$0';
        const counter = { value: 0 };
        const target = parseFloat(match[1]);
        const tween = gsap.to(counter, {
          value: target,
          duration: 0.8,
          ease: EASE,
          onUpdate: () => {
            element.textContent = '$' + Math.round(counter.value);
          },
          scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        });
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    }

    function bindModalMotion() {
      const modal = document.getElementById('actionModal');
      const card = document.getElementById('modalCard');
      if (!modal || !card) return;
      const observer = new MutationObserver(() => {
        if (modal.classList.contains('open')) {
          gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: STATE_EASE });
          gsap.fromTo(
            card,
            { y: 18, scale: 0.985, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.48, ease: EASE }
          );
        } else {
          gsap.to(card, { y: 12, scale: 0.985, opacity: 0, duration: 0.24, ease: STATE_EASE });
          gsap.to(modal, { opacity: 0, duration: 0.24, ease: STATE_EASE });
        }
      });
      observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
      cleanups.push(() => observer.disconnect());
    }

    function init() {
      if (reducedMotionQuery.matches) return;
      revealHeadings();
      revealContentAndCards();
      revealMedia();
      revealDeployEstimatorAndLists();
      bindGentleParallax();
      bindNavbarHide();
      bindMagnetic();
      bindCardViewLabels();
      bindMarquee();
      countVisibleNumbers();
      bindCostCounter();
      bindModalMotion();
    }

    function destroy() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups.length = 0;
      triggers.forEach((trigger) => trigger.kill());
      triggers.length = 0;
      gsap.killTweensOf(document.querySelectorAll('*'));
      const marqueeTrack = document.querySelector('.ecosystem-pills-track');
      if (marqueeTrack) {
        const container = marqueeTrack.parentElement;
        while (marqueeTrack.firstChild) {
          const item = marqueeTrack.firstChild;
          if (!item.hasAttribute('aria-hidden')) container.appendChild(item);
          else marqueeTrack.removeChild(item);
        }
        marqueeTrack.remove();
      }
      document.querySelectorAll('.motion-view-label').forEach((label) => label.remove());
      document.querySelectorAll('[data-premium-bound]').forEach((card) => delete card.dataset.premiumBound);
    }

    return { init, destroy, EASE, STATE_EASE, REVEAL, HOVER, STAGGER };
  })();

  window.__iyaalPremiumMotion = premiumMotion;

  // Start Lenis, Core scroll story, and data-compose system when motion is permitted
  if (!reducedMotionQuery.matches) {
    startLenis();
    initCoreStory();
    initComposeSystem();
    premiumMotion.init();
  }

  // Expose motion bridge for R3 scroll story & R5/R6 compositions
  window.__iyaalMotion = {
    gsap,
    ScrollTrigger,
    getLenis: () => lenis,
    scrollTo: scrollToTarget,
    isReducedMotion: () => reducedMotionQuery.matches,
    composeBlock,
    refreshCompose: initComposeSystem,
  };
})();
