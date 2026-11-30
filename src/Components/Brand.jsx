import { Crosshair } from 'lucide-react'

export function Brand() {
  return (
    <a className="brand" href="#dashboard" aria-label="FORESIGHT dashboard">
      <span className="brand__mark" aria-hidden="true">
        <Crosshair size={21} strokeWidth={2.2} />
      </span>
      <span className="brand__name">FORESIGHT</span>
    </a>
  )
}
