// The facts the pages are built from. Change one here, then: bun build.js
// The same prices, days and minutes stand in the extension's config.js; build.js compares them.
module.exports = {
  name: 'My Feed My Rules',
  domain: 'myfeedmyrules.com',
  store: 'https://chromewebstore.google.com/detail/hpdcobeiidindlfdnklmlaonlfkallob', // the Chrome Web Store page; empty until the extension is published
  demo: 'https://github.com/oktav7/myfeedmyrules-demo#readme', // where the button leads until then
  checkout: 'https://buy.polar.sh/polar_cl_NTAlxTN6J0jOrNp198CkHFxomNvLRjoXDqL3L45o7uu', // Polar's checkout link; the pages show it once store is filled in
  portal: 'https://polar.sh/myfeedmyrules/portal',
  email: 'hello@myfeedmyrules.com', // where customers write; forwarded to Ed
  owner: 'Eduard Mitsura', // who makes it, as the store shows it: a name, and the address if it is public
  updated: 'December 25, 2026', // of the privacy and terms pages
  tried: 'December 26, 2026', // when every way in the guide to Shorts was last tried on live YouTube
  refundDays: 14,
  extension: '../youtube_blocker_paid/extension', // only build.js reads this
};
