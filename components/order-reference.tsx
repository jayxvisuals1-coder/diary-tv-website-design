'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

type OrderReferenceProps = {
  reference: string
  compact?: boolean
}

export function OrderReference({ reference, compact = false }: OrderReferenceProps) {
  const [copyMessage, setCopyMessage] = useState('')
  const normalizedReference = reference.toUpperCase()
  const orderNumber = normalizedReference.slice(-8)

  async function copyOrderNumber() {
    try {
      await navigator.clipboard.writeText(orderNumber)
      setCopyMessage('Copied')
    } catch {
      setCopyMessage('Copy unavailable')
    }
  }

  return (
    <div className={`order-reference${compact ? ' is-compact' : ''}`}>
      <div className="order-reference-heading">
        <div>
          <span className="order-reference-label">ORDER NO.</span>
          <strong className="order-reference-number">{orderNumber}</strong>
        </div>
        <button
          className="order-reference-copy"
          type="button"
          onClick={copyOrderNumber}
          aria-label={copyMessage === 'Copied' ? 'Order number copied to clipboard' : `Copy order number ${orderNumber}`}
        >
          {copyMessage === 'Copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copyMessage === 'Copied' ? 'Copied' : 'Copy'}
        </button>
      </div>
      {copyMessage === 'Copy unavailable' && <p className="order-reference-copy-message" role="status">Copy is unavailable in this browser.</p>}
      <div className="order-reference-payment">
        <span>Payment reference (also on your Paystack receipt)</span>
        <code>{normalizedReference}</code>
      </div>
    </div>
  )
}
