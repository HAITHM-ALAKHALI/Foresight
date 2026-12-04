export const en = {
  meta: {
    title: 'FORESIGHT — Retail Dashboard',
    description:
      'FORESIGHT helps independent retailers get a clearer view of their products and business decisions.',
  },
  brand: {
    ariaLabel: 'FORESIGHT dashboard',
  },
  language: {
    label: 'Language',
    en: 'English',
    ar: 'العربية',
  },
  common: {
    units: 'units',
    from: 'from',
    percentagePoints: 'pp',
    demoData: 'DEMO DATA',
    monthlyOverview: 'MONTHLY OVERVIEW',
    dismiss: 'Dismiss message',
    comingSoon: 'COMING SOON',
    syntheticDemo: 'SYNTHETIC DEMO',
  },
  nav: {
    workspace: 'WORKSPACE',
    dashboard: 'Dashboard',
    businesses: 'Businesses',
    products: 'Products',
    sales: 'Sales',
    scenarios: 'Scenarios',
    settings: 'Settings',
    helpTitle: 'Here to help',
    helpSubtitle: 'Your shop, in focus.',
    version: 'FORESIGHT PREVIEW · 01',
    mainNavigation: 'Main navigation',
    openMenu: 'Open navigation',
    closeMenu: 'Close navigation',
  },
  topbar: {
    eyebrow: 'STORE OVERVIEW',
    title: 'Dashboard',
    overviewTitle: 'Overview',
    profileLabel: 'Profile: {name}',
  },
  dashboard: {
    greeting: 'Good morning, {name}',
    subtitle: 'Here’s the latest from your store.',
    overviewAria: 'Monthly store overview',
    revenueLabel: 'Monthly revenue',
    revenueNote: 'Based on current listed prices',
    salesLabel: 'Monthly sales',
    salesNote: 'Units sold across all products',
    profitLabel: 'Estimated profit',
    profitNote: 'Revenue less product costs',
    productsLabel: 'Total products',
    productsNote: 'Across your product range',
  },
  catalog: {
    eyebrow: 'YOUR CATALOG',
    title: 'Products',
    description: 'A clear baseline for the products that keep your store moving.',
    status: 'All products',
    disclaimer: 'Fictional demonstration data for the FORESIGHT preview.',
    columns: {
      product: 'PRODUCT',
      currentPrice: 'CURRENT PRICE',
      unitCost: 'UNIT COST',
      avgMonthlySales: 'AVG. MONTHLY SALES',
      action: 'Action',
    },
    fields: {
      product: 'Product',
      currentPrice: 'Current price',
      unitCost: 'Unit cost',
      avgMonthlySales: 'Avg. monthly sales',
    },
    simulate: 'Simulate',
    inspect: 'Inspect',
    simulateAria: 'Simulate price for {product}',
    inspectAria: 'Inspect {product}',
  },
  modal: {
    close: 'Close',
    intro:
      'A snapshot of this product’s current performance in your demonstration store.',
    currentPrice: 'Current price',
    unitCost: 'Unit cost',
    avgMonthlySales: 'Avg. monthly sales',
    productDetails: 'Product details',
    assumedElasticity: 'Assumed elasticity: E = {elasticity}',
    simulate: 'Simulate price change',
    done: 'Done',
  },
  simulator: {
    eyebrow: 'PRICE ELASTICITY WORKBENCH',
    title: 'Pricing Scenario Simulator',
    elasticityBadge: 'E = {elasticity}',
    description:
      'Select a product, enter a proposed selling price, and compare estimated demand, revenue, cost, and gross profit against your current baseline.',
    benchmarkCta: 'Load Coffee Benchmark ({from} → {to} {currency})',
    stepEyebrow: 'STEP 1 · SELECT & CONFIGURE',
    stepTitle: 'Scenario parameters',
    productLabel: 'Product to simulate',
    catalogGroup: 'Store Catalog (USD)',
    benchmarkGroup: 'Reference Benchmark (YER)',
    optionLabel: '{name} — {price} ({sales} units/mo)',
    baselineAria: 'Current baseline for {product}',
    currentPrice: 'Current price (P0)',
    unitCost: 'Unit cost',
    avgSales: 'Avg. monthly sales (Q0)',
    elasticity: 'Assumed elasticity (E)',
    proposedLabel: 'Proposed selling price (P1 in {currency})',
    liveHint: 'Updates live',
    run: 'Run simulation',
    presetsAria: 'Quick price adjustments',
    presets: {
      minus15: '−15%',
      minus10: '−10%',
      minus5: '−5%',
      current: 'Current (0%)',
      plus10: '+10%',
      plus15: '+15%',
      plus20: '+20%',
    },
    reset: 'Reset to current price ({price})',
    errors: {
      invalidProduct: 'Select a valid product to run the simulation.',
      empty: 'Enter a proposed selling price greater than zero.',
      notANumber: 'Proposed price must be a valid number.',
      nonPositive: 'Proposed selling price must be greater than zero.',
      calculation: 'Unable to calculate scenario for this price.',
    },
    notice:
      'Simulation updated for {product}: {current} → {proposed} ({quantity} est. monthly units).',
    kpi: {
      demand: 'Estimated demand (Q1)',
      revenue: 'Monthly revenue',
      profit: 'Gross profit',
      margin: 'Profit margin',
      demandAria: 'Key scenario differences',
      fromValue: 'from {value}',
      differenceUnits: '{difference} units ({percentage})',
    },
    directions: {
      increase: 'Increased',
      decrease: 'Decreased',
      unchanged: 'Unchanged',
    },
    table: {
      aria: 'Current scenario versus proposed scenario comparison',
      metric: 'METRIC',
      currentScenario: 'CURRENT SCENARIO',
      proposedScenario: 'PROPOSED SCENARIO',
      difference: 'DIFFERENCE',
      direction: 'DIRECTION',
      fields: {
        metric: 'Metric',
        current: 'Current scenario',
        proposed: 'Proposed scenario',
        difference: 'Difference',
        direction: 'Direction',
      },
      rows: {
        price: 'Selling price',
        demand: 'Estimated monthly demand',
        revenue: 'Monthly revenue',
        totalCost: 'Total product cost',
        profit: 'Gross profit',
        margin: 'Profit margin',
      },
    },
    empty: {
      title: 'Enter a valid positive selling price to compare scenarios',
      body:
        'Current baseline for {product}: {quantity} units, {revenue} revenue, and {profit} gross profit ({margin} margin).',
    },
  },
  chart: {
    aria: 'Current versus proposed scenario visual comparison',
    eyebrow: 'VISUAL COMPARISON',
    title: 'Current baseline vs. proposed scenario',
    current: 'Current',
    proposed: 'Proposed',
    unchanged: 'Unchanged (0.0%)',
    increased: 'Increased',
    decreased: 'Decreased',
    rows: {
      revenue: 'Monthly revenue',
      totalCost: 'Total cost',
      profit: 'Gross profit',
      demand: 'Estimated monthly demand (units)',
    },
  },
  assumptions: {
    eyebrow: 'MODEL ASSUMPTIONS & LIMITATIONS',
    title: 'How this constant-elasticity estimate is calculated',
    equationLabel: 'Demand equation',
    appliedTo: 'Applied to {product}',
    items: {
      elasticity: {
        strong: 'Illustrative price elasticity (E = {elasticity}):',
        text:
          'The elasticity coefficient is an illustrative planning assumption, not a verified empirical measurement of your local market.',
      },
      demand: {
        strong: 'Estimated demand is not guaranteed:',
        text:
          'Projected unit sales (Q1) represent a mathematical scenario estimate and should never be treated as guaranteed future demand.',
      },
      cost: {
        strong: 'Constant unit cost & full precision:',
        text:
          'Unit cost ({cost}) is held constant across both scenarios in this initial MVP. Full decimal precision is preserved during intermediate calculations and rounded only for display.',
      },
      market: {
        strong: 'Unmodeled market factors:',
        text:
          'Competitor price responses, seasonality, promotions, customer income changes, inventory constraints, and store operating overhead are not modeled here.',
      },
    },
  },
  gettingStarted: {
    eyebrow: 'HOW FORESIGHT WORKS',
    title: 'Know the price, cost and sales behind each product.',
    description:
      'Review each product’s baseline in the catalog, then test proposed selling prices in the simulator to see estimated demand, revenue, and gross profit shifts before changing tags in your shop.',
    openSimulator: 'Open price simulator',
    reviewCatalog: 'Review catalog',
    stepsAria: 'How FORESIGHT works',
    steps: {
      numbers: {
        title: 'Know your numbers',
        subtitle: 'Your product baseline',
      },
      change: {
        title: 'Explore a change',
        subtitle: 'Elasticity price simulation',
      },
    },
  },
  footer: {
    tools: 'FORESIGHT · RETAIL DECISION TOOLS',
    disclaimer: 'Numbers shown are for demonstration purposes only.',
  },
  settingsNotice: 'Store settings are not part of this preview yet.',
  workspace: {
    eyebrow: 'BUSINESS WORKSPACE',
    switcherLabel: 'Switch business',
    summaryAria: 'Business summary',
    currencyLabel: 'Base currency',
    locationLabel: 'Location',
    ownerLabel: 'Owner',
    statusLabel: 'Status',
    statusActive: 'Active',
    productsLabel: 'Products',
    salesRecordsLabel: 'Sales records',
    recordedUnitsLabel: 'Recorded units',
    recordedPeriodNote: 'Sales records cover {start} to {end}.',
    syntheticDemoNote:
      'This workspace uses synthetic demo fixtures. The records are not real customer data or verified sales history.',
  },
  pages: {
    overview: {
      description: 'A lightweight overview of this business workspace.',
      shortcutsTitle: 'Workspace areas',
      shortcutsNote: 'These areas are being prepared for later phases.',
    },
    businesses: {
      eyebrow: 'WORKSPACES',
      title: 'Businesses',
      description: 'The business workspaces available in this preview.',
      current: 'Current workspace',
      open: 'Open workspace',
      footer:
        'Creating and managing additional businesses is planned for a later phase.',
      emptyTitle: 'No businesses available',
      emptyBody: 'A business will appear here once one is created.',
    },
    products: {
      title: 'Products',
      description: 'Your catalog will live here.',
      emptyTitle: 'Product management is coming next',
      emptyBody:
        'This workspace is ready for the catalog tools planned in a later phase. The existing dashboard catalog is unchanged.',
    },
    sales: {
      title: 'Sales',
      description: 'Recorded sales and performance will live here.',
      emptyTitle: 'Sales tracking is coming later',
      emptyBody:
        'Sales records and import tools are planned for a later phase. No sales data is entered in this preview.',
    },
    scenarios: {
      title: 'Scenarios',
      description: 'Saved pricing scenarios will live here.',
      emptyTitle: 'Saved scenarios are coming later',
      emptyBody:
        'The pricing simulator on the dashboard still works exactly as before. Scenario saving and history are planned for a later phase.',
    },
    settings: {
      title: 'Settings',
      description: 'Business settings will live here.',
      emptyTitle: 'Business settings are coming later',
      emptyBody:
        'Editing business details, currencies, and preferences is planned for a later phase.',
    },
  },
  notFound: {
    eyebrow: 'NOT FOUND',
    title: 'Page not found',
    body: 'The page you are looking for does not exist or has moved.',
    backHome: 'Back to dashboard',
    backBusinesses: 'View businesses',
    businessEyebrow: 'BUSINESS NOT FOUND',
    businessTitle: 'Business not found',
    businessBody:
      'No business matches this workspace address. Check the link or choose an available business.',
  },
  store: {
    name: 'Northstar Supply',
    ownerFirstName: 'Alex',
    ownerFullName: 'Alex Morgan',
    ownerRole: 'Store owner',
    location: 'Portland, Oregon',
  },
  businessDisplay: {
    'northstar-supply': {
      location: 'Portland, Oregon',
      ownerName: 'Alex Morgan',
    },
    'cedar-clay-studio': {
      location: 'Porto, Portugal',
      ownerName: 'Mara Silva',
    },
    'harbor-light-goods': {
      location: 'Halifax, Nova Scotia',
      ownerName: 'Jonah Reed',
    },
  },
  products: {
    'tote-01': {
      name: 'Woven Market Tote',
      category: 'Bags & accessories',
    },
    'pour-over-02': {
      name: 'Ceramic Pour-over Set',
      category: 'Kitchen & dining',
    },
    'candle-03': {
      name: 'Coastal Soy Candle',
      category: 'Home fragrance',
    },
    'towel-04': {
      name: 'Linen Tea Towel',
      category: 'Kitchen & dining',
    },
    'mug-05': {
      name: 'Stoneware Mug',
      category: 'Kitchen & dining',
    },
    'soap-06': {
      name: 'Citrus Hand Soap',
      category: 'Bath & body',
    },
    'flowers-07': {
      name: 'Dried Flower Bundle',
      category: 'Gifts & home',
    },
    'gift-box-08': {
      name: 'Everyday Gift Box',
      category: 'Gifts & home',
    },
    'coffee-demo': {
      name: 'Coffee (Reference Benchmark)',
      category: 'Pantry & beverage benchmark',
    },
  },
}
