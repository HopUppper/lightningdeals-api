/**
 * src/config/merchant.ts
 *
 * Authoritative Merchant & Business Identity Configuration for LightningAPI.
 * Used across the global footer, About Us, Contact Us, and legal policy pages.
 */

export const MERCHANT_IDENTITY = {
  brandName: 'LightningAPI',
  domain: 'lightningapi.pro',
  websiteUrl: 'https://lightningapi.pro',
  legalMerchantName: 'SIDH PRAKASH JAIN',
  businessDescription: 'AI API Gateway and Digital Technology Services.',
  supportEmail: 'support@lightningapi.pro',
  supportPortalPath: '/dashboard/support',
  whatsappSupportUrl: 'https://wa.me/917695956938',
  whatsappDisplay: 'WhatsApp Engineering Desk',
  country: 'India',
  // Editable placeholders for optional details not yet verified by the merchant.
  // Do not display fabricated numbers or addresses on public pages.
  placeholders: {
    registeredAddress: '[Pending Merchant Confirmation: Business / Correspondence Address]',
    supportPhone: '[Pending Merchant Confirmation: Official Support Telephone Number]',
    businessRegistration: '[Pending Merchant Confirmation: Business / Tax Registration Details, if applicable]',
  },
} as const;
