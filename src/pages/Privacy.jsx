import React from 'react'
import { Link } from '../lib/router.jsx'

export default function Privacy({ settings }) {
  const { siteName, contactEmail } = settings
  return (
    <article className="prose">
      <div className="page-head">
        <h1>Privacy</h1>
        <p className="lead">What {siteName} collects through this site, who can see it and how to have it removed.</p>
      </div>

      <h2>What we collect from donors</h2>
      <p>The donation form asks for your name, email address, the drive, amount, payment channel, reference number and a screenshot of the payment. We never ask for passwords, PINs or card numbers. Cover anything in the screenshot that is not needed to identify the payment.</p>

      <h2>Why we need it</h2>
      <p>We use it to match your donation with the payment received, to email you a confirmation and the result, and to keep a record of the donations.</p>

      <h2>Who can see it</h2>
      <p>The tracking number, date, drive and verified amount are public. Everything else is visible only to the {siteName} admins who verify donations. We do not sell it or use it for advertising.</p>

      <h2>Where it is kept</h2>
      <p>Donations, screenshots and emails are handled by a Google account that belongs to this project. Google provides the storage, email, admin sign-in and fonts of this site, so it processes data under its own <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">privacy policy</a>. Your browser also keeps a copy of the public data so pages open faster.</p>

      <h2>Admins</h2>
      <p>Admins sign in with Google. We receive their name, profile picture and email address, and use only the email address, to check that they are on the team and to record who made each change.</p>

      <h2>Your choices</h2>
      <p>You can ask to see, correct or delete your personal details. We keep them for as long as we need them for the donation records. After a deletion, the public entry with the tracking number and amount can stay in the list so the totals remain correct.</p>
      <p>{contactEmail
        ? <>Write to <a href={`mailto:${contactEmail}`}>{contactEmail}</a> and include your tracking number.</>
        : <>Contact the {siteName} admins and include your tracking number.</>}</p>
      <p><Link to="/donate">Back to the donation form</Link></p>
    </article>
  )
}
