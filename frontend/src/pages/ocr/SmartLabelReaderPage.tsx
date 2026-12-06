import React from 'react';
import { Link } from 'react-router-dom';
import { SmartLabelReaderPanel } from '@/components/ocr/SmartLabelReaderPanel';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ArrowLeft, ScanText, ShieldCheck } from 'lucide-react';

export const SmartLabelReaderPage: React.FC = () => {
  return (
    <div className="space-y-6 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-aubergine-border">
        <div className="space-y-1 text-left">
          <div className="flex items-center gap-2.5">
            <Link to="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft className="w-4 h-4 text-cyan" />}
                aria-label="Back to Main Dashboard"
              >
                Dashboard
              </Button>
            </Link>
            <Badge variant="cyan" size="sm">
              Module 7
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5 pt-1">
            <ScanText className="w-7 h-7 text-cyan" aria-hidden="true" />
            OCR Smart Label Reader
          </h1>
          <p className="text-sm text-silver-muted">
            Extract ingredients, nutrition facts, validated expiry dates, prices, and barcodes aloud without guessing missing details.
          </p>
        </div>

        <Badge variant="amethyst" size="md" className="gap-1.5 py-1.5 w-fit">
          <ShieldCheck className="w-4 h-4 text-cyan" aria-hidden="true" />
          <span>Strict Date Validation</span>
        </Badge>
      </div>

      <SmartLabelReaderPanel />
    </div>
  );
};
