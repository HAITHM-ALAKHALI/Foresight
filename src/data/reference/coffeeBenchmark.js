// Fictional reference benchmark scenario used to verify the elasticity formula:
// Q1 = Q0 * (P1 / P0)^E with Coffee at 1,000 YER -> 1,200 YER.
// This benchmark is not a business record and is deliberately kept outside the
// repository layer so the existing pricing simulator keeps its own dataset.
export const DEFAULT_PRICE_ELASTICITY = -1.2

export const demonstrationScenario = {
  id: 'coffee-demo',
  name: 'Coffee (Reference Benchmark)',
  category: 'Pantry & beverage benchmark',
  sku: 'REF-100',
  currency: 'YER',
  price: 1000,
  unitCost: 600,
  monthlySales: 50,
  priceElasticity: -1.2,
  suggestedPrice: 1200,
  tone: 'clay',
  monogram: 'CF',
}
