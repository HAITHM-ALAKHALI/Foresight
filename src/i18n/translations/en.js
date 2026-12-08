export const en = {
  meta: {
    title: 'FORESIGHT — Business Decision Support Platform',
    description:
      'FORESIGHT is a business decision support platform for independent retailers. Pricing simulation is the first available decision tool: compare estimated outcomes and review the assumptions before acting.',
  },
  landing: {
    brand: 'FORESIGHT',
    brandAria: 'FORESIGHT home',
    skipToContent: 'Skip to main content',
    nav: {
      label: 'Landing page',
      features: 'Features',
      howItWorks: 'How it works',
      dashboard: 'Open dashboard',
    },
    hero: {
      eyebrow: 'BUSINESS DECISION SUPPORT FOR INDEPENDENT RETAIL',
      title: 'See the impact before you decide.',
      description:
        'FORESIGHT is a business decision support platform for independent retailers. Pricing simulation is the first available decision tool: test a proposed selling price, run the estimate explicitly, and review the assumptions before you make the change in your shop.',
      primaryCta: 'Open dashboard',
      secondaryCta: 'Explore features',
      note: 'No account required · Data stays in this browser',
      visualLabel: 'Illustrative preview of the pricing decision tool',
      scenario: {
        eyebrow: 'PRICING SCENARIO',
        status: 'EXPLICIT RUN',
        baseline: 'Current baseline',
        currentPrice: 'Current price',
        proposedPrice: 'Proposed price',
        formula: 'Q1 = Q0 × (P1 / P0)^E',
        elasticity: 'Assumed elasticity E = −1.2',
        metrics: {
          demand: 'Estimated demand',
          revenue: 'Estimated revenue',
          profit: 'Gross profit',
        },
        estimate: 'Conditional estimate',
        caption: 'Results appear only after you run the simulation.',
        illustrative: 'Illustrative preview — not a live result',
      },
    },
    proof: {
      label: 'Built for practical decisions',
      local: 'Client-side workspace',
      bilingual: 'English and Arabic',
      import: 'CSV and XLSX import',
      explicit: 'Explicit run only',
    },
    features: {
      eyebrow: 'FIRST AVAILABLE DECISION TOOL',
      title: 'Pricing simulation, available today.',
      description:
        'FORESIGHT is a business decision support platform. The capabilities below are implemented today for pricing decisions; additional decision tools are planned and are not yet available.',
      items: {
        pricing: {
          title: 'Pricing decision simulation',
          description:
            'Test a proposed selling price against the sales figures you provide and compare estimated demand, revenue, cost, and gross profit.',
        },
        baseline: {
          title: 'Sales data and product records',
          description:
            'Record products and sales, then review the sales figures that feed the pricing tool. Multi-period records are summed for the estimate, so treat the displayed baseline as an input assumption—not a verified monthly average.',
        },
        import: {
          title: 'CSV and XLSX import',
          description:
            'Bring product and sales records in from CSV or XLSX files with mapping, validation, and a preview before committing.',
        },
        workspaces: {
          title: 'Multiple business workspaces',
          description:
            'Create and switch between separate businesses while the built-in demo businesses remain available for exploration.',
        },
        transparency: {
          title: 'Transparent assumptions',
          description:
            'Review the elasticity assumption, pricing formula, modelled factors, and known limitations beside every result.',
        },
        local: {
          title: 'Local and client-side',
          description:
            'Workspace data is stored in this browser. The app has no backend, and simulations run locally after the page loads.',
        },
      },
    },
    how: {
      eyebrow: 'HOW IT WORKS',
      title: 'From records to a reviewed estimate.',
      description:
        'The pricing tool keeps the decision steps visible, so you can see what the estimate is based on before you act.',
      steps: {
        organize: {
          title: 'Organize business and product data',
          description:
            'Create a business workspace and add products with their current price and unit cost.',
        },
        import: {
          title: 'Import or provide sales records',
          description:
            'Enter sales manually or import CSV/XLSX records so each product has sales figures for the estimate.',
        },
        configure: {
          title: 'Configure a pricing scenario',
          description:
            'Choose a product and enter the proposed selling price. Adjust the assumed elasticity when your data supports it.',
        },
        run: {
          title: 'Run the simulation explicitly',
          description:
            'Results appear only when you press Run simulation. Editing inputs does not recalculate behind the scenes.',
        },
        review: {
          title: 'Review estimates and limitations',
          description:
            'Compare current and proposed outcomes, then read the assumptions and limitations before changing prices.',
        },
      },
      caveat: {
        title: 'Estimates, not guarantees',
        body: 'Simulation output is a conditional estimate driven by the assumption you provide, especially price elasticity. FORESIGHT does not model competitor responses, seasonality, promotions, income shifts, or inventory constraints.',
      },
    },
    finalCta: {
      eyebrow: 'READY TO EXPLORE',
      title: 'Open the FORESIGHT dashboard.',
      description:
        'Try the first available decision tool—pricing simulation—with the built-in demo businesses, or create a workspace for your own products and sales records.',
      primary: 'Open dashboard',
      secondary: 'Review features',
    },
    footer: {
      tagline: 'Business decision support for independent retailers. Pricing simulation is the first available tool.',
      navLabel: 'Footer navigation',
      features: 'Features',
      howItWorks: 'How it works',
      dashboard: 'Dashboard',
      note: 'FORESIGHT is a local, client-side preview. Simulation results are conditional estimates, not guaranteed outcomes.',
    },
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
    home: 'Home',
    dashboard: 'Dashboard',
    businesses: 'Businesses',
    products: 'Products',
    sales: 'Sales',
    imports: 'Imports',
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
    liveHint: 'Results update only when you run',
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
      invalidElasticity:
        'Price elasticity must be a finite negative number for ordinary demand. Update the product elasticity before simulating.',
      calculation: 'Unable to calculate scenario for this price.',
    },
    lossWarning:
      'Unit cost is higher than the proposed selling price. This scenario loses money on every unit sold.',
    notice:
      'Simulation updated for {product}: {current} → {proposed} ({quantity} est. monthly units).',
    stale:
      'Inputs changed since the last run. Showing results from the previous run.',
    kpi: {
      demand: 'Estimated demand (Q1)',
      revenue: 'Monthly revenue',
      profit: 'Gross profit',
      margin: 'Profit margin',
      demandAria: 'Key scenario differences',
      fromValue: 'from {value}',
      from: 'from',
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
      title: 'Run the simulation to compare scenarios',
      body:
        'Current baseline for {product}: {quantity} units, {revenue} revenue, and {profit} gross profit ({margin} margin).',
    },
  },
  simulationPanel: {
    eyebrow: 'BUSINESS PRODUCT PRICING',
    title: 'Simulate price for {product}',
    action: 'Simulate price',
    actionAria: 'Simulate price for {product}',
    close: 'Close simulation',
    catalogGroup: 'Products',
    noProducts: 'Add a product before simulating a price.',
    required: {
      product: 'Select a product to simulate.',
      price:
        'This product needs a selling price greater than zero before it can be simulated.',
    },
    baseline: {
      title: 'Sales baseline used',
      sourceLabel: 'Monthly demand source',
      sources: {
        computed: 'Computed from sales history',
        user: 'User-provided estimate',
        unavailable: 'Not available',
      },
      monthlyUnits: 'Monthly units (Q0)',
      confidenceLabel: 'Baseline confidence',
      confidenceLevels: {
        none: 'Not available',
        low: 'Low',
        adequate: 'Adequate',
      },
      coverage: 'Observed period',
      coverageValue: '{start} to {end} · {records} record(s) · {months} month(s)',
      warningTitle: 'Sales-history warnings',
      affectedRecords: 'Affected records: {count}',
      returnsNote:
        'Returned units are stored but are not subtracted from observed units in this version.',
      disclaimer:
        'This estimate is a mathematical scenario, not a verified market prediction.',
    },
    manual: {
      title: 'Monthly sales baseline required',
      body:
        'No reliable automatic monthly baseline is available for this product. Enter the average monthly units you want to use for this simulation.',
      label: 'Average monthly units (Q0)',
      hint:
        'User-provided estimate. It is used for this session only and is not saved to the product.',
      placeholder: 'e.g. 120',
      invalid: 'Enter a valid number greater than zero.',
    },
    elasticity: {
      supplied: 'Product elasticity applied: E = {elasticity}',
      invalid:
        'Product elasticity E = {elasticity} is not supported. Ordinary demand requires a negative elasticity; update the product before simulating.',
      assumed:
        'No product elasticity was provided. The default assumption E = {elasticity} is used.',
    },
    warnings: {
      unknown: 'A sales-history data-quality warning was reported.',
      no_sales_history: 'No sales records exist for this product.',
      duplicate_period:
        'Duplicate sales periods were found, so the automatic baseline is unavailable.',
      overlapping_periods:
        'Overlapping sales periods were found, so the automatic baseline is unavailable.',
      period_span_mismatch:
        'A sales record does not match its declared granularity.',
      mixed_granularity:
        'Records with different granularities were combined by their observed duration.',
      insufficient_history:
        'The recorded history is too short for an automatic monthly baseline.',
      limited_history:
        'The recorded history is limited; treat the estimate with caution.',
      sparse_history:
        'Sales records cover only part of the observed period.',
      zero_observed_demand:
        'Sales records show zero units; provide a monthly baseline to simulate demand.',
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
          'The elasticity coefficient is an illustrative planning assumption, not a verified empirical measurement of your local market. A larger magnitude makes the estimate more sensitive and can produce extreme or very small quantities.',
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
  management: {
    common: {
      addBusiness: 'Add business',
      addProduct: 'Add product',
      addSalesRecord: 'Add sales record',
      edit: 'Edit',
      delete: 'Delete',
      cancel: 'Cancel',
      details: 'Details',
      dismiss: 'Dismiss',
      userRecord: 'USER DATA',
      readOnlyDemo: 'Read-only demo record',
      savedLocally: 'Changes are saved in this browser.',
      storageUnavailable:
        'Local storage is unavailable. Changes last only for this session.',
      successCreated: 'Created successfully.',
      successUpdated: 'Changes saved.',
      successDeleted: 'Deleted successfully.',
      confirmDeleteTitle: 'Delete {name}?',
      confirmDeleteBody: 'This action cannot be undone.',
      confirmDeleteAction: 'Delete permanently',
      confirmResetTitle: 'Reset locally saved data?',
      confirmResetBody:
        'All user-created businesses, products, and sales records stored in this browser will be removed. Demo data is not affected.',
      confirmResetAction: 'Reset local data',
      summaryProducts: 'products',
      summarySalesRecords: 'sales records',
    },
    fields: {
      id: 'Identifier',
      business: 'Business',
      nameEn: 'Name (English)',
      nameAr: 'Name (Arabic)',
      baseCurrency: 'Base currency',
      location: 'Location',
      ownerName: 'Owner name',
      sku: 'SKU',
      categoryEn: 'Category (English)',
      categoryAr: 'Category (Arabic)',
      price: 'Current price ({currency})',
      unitCost: 'Unit cost ({currency})',
      suggestedPrice: 'Suggested price ({currency})',
      priceElasticity: 'Price elasticity',
      product: 'Product',
      productId: 'Product ID',
      productSku: 'Product SKU',
      periodStart: 'Period start',
      periodEnd: 'Period end',
      granularity: 'Granularity',
      unitsSold: 'Units sold',
      returnsUnits: 'Returned units',
      currency: 'Currency',
    },
    hints: {
      nameEn: 'Required. Used to build the workspace address.',
      nameAr: 'Optional Arabic display name.',
      currencyLocked:
        'The currency cannot change while this business has products or sales records.',
      optional: 'Optional.',
      elasticity: 'Must be a negative number. Leave blank to use the default assumption.',
      sku: 'A short identifier such as MAP-100.',
      units: 'Enter a non-negative number.',
      selectProduct: 'Select a product',
    },
    granularity: {
      day: 'Day',
      week: 'Week',
      month: 'Month',
    },
    errors: {
      required: 'This field is required.',
      invalid_type: 'Enter a valid value.',
      invalid_format: 'Use the expected format.',
      invalid_enum: 'Choose one of the available options.',
      invalid_value: 'Enter a valid value.',
      out_of_range: 'The value is outside the allowed range.',
      invalid_elasticity:
        'Price elasticity must be a finite negative number. Leave it blank to use the default assumption.',
      invalid_date: 'Enter a valid date.',
      duplicate: 'This identifier is already in use.',
      missing_reference: 'Select a record that belongs to this business.',
      business_mismatch: 'The selected record belongs to another business.',
      currency_mismatch: 'The currency must match the business base currency.',
      currency_change_blocked:
        'The currency cannot change while this business has related records.',
      business_has_records:
        'This business still has products or sales records. Delete those first.',
      product_has_sales:
        'This product still has sales records. Delete those first.',
      seed_record_immutable: 'Demo records are read-only.',
      seed_business_locked:
        'Demo businesses are read-only. Create a new business to manage your own records.',
      not_found: 'The record no longer exists.',
      invalid_identifier: 'A record identifier cannot be changed.',
      invalid_ownership: 'This record cannot be saved as user data.',
      storage_locked:
        'Saved data could not be loaded. Reset local data before making changes.',
      storage_write_failed: 'Changes could not be saved to local storage.',
      unexpected: 'Something went wrong. Please try again.',
    },
    dataStatus: {
      corruptTitle: 'Saved data could not be loaded',
      corruptBody:
        'The workspace data stored in this browser is invalid or corrupted. Editing is disabled so the saved data is not overwritten.',
      incompatibleTitle: 'Saved data uses a newer version',
      incompatibleBody:
        'This browser contains workspace data from a newer version of FORESIGHT. Editing is disabled to protect it.',
      resetHint:
        'You can reset the locally saved data and start again. Demo data is not affected.',
      reset: 'Reset local data',
      keep: 'Keep saved data',
      saveFailedTitle: 'Changes are not being saved',
    },
    businessForm: {
      createTitle: 'Add a business',
      editTitle: 'Edit business',
      submitCreate: 'Create business',
      submitEdit: 'Save business',
    },
    productForm: {
      createTitle: 'Add a product',
      editTitle: 'Edit product',
      submitCreate: 'Add product',
      submitEdit: 'Save product',
    },
    salesForm: {
      createTitle: 'Add a sales record',
      editTitle: 'Edit sales record',
      submitCreate: 'Add record',
      submitEdit: 'Save record',
      noProducts: 'Add a product before recording sales.',
    },
    pageNotes: {
      seedBusiness:
        'This is a read-only synthetic demo business. Its records are preserved so the demo and pricing values stay unchanged.',
      userBusiness:
        'This business and its records are stored locally in this browser.',
    },
  },
  imports: {
    entity: {
      product: 'Products',
      sales: 'Sales',
    },
    common: {
      cancel: 'Cancel import',
    },
    notes: {
      seedBusiness:
        'This is a read-only synthetic demo business. Imports are disabled so the demo and pricing values stay unchanged.',
      storageLocked:
        'Saved workspace data could not be loaded. Reset local data before importing.',
    },
    file: {
      title: 'Import data',
      description:
        'Choose what to import, then select a CSV or Excel file from this device.',
      entityLabel: 'Record type',
      fileLabel: 'Source file',
      supported: 'CSV (.csv) or Excel (.xlsx). Legacy .xls files are not supported.',
      sizeLimit:
        'Maximum file size: {size}. The file is read in this browser and is never uploaded.',
      parsing: 'Reading and parsing the file…',
      empty:
        'Select a file to begin. You will see column mapping, a row preview, and validation results before anything is saved.',
    },
    sheet: {
      title: 'Worksheet',
      description:
        'Choose the worksheet that contains the rows you want to import.',
      label: 'Worksheet',
    },
    mapping: {
      title: 'Column mapping',
      description:
        'Exact header matches are suggested. Review every mapping and choose a source column for each field.',
      detectedHeaders: 'Detected {count} columns. Header row: {row}.',
      ambiguous:
        'These headers could refer to more than one field and were left unmapped: {headers}',
      missingRequired: 'Map the required fields before importing: {fields}',
      destination: 'Destination field',
      source: 'Source column',
      sample: 'Sample value',
      required: 'Required',
      notMapped: 'Not imported',
      sourceFor: 'Source column for {field}',
      unmappedTitle: 'Unmapped source columns ({count})',
      unmappedNote:
        'These columns will not be imported. Map them above or confirm they are not needed.',
      allMapped: 'All source columns are mapped.',
    },
    preview: {
      title: 'Preview and validation',
      description:
        'Every row is checked against the same business, product, currency, and date rules used by the rest of the workspace.',
      total: 'Total rows',
      valid: 'Valid',
      invalid: 'Invalid',
      duplicate: 'Duplicates',
      row: 'Row',
      status: 'Status',
      record: 'Record',
      issues: 'Issues',
      ready: 'Ready',
      noRows:
        'No data rows were found. Check that the header row and worksheet are correct.',
    },
    status: {
      valid: 'Valid',
      invalid: 'Invalid',
      duplicate: 'Duplicate',
      update: 'Will update',
    },
    warnings: {
      unrecognized_headers:
        'No recognized headers were found. The first row is treated as the header; map the columns manually.',
      duplicate_headers: 'Duplicate header "{header}" in columns {columns}.',
      skipped_rows: '{count} row(s) above the header were ignored.',
      ragged_rows: '{count} row(s) contain more cells than the header row.',
      empty_rows_skipped: '{count} empty row(s) were skipped.',
      no_data_rows: 'The file has a header row but no data rows.',
      malformed_rows:
        '{count} CSV parse warning(s) were found. Review the preview carefully.',
      missing_required_mapping: 'Some required fields are not mapped.',
      unmapped_columns:
        '{count} source column(s) are not mapped and will not be imported.',
      default_granularity:
        'No granularity was provided; "{granularity}" will be used.',
      product_will_update:
        'An existing product with this SKU will be updated.',
    },
    errors: {
      required: 'This value is required.',
      required_mapping: 'Map a source column for this required field.',
      invalid_number: 'Enter a valid number.',
      invalid_elasticity:
        'Price elasticity must be a finite negative number. Leave it blank to use the default assumption.',
      invalid_date: 'Use a valid date in YYYY-MM-DD format.',
      invalid_format: 'Use the expected format.',
      invalid_type: 'Enter a valid value.',
      invalid_enum: 'Choose one of the available options.',
      invalid_value: 'Enter a valid value.',
      out_of_range: 'The value is outside the allowed range.',
      currency_mismatch:
        'The currency must match the business base currency ({currency}).',
      duplicate_in_file: 'This value appears more than once in the file.',
      duplicate_product_sku:
        'A product with SKU {sku} already exists in this business.',
      duplicate_sales_row:
        'This row duplicates another sales row in the file.',
      missing_reference: 'No matching record exists in this business.',
      cross_business_reference: 'This record belongs to another business.',
      ambiguous_product_reference:
        'The SKU and product ID refer to different products.',
    },
    parseErrors: {
      empty_file: 'The file is empty or has no readable rows.',
      csv_parse_failed: 'The CSV file could not be parsed.',
      excel_parse_failed:
        'The Excel workbook could not be read. Save it as .xlsx and try again.',
      empty_workbook: 'The workbook does not contain any worksheets.',
      sheet_not_found: 'The selected worksheet could not be found.',
      unsupported_xls:
        'Legacy .xls files are not supported. Save the workbook as .xlsx or .csv.',
      unsupported_file: 'Choose a .csv or .xlsx file.',
      file_too_large: 'The file is larger than the {maxSize} limit.',
      read_failed: 'The file could not be read.',
    },
    fields: {
      productReference: 'Product (SKU or ID)',
    },
    policy: {
      label: 'If a product SKU already exists',
      skip: 'Skip existing products',
      update: 'Update existing products',
      skipConsequence:
        'Existing products are left unchanged. Rows with an existing SKU are shown as duplicates and skipped.',
      updateConsequence:
        'Existing user-created products with a matching SKU will be replaced by the values in this file. Demo records stay read-only. This cannot be undone from the import screen.',
    },
    review: {
      title: 'Review and confirm',
      description:
        'Nothing is saved until you confirm. The whole batch is revalidated before it is committed.',
      willCreate: 'Will create',
      willUpdate: 'Will update',
      willSkip: 'Will skip',
      nothingToCommit:
        'Map the required fields and fix or remove invalid rows before importing.',
      commit: 'Import {count} record(s)',
      cancel: 'Cancel import',
    },
    result: {
      title: 'Import complete',
      failedTitle: 'Import failed',
      summary:
        '{file}: {created} created, {updated} updated, {skipped} skipped. No partial import was saved.',
      createdProducts: 'Products created',
      updatedProducts: 'Products updated',
      createdSales: 'Sales records created',
      skipped: 'Rows skipped',
    },
    history: {
      title: 'Import history',
      description: 'Recent imports in this session.',
      counts: '{created} created · {updated} updated · {skipped} skipped',
      note:
        'History is kept for this browser session only. The uploaded file is never stored.',
    },
  },
  pages: {
    overview: {
      description: 'A lightweight overview of this business workspace.',
      shortcutsTitle: 'Workspace areas',
      shortcutsNote: 'Open a workspace area to review or manage its records.',
      manageBusiness: 'Manage businesses',
    },
    businesses: {
      eyebrow: 'WORKSPACES',
      title: 'Businesses',
      description: 'Create businesses and manage their local workspaces.',
      current: 'Current workspace',
      open: 'Open workspace',
      footer:
        'Demo businesses are read-only. Your own businesses and records are stored in this browser.',
      emptyTitle: 'No businesses available',
      emptyBody: 'A business will appear here once one is created.',
    },
    products: {
      title: 'Products',
      description: 'Manage the products that belong to this business.',
      emptyTitle: 'No products yet',
      emptyBody: 'Add the first product for this business.',
    },
    sales: {
      title: 'Sales',
      description: 'Record and manage sales for this business.',
      emptyTitle: 'No sales records yet',
      emptyBody: 'Add a sales record for this business.',
    },
    imports: {
      title: 'Imports',
      description:
        'Import products and sales from a CSV or Excel file after reviewing every row.',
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
