export const ar = {
  meta: {
    title: 'فورسايت — لوحة تحكم المتجر',
    description:
      'تساعد فورسايت تجّار التجزئة المستقلين على تكوين رؤية أوضح لمنتجاتهم وقراراتهم التجارية.',
  },
  brand: {
    ariaLabel: 'لوحة تحكم فورسايت',
  },
  language: {
    label: 'اللغة',
    en: 'English',
    ar: 'العربية',
  },
  common: {
    units: 'وحدة',
    from: 'من',
    percentagePoints: 'نقطة مئوية',
    demoData: 'بيانات تجريبية',
    monthlyOverview: 'نظرة شهرية',
    dismiss: 'إغلاق الرسالة',
    comingSoon: 'قادم قريبًا',
    syntheticDemo: 'بيانات تجريبية',
  },
  nav: {
    workspace: 'مساحة العمل',
    dashboard: 'لوحة التحكم',
    businesses: 'الأنشطة التجارية',
    products: 'المنتجات',
    sales: 'المبيعات',
    imports: 'الاستيراد',
    scenarios: 'السيناريوهات',
    settings: 'الإعدادات',
    helpTitle: 'نحن هنا للمساعدة',
    helpSubtitle: 'متجرك في بؤرة التركيز.',
    version: 'فورسايت · إصدار تجريبي 01',
    mainNavigation: 'التنقل الرئيسي',
    openMenu: 'فتح التنقل',
    closeMenu: 'إغلاق التنقل',
  },
  topbar: {
    eyebrow: 'نظرة عامة على المتجر',
    title: 'لوحة التحكم',
    overviewTitle: 'نظرة عامة',
    profileLabel: 'الملف الشخصي: {name}',
  },
  dashboard: {
    greeting: 'صباح الخير، {name}',
    subtitle: 'إليك آخر مستجدات متجرك.',
    overviewAria: 'نظرة شهرية على المتجر',
    revenueLabel: 'الإيرادات الشهرية',
    revenueNote: 'بناءً على الأسعار المدرجة حاليًا',
    salesLabel: 'المبيعات الشهرية',
    salesNote: 'الوحدات المباعة من جميع المنتجات',
    profitLabel: 'الربح التقديري',
    profitNote: 'الإيرادات ناقص تكاليف المنتجات',
    productsLabel: 'إجمالي المنتجات',
    productsNote: 'ضمن تشكيلة منتجاتك',
  },
  catalog: {
    eyebrow: 'كتالوجك',
    title: 'المنتجات',
    description: 'أساس واضح للمنتجات التي تحرّك متجرك.',
    status: 'كل المنتجات',
    disclaimer: 'بيانات تجريبية خيالية لمعاينة فورسايت.',
    columns: {
      product: 'المنتج',
      currentPrice: 'السعر الحالي',
      unitCost: 'تكلفة الوحدة',
      avgMonthlySales: 'متوسط المبيعات الشهرية',
      action: 'إجراء',
    },
    fields: {
      product: 'المنتج',
      currentPrice: 'السعر الحالي',
      unitCost: 'تكلفة الوحدة',
      avgMonthlySales: 'متوسط المبيعات الشهرية',
    },
    simulate: 'محاكاة',
    inspect: 'تفاصيل',
    simulateAria: 'محاكاة السعر لـ {product}',
    inspectAria: 'عرض تفاصيل {product}',
  },
  modal: {
    close: 'إغلاق',
    intro: 'لمحة عن الأداء الحالي لهذا المنتج في متجرك التجريبي.',
    currentPrice: 'السعر الحالي',
    unitCost: 'تكلفة الوحدة',
    avgMonthlySales: 'متوسط المبيعات الشهرية',
    productDetails: 'تفاصيل المنتج',
    assumedElasticity: 'المرونة المفترضة: E = {elasticity}',
    simulate: 'محاكاة تغيير السعر',
    done: 'تم',
  },
  simulator: {
    eyebrow: 'ورشة مرونة السعر',
    title: 'محاكي سيناريوهات التسعير',
    elasticityBadge: 'E = {elasticity}',
    description:
      'اختر منتجًا، وأدخل سعر بيع مقترحًا، ثم قارن الطلب والإيرادات والتكاليف وإجمالي الربح المقدّرة مع خط الأساس الحالي.',
    benchmarkCta: 'تحميل معيار القهوة ({from} إلى {to} {currency})',
    stepEyebrow: 'الخطوة 1 · الاختيار والإعداد',
    stepTitle: 'معاملات السيناريو',
    productLabel: 'المنتج المراد محاكاته',
    catalogGroup: 'كتالوج المتجر (USD)',
    benchmarkGroup: 'معيار مرجعي (YER)',
    optionLabel: '{name} — {price} ({sales} وحدة/شهر)',
    baselineAria: 'خط الأساس الحالي لـ {product}',
    currentPrice: 'السعر الحالي (P0)',
    unitCost: 'تكلفة الوحدة',
    avgSales: 'متوسط المبيعات الشهرية (Q0)',
    elasticity: 'المرونة المفترضة (E)',
    proposedLabel: 'سعر البيع المقترح (P1 بـ {currency})',
    liveHint: 'لا تتحدّث النتائج إلا عند التشغيل',
    run: 'تشغيل المحاكاة',
    presetsAria: 'تعديلات سريعة للسعر',
    presets: {
      minus15: '−15%',
      minus10: '−10%',
      minus5: '−5%',
      current: 'الحالي (0%)',
      plus10: '+10%',
      plus15: '+15%',
      plus20: '+20%',
    },
    reset: 'إعادة الضبط إلى السعر الحالي ({price})',
    errors: {
      invalidProduct: 'اختر منتجًا صالحًا لتشغيل المحاكاة.',
      empty: 'أدخل سعر بيع مقترحًا أكبر من صفر.',
      notANumber: 'يجب أن يكون السعر المقترح رقمًا صالحًا.',
      nonPositive: 'يجب أن يكون سعر البيع المقترح أكبر من صفر.',
      calculation: 'تعذّر حساب السيناريو لهذا السعر.',
    },
    notice:
      'تم تحديث المحاكاة لـ {product}: {current} إلى {proposed} ({quantity} وحدة شهريًا تقديريًا).',
    stale: 'تغيّرت المدخلات منذ آخر تشغيل. تُعرض نتائج التشغيل السابق.',
    kpi: {
      demand: 'الطلب المقدّر (Q1)',
      revenue: 'الإيرادات الشهرية',
      profit: 'إجمالي الربح',
      margin: 'هامش الربح',
      demandAria: 'الفروق الرئيسية بين السيناريوهين',
      fromValue: 'من {value}',
      differenceUnits: '{difference} وحدة ({percentage})',
    },
    directions: {
      increase: 'ارتفع',
      decrease: 'انخفض',
      unchanged: 'بلا تغيير',
    },
    table: {
      aria: 'مقارنة السيناريو الحالي بالسيناريو المقترح',
      metric: 'المؤشر',
      currentScenario: 'السيناريو الحالي',
      proposedScenario: 'السيناريو المقترح',
      difference: 'الفرق',
      direction: 'الاتجاه',
      fields: {
        metric: 'المؤشر',
        current: 'السيناريو الحالي',
        proposed: 'السيناريو المقترح',
        difference: 'الفرق',
        direction: 'الاتجاه',
      },
      rows: {
        price: 'سعر البيع',
        demand: 'الطلب الشهري المقدّر',
        revenue: 'الإيرادات الشهرية',
        totalCost: 'إجمالي تكلفة المنتج',
        profit: 'إجمالي الربح',
        margin: 'هامش الربح',
      },
    },
    empty: {
      title: 'شغّل المحاكاة لمقارنة السيناريوهات',
      body:
        'خط الأساس الحالي لـ {product}: {quantity} وحدة، وإيرادات {revenue}، وإجمالي ربح {profit} (هامش {margin}).',
    },
  },
  chart: {
    aria: 'مقارنة مرئية بين السيناريو الحالي والمقترح',
    eyebrow: 'مقارنة مرئية',
    title: 'خط الأساس الحالي مقابل السيناريو المقترح',
    current: 'الحالي',
    proposed: 'المقترح',
    unchanged: 'بلا تغيير (0.0%)',
    increased: 'ارتفع',
    decreased: 'انخفض',
    rows: {
      revenue: 'الإيرادات الشهرية',
      totalCost: 'إجمالي التكلفة',
      profit: 'إجمالي الربح',
      demand: 'الطلب الشهري المقدّر (وحدات)',
    },
  },
  assumptions: {
    eyebrow: 'افتراضات النموذج وحدوده',
    title: 'كيف يُحسب هذا التقدير بمرونة ثابتة',
    equationLabel: 'معادلة الطلب',
    appliedTo: 'مطبّقة على {product}',
    items: {
      elasticity: {
        strong: 'مرونة سعرية توضيحية (E = {elasticity}):',
        text:
          'معامل المرونة افتراض تخطيطي توضيحي، وليس قياسًا تجريبيًا موثّقًا لسوقك المحلي.',
      },
      demand: {
        strong: 'الطلب المقدّر ليس مضمونًا:',
        text:
          'تمثّل الوحدات المتوقعة (Q1) تقديرًا رياضيًا للسيناريو، ولا ينبغي اعتبارها طلبًا مستقبليًا مضمونًا.',
      },
      cost: {
        strong: 'تكلفة وحدة ثابتة ودقة كاملة:',
        text:
          'تُثبَّت تكلفة الوحدة ({cost}) في السيناريوهين ضمن هذا الإصدار الأولي. تُحفظ الدقة العشرية الكاملة أثناء الحسابات الوسيطة وتُقرَّب عند العرض فقط.',
      },
      market: {
        strong: 'عوامل سوق غير مشمولة:',
        text:
          'لا يشمل النموذج استجابات المنافسين السعرية، أو الموسمية، أو العروض الترويجية، أو تغيّر دخل العملاء، أو قيود المخزون، أو مصاريف تشغيل المتجر.',
      },
    },
  },
  gettingStarted: {
    eyebrow: 'كيف تعمل فورسايت',
    title: 'اعرف السعر والتكلفة والمبيعات وراء كل منتج.',
    description:
      'راجع خط الأساس لكل منتج في الكتالوج، ثم اختبر أسعار بيع مقترحة في المحاكي لترى التغيّرات المقدّرة في الطلب والإيرادات وإجمالي الربح قبل تغيير الأسعار في متجرك.',
    openSimulator: 'فتح محاكي الأسعار',
    reviewCatalog: 'مراجعة الكتالوج',
    stepsAria: 'كيف تعمل فورسايت',
    steps: {
      numbers: {
        title: 'اعرف أرقامك',
        subtitle: 'خط أساس منتجك',
      },
      change: {
        title: 'استكشف تغييرًا',
        subtitle: 'محاكاة مرونة السعر',
      },
    },
  },
  footer: {
    tools: 'فورسايت · أدوات القرار للتجزئة',
    disclaimer: 'الأرقام المعروضة لأغراض العرض التوضيحي فقط.',
  },
  settingsNotice: 'إعدادات المتجر ليست جزءًا من هذه المعاينة بعد.',
  workspace: {
    eyebrow: 'مساحة عمل النشاط',
    switcherLabel: 'تبديل النشاط التجاري',
    summaryAria: 'ملخص النشاط التجاري',
    currencyLabel: 'العملة الأساسية',
    locationLabel: 'الموقع',
    ownerLabel: 'المالك',
    statusLabel: 'الحالة',
    statusActive: 'نشط',
    productsLabel: 'المنتجات',
    salesRecordsLabel: 'سجلات المبيعات',
    recordedUnitsLabel: 'الوحدات المسجّلة',
    recordedPeriodNote: 'تغطي سجلات المبيعات الفترة من {start} إلى {end}.',
    syntheticDemoNote:
      'تستخدم مساحة العمل هذه بيانات تجريبية خيالية. السجلات ليست بيانات عملاء حقيقية أو سجلات مبيعات موثّقة.',
  },
  management: {
    common: {
      addBusiness: 'إضافة نشاط تجاري',
      addProduct: 'إضافة منتج',
      addSalesRecord: 'إضافة سجل مبيعات',
      edit: 'تعديل',
      delete: 'حذف',
      cancel: 'إلغاء',
      details: 'التفاصيل',
      dismiss: 'إغلاق',
      userRecord: 'بيانات المستخدم',
      readOnlyDemo: 'سجل تجريبي للقراءة فقط',
      savedLocally: 'تُحفظ التغييرات في هذا المتصفح.',
      storageUnavailable:
        'التخزين المحلي غير متاح. ستبقى التغييرات لهذه الجلسة فقط.',
      successCreated: 'تم الإنشاء بنجاح.',
      successUpdated: 'تم حفظ التغييرات.',
      successDeleted: 'تم الحذف بنجاح.',
      confirmDeleteTitle: 'حذف {name}؟',
      confirmDeleteBody: 'لا يمكن التراجع عن هذا الإجراء.',
      confirmDeleteAction: 'حذف نهائي',
      confirmResetTitle: 'إعادة تعيين البيانات المحفوظة محليًا؟',
      confirmResetBody:
        'ستُحذف جميع الأنشطة والمنتجات وسجلات المبيعات التي أنشأها المستخدم والمحفوظة في هذا المتصفح. لن تتأثر البيانات التجريبية.',
      confirmResetAction: 'إعادة تعيين البيانات المحلية',
      summaryProducts: 'منتجات',
      summarySalesRecords: 'سجلات مبيعات',
    },
    fields: {
      id: 'المعرّف',
      business: 'النشاط التجاري',
      nameEn: 'الاسم (بالإنجليزية)',
      nameAr: 'الاسم (بالعربية)',
      baseCurrency: 'العملة الأساسية',
      location: 'الموقع',
      ownerName: 'اسم المالك',
      sku: 'رمز المنتج (SKU)',
      categoryEn: 'الفئة (بالإنجليزية)',
      categoryAr: 'الفئة (بالعربية)',
      price: 'السعر الحالي ({currency})',
      unitCost: 'تكلفة الوحدة ({currency})',
      suggestedPrice: 'السعر المقترح ({currency})',
      priceElasticity: 'مرونة السعر',
      product: 'المنتج',
      productId: 'معرّف المنتج',
      productSku: 'رمز المنتج (SKU)',
      periodStart: 'بداية الفترة',
      periodEnd: 'نهاية الفترة',
      granularity: 'الدورية',
      unitsSold: 'الوحدات المباعة',
      returnsUnits: 'الوحدات المرتجعة',
      currency: 'العملة',
    },
    hints: {
      nameEn: 'مطلوب. يُستخدم لبناء عنوان مساحة العمل.',
      nameAr: 'اسم عرض عربي اختياري.',
      currencyLocked:
        'لا يمكن تغيير العملة ما دام لهذا النشاط منتجات أو سجلات مبيعات.',
      optional: 'اختياري.',
      elasticity: 'القيمة السالبة معتادة. اتركه فارغًا لتجاهله.',
      sku: 'معرّف قصير مثل MAP-100.',
      units: 'أدخل رقمًا غير سالب.',
      selectProduct: 'اختر منتجًا',
    },
    granularity: {
      day: 'يوم',
      week: 'أسبوع',
      month: 'شهر',
    },
    errors: {
      required: 'هذا الحقل مطلوب.',
      invalid_type: 'أدخل قيمة صالحة.',
      invalid_format: 'استخدم التنسيق المتوقع.',
      invalid_enum: 'اختر أحد الخيارات المتاحة.',
      invalid_value: 'أدخل قيمة صالحة.',
      out_of_range: 'القيمة خارج النطاق المسموح.',
      invalid_date: 'أدخل تاريخًا صالحًا.',
      duplicate: 'هذا المعرّف مستخدم بالفعل.',
      missing_reference: 'اختر سجلًا يتبع هذا النشاط التجاري.',
      business_mismatch: 'السجل المحدد يتبع نشاطًا تجاريًا آخر.',
      currency_mismatch:
        'يجب أن تطابق العملة العملة الأساسية للنشاط التجاري.',
      currency_change_blocked:
        'لا يمكن تغيير العملة ما دام لهذا النشاط سجلات مرتبطة.',
      business_has_records:
        'لا يزال لدى هذا النشاط منتجات أو سجلات مبيعات. احذفها أولًا.',
      product_has_sales:
        'لا يزال لدى هذا المنتج سجلات مبيعات. احذفها أولًا.',
      seed_record_immutable: 'السجلات التجريبية للقراءة فقط.',
      seed_business_locked:
        'الأنشطة التجريبية للقراءة فقط. أنشئ نشاطًا جديدًا لإدارة سجلاتك.',
      not_found: 'لم يعد السجل موجودًا.',
      invalid_identifier: 'لا يمكن تغيير معرّف السجل.',
      invalid_ownership: 'لا يمكن حفظ هذا السجل كبيانات مستخدم.',
      storage_locked:
        'تعذّر تحميل البيانات المحفوظة. أعد تعيين البيانات المحلية قبل إجراء تغييرات.',
      storage_write_failed: 'تعذّر حفظ التغييرات في التخزين المحلي.',
      unexpected: 'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
    },
    dataStatus: {
      corruptTitle: 'تعذّر تحميل البيانات المحفوظة',
      corruptBody:
        'بيانات مساحة العمل المحفوظة في هذا المتصفح غير صالحة أو تالفة. تم تعطيل التعديل حتى لا تُستبدل البيانات المحفوظة.',
      incompatibleTitle: 'البيانات المحفوظة تستخدم إصدارًا أحدث',
      incompatibleBody:
        'يحتوي هذا المتصفح على بيانات مساحة عمل من إصدار أحدث من فورسايت. تم تعطيل التعديل لحمايتها.',
      resetHint:
        'يمكنك إعادة تعيين البيانات المحفوظة محليًا والبدء من جديد. لن تتأثر البيانات التجريبية.',
      reset: 'إعادة تعيين البيانات المحلية',
      keep: 'الاحتفاظ بالبيانات المحفوظة',
      saveFailedTitle: 'لا يتم حفظ التغييرات',
    },
    businessForm: {
      createTitle: 'إضافة نشاط تجاري',
      editTitle: 'تعديل النشاط التجاري',
      submitCreate: 'إنشاء النشاط',
      submitEdit: 'حفظ النشاط',
    },
    productForm: {
      createTitle: 'إضافة منتج',
      editTitle: 'تعديل المنتج',
      submitCreate: 'إضافة المنتج',
      submitEdit: 'حفظ المنتج',
    },
    salesForm: {
      createTitle: 'إضافة سجل مبيعات',
      editTitle: 'تعديل سجل المبيعات',
      submitCreate: 'إضافة السجل',
      submitEdit: 'حفظ السجل',
      noProducts: 'أضف منتجًا قبل تسجيل المبيعات.',
    },
    pageNotes: {
      seedBusiness:
        'هذا نشاط تجريبي خيالي للقراءة فقط. تُحفظ سجلاته حتى تبقى بيانات العرض وقيم التسعير دون تغيير.',
      userBusiness:
        'يُحفظ هذا النشاط وسجلاته محليًا في هذا المتصفح.',
    },
  },
  imports: {
    entity: {
      product: 'المنتجات',
      sales: 'المبيعات',
    },
    common: {
      cancel: 'إلغاء الاستيراد',
    },
    notes: {
      seedBusiness:
        'هذا نشاط تجريبي خيالي للقراءة فقط. الاستيراد معطّل حتى تبقى بيانات العرض وقيم التسعير دون تغيير.',
      storageLocked:
        'تعذّر تحميل البيانات المحفوظة. أعد تعيين البيانات المحلية قبل الاستيراد.',
    },
    file: {
      title: 'استيراد البيانات',
      description:
        'اختر نوع السجلات ثم حدّد ملف CSV أو Excel من هذا الجهاز.',
      entityLabel: 'نوع السجل',
      fileLabel: 'الملف المصدر',
      supported:
        'CSV (.csv) أو Excel (.xlsx). ملفات .xls القديمة غير مدعومة.',
      sizeLimit:
        'الحد الأقصى لحجم الملف: {size}. يُقرأ الملف في هذا المتصفح ولا يُرفع أبدًا.',
      parsing: 'جارٍ قراءة الملف وتحليله…',
      empty:
        'اختر ملفًا للبدء. سترى ربط الأعمدة ومعاينة الصفوف ونتائج التحقق قبل حفظ أي شيء.',
    },
    sheet: {
      title: 'ورقة العمل',
      description:
        'اختر ورقة العمل التي تحتوي على الصفوف التي تريد استيرادها.',
      label: 'ورقة العمل',
    },
    mapping: {
      title: 'ربط الأعمدة',
      description:
        'تُقترح المطابقات الدقيقة للعناوين فقط. راجع كل ربط واختر عمود المصدر لكل حقل.',
      detectedHeaders: 'تم اكتشاف {count} عمودًا. صف العناوين: {row}.',
      ambiguous:
        'قد تشير هذه العناوين إلى أكثر من حقل، لذلك تُركت دون ربط: {headers}',
      missingRequired: 'اربط الحقول المطلوبة قبل الاستيراد: {fields}',
      destination: 'الحقل الهدف',
      source: 'عمود المصدر',
      sample: 'قيمة نموذجية',
      required: 'مطلوب',
      notMapped: 'غير مستورد',
      sourceFor: 'عمود المصدر للحقل {field}',
      unmappedTitle: 'أعمدة المصدر غير المرتبطة ({count})',
      unmappedNote:
        'لن تُستورد هذه الأعمدة. اربطها أعلاه أو تأكد من أنها غير مطلوبة.',
      allMapped: 'كل أعمدة المصدر مرتبطة.',
    },
    preview: {
      title: 'المعاينة والتحقق',
      description:
        'يُفحص كل صف وفق قواعد النشاط التجاري والمنتج والعملة والتاريخ نفسها المستخدمة في بقية مساحة العمل.',
      total: 'إجمالي الصفوف',
      valid: 'صالح',
      invalid: 'غير صالح',
      duplicate: 'مكرر',
      row: 'الصف',
      status: 'الحالة',
      record: 'السجل',
      issues: 'المشكلات',
      ready: 'جاهز',
      noRows:
        'لم يُعثر على صفوف بيانات. تحقق من صف العناوين وورقة العمل.',
    },
    status: {
      valid: 'صالح',
      invalid: 'غير صالح',
      duplicate: 'مكرر',
      update: 'سيُحدّث',
    },
    warnings: {
      unrecognized_headers:
        'لم يُعثر على عناوين معروفة. يُعامَل الصف الأول كصف عناوين؛ اربط الأعمدة يدويًا.',
      duplicate_headers: 'عنوان مكرر "{header}" في الأعمدة {columns}.',
      skipped_rows: 'تم تجاهل {count} صفًا فوق صف العناوين.',
      ragged_rows: '{count} صفًا يحتوي على خلايا أكثر من صف العناوين.',
      empty_rows_skipped: 'تم تخطي {count} صفًا فارغًا.',
      no_data_rows: 'يحتوي الملف على صف عناوين لكن لا توجد صفوف بيانات.',
      malformed_rows:
        'وُجدت {count} تحذيرات أثناء تحليل CSV. راجع المعاينة بعناية.',
      missing_required_mapping: 'بعض الحقول المطلوبة غير مرتبطة.',
      unmapped_columns:
        '{count} عمود مصدر غير مرتبط ولن يُستورد.',
      default_granularity:
        'لم تُحدد الدورية؛ سيُستخدم "{granularity}".',
      product_will_update: 'سيُحدّث منتج موجود بهذا الرمز.',
    },
    errors: {
      required: 'هذه القيمة مطلوبة.',
      required_mapping: 'اربط عمود مصدر لهذا الحقل المطلوب.',
      invalid_number: 'أدخل رقمًا صالحًا.',
      invalid_date: 'استخدم تاريخًا صالحًا بصيغة YYYY-MM-DD.',
      invalid_format: 'استخدم الصيغة المتوقعة.',
      invalid_type: 'أدخل قيمة صالحة.',
      invalid_enum: 'اختر أحد الخيارات المتاحة.',
      invalid_value: 'أدخل قيمة صالحة.',
      out_of_range: 'القيمة خارج النطاق المسموح.',
      currency_mismatch:
        'يجب أن تطابق العملة العملة الأساسية للنشاط التجاري ({currency}).',
      duplicate_in_file: 'تظهر هذه القيمة أكثر من مرة في الملف.',
      duplicate_product_sku:
        'يوجد منتج بالرمز {sku} بالفعل في هذا النشاط التجاري.',
      duplicate_sales_row:
        'هذا الصف يكرر صف مبيعات آخر في الملف.',
      missing_reference: 'لا يوجد سجل مطابق في هذا النشاط التجاري.',
      cross_business_reference: 'هذا السجل يتبع نشاطًا تجاريًا آخر.',
      ambiguous_product_reference:
        'رمز SKU ومعرّف المنتج يشيران إلى منتجين مختلفين.',
    },
    parseErrors: {
      empty_file: 'الملف فارغ أو لا يحتوي على صفوف قابلة للقراءة.',
      csv_parse_failed: 'تعذّر تحليل ملف CSV.',
      excel_parse_failed:
        'تعذّرت قراءة مصنف Excel. احفظه بصيغة .xlsx وحاول مرة أخرى.',
      empty_workbook: 'لا يحتوي المصنف على أوراق عمل.',
      sheet_not_found: 'تعذّر العثور على ورقة العمل المحددة.',
      unsupported_xls:
        'ملفات .xls القديمة غير مدعومة. احفظ المصنف بصيغة .xlsx أو .csv.',
      unsupported_file: 'اختر ملفًا بصيغة .csv أو .xlsx.',
      file_too_large: 'حجم الملف أكبر من الحد {maxSize}.',
      read_failed: 'تعذّرت قراءة الملف.',
    },
    fields: {
      productReference: 'المنتج (رمز SKU أو المعرّف)',
    },
    policy: {
      label: 'إذا كان رمز المنتج موجودًا بالفعل',
      skip: 'تخطي المنتجات الموجودة',
      update: 'تحديث المنتجات الموجودة',
      skipConsequence:
        'تُترك المنتجات الموجودة دون تغيير. تُعرض الصفوف ذات الرمز الموجود كصفوف مكررة ويتم تخطيها.',
      updateConsequence:
        'ستُستبدل المنتجات التي أنشأها المستخدم والتي تطابق رموزها بقيم هذا الملف. تبقى السجلات التجريبية للقراءة فقط. لا يمكن التراجع عن ذلك من شاشة الاستيراد.',
    },
    review: {
      title: 'المراجعة والتأكيد',
      description:
        'لا يُحفظ أي شيء حتى تؤكد. تُعاد مراجعة الدفعة كاملة قبل اعتمادها.',
      willCreate: 'سيُنشئ',
      willUpdate: 'سيُحدّث',
      willSkip: 'سيتخطى',
      nothingToCommit:
        'اربط الحقول المطلوبة وأصلح الصفوف غير الصالحة أو أزلها قبل الاستيراد.',
      commit: 'استيراد {count} سجل',
      cancel: 'إلغاء الاستيراد',
    },
    result: {
      title: 'اكتمل الاستيراد',
      failedTitle: 'فشل الاستيراد',
      summary:
        '{file}: أُنشئ {created}، وحُدّث {updated}، وتُخطي {skipped}. لم يُحفظ أي استيراد جزئي.',
      createdProducts: 'المنتجات المنشأة',
      updatedProducts: 'المنتجات المحدّثة',
      createdSales: 'سجلات المبيعات المنشأة',
      skipped: 'الصفوف المتخطاة',
    },
    history: {
      title: 'سجل الاستيراد',
      description: 'عمليات الاستيراد الأخيرة في هذه الجلسة.',
      counts: 'أُنشئ {created} · حُدّث {updated} · تُخطي {skipped}',
      note:
        'يُحفظ السجل لجلسة المتصفح هذه فقط. لا يُخزّن الملف المرفوع أبدًا.',
    },
  },
  pages: {
    overview: {
      description: 'نظرة موجزة على مساحة عمل هذا النشاط التجاري.',
      shortcutsTitle: 'أقسام مساحة العمل',
      shortcutsNote: 'افتح قسمًا من مساحة العمل لمراجعة سجلاته أو إدارتها.',
      manageBusiness: 'إدارة الأنشطة التجارية',
    },
    businesses: {
      eyebrow: 'مساحات العمل',
      title: 'الأنشطة التجارية',
      description: 'أنشئ أنشطة تجارية وأدر مساحات عملها المحلية.',
      current: 'مساحة العمل الحالية',
      open: 'فتح مساحة العمل',
      footer:
        'الأنشطة التجريبية للقراءة فقط. تُحفظ أنشطتك وسجلاتك في هذا المتصفح.',
      emptyTitle: 'لا توجد أنشطة تجارية متاحة',
      emptyBody: 'سيظهر النشاط التجاري هنا بعد إنشائه.',
    },
    products: {
      title: 'المنتجات',
      description: 'أدر المنتجات التي تتبع هذا النشاط التجاري.',
      emptyTitle: 'لا توجد منتجات بعد',
      emptyBody: 'أضف أول منتج لهذا النشاط التجاري.',
    },
    sales: {
      title: 'المبيعات',
      description: 'سجّل مبيعات هذا النشاط التجاري وأدرها.',
      emptyTitle: 'لا توجد سجلات مبيعات بعد',
      emptyBody: 'أضف سجل مبيعات لهذا النشاط التجاري.',
    },
    imports: {
      title: 'الاستيراد',
      description:
        'استورد المنتجات والمبيعات من ملف CSV أو Excel بعد مراجعة كل صف.',
    },
    scenarios: {
      title: 'السيناريوهات',
      description: 'ستظهر سيناريوهات التسعير المحفوظة هنا.',
      emptyTitle: 'حفظ السيناريوهات قادم لاحقًا',
      emptyBody:
        'محاكي التسعير في لوحة التحكم يعمل كما هو تمامًا. حفظ السيناريوهات وسجلّها مخطط له في مرحلة لاحقة.',
    },
    settings: {
      title: 'الإعدادات',
      description: 'ستظهر إعدادات النشاط التجاري هنا.',
      emptyTitle: 'إعدادات النشاط التجاري قادمة لاحقًا',
      emptyBody:
        'تحرير بيانات النشاط والعملات والتفضيلات مخطط له في مرحلة لاحقة.',
    },
  },
  notFound: {
    eyebrow: 'غير موجود',
    title: 'الصفحة غير موجودة',
    body: 'الصفحة التي تبحث عنها غير موجودة أو تم نقلها.',
    backHome: 'العودة إلى لوحة التحكم',
    backBusinesses: 'عرض الأنشطة التجارية',
    businessEyebrow: 'النشاط التجاري غير موجود',
    businessTitle: 'النشاط التجاري غير موجود',
    businessBody:
      'لا يوجد نشاط تجاري يطابق عنوان مساحة العمل هذا. تحقق من الرابط أو اختر نشاطًا متاحًا.',
  },
  store: {
    name: 'نورث ستار سبلاي',
    ownerFirstName: 'أليكس',
    ownerFullName: 'أليكس مورغان',
    ownerRole: 'صاحب المتجر',
    location: 'بورتلاند، أوريغون',
  },
  businessDisplay: {
    'northstar-supply': {
      location: 'بورتلاند، أوريغون',
      ownerName: 'أليكس مورغان',
    },
    'cedar-clay-studio': {
      location: 'بورتو، البرتغال',
      ownerName: 'مارا سيلفا',
    },
    'harbor-light-goods': {
      location: 'هاليفاكس، نوفا سكوشا',
      ownerName: 'جونا ريد',
    },
  },
  products: {
    'tote-01': {
      name: 'حقيبة السوق المنسوجة',
      category: 'حقائب وإكسسوارات',
    },
    'pour-over-02': {
      name: 'طقم صبّ القهوة الخزفي',
      category: 'المطبخ والسفرة',
    },
    'candle-03': {
      name: 'شمعة الصويا الساحلية',
      category: 'عطور المنزل',
    },
    'towel-04': {
      name: 'منشفة شاي كتانية',
      category: 'المطبخ والسفرة',
    },
    'mug-05': {
      name: 'كوب فخاري',
      category: 'المطبخ والسفرة',
    },
    'soap-06': {
      name: 'صابون يدين بالحمضيات',
      category: 'العناية الشخصية',
    },
    'flowers-07': {
      name: 'باقة زهور مجففة',
      category: 'الهدايا والمنزل',
    },
    'gift-box-08': {
      name: 'صندوق هدايا يومي',
      category: 'الهدايا والمنزل',
    },
    'coffee-demo': {
      name: 'القهوة (معيار مرجعي)',
      category: 'معيار المشروبات والمؤن',
    },
  },
}
