import React, { useState, useEffect, useCallback } from 'react';
import {
  searchProductsApi,
  getProductDetailApi,
  ProductDetail,
  ProductSearchResponse,
} from '@/services/productsApi';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import {
  Search,
  Mic,
  MicOff,
  GitCompare,
  Info,
  AlertCircle,
  Volume2,
  VolumeX,
  Eye,
  ShieldAlert,
  Calendar,
  Barcode,
  Loader2,
  RotateCcw,
} from 'lucide-react';

interface ProductSearchPanelProps {
  selectedA?: ProductDetail | null;
  selectedB?: ProductDetail | null;
  onSelectForCompare?: (slot: 'A' | 'B', product: ProductDetail) => void;
  onGoToCompare?: () => void;
}

export const ProductSearchPanel: React.FC<ProductSearchPanelProps> = ({
  selectedA,
  selectedB,
  onSelectForCompare,
  onGoToCompare,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [searchData, setSearchData] = useState<ProductSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeProduct, setActiveProduct] = useState<ProductDetail | null>(null);

  const { announce } = useLiveAnnouncer();
  const { isSupported: ttsSupported, isSpeaking, speak, stopSpeaking } = useTextToSpeech();

  const executeSearch = useCallback(
    async (searchTerm: string, mode: 'text' | 'voice' = 'text', cat: string = category) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await searchProductsApi(searchTerm, mode, cat);
        setSearchData(res);
        setLoading(false);
        const msg =
          res.total === 0
            ? res.empty_message || `No products found for ${searchTerm}.`
            : `Found ${res.total} product${res.total === 1 ? '' : 's'}${searchTerm ? ` for ${searchTerm}` : ''}.`;
        announce(msg, 'polite');
      } catch (err: any) {
        setLoading(false);
        const msg = err?.message || 'Failed to search products.';
        setErrorMsg(msg);
        announce(msg, 'assertive');
      }
    },
    [announce, category]
  );

  useEffect(() => {
    executeSearch('', 'text', 'all');
  }, [executeSearch]);

  const handleVoiceResult = useCallback(
    (transcript: string) => {
      if (transcript.trim()) {
        setQuery(transcript);
        executeSearch(transcript, 'voice', category);
      }
    },
    [category, executeSearch]
  );

  const handleVoiceError = useCallback(
    (err: string) => {
      setErrorMsg(err);
      announce(err, 'assertive');
    },
    [announce]
  );

  const {
    isSupported: sttSupported,
    isListening,
    startListening,
    stopListening,
  } = useSpeechRecognition({
    language: 'en-US',
    onResult: handleVoiceResult,
    onError: handleVoiceError,
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query, 'text', category);
  };

  const handleClearSearch = () => {
    setQuery('');
    setCategory('all');
    executeSearch('', 'text', 'all');
  };

  const handleOpenDetails = async (productId: number) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setActiveProduct(null);
    try {
      const detail = await getProductDetailApi(productId);
      setActiveProduct(detail);
      setDetailLoading(false);
      const summary = `${detail.product_name}. ${detail.price ? `Price ${detail.price}.` : 'Price not available.'} ${
        detail.allergens.length > 0 ? `Allergens: ${detail.allergens.join(', ')}.` : ''
      }`;
      announce(summary, 'polite');
    } catch (err: any) {
      setDetailLoading(false);
      setErrorMsg(err?.message || 'Could not load product details.');
      setDetailModalOpen(false);
    }
  };

  const speakProductDetails = (p: ProductDetail) => {
    const parts = [
      `${p.product_name}.`,
      p.category ? `Category: ${p.category}.` : '',
      p.price ? `Price: ${p.price}.` : 'Price not available.',
      p.expiry_date ? `Expiry date: ${p.expiry_date}.` : 'Expiry date not available.',
      p.allergens.length > 0 ? `Allergens: ${p.allergens.join(', ')}.` : 'No listed allergens.',
      p.ingredients.length > 0 ? `Ingredients: ${p.ingredients.join(', ')}.` : 'Ingredients not available.',
    ].filter(Boolean);
    if (ttsSupported) {
      speak(parts.join(' '), 'en-US');
    }
  };

  const categories = [
    'all',
    'Plant-Based Beverage',
    'Dairy & Refrigerated',
    'Breakfast & Grains',
    'Beverages & Coffee',
  ];

  return (
    <div className="space-y-6">
      {/* Data Source Transparency Notice */}
      <div
        role="note"
        className="p-3.5 rounded-xl bg-jet-surface border border-aubergine-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-silver-muted text-left"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-cyan shrink-0" aria-hidden="true" />
          <span>
            {searchData?.source_note ||
              'Searching stored & previously scanned product records (no invented stock or ratings).'}
          </span>
        </div>
        {(selectedA || selectedB) && onGoToCompare && (
          <Button
            variant="accent"
            size="sm"
            onClick={onGoToCompare}
            leftIcon={<GitCompare className="w-4 h-4 text-jet" aria-hidden="true" />}
          >
            Compare Selected ({selectedA ? 'A' : ''}{selectedA && selectedB ? ' & ' : ''}{selectedB ? 'B' : ''})
          </Button>
        )}
      </div>

      {/* Text & Voice Search Bar */}
      <Card className="p-5 border-amethyst/60 space-y-4">
        <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              id="product-search-input"
              type="text"
              placeholder="Search scanned products by name, ingredient, or barcode (e.g. 'low-fat milk', 'almond')..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              leftIcon={<Search className="w-5 h-5" aria-hidden="true" />}
              aria-label="Search products by text"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={loading}
              leftIcon={<Search className="w-4 h-4" aria-hidden="true" />}
            >
              Search
            </Button>

            <Button
              type="button"
              variant={isListening ? 'accent' : 'secondary'}
              size="md"
              onClick={() => {
                if (!sttSupported) {
                  const msg = 'Browser voice search is unavailable. Please type your search query.';
                  setErrorMsg(msg);
                  announce(msg, 'assertive');
                  return;
                }
                if (isListening) stopListening();
                else {
                  setErrorMsg(null);
                  startListening();
                  announce('Listening for product search query...', 'assertive');
                }
              }}
              leftIcon={
                !sttSupported ? (
                  <MicOff className="w-4 h-4 text-marigold" aria-hidden="true" />
                ) : (
                  <Mic className={`w-4 h-4 ${isListening ? 'text-jet animate-bounce' : 'text-cyan'}`} aria-hidden="true" />
                )
              }
              aria-label={isListening ? 'Stop voice search' : 'Search products by voice'}
            >
              {isListening ? 'Listening...' : 'Voice Search'}
            </Button>

            {(query || category !== 'all') && (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleClearSearch}
                leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
                aria-label="Reset search filters"
              >
                Reset
              </Button>
            )}
          </div>
        </form>

        {/* Category Filter Pills */}
        <div role="group" aria-label="Filter by product category" className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                executeSearch(query, 'text', cat);
              }}
              aria-pressed={category === cat}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                category === cat
                  ? 'bg-amethyst text-white border border-amethyst-light'
                  : 'bg-jet text-silver-muted hover:text-white border border-aubergine-border'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </Card>

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium flex items-center gap-2 text-left"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search Results */}
      {loading ? (
        <div className="py-12 flex flex-col items-center gap-3 text-silver" aria-live="polite">
          <Loader2 className="w-8 h-8 animate-spin text-cyan" aria-hidden="true" />
          <span className="text-sm font-semibold">Searching stored products...</span>
        </div>
      ) : searchData && searchData.results.length === 0 ? (
        <Card className="border-dashed border-2 border-aubergine-border p-10 text-center space-y-4">
          <Search className="w-10 h-10 text-silver-muted mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">No Matching Products Found</h3>
            <p className="text-sm text-silver-muted max-w-md mx-auto">
              {searchData.empty_message || `No products matched "${query}".`}
            </p>
          </div>
          <Button variant="primary" size="md" onClick={handleClearSearch}>
            Show All Scanned Products
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {searchData?.results.map((item) => {
            const isSelectedA = selectedA?.id === item.id;
            const isSelectedB = selectedB?.id === item.id;
            return (
              <Card
                key={item.id}
                className={`p-5 flex flex-col justify-between space-y-4 text-left ${
                  isSelectedA || isSelectedB ? 'border-cyan' : 'border-aubergine-border'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-white">{item.product_name}</h3>
                      <p className="text-xs text-silver-muted mt-0.5">
                        {item.category || 'Uncategorized'}
                      </p>
                    </div>
                    <Badge variant={item.is_simulated ? 'warning' : 'cyan'} size="sm">
                      {item.is_simulated ? 'Sample Scanned' : item.source_type}
                    </Badge>
                  </div>

                  {item.description && (
                    <p className="text-sm text-silver-muted leading-relaxed">{item.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant={item.price ? 'cyan' : 'outline'} size="sm">
                      {item.price ? `Price: ${item.price}` : 'Price: Not available'}
                    </Badge>
                    {item.nutritional_info?.serving_size && (
                      <Badge variant="default" size="sm">
                        Serving: {item.nutritional_info.serving_size}
                      </Badge>
                    )}
                    {item.allergens.map((alg) => (
                      <Badge key={alg} variant="warning" size="sm">
                        {alg}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-aubergine-border flex flex-wrap items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenDetails(item.id)}
                    leftIcon={<Eye className="w-4 h-4 text-cyan" aria-hidden="true" />}
                  >
                    Details
                  </Button>

                  {onSelectForCompare && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant={isSelectedA ? 'accent' : 'outline'}
                        size="sm"
                        onClick={() => onSelectForCompare('A', item)}
                        aria-pressed={isSelectedA}
                      >
                        {isSelectedA ? 'Product A ✓' : 'Set as A'}
                      </Button>
                      <Button
                        variant={isSelectedB ? 'accent' : 'outline'}
                        size="sm"
                        onClick={() => onSelectForCompare('B', item)}
                        aria-pressed={isSelectedB}
                      >
                        {isSelectedB ? 'Product B ✓' : 'Set as B'}
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Product Details Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => {
          stopSpeaking();
          setDetailModalOpen(false);
        }}
        title={activeProduct?.product_name || 'Product Details'}
        description={activeProduct?.category || 'Loading stored product record...'}
        footer={
          activeProduct && (
            <div className="flex flex-wrap items-center gap-2 w-full justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => speakProductDetails(activeProduct)}
                  disabled={!ttsSupported}
                  leftIcon={<Volume2 className="w-4 h-4 text-cyan" aria-hidden="true" />}
                >
                  Read Details Aloud
                </Button>
                {isSpeaking && (
                  <Button
                    variant="warning"
                    size="sm"
                    onClick={stopSpeaking}
                    leftIcon={<VolumeX className="w-4 h-4" aria-hidden="true" />}
                  >
                    Stop
                  </Button>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setDetailModalOpen(false)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {detailLoading ? (
          <div className="py-8 flex flex-col items-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-cyan" aria-hidden="true" />
            <span className="text-xs text-silver-muted">Loading details...</span>
          </div>
        ) : activeProduct ? (
          <div className="space-y-4 text-left text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="text-xs text-silver-muted block">Price</span>
                <span className="font-bold text-cyan">{activeProduct.price || 'Not available'}</span>
              </div>
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="text-xs text-silver-muted block flex items-center gap-1">
                  <Calendar className="w-3 h-3" aria-hidden="true" /> Expiry Date
                </span>
                <span className="font-bold text-white">{activeProduct.expiry_date || 'Not available'}</span>
              </div>
            </div>

            {activeProduct.barcode && (
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border flex items-center justify-between">
                <span className="text-xs text-silver-muted flex items-center gap-1.5">
                  <Barcode className="w-4 h-4 text-cyan" aria-hidden="true" /> Barcode
                </span>
                <span className="font-mono text-white font-semibold">{activeProduct.barcode}</span>
              </div>
            )}

            <div>
              <span className="text-xs font-bold uppercase text-silver-muted block mb-1.5">
                Allergens
              </span>
              {activeProduct.allergens.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeProduct.allergens.map((a) => (
                    <Badge key={a} variant="warning" size="sm" className="gap-1">
                      <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                      {a}
                    </Badge>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-silver-muted italic">None listed / Not detected</span>
              )}
            </div>

            <div>
              <span className="text-xs font-bold uppercase text-silver-muted block mb-1.5">
                Ingredients
              </span>
              {activeProduct.ingredients.length > 0 ? (
                <p className="text-xs text-silver leading-relaxed">
                  {activeProduct.ingredients.join(', ')}
                </p>
              ) : (
                <span className="text-xs text-silver-muted italic">Not available</span>
              )}
            </div>

            <div>
              <span className="text-xs font-bold uppercase text-silver-muted block mb-1.5">
                Nutritional Information
              </span>
              {activeProduct.nutritional_info ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {Object.entries(activeProduct.nutritional_info).map(([k, v]) => (
                    <div key={k} className="p-2 rounded bg-jet border border-aubergine-border">
                      <span className="text-silver-muted capitalize block text-[11px]">
                        {k.replace('_', ' ')}
                      </span>
                      <span className="font-semibold text-white">{v || 'Not available'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-silver-muted italic">Not available</span>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
