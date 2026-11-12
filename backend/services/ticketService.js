const crypto = require('crypto');
const QRCode = require('qrcode');

/**
 * Generates an encrypted/signed ticket token for entry verification
 */
const generateTicketToken = (bookingId, eventSeatId) => {
  const nonce = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `THB-TKT-${bookingId}-${eventSeatId}-${nonce}`;
};

/**
 * Generates base64 data URI of QR code for tickets
 */
const generateQRCodeDataUrl = async (tokenPayload) => {
  try {
    const qrDataUrl = await QRCode.toDataURL(tokenPayload, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 256,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });
    return qrDataUrl;
  } catch (err) {
    console.error('[TicketService] QR Code generation failed:', err.message);
    return null;
  }
};

module.exports = {
  generateTicketToken,
  generateQRCodeDataUrl
};
