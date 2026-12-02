import { JSDOM } from 'jsdom'
import { captureReferral } from '../src/lib/referral.js'

let failed = 0
const check = (condition, message) => {
  console.log(`${condition ? '✓' : '✗'} ${message}`)
  if (!condition) failed += 1
}

console.log('Referral capture')
{
  const dom = new JSDOM('', {
    url: 'https://synthedgeapp.co.zw/?ref=XAFTER46&utm_source=partner#pricing',
  })
  const win = dom.window

  captureReferral(win)
  check(win.document.cookie.includes('se_referral=xafter46'), 'stores the first referral code in a shared cookie')

  const url = new URL(win.location.href)
  check(!url.searchParams.has('ref'), 'removes the referral code from the visible URL')
  check(url.searchParams.get('utm_source') === 'partner', 'preserves other query parameters')
  check(url.hash === '#pricing', 'preserves the URL hash')

  win.history.pushState({}, '', '/?ref=anotheraffiliate')
  captureReferral(win)
  check(win.document.cookie.includes('se_referral=xafter46'), 'does not overwrite the first referral')
  check(!new URL(win.location.href).searchParams.has('ref'), 'cleans a later referral parameter too')

  dom.window.close()
}

{
  const dom = new JSDOM('', {
    url: 'https://synthedgeapp.co.zw/?ref=%3Cscript%3E',
  })
  captureReferral(dom.window)
  check(!dom.window.document.cookie.includes('se_referral='), 'rejects invalid referral codes')
  dom.window.close()
}

if (failed) {
  console.error(`\n${failed} referral check(s) failed`)
  process.exit(1)
}
console.log('All referral checks passed')
