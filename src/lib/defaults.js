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
  ...DEFAULT_LOOK
}
