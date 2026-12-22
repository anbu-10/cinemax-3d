import QRCode from 'qrcode';

export const generateQrDataUrl = async (payload) => {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 240,
    color: {
      dark: '#0d0b1a',
      light: '#ffffff',
    },
  });
};

export const generateBookingCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 6; i += 1) {
    part += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `CMX-${stamp}-${part}`;
};
