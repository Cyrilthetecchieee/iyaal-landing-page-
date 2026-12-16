
    (function () {
      'use strict';

      var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      /* =======================================================================
         3. STICKY NAV SCROLL STATE & ACTIVE SECTION HIGHLIGHTING
         ======================================================================= */
      var siteHeader = document.getElementById('siteHeader');
      var navLinks = document.querySelectorAll('[data-nav-link]');

      function updateHeaderScroll() {
        if (!siteHeader) return;
        siteHeader.classList.toggle('is-scrolled', window.scrollY > 36);
      }
      updateHeaderScroll();
      window.addEventListener('scroll', updateHeaderScroll, { passive: true });

      if ('IntersectionObserver' in window && navLinks.length) {
        var sectionIds = ['start', 'features', 'resources', 'pricing', 'help'];
        var sectionObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                var id = entry.target.getAttribute('id');
                navLinks.forEach(function (link) {
                  if (link.getAttribute('href') === '#' + id) {
                    link.setAttribute('aria-current', 'page');
                  } else {
                    link.removeAttribute('aria-current');
                  }
                });
              }
            });
          },
          { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
        );

        sectionIds.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) sectionObserver.observe(el);
        });
      }

      /* =======================================================================
         5. MOBILE BURGER DROPDOWN MENU
         ======================================================================= */
      var burgerBtn = document.getElementById('burgerBtn');
      var mobileMenu = document.getElementById('mobileMenu');

      function setMenuOpen(isOpen) {
        if (!burgerBtn || !mobileMenu) return;
        mobileMenu.classList.toggle('open', isOpen);
        burgerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }

      if (burgerBtn && mobileMenu) {
        burgerBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          setMenuOpen(!mobileMenu.classList.contains('open'));
        });

        mobileMenu.querySelectorAll('[data-mobile-link]').forEach(function (link) {
          link.addEventListener('click', function () {
            setMenuOpen(false);
          });
        });

        document.addEventListener('click', function (e) {
          if (mobileMenu.classList.contains('open') && !mobileMenu.contains(e.target) && e.target !== burgerBtn) {
            setMenuOpen(false);
          }
        });
      }

      /* =======================================================================
         5.5 QUIET DESKTOP CARD & BUTTON POINTER DETAILS
         ======================================================================= */
      if (!reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.querySelectorAll('.bento-card, .resource-card, .pricing-card').forEach(function (card) {
          card.addEventListener('pointermove', function (event) {
            var rect = card.getBoundingClientRect();
            var x = Math.max(0, Math.min(event.clientX - rect.left, rect.width));
            var y = Math.max(0, Math.min(event.clientY - rect.top, rect.height));
            card.style.setProperty('--edge-x', x + 'px');
            card.style.setProperty('--edge-y', y + 'px');
          });
          card.addEventListener('pointerleave', function () {
            card.style.removeProperty('--edge-x');
            card.style.removeProperty('--edge-y');
          });
        });

        document.querySelectorAll('.btn, .btn-lg-primary, .btn-lg-glass, .plan-cta, .modal-submit').forEach(function (button) {
          button.addEventListener('pointermove', function (event) {
            var rect = button.getBoundingClientRect();
            var x = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
            var y = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
            x = Math.max(-4, Math.min(4, x));
            y = Math.max(-4, Math.min(4, y));
            button.style.setProperty('--pointer-x', x + 'px');
            button.style.setProperty('--pointer-y', y + 'px');
          });
          button.addEventListener('pointerleave', function () {
            button.style.removeProperty('--pointer-x');
            button.style.removeProperty('--pointer-y');
          });
        });
      }


      /* =======================================================================
         6. INTERACTIVE WORKSPACE PREVIEW TABS
         ======================================================================= */
      var wsTabs = document.querySelectorAll('[data-ws-tab]');
      var wsPanels = document.querySelectorAll('.ws-panel');
      var wsMetricModel = document.getElementById('wsMetricModel');
      var wsMetricCost = document.getElementById('wsMetricCost');
      var wsMetricContext = document.getElementById('wsMetricContext');
      var wsMetricGuard = document.getElementById('wsMetricGuard');

      var wsTelemetry = {
        chat: {
          model: 'Frontier + Fast',
          cost: '-42% token spend',
          context: '99.4% Recall',
          guard: 'Verified'
        },
        agents: {
          model: '3 Parallel Lanes',
          cost: '14/14 checks green',
          context: 'Isolated Worktrees',
          guard: 'Gate Armed'
        },
        research: {
          model: 'Deep Synthesis',
          cost: '24 sources verified',
          context: '18 Citations Linked',
          guard: 'Traceable'
        },
        mcp: {
          model: 'Tool Orchestrator',
          cost: '2 MCP servers live',
          context: 'Read/Write Scoped',
          guard: 'Audit Logged'
        }
      };

      function applyWorkspaceTab(key) {
        wsTabs.forEach(function (t) {
          t.setAttribute('aria-selected', t.getAttribute('data-ws-tab') === key ? 'true' : 'false');
        });
        wsPanels.forEach(function (panel) {
          panel.classList.toggle('active', panel.id === 'ws-panel-' + key);
        });
        var stats = wsTelemetry[key];
        if (stats) {
          if (wsMetricModel) wsMetricModel.textContent = stats.model;
          if (wsMetricCost) wsMetricCost.textContent = stats.cost;
          if (wsMetricContext) wsMetricContext.textContent = stats.context;
          if (wsMetricGuard) wsMetricGuard.textContent = stats.guard;
        }
      }

      window.__iyaalSetWorkspaceTab = applyWorkspaceTab;

      wsTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var key = tab.getAttribute('data-ws-tab');
          if (key) applyWorkspaceTab(key);
        });
      });

      /* =======================================================================
         7. PRICING BILLING TOGGLE (ANNUAL / MONTHLY)
         ======================================================================= */
      var billingBtns = document.querySelectorAll('[data-billing]');
      var priceEls = document.querySelectorAll('[data-price-annual]');
      var periodEls = document.querySelectorAll('[data-period-annual]');

      billingBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cycle = btn.getAttribute('data-billing');
          billingBtns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          priceEls.forEach(function (el) {
            var nextPrice = el.getAttribute('data-price-' + cycle);
            if (el.textContent === nextPrice) return;
            if (!reducedMotion && typeof el.animate === 'function') {
              el.animate(
                [
                  { opacity: 0, transform: 'translateY(6px)' },
                  { opacity: 1, transform: 'translateY(0)' }
                ],
                { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
              );
            }
            el.textContent = nextPrice;
          });
          periodEls.forEach(function (el) {
            el.textContent = el.getAttribute('data-period-' + cycle);
          });
        });
      });

      /* =======================================================================
         8. FAQ ACCORDION
         ======================================================================= */
      document.querySelectorAll('.faq-item').forEach(function (item) {
        var trigger = item.querySelector('.faq-trigger');
        if (!trigger) return;
        trigger.addEventListener('click', function () {
          var isOpen = item.getAttribute('data-open') === 'true';
          item.setAttribute('data-open', isOpen ? 'false' : 'true');
          trigger.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        });
      });

      /* =======================================================================
         9. INTERACTIVE MODAL FOR NAV, LOGIN, PLANS & DEMO WALKTHROUGH
         ======================================================================= */
      var modal = document.getElementById('actionModal');
      var modalCard = document.getElementById('modalCard');
      var modalClose = document.getElementById('modalClose');
      var modalEyebrow = document.getElementById('modalEyebrow');
      var modalTitle = document.getElementById('modalTitle');
      var modalDesc = document.getElementById('modalDesc');
      var modalForm = document.getElementById('modalForm');
      var modalEmail = document.getElementById('modalEmail');
      var modalSubmit = document.getElementById('modalSubmit');
      var modalStatus = document.getElementById('modalStatus');
      var demoPreview = document.getElementById('demoPreview');
      var demoStepText = document.getElementById('demoStepText');
      var demoStepBtns = document.querySelectorAll('[data-demo-step]');
      var modalLastFocus = null;

      var demoSteps = [
        '<strong>Adaptive Router:</strong> Classifies incoming prompt intent and routes to the Reasoning tier in 42ms while keeping Project files grounded in context.',
        '<strong>Agent Orchestration:</strong> Spawns parallel coding and verification subagents in isolated worktrees with human-in-the-loop checkpoints.',
        '<strong>Scoped MCP Execution:</strong> Queries live Postgres metrics and updates Linear issues through zero-trust read/write MCP permissions.',
        '<strong>Verified Artifact:</strong> Streams a runnable diff, citation trail, and live preview directly into your shared team Project.'
      ];

      function setDemoStep(idx) {
        demoStepBtns.forEach(function (b, i) {
          b.classList.toggle('active', i === idx);
        });
        if (demoStepText && demoSteps[idx]) {
          demoStepText.innerHTML = demoSteps[idx];
        }
      }

      demoStepBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setDemoStep(Number(btn.getAttribute('data-demo-step')) || 0);
        });
      });

      var modalCopy = {
        start: {
          eyebrow: 'Get Started',
          title: 'Launch IYAAL AI Free',
          desc: 'Create your unified workspace with adaptive multi-model routing, persistent Projects, and MCP tool integrations.',
          cta: 'Start Free Workspace'
        },
        pro: {
          eyebrow: 'Pro Team Trial',
          title: 'Start Your 14-Day Team Trial',
          desc: 'Unlock unlimited Projects, autonomous agent swarms, deep research, and custom private MCP servers for your team.',
          cta: 'Activate Team Trial'
        },
        demo: {
          eyebrow: 'Interactive Walkthrough',
          title: 'Inside the IYAAL AI Workspace',
          desc: 'Step through how IYAAL AI routes, orchestrates, and ships verified work—or enter your email for a guided team walkthrough.',
          cta: 'Send Full Demo Link',
          showDemo: true
        },
        login: {
          eyebrow: 'Workspace Access',
          title: 'Log in to IYAAL AI',
          desc: 'Enter your workspace email to receive a one-time magic sign-in link.',
          cta: 'Send Sign-In Link'
        },
        features: {
          eyebrow: 'Adaptive Ecosystem',
          title: 'Unified AI Capabilities',
          desc: 'Chat, Agents, Deep Research, Projects, Knowledge, Code, and MCP servers unified in a single adaptive layer.',
          cta: 'Explore Early Access'
        },
        resources: {
          eyebrow: 'Documentation & Guides',
          title: 'Get the IYAAL AI Developer Pack',
          desc: 'Receive architecture guides, scoped MCP server templates, and prompt eval playbooks straight to your inbox.',
          cta: 'Send Developer Pack'
        },
        help: {
          eyebrow: 'Solutions Architecture',
          title: 'Talk with Solutions Engineering',
          desc: 'Share your work email to schedule an onboarding review, custom model routing setup, or VPC security walkthrough.',
          cta: 'Request Solutions Call'
        },
        pricing: {
          eyebrow: 'Simple Pricing',
          title: 'Transparent Team Plans',
          desc: 'Start free with core unified chat and adaptive routing. Upgrade only when your team scales agents and shared workspaces.',
          cta: 'View Plan Sheet'
        }
      };

      function openModal(mode) {
        if (!modal) return;
        modalLastFocus = document.activeElement;
        var cfg = modalCopy[mode] || modalCopy.start;
        modalEyebrow.textContent = cfg.eyebrow;
        modalTitle.textContent = cfg.title;
        modalDesc.textContent = cfg.desc;
        modalSubmit.textContent = cfg.cta;
        modalStatus.textContent = '';
        modalForm.reset();

        var isDemo = Boolean(cfg.showDemo);
        if (demoPreview) demoPreview.classList.toggle('active', isDemo);
        if (modalCard) modalCard.classList.toggle('modal-card--wide', isDemo);
        if (isDemo) setDemoStep(0);

        setMenuOpen(false);
        modal.classList.add('open');
        if (modalEmail) modalEmail.focus();
      }

      function closeModal() {
        if (!modal || !modal.classList.contains('open')) return;
        modal.classList.remove('open');
        if (modalLastFocus && typeof modalLastFocus.focus === 'function') {
          modalLastFocus.focus();
        }
        modalLastFocus = null;
      }

      document.querySelectorAll('[data-action="modal"]').forEach(function (trigger) {
        trigger.addEventListener('click', function (e) {
          e.preventDefault();
          openModal(trigger.getAttribute('data-mode'));
        });
      });

      if (modalClose) modalClose.addEventListener('click', closeModal);
      if (modal) {
        modal.addEventListener('click', function (e) {
          if (e.target === modal) closeModal();
        });
      }

      if (modalForm) {
        modalForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var email = modalEmail ? modalEmail.value.trim() : '';
          if (!email) return;
          modalStatus.textContent = 'Demo only — no invite was sent or email stored.';
        });
      }

      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          setMenuOpen(false);
          closeModal();
          return;
        }

        if (e.key === 'Tab' && modal && modal.classList.contains('open')) {
          var focusable = modal.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
          if (!focusable.length) return;
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    })();
  