import {
  ArrowRight,
  Compass,
} from 'lucide-react'

export function GettingStarted({ onExplore, onOpenSimulator }) {
  return (
    <section className="getting-started" aria-labelledby="getting-started-heading">
      <div className="getting-started__main">
        <span className="getting-started__icon"><Compass size={20} /></span>
        <div>
          <div className="eyebrow">HOW FORESIGHT WORKS</div>
          <h2 id="getting-started-heading">Know the price, cost and sales behind each product.</h2>
          <p>
            Review each product’s baseline in the catalog, then test proposed selling
            prices in the simulator to see estimated demand, revenue, and gross profit
            shifts before changing tags in your shop.
          </p>
          <div className="getting-started__actions">
            {onOpenSimulator && (
              <button
                className="button button--primary getting-started__cta"
                type="button"
                onClick={onOpenSimulator}
              >
                Open price simulator <ArrowRight size={16} />
              </button>
            )}
            <button
              className="button button--ghost getting-started__cta"
              type="button"
              onClick={onExplore}
            >
              Review catalog <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="getting-started__steps" aria-label="How FORESIGHT works">
        <div className="step step--current">
          <span className="step__number">01</span>
          <div><strong>Know your numbers</strong><small>Your product baseline</small></div>
          <span className="step__check">✓</span>
        </div>
        <span className="step-connector" />
        <div className="step step--current">
          <span className="step__number">02</span>
          <div><strong>Explore a change</strong><small>Elasticity price simulation</small></div>
          <span className="step__check">✓</span>
        </div>
      </div>
    </section>
  )
}
