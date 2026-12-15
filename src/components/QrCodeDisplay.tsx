import { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { generateQrDataUrl } from '../lib/qrExport';
import { buildVerificationUrl } from '../types/certificate';

interface QrCodeDisplayProps {
  referenceNumber: string;
  size?: number;
  className?: string;
}

export function QrCodeDisplay({
  referenceNumber,
  size = 220,
  className = '',
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const verificationUrl = buildVerificationUrl(referenceNumber);
    setFailed(false);

    generateQrDataUrl(verificationUrl, Math.max(size * 2, 480))
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [referenceNumber, size]);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        className="bg-white border border-[#0B3B2E]/20 rounded-xl p-3 flex items-center justify-center"
        style={{ width: size + 24, height: size + 24 }}
      >
        {dataUrl && !failed ? (
          <img
            src={dataUrl}
            alt={`Unique verification QR code for ${referenceNumber}`}
            width={size}
            height={size}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain block"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#5A6F66] gap-2">
            <QrCode className="w-10 h-10 opacity-40" />
            <span className="text-xs font-mono">
              {failed ? 'QR unavailable' : 'Generating QR…'}
            </span>
          </div>
        )}
      </div>
      <p className="mt-3 font-mono text-sm font-semibold tracking-wider text-[#0B3B2E] tabular-nums">
        {referenceNumber}
      </p>
    </div>
  );
}
