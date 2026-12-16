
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
        var sectionIds = ['start', 'services', 'features', 'resources', 'pricing', 'help'];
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
         4.5 OPEN-SOURCE SERVICE CATALOG
         ======================================================================= */
      var hostingData = window.IYAAL_HOSTING_DATA;
      var servicesGrid = document.getElementById('servicesGrid');
      var servicesEmpty = document.getElementById('servicesEmpty');
      var serviceSearch = document.getElementById('serviceSearch');
      var serviceFilters = document.getElementById('serviceFilters');
      var activeServiceCategory = 'All';

      function renderServices() {
        if (!hostingData || !servicesGrid) return;
        var query = serviceSearch ? serviceSearch.value.trim().toLowerCase() : '';
        var visible = hostingData.services.filter(function (service) {
          var categoryMatch = activeServiceCategory === 'All' || service.category === activeServiceCategory;
          var queryMatch = !query ||
            service.name.toLowerCase().indexOf(query) !== -1 ||
            service.category.toLowerCase().indexOf(query) !== -1 ||
            service.description.toLowerCase().indexOf(query) !== -1;
          return categoryMatch && queryMatch;
        });

        servicesGrid.textContent = '';
        visible.forEach(function (service) {
          var card = document.createElement('article');
          card.className = 'service-card';
          card.setAttribute('data-compose', 'up');
          card.setAttribute('data-compose-order', '1');

          var top = document.createElement('div');
          top.className = 'service-card-top';
          var category = document.createElement('span');
          category.className = 'service-category';
          category.textContent = service.category;
          var status = document.createElement('span');
          status.className = 'service-status';
          status.innerHTML = '<span class="service-status-dot" aria-hidden="true"></span><span>' + service.status + '</span>';
          top.appendChild(category);
          top.appendChild(status);

          var title = document.createElement('h3');
          title.className = 'service-name';
          title.textContent = service.name;
          var desc = document.createElement('p');
          desc.className = 'service-desc';
          desc.textContent = service.description;
          var price = document.createElement('p');
          price.className = 'service-price';
          price.textContent = 'TODO: $' + service.priceMonthly + ' / month';
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'service-deploy';
          button.textContent = 'Deploy — Demo';
          button.setAttribute('data-service-id', service.id);

          card.appendChild(top);
          card.appendChild(title);
          card.appendChild(desc);
          card.appendChild(price);
          card.appendChild(button);
          servicesGrid.appendChild(card);
        });

        if (servicesEmpty) servicesEmpty.hidden = visible.length !== 0;
      }

      function syncSceneActiveNode(index) {
        if (window.__iyaalScene && typeof window.__iyaalScene.setActiveNode === 'function') {
          window.__iyaalScene.setActiveNode(index);
        }
      }

      if (hostingData && serviceFilters) {
        var categories = ['All'].concat(hostingData.services.map(function (service) {
          return service.category;
        }).filter(function (category, index, list) {
          return list.indexOf(category) === index;
        }));

        categories.forEach(function (category, catIdx) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'service-filter' + (category === 'All' ? ' active' : '');
          button.textContent = category;
          button.setAttribute('aria-pressed', category === 'All' ? 'true' : 'false');
          button.addEventListener('click', function () {
            activeServiceCategory = category;
            serviceFilters.querySelectorAll('.service-filter').forEach(function (filter) {
              var active = filter === button;
              filter.classList.toggle('active', active);
              filter.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            renderServices();
            syncSceneActiveNode(catIdx);
          });
          serviceFilters.appendChild(button);
        });
      }

      if (servicesGrid) {
        servicesGrid.addEventListener('click', function (event) {
          var button = event.target.closest('.service-deploy');
          if (!button) return;
          var serviceId = button.getAttribute('data-service-id');
          var deployService = document.getElementById('deployService');
          if (deployService && serviceId) {
            deployService.value = serviceId;
          }
          if (hostingData && serviceId) {
            var svcIdx = hostingData.services.findIndex(function (s) { return s.id === serviceId; });
            if (svcIdx >= 0) syncSceneActiveNode(svcIdx);
          }
          var workspace = document.querySelector('[aria-labelledby="workspace-heading"]');
          if (workspace) {
            workspace.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
          }
        });
      }

      if (serviceSearch) {
        serviceSearch.addEventListener('input', renderServices);
      }

      renderServices();

      /* =======================================================================
         4.6 HOSTING DEPLOY DEMO
         ======================================================================= */
      var deployForm = document.getElementById('deployForm');
      var deployService = document.getElementById('deployService');
      var deployRegion = document.getElementById('deployRegion');
      var deploySize = document.getElementById('deploySize');
      var deployRun = document.getElementById('deployRun');
      var deployStatus = document.getElementById('deployStatus');
      var deployLog = document.getElementById('deployLog');

      function populateDeploySelect(select, options, labelKey) {
        if (!select || !hostingData) return;
        select.textContent = '';
        options.forEach(function (option) {
          var item = document.createElement('option');
          item.value = option.id;
          item.textContent = option[labelKey] || option.name;
          select.appendChild(item);
        });
      }

      if (hostingData) {
        populateDeploySelect(deployService, hostingData.services, 'name');
        populateDeploySelect(deployRegion, hostingData.regions, 'name');
        populateDeploySelect(deploySize, hostingData.sizes, 'name');
      }

      if (deployService) {
        deployService.addEventListener('change', function () {
          syncSceneActiveNode(Math.max(0, deployService.selectedIndex));
        });
      }
      if (deployRegion) {
        deployRegion.addEventListener('change', function () {
          syncSceneActiveNode(Math.max(0, deployService ? deployService.selectedIndex : 0) + Math.max(0, deployRegion.selectedIndex) + 1);
        });
      }
      if (deploySize) {
        deploySize.addEventListener('change', function () {
          syncSceneActiveNode(Math.max(0, deployService ? deployService.selectedIndex : 0) + Math.max(0, deploySize.selectedIndex) + 2);
        });
      }

      if (deployForm) {
        deployForm.addEventListener('submit', function (event) {
          event.preventDefault();
          if (!hostingData) return;
          syncSceneActiveNode(Math.max(0, deployService ? deployService.selectedIndex : 0));

          var service = hostingData.services.find(function (item) {
            return item.id === deployService.value;
          });
          var region = hostingData.regions.find(function (item) {
            return item.id === deployRegion.value;
          });
          var size = hostingData.sizes.find(function (item) {
            return item.id === deploySize.value;
          });

          var lines = [
            'Demo: preparing ' + (service ? service.name : 'service'),
            'Region: ' + (region ? region.name : 'TODO'),
            'Size: ' + (size ? size.name : 'TODO'),
            'No real infrastructure will be created.'
          ];

          deployRun.disabled = true;
          deployStatus.textContent = 'Starting';
          deployLog.textContent = '';
          var index = 0;

          function playNextLine() {
            if (index < lines.length) {
              deployLog.textContent += (deployLog.textContent ? '\n' : '') + lines[index];
              index += 1;
              window.setTimeout(playNextLine, reducedMotion ? 0 : 520);
            } else {
              deployStatus.textContent = 'Running';
              deployRun.disabled = false;
            }
          }

          playNextLine();
        });
      }

      var costSize = document.getElementById('costSize');
      var costHours = document.getElementById('costHours');
      var costTotal = document.getElementById('costTotal');

      if (hostingData) {
        populateDeploySelect(costSize, hostingData.sizes, 'name');
      }

      function updateCostEstimate() {
        if (!hostingData || !costSize || !costHours || !costTotal) return;
        var size = hostingData.sizes.find(function (item) {
          return item.id === costSize.value;
        });
        var hours = Number(costHours.value);
        var monthly = size ? size.priceMonthly : 0;
        var estimate = monthly * (hours / 720);
        costTotal.textContent = 'TODO: $' + estimate.toFixed(2) + ' / ' + hours + ' hours';
      }

      if (costSize) costSize.addEventListener('change', updateCostEstimate);
      if (costHours) costHours.addEventListener('input', updateCostEstimate);
      updateCostEstimate();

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
        '<strong>Hosting Demo:</strong> Choose an open-source service and review its sample configuration.',
        '<strong>Region:</strong> Select a placeholder region for the front-end deployment example.',
        '<strong>Size:</strong> Compare placeholder resource sizes and a clearly labeled estimate.',
        '<strong>Deployment Log:</strong> Watch a short sample log finish at Running; no infrastructure is created.'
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
          title: 'Explore IYAAL Hosting',
          desc: 'Browse the service catalog and try a front-end hosting demo. No account or deployment is created.',
          cta: 'Explore Hosting Demo'
        },
        pro: {
          eyebrow: 'Team Demo',
          title: 'Explore the Team Hosting Demo',
          desc: 'Review a sample team configuration and multiple placeholder deployments.',
          cta: 'Explore Team Demo'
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
          eyebrow: 'Hosting Essentials',
          title: 'Open-source Hosting Features',
          desc: 'Explore containers, storage, backups, private network settings and deployment status samples.',
          cta: 'View Service Catalog'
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
  