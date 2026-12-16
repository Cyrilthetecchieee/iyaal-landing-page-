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
      } else {
        startLenis();
        initCoreStory();
        initComposeSystem();
      }
    });
  }

  // =======================================================================
  // DATA-COMPOSE COMPOSITION SYSTEM (R4)
  // =======================================================================
  const phoneQuery = window.matchMedia('(max-width: 640px)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  let composeTimelines = [];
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
      defaults: { ease: 'power3.out' },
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
            ease: 'power3.out',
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
      defaults: { ease: 'power3.out' },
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

  function destroyComposeSystem() {
    composeTimelines.forEach((tl) => {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
    });
    composeTimelines = [];
    const allTargets = document.querySelectorAll('[data-compose], [data-brand-piece]');
    if (allTargets.length) {
      gsap.set(allTargets, { clearProps: 'transform,opacity,clipPath,strokeDashoffset,strokeDasharray' });
    }
  }

  function initComposeSystem() {
    if (reducedMotionQuery.matches) return;
    destroyComposeSystem();

    // 1. Nav logo 2D SVG assembly (0.9s) + hover replay
    animateNavLogo(false);
    bindNavBrandHover();

    // 2. Composed blocks (immediate nav/hero + scroll-triggered blocks)
    const composedSet = new Set();
    document.querySelectorAll('[data-compose-block]').forEach((block) => {
      const name = block.getAttribute('data-compose-block');
      const baseDelay = name === 'nav' ? 0.2 : name === 'hero' ? 0.16 : 0;
      composeBlock(block, { baseDelay });
      block.querySelectorAll('[data-compose]').forEach((el) => composedSet.add(el));
    });

    // 3. Standalone [data-compose] elements outside a block
    const isPhone = phoneQuery.matches;
    document.querySelectorAll('[data-compose]').forEach((el) => {
      if (composedSet.has(el)) return;
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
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

  // Core scroll story & workspace tab reaction (A3)
  let storyTriggers = [];
  let tabListenersBound = false;

  function resolveInitialTabKey() {
    const activeTab = document.querySelector('[data-ws-tab][aria-selected="true"]');
    return activeTab ? activeTab.getAttribute('data-ws-tab') || 'chat' : 'chat';
  }

  function bindWorkspaceTabs() {
    if (tabListenersBound) return;
    tabListenersBound = true;
    document.querySelectorAll('[data-ws-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const sceneApi = window.__iyaalScene;
        const key = tab.getAttribute('data-ws-tab');
        if (sceneApi && typeof sceneApi.setActiveTab === 'function' && key) {
          sceneApi.setActiveTab(key);
        }
        if (!reducedMotionQuery.matches && key) {
          const panel = document.getElementById('ws-panel-' + key);
          if (panel) composeBlock(panel, { immediate: true });
        }
      });
    });
  }

  function syncPhaseFromScroll(sceneApi) {
    if (!sceneApi || typeof sceneApi.setPhase !== 'function') return;
    const vh = window.innerHeight || 1;
    const workspaceSection = document.querySelector('section[aria-labelledby="workspace-heading"]');
    const featuresSection = document.getElementById('features');
    const pricingSection = document.getElementById('pricing');
    const helpSection = document.getElementById('help');
    const finalCtaSection = document.querySelector('section[aria-labelledby="final-cta-heading"]');

    if (finalCtaSection && finalCtaSection.getBoundingClientRect().top <= vh * 0.82) {
      sceneApi.setPhase('final');
    } else if (
      pricingSection &&
      helpSection &&
      pricingSection.getBoundingClientRect().top <= vh * 0.78 &&
      helpSection.getBoundingClientRect().bottom >= vh * 0.18
    ) {
      sceneApi.setPhase('hidden');
    } else if (featuresSection && featuresSection.getBoundingClientRect().top <= vh * 0.72) {
      sceneApi.setPhase('features');
    } else if (workspaceSection && workspaceSection.getBoundingClientRect().top <= vh * 0.72) {
      sceneApi.setPhase('workspace');
    } else {
      sceneApi.setPhase('hero');
    }
  }

  function destroyCoreStory() {
    storyTriggers.forEach((t) => t.kill());
    storyTriggers = [];
    if (window.__iyaalScene && typeof window.__iyaalScene.setScrollDriven === 'function') {
      window.__iyaalScene.setScrollDriven(false);
    }
  }

  function initCoreStory(attempt = 0) {
    if (reducedMotionQuery.matches || document.documentElement.classList.contains('no-webgl')) {
      return;
    }

    const sceneApi = window.__iyaalScene;
    if (!sceneApi) {
      if (attempt < 120) {
        requestAnimationFrame(() => initCoreStory(attempt + 1));
      }
      return;
    }

    destroyCoreStory();
    bindWorkspaceTabs();
    sceneApi.setActiveTab(resolveInitialTabKey());
    sceneApi.setScrollDriven(true);

    const workspaceSection = document.querySelector('section[aria-labelledby="workspace-heading"]');
    const featuresSection = document.getElementById('features');
    const pricingSection = document.getElementById('pricing');
    const helpSection = document.getElementById('help');
    const finalCtaSection = document.querySelector('section[aria-labelledby="final-cta-heading"]');

    if (workspaceSection) {
      storyTriggers.push(
        ScrollTrigger.create({
          trigger: workspaceSection,
          start: 'top 72%',
          end: 'bottom 28%',
          onEnter: () => sceneApi.setPhase('workspace'),
          onEnterBack: () => sceneApi.setPhase('workspace'),
          onLeaveBack: () => sceneApi.setPhase('hero'),
        })
      );
    }

    if (featuresSection && pricingSection) {
      storyTriggers.push(
        ScrollTrigger.create({
          trigger: featuresSection,
          start: 'top 72%',
          endTrigger: pricingSection,
          end: 'top 78%',
          onEnter: () => sceneApi.setPhase('features'),
          onEnterBack: () => sceneApi.setPhase('features'),
          onLeaveBack: () => sceneApi.setPhase('workspace'),
        })
      );
    }

    if (pricingSection && helpSection) {
      storyTriggers.push(
        ScrollTrigger.create({
          trigger: pricingSection,
          start: 'top 78%',
          endTrigger: helpSection,
          end: 'bottom 18%',
          onEnter: () => sceneApi.setPhase('hidden'),
          onEnterBack: () => sceneApi.setPhase('hidden'),
          onLeaveBack: () => sceneApi.setPhase('features'),
        })
      );
    }

    if (finalCtaSection) {
      storyTriggers.push(
        ScrollTrigger.create({
          trigger: finalCtaSection,
          start: 'top 82%',
          end: 'bottom top',
          onEnter: () => sceneApi.setPhase('final'),
          onEnterBack: () => sceneApi.setPhase('final'),
          onLeaveBack: () => sceneApi.setPhase('hidden'),
        })
      );
    }

    ScrollTrigger.refresh();
    syncPhaseFromScroll(sceneApi);
  }

  // Keep ScrollTrigger aligned after assets/fonts settle
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    if (window.location.hash) {
      scrollToTarget(window.location.hash, { immediate: reducedMotionQuery.matches });
    }
    if (!reducedMotionQuery.matches && window.__iyaalScene) {
      syncPhaseFromScroll(window.__iyaalScene);
    }
  });

  let resizeTimer = 0;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 140);
    },
    { passive: true }
  );

  // Start Lenis, Core scroll story, and data-compose system when motion is permitted
  if (!reducedMotionQuery.matches) {
    startLenis();
    initCoreStory();
    initComposeSystem();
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
