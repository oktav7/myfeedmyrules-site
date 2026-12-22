// The facts the pages are built from. Change one here, then: bun build.js
// The same prices, days and minutes stand in the extension's config.js; build.js compares them.
module.exports = {
  name: 'YouTube Blocker',
  domain: '', // such as example.com; empty while there is none
  store: '', // the Chrome Web Store page; empty until the extension is published
  checkout: '', // Polar's checkout link; empty until the account is approved
  portal: '',
  email: '', // where customers write
  updated: 'December 22, 2026', // of the privacy and terms pages
  refundDays: 14,
  extension: '../youtube_blocker_paid/extension', // only build.js reads this
};
