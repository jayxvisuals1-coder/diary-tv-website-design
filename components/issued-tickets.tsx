'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { ArrowRight, Download } from 'lucide-react'
import { OrderReference } from '@/components/order-reference'
import type { IssuedTicket } from '@/lib/ticket-qr'

const formatNaira = (amount: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
}).format(amount)

function TicketCard({ ticket }: { ticket: IssuedTicket }) {
  return (
    <article className="issued-ticket">
      <div className="issued-ticket-heading">
        <span className="eyebrow">DIARY TV / JEAN CARNIVAL</span>
        <span className="issued-ticket-number">TICKET {ticket.number} / {ticket.total}</span>
      </div>
      <h3>{ticket.ticketType}</h3>
      {ticket.ticketCode && (
        <div className="issued-ticket-code">
          <span>TICKET CODE</span>
          <strong>{ticket.ticketCode}</strong>
        </div>
      )}
      <div className="issued-ticket-body">
        <div className="issued-ticket-details">
          <OrderReference reference={ticket.paymentReference} compact />
          <span>CATEGORY PRICE</span>
          <strong>{formatNaira(ticket.categoryPriceKobo / 100)}</strong>
          <span>ADMITS</span>
          <strong>{ticket.admission}</strong>
        </div>
        <figure className="issued-ticket-qr">
          <img src={ticket.qrCode} alt={`QR code for ticket ${ticket.number} of ${ticket.total}`} width={160} height={160} />
          <figcaption>SCAN AT THE GATE</figcaption>
        </figure>
      </div>
      <p className="issued-ticket-note">Present this QR code at the gate.</p>
    </article>
  )
}

export function IssuedTickets({ tickets, showReminder = true }: { tickets: IssuedTicket[]; showReminder?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (showReminder && dialog && !dialog.open) dialog.showModal()
  }, [showReminder])

  function closeReminder() {
    dialogRef.current?.close()
  }

  function downloadTickets() {
    window.print()
  }

  return (
    <>
      {showReminder && <dialog
        className="ticket-issued-dialog"
        ref={dialogRef}
        aria-labelledby="ticket-reminder-title"
        onCancel={(event) => {
          event.preventDefault()
          closeReminder()
        }}
      >
        <div className="ticket-dialog-content">
          <span className="eyebrow">PAYMENT CONFIRMED / TICKETS ISSUED</span>
          <h2 id="ticket-reminder-title">Your tickets are ready.</h2>
          <p className="ticket-dialog-reminder">Take a screenshot of your ticket now. You will need the QR code at the gate.</p>
          <div className="issued-ticket-list">
            {tickets.map((ticket) => <TicketCard key={ticket.number} ticket={ticket} />)}
          </div>
          <p className="ticket-download-note">Opens your browser&apos;s print dialog; choose Save as PDF to keep a copy.</p>
          <div className="ticket-dialog-actions">
            <button className="button button-accent" type="button" onClick={downloadTickets}>
              <Download size={16} aria-hidden="true" /> Download ticket
            </button>
            <button className="button button-dark" type="button" onClick={closeReminder}>Got it</button>
          </div>
        </div>
      </dialog>}

      <section className="issued-ticket-section" id="issued-tickets" aria-labelledby="issued-tickets-heading">
        <div className="issued-ticket-section-heading">
          <div>
            <span className="eyebrow">SAVE THESE FOR THE GATE</span>
            <h2 id="issued-tickets-heading">Your tickets</h2>
          </div>
          <div className="issued-ticket-section-actions">
            <button className="button button-dark" type="button" onClick={downloadTickets}>
              <Download size={16} aria-hidden="true" /> Download tickets
            </button>
            <Link href="/track" className="text-link">Track my payment <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="issued-ticket-list">
          {tickets.map((ticket) => <TicketCard key={ticket.number} ticket={ticket} />)}
        </div>
      </section>
    </>
  )
}
