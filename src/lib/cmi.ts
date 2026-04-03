import crypto from 'crypto'

// CMI Morocco Payment Gateway
// Documentation: https://www.cmi.co.ma/fr/integration
// Test URL:       https://testpayment.cmi.co.ma/fim/est3Dgate
// Production URL: https://payment.cmi.co.ma/fim/est3Dgate

export const CMI_GATEWAY_URL = process.env.CMI_TEST_MODE === 'false'
  ? 'https://payment.cmi.co.ma/fim/est3Dgate'
  : 'https://testpayment.cmi.co.ma/fim/est3Dgate'

export type CmiPaymentParams = {
  orderId: string          // Unique order ID (your internal ID)
  amount: number           // Amount in MAD (e.g. 599)
  description: string      // e.g. "Abonnement Pro - Tablein"
  customerName: string
  customerEmail: string
  customerPhone?: string
  okUrl: string            // Redirect after success
  failUrl: string          // Redirect after failure
}

export type CmiFormFields = Record<string, string>

/**
 * Build all CMI form fields including the HMAC-SHA512 hash.
 * The form should be auto-submitted via POST to CMI_GATEWAY_URL.
 */
export function buildCmiForm(params: CmiPaymentParams): CmiFormFields {
  const clientId   = process.env.CMI_CLIENT_ID!
  const storeKey   = process.env.CMI_STORE_KEY!
  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/payment/cmi/callback`

  const fields: Record<string, string> = {
    clientid:       clientId,
    storetype:      '3D_PAY_HOSTING',
    hashAlgorithm:  'ver3',
    trantype:       'Auth',
    amount:         params.amount.toFixed(2),
    currency:       '504',                 // MAD
    oid:            params.orderId,
    okUrl:          params.okUrl,
    failUrl:        params.failUrl,
    callbackUrl:    callbackUrl,
    lang:           'fr',
    encoding:       'UTF-8',
    BillToName:     params.customerName,
    BillToEmail:    params.customerEmail,
    BillToCity:     'Casablanca',
    BillToCountry:  'MA',
    tel:            params.customerPhone ?? '',
    description:    params.description,
  }

  // Hash: sort all params alphabetically (excluding 'hash' and 'encoding'),
  // concat values with '|', append '|storeKey', then HMAC-SHA512 → Base64
  const sortedKeys = Object.keys(fields)
    .filter(k => k !== 'hash' && k !== 'encoding')
    .sort()

  const hashStr = sortedKeys.map(k => fields[k]).join('|') + '|' + storeKey

  const hash = crypto
    .createHmac('sha512', storeKey)
    .update(hashStr)
    .digest('base64')

  return { ...fields, hash }
}

/**
 * Verify the hash in the CMI callback POST to ensure it's authentic.
 */
export function verifyCmiCallback(body: Record<string, string>): boolean {
  const storeKey = process.env.CMI_STORE_KEY!
  const receivedHash = body['hash']
  if (!receivedHash) return false

  const sortedKeys = Object.keys(body)
    .filter(k => k !== 'hash' && k !== 'encoding')
    .sort()

  const hashStr = sortedKeys.map(k => body[k]).join('|') + '|' + storeKey

  const expected = crypto
    .createHmac('sha512', storeKey)
    .update(hashStr)
    .digest('base64')

  return expected === receivedHash
}

/**
 * Parse the response code from CMI callback.
 * '00' = success, anything else = failure.
 */
export function isCmiSuccess(body: Record<string, string>): boolean {
  return body['Response'] === '00' || body['ProcReturnCode'] === '00'
}
