import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  buildVerificationUrl,
  CertificateRecord,
  formatDisplayDate,
  getEffectiveStatus,
} from '../types/certificate';

export async function generateQrDataUrl(url: string, width = 560): Promise<string> {
  return QRCode.toDataURL(url, {
    width,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0B3B2E',
      light: '#FFFFFF',
    },
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Generates a print-resolution (1200 x 1540 px) branded QR credential card PNG
 * with the candidate reference number prominently displayed underneath the QR code.
 */
export async function generateQrCardPngDataUrl(record: CertificateRecord): Promise<string> {
  const url = buildVerificationUrl(record.referenceNumber);
  const qrDataUrl = await generateQrDataUrl(url, 840);
  const qrImage = await loadImage(qrDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1540;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas rendering context unavailable.');
  }

  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer frame border
  ctx.strokeStyle = '#D5DFDA';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Top dark forest green corporate header
  ctx.fillStyle = '#0B3B2E';
  ctx.fillRect(24, 24, canvas.width - 48, 210);

  // Orange accent bar beneath header
  ctx.fillStyle = '#E85D04';
  ctx.fillRect(24, 234, canvas.width - 48, 10);

  // Brand text in header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('InternVerify', canvas.width / 2, 118);

  ctx.fillStyle = '#B7D4C8';
  ctx.font = '500 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Where Data Meets Intelligence', canvas.width / 2, 168);

  // Demo notice strip
  ctx.fillStyle = '#FFF3E8';
  ctx.fillRect(24, 244, canvas.width - 48, 66);
  ctx.fillStyle = '#B44304';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('DEMO — NOT AN OFFICIAL VERIFICATION SERVICE', canvas.width / 2, 286);

  // QR Container frame
  const qrBoxSize = 740;
  const qrBoxX = (canvas.width - qrBoxSize) / 2;
  const qrBoxY = 360;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0B3B2E';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

  const qrPad = 30;
  ctx.drawImage(qrImage, qrBoxX + qrPad, qrBoxY + qrPad, qrBoxSize - qrPad * 2, qrBoxSize - qrPad * 2);

  // Reference number directly underneath QR code
  ctx.fillStyle = '#0B3B2E';
  ctx.font = '700 50px "JetBrains Mono", monospace';
  ctx.fillText(record.referenceNumber, canvas.width / 2, qrBoxY + qrBoxSize + 84);

  // Candidate name & position
  ctx.fillStyle = '#111C18';
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(record.fullName, canvas.width / 2, qrBoxY + qrBoxSize + 150);

  ctx.fillStyle = '#4A5D55';
  ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText(record.position, canvas.width / 2, qrBoxY + qrBoxSize + 196);

  // Divider line
  ctx.strokeStyle = '#E2E9E5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 1345);
  ctx.lineTo(canvas.width - 120, 1345);
  ctx.stroke();

  // Verification URL & expiry metadata
  ctx.fillStyle = '#4A5D55';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  const truncatedUrl = url.length > 74 ? `${url.slice(0, 71)}...` : url;
  ctx.fillText(truncatedUrl, canvas.width / 2, 1396);

  ctx.fillStyle = '#62766E';
  ctx.font = '400 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `Demo Expiry: ${formatDisplayDate(record.expiryDate)}  ·  Scan to open read-only demonstration record`,
    canvas.width / 2,
    1446
  );

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadQrPng(record: CertificateRecord): Promise<void> {
  const pngUrl = await generateQrCardPngDataUrl(record);
  const link = document.createElement('a');
  link.href = pngUrl;
  link.download = `QR-${record.referenceNumber}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a high-resolution print-ready A4 PDF verification sheet containing
 * the candidate's unique QR code, reference number underneath, and full demonstration metadata.
 */
export async function downloadQrPdf(record: CertificateRecord): Promise<void> {
  const url = buildVerificationUrl(record.referenceNumber);
  const qrDataUrl = await generateQrDataUrl(url, 960);
  const effectiveStatus = getEffectiveStatus(record).toUpperCase();

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();

  // Header band
  pdf.setFillColor(11, 59, 46); // #0B3B2E
  pdf.rect(0, 0, pageWidth, 36, 'F');

  // Orange accent line
  pdf.setFillColor(232, 93, 4); // #E85D04
  pdf.rect(0, 36, pageWidth, 2, 'F');

  // Company title & tagline
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('InternVerify', 18, 17);

  pdf.setTextColor(196, 222, 212);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  pdf.text('Where Data Meets Intelligence', 18, 25);

  // Persistent Demo Disclaimer Box
  pdf.setFillColor(255, 243, 232);
  pdf.setDrawColor(232, 93, 4);
  pdf.setLineWidth(0.4);
  pdf.rect(18, 46, pageWidth - 36, 13, 'FD');

  pdf.setTextColor(180, 67, 4);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text(
    'DEMO — NOT AN OFFICIAL VERIFICATION SERVICE  |  EDUCATIONAL DEMONSTRATION RECORD',
    pageWidth / 2,
    54,
    { align: 'center' }
  );

  // High-resolution QR code frame
  const qrSize = 86;
  const qrX = (pageWidth - qrSize) / 2;
  const qrY = 69;

  pdf.setDrawColor(11, 59, 46);
  pdf.setLineWidth(0.6);
  pdf.rect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8, 'S');
  pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

  // Reference number directly underneath QR code
  pdf.setTextColor(11, 59, 46);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(19);
  pdf.text(record.referenceNumber, pageWidth / 2, qrY + qrSize + 15, { align: 'center' });

  pdf.setTextColor(80, 98, 91);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.text('Scan QR code to view live read-only demonstration record', pageWidth / 2, qrY + qrSize + 22, {
    align: 'center',
  });

  // Candidate Details Table
  const tableTop = 188;
  pdf.setDrawColor(213, 223, 218);
  pdf.setLineWidth(0.3);
  pdf.line(18, tableTop, pageWidth - 18, tableTop);

  const rows: [string, string][] = [
    ['Candidate Full Name', record.fullName],
    ['Candidate Email', record.email],
    ['Internship Position', record.position],
    ['Reference Number', record.referenceNumber],
    ['Internship Start Date', formatDisplayDate(record.startDate)],
    [
      'Internship Completion Date',
      record.endDate ? formatDisplayDate(record.endDate) : 'Ongoing / Not Applicable',
    ],
    ['Demonstration Expiry Date', formatDisplayDate(record.expiryDate)],
    ['Current Record Status', effectiveStatus],
    ['Unique Record ID', record.recordId],
  ];

  let y = tableTop + 9;
  for (const [label, value] of rows) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(74, 93, 85);
    pdf.text(label, 20, y);

    pdf.setFont(label.includes('Reference') || label.includes('Record ID') ? 'courier' : 'helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(17, 28, 24);
    pdf.text(value, 84, y);

    pdf.setDrawColor(235, 240, 238);
    pdf.line(18, y + 3.2, pageWidth - 18, y + 3.2);
    y += 9.5;
  }

  // Verification URL footer box
  pdf.setFillColor(244, 248, 246);
  pdf.rect(18, 276, pageWidth - 36, 12, 'F');
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(11, 59, 46);
  pdf.text(`Verification URL: ${url}`, 22, 283.5);

  pdf.save(`QR-${record.referenceNumber}.pdf`);
}
