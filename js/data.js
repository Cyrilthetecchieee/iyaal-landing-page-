(function () {
  'use strict';

  // TODO: Owner to replace all placeholder service names, prices, regions and sizes.
  window.IYAAL_HOSTING_DATA = {
    services: [
      { id: 'postgres', name: 'PostgreSQL', category: 'Database', description: 'Managed open-source PostgreSQL container demo.', status: 'Demo', priceMonthly: 12 },
      { id: 'redis', name: 'Redis', category: 'Cache', description: 'Managed open-source Redis container demo.', status: 'Demo', priceMonthly: 8 },
      { id: 'n8n', name: 'n8n', category: 'Automation', description: 'Open-source workflow automation container demo.', status: 'Demo', priceMonthly: 16 },
      { id: 'plausible', name: 'Plausible', category: 'Analytics', description: 'Open-source lightweight analytics container demo.', status: 'Demo', priceMonthly: 10 },
      { id: 'gitea', name: 'Gitea', category: 'Developer', description: 'Open-source Git service container demo.', status: 'Demo', priceMonthly: 14 },
      { id: 'vaultwarden', name: 'Vaultwarden', category: 'Security', description: 'Open-source password vault container demo.', status: 'Demo', priceMonthly: 10 }
    ],
    regions: [
      { id: 'region-a', name: 'TODO: Region A', priceMonthly: 0 },
      { id: 'region-b', name: 'TODO: Region B', priceMonthly: 0 }
    ],
    sizes: [
      { id: 'small', name: 'Small', cpu: 'TODO', ram: 'TODO', priceMonthly: 4 },
      { id: 'medium', name: 'Medium', cpu: 'TODO', ram: 'TODO', priceMonthly: 8 },
      { id: 'large', name: 'Large', cpu: 'TODO', ram: 'TODO', priceMonthly: 16 }
    ],
    // TODO: Owner to replace the sample plans below.
    plans: [
      { id: 'starter', name: 'Starter', priceMonthly: 0, period: '/ month', features: ['Sample hosting catalog', 'One demo deployment', 'Community configuration'] },
      { id: 'team', name: 'Team', priceMonthly: 29, period: '/ month', features: ['Multiple demo deployments', 'Project configuration', 'Shared service settings'] },
      { id: 'custom', name: 'Custom', priceMonthly: null, period: 'TODO: custom quote', features: ['Custom regions', 'Custom sizes', 'Deployment review'] }
    ]
  };
})();
