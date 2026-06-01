import QRCode from 'qrcode';

export async function downloadQrPng(url, filename = 'portfolio-qr-code.png') {
  const dataUrl = await QRCode.toDataURL(url, {
    width: 360,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
