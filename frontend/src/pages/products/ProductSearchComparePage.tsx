import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductDetail } from '@/services/productsApi';
import { ProductSearchPanel } from '@/components/products/ProductSearchPanel';
import { ProductComparisonPanel } from '@/components/products/ProductComparisonPanel';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ArrowLeft, Search, GitCompare, ShieldCheck } from 'lucide-react';

interface ProductSearchComparePageProps {
  defaultTab?: 'search' | 'compare';
}

export const ProductSearchComparePage: React.FC<ProductSearchComparePageProps> = ({
  defaultTab = 'search',
}) => {
  const [tab, setTab] = useState<'search' | 'compare'>(defaultTab);
  const [selectedA, setSelectedA] = useState<ProductDetail | null>(null);
  const [selectedB, setSelectedB] = useState<ProductDetail | null>(null);

  const handleSelectForCompare = (slot: 'A' | 'B', product: ProductDetail) => {
    if (slot === 'A') setSelectedA(product);
    else setSelectedB(product);
  };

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
              Module 8
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5 pt-1">
            {tab === 'search' ? (
              <Search className="w-7 h-7 text-cyan" aria-hidden="true" />
            ) : (
              <GitCompare className="w-7 h-7 text-cyan" aria-hidden="true" />
            )}
            Product Search &amp; Comparison
          </h1>
          <p className="text-sm text-silver-muted">
            Search scanned products by text or voice and compare nutrition, ingredients, and prices accurately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={tab === 'search' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab('search')}
            leftIcon={<Search className="w-4 h-4" />}
          >
            Search
          </Button>
          <Button
            variant={tab === 'compare' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab('compare')}
            leftIcon={<GitCompare className="w-4 h-4" />}
          >
            Compare
          </Button>
          <Badge variant="amethyst" size="md" className="gap-1.5 py-1.5 hidden md:inline-flex">
            <ShieldCheck className="w-4 h-4 text-cyan" aria-hidden="true" />
            <span>Unit-Safe Comparison</span>
          </Badge>
        </div>
      </div>

      {tab === 'search' ? (
        <ProductSearchPanel
          selectedA={selectedA}
          selectedB={selectedB}
          onSelectForCompare={handleSelectForCompare}
          onGoToCompare={() => setTab('compare')}
        />
      ) : (
        <ProductComparisonPanel initialProductA={selectedA} initialProductB={selectedB} />
      )}
    </div>
  );
};
