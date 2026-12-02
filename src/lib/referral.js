const REFERRAL_COOKIE = 'se_referral'
const REFERRAL_MAX_AGE_SECONDS = 60 * 24 * 60 * 60
const REFERRAL_CODE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/

/**
 * Captures the first referral code from ?ref= and stores it for 60 days.
 * The parent-domain cookie is shared with app.synthedgeapp.co.zw and
 * auth.synthedgeapp.co.zw so the Auth Worker can read it during signup.
 */
export function captureReferral(win = window) {
  if (!win?.document || !win?.location) return

  const url = new URL(win.location.href)
  const candidate = (url.searchParams.get('ref') || '').trim()

  if (!candidate) return

  const cookieExists = win.document.cookie
    .split(';')
    .some((part) => part.trim().startsWith(`${REFERRAL_COOKIE}=`))

  if (!cookieExists && REFERRAL_CODE_PATTERN.test(candidate)) {
    const hostname = win.location.hostname.toLowerCase()
    const isSynthEdgeDomain =
      hostname === 'synthedgeapp.co.zw' || hostname.endsWith('.synthedgeapp.co.zw')
    const domainAttribute = isSynthEdgeDomain ? '; Domain=.synthedgeapp.co.zw' : ''
    const secureAttribute = win.location.protocol === 'https:' ? '; Secure' : ''

    win.document.cookie =
      `${REFERRAL_COOKIE}=${encodeURIComponent(candidate.toLowerCase())}` +
      `; Max-Age=${REFERRAL_MAX_AGE_SECONDS}; Path=/; SameSite=Lax` +
      domainAttribute + secureAttribute
  }

  // Remove the referral code from the visible URL without losing other
  // query parameters or the hash fragment.
  url.searchParams.delete('ref')
  win.history.replaceState(
    win.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`
  )
}
