// The look and words of a new site. apps-script/Settings.js has the same values (a test compares them).
export const DEFAULT_LOOK = {
  headerAlign: 'left',
  colorPrimary: '#1A1A1A',
  colorAccent: '#E3E3E3',
  colorBackground: '#FFFFFF',
  colorSurface: '#F5F5F5',
  colorText: '#1A1A1A',
  fontHeading: 'Public Sans',
  fontBody: 'Public Sans',
  corners: 'soft'
}

export const DEFAULT_SETTINGS = {
  siteName: 'ENCODE',
  headline: 'Donation transparency',
  intro: 'Every amount on this site was checked by an admin against the payment received.',
  thankYou: 'Thank you. An admin will check your payment before it is added to the totals.',
  footer: '',
  contactEmail: '',
  privacyNote: 'Your name, email and screenshot are only visible to the admins who verify donations.',
  announcement: '',
  currency: '₱',
  logo: '',
  headerImage: '',
  links: [],
  emailSignature: 'ENCODE GLOBAL',
  emails: {
    received: {
      subject: 'We received your donation: {tracking}',
      body: 'Hi {name},\n\nThis confirms that we received your donation details.\n\nThis is not yet a confirmation of the payment. An admin will check it, and it is added to the public totals once verified.'
    },
    verified: {
      subject: 'Your donation is verified: {tracking}',
      body: 'Hi {name},\n\nWe confirmed {amount} for {drive}. It now counts toward the public totals. Thank you!'
    },
    rejected: {
      subject: 'We could not verify your donation: {tracking}',
      body: 'Hi {name},\n\nWe could not match your donation with a payment we received, so it is not in the totals. If you think this is a mistake, contact us with your tracking number.'
    }
  },
  ...DEFAULT_LOOK
}
