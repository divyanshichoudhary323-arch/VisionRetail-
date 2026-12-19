import React, { useState, useEffect, useCallback } from 'react';
import {
  searchProductsApi,
  compareProductsApi,
  ProductDetail,
  ProductComparisonResponse,
} from '@/services/productsApi';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { getLocalPreferences } from '@/services/userPreferences';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  GitCompare,
  Volume2,
  VolumeX,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Languages,
  Loader2,
  ShieldAlert,
} from 'lucide-react';

interface ProductComparisonPanelProps {
  initialProductA?: ProductDetail | null;
  initialProductB?: ProductDetail | null;
}

export const ProductComparisonPanel: React.FC<ProductComparisonPanelProps> = ({
  initialProductA,
  initialProductB,
}) => {
  const [catalog, setCatalog] = useState<ProductDetail[]>([]);
  const [productAId, setProductAId] = useState<number | ''>(initialProductA?.id || '');
  const [productBId, setProductBId] = useState<number | ''>(initialProductB?.id || '');
  const [language, setLanguage] = useState<'en-US' | 'hi-IN'>(() => getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US');
  const [comparison, setComparison] = useState<ProductComparisonResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { announce } = useLiveAnnouncer();
  const {
    isSupported: ttsSupported,
    isSpeaking,
    isPreparingSpeech,
    speechError,
    autoSpeak,
    voices,
    speak,
    stopSpeaking,
    prepareHindi,
  } = useTextToSpeech();
  const isHindi = language === 'hi-IN';
  const hasHindiVoice = voices.some((voice) =>
    voice.lang.toLowerCase().replace('_', '-').startsWith('hi')
  );
  const t = (english: string, hindi: string) => isHindi ? hindi : english;

  useEffect(() => {
    const onLang = (e: Event) => setLanguage((e as CustomEvent<'en-US' | 'hi-IN'>).detail);
    window.addEventListener('vr:language', onLang);
    return () => window.removeEventListener('vr:language', onLang);
  }, []);

  useEffect(() => {
    searchProductsApi('', 'text')
      .then((res) => {
        setCatalog(res.results);
        if (!productAId && res.results.length >= 2) {
          setProductAId(initialProductA?.id || res.results[res.results.length - 1].id);
          setProductBId(initialProductB?.id || res.results[res.results.length - 2].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialProductA?.id) setProductAId(initialProductA.id);
  }, [initialProductA]);

  useEffect(() => {
    if (initialProductB?.id) setProductBId(initialProductB.id);
  }, [initialProductB]);

  const runComparison = useCallback(async (selectedLanguage: 'en-US' | 'hi-IN' = language) => {
    if (!productAId || !productBId) {
      setErrorMsg(selectedLanguage === 'hi-IN'
        ? 'तुलना करने के लिए दो उत्पाद चुनें।'
        : 'Please select two products to compare.');
      return;
    }
    if (productAId === productBId) {
      const msg = selectedLanguage === 'hi-IN'
        ? 'तुलना करने के लिए दो अलग-अलग उत्पाद चुनें।'
        : 'Please select two different products to compare.';
      setErrorMsg(msg);
      announce(msg, 'assertive');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    stopSpeaking();

    try {
      const res = await compareProductsApi(Number(productAId), Number(productBId), selectedLanguage);
      setComparison(res);
      setLoading(false);
      if (selectedLanguage === 'hi-IN' && !hasHindiVoice) {
        void prepareHindi(res.spoken_summary);
      }
      if ((ttsSupported || selectedLanguage === 'hi-IN') && autoSpeak) {
        speak(res.spoken_summary, selectedLanguage);
      }
      announce(res.spoken_summary, 'assertive');
    } catch (err: any) {
      setLoading(false);
      const msg = err?.message
        ? (selectedLanguage === 'hi-IN' && !/[^\x00-\x7F]/.test(err.message)
          ? `तुलना विफल रही: ${err.message}`
          : err.message)
        : (selectedLanguage === 'hi-IN'
          ? 'तुलना विफल रही। कृपया पुनः प्रयास करें।'
          : 'Comparison failed. Please try again.');
      setErrorMsg(msg);
      announce(msg, 'assertive');
    }
  }, [announce, autoSpeak, hasHindiVoice, language, prepareHindi, productAId, productBId, speak, stopSpeaking, ttsSupported]);

  const handleLanguageChange = (nextLanguage: 'en-US' | 'hi-IN') => {
    setLanguage(nextLanguage);
    if (comparison && productAId && productBId && productAId !== productBId) {
      void runComparison(nextLanguage);
    }
  };

  return (
    <div className="space-y-6">
      {/* Product Selectors & Language Bar */}
      <Card className="p-5 border-amethyst/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-cyan" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">
              {t('Select Two Products to Compare', 'तुलना करने के लिए दो उत्पाद चुनें')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Languages className="w-4 h-4 text-cyan" aria-hidden="true" />
            <div className="flex items-center gap-1 p-1 rounded-lg bg-jet border border-aubergine-border">
              <button
                type="button"
                onClick={() => handleLanguageChange('en-US')}
                aria-pressed={language === 'en-US'}
                className={`px-2.5 py-1 text-xs font-semibold rounded ${
                  language === 'en-US' ? 'bg-amethyst text-white' : 'text-silver-muted hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('hi-IN')}
                aria-pressed={language === 'hi-IN'}
                className={`px-2.5 py-1 text-xs font-semibold rounded ${
                  language === 'hi-IN' ? 'bg-amethyst text-white' : 'text-silver-muted hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
          <div className="space-y-1.5">
            <label htmlFor="compare-product-a" className="text-xs font-bold uppercase text-silver-muted block">
              {t('Product A', 'उत्पाद A')}
            </label>
            <select
              id="compare-product-a"
              value={productAId}
              onChange={(e) => setProductAId(e.target.value ? Number(e.target.value) : '')}
              className="w-full min-h-[46px] bg-jet-surface text-silver border border-aubergine-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-cyan focus:outline-none"
            >
              <option value="">
                {t('-- Select Product A --', '-- उत्पाद A चुनें --')}
              </option>
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.product_name} {p.price ? `(${p.price})` : '(No price)'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="compare-product-b" className="text-xs font-bold uppercase text-silver-muted block">
              {t('Product B', 'उत्पाद B')}
            </label>
            <select
              id="compare-product-b"
              value={productBId}
              onChange={(e) => setProductBId(e.target.value ? Number(e.target.value) : '')}
              className="w-full min-h-[46px] bg-jet-surface text-silver border border-aubergine-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-cyan focus:outline-none"
            >
              <option value="">
                {t('-- Select Product B --', '-- उत्पाद B चुनें --')}
              </option>
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.product_name} {p.price ? `(${p.price})` : '(No price)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="accent"
            size="lg"
            onClick={() => void runComparison()}
            isLoading={loading}
            disabled={!productAId || !productBId}
            leftIcon={<GitCompare className="w-5 h-5 text-jet" aria-hidden="true" />}
          >
            {t('Compare Products', 'उत्पादों की तुलना करें')}
          </Button>
        </div>
      </Card>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium flex items-center gap-2 text-left"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && (
        <div className="py-10 flex flex-col items-center gap-3 text-silver" aria-live="polite">
          <Loader2 className="w-8 h-8 animate-spin text-cyan" aria-hidden="true" />
          <span className="text-sm font-semibold">
            {t('Evaluating compatibility & comparing products...', 'संगतता का मूल्यांकन और उत्पादों की तुलना हो रही है...')}
          </span>
        </div>
      )}

      {comparison && !loading && (
        <div aria-live="polite" className="space-y-6 text-left">
          {/* Missing Data Alerts */}
          {comparison.missing_data_notes.length > 0 && (
            <Card className="border-marigold/60 bg-marigold-soft p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-marigold font-bold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('Missing Data Notice (No Values Invented)', 'अनुपलब्ध डेटा सूचना (कोई अनुमानित मान नहीं)')}</span>
              </div>
              <ul className="list-disc list-inside text-xs text-silver space-y-0.5">
                {comparison.missing_data_notes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </Card>
          )}

          {/* Price Comparison */}
          <Card className="p-5 border-aubergine-border space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-cyan" aria-hidden="true" />
                {t('Price Comparison', 'मूल्य तुलना')}
              </h3>
              <Badge variant={comparison.price_comparison.comparable ? 'cyan' : 'warning'} size="sm">
                {comparison.price_comparison.comparable
                  ? t('Reliable Price Match', 'विश्वसनीय मूल्य मिलान')
                  : t('Unavailable / Incomparable', 'अनुपलब्ध / तुलनीय नहीं')}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="text-xs text-silver-muted block">{comparison.product_a.product_name}</span>
                <span className="text-lg font-bold text-white">
                  {comparison.price_comparison.price_a || t('Price not available', 'मूल्य उपलब्ध नहीं')}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="text-xs text-silver-muted block">{comparison.product_b.product_name}</span>
                <span className="text-lg font-bold text-white">
                  {comparison.price_comparison.price_b || t('Price not available', 'मूल्य उपलब्ध नहीं')}
                </span>
              </div>
            </div>

            <p className="text-sm font-semibold text-cyan">
              {comparison.price_comparison.difference_text || comparison.price_comparison.reason}
            </p>
          </Card>

          {/* Nutritional Comparison with Unit Compatibility */}
          <Card className="p-5 border-aubergine-border space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">
                  {t('Nutritional Comparison', 'पोषण संबंधी तुलना')}
                </h3>
                <p className="text-xs text-silver-muted mt-0.5">
                  {comparison.nutritional_comparison.comparison_basis}
                </p>
              </div>
              <Badge variant={comparison.nutritional_comparison.compatible ? 'cyan' : 'warning'} size="md">
                {comparison.nutritional_comparison.compatible
                  ? comparison.nutritional_comparison.normalized
                    ? t('Unit-Normalized (Per 100)', 'इकाई-सामान्यीकृत (प्रति 100)')
                    : t('Direct Match', 'सीधी मिलान')
                  : t('Incompatible Units / Missing Data', 'असंगत इकाइयाँ / अनुपलब्ध डेटा')}
              </Badge>
            </div>

            {!comparison.nutritional_comparison.compatible && comparison.nutritional_comparison.incompatibility_reason && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-marigold-soft border border-marigold text-marigold text-xs font-semibold flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{comparison.nutritional_comparison.incompatibility_reason}</span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-aubergine-border text-xs uppercase text-silver-muted">
                    <th className="py-2.5 px-3 text-left">{t('Nutrient', 'पोषक तत्व')}</th>
                    <th className="py-2.5 px-3 text-left">{comparison.product_a.product_name}</th>
                    <th className="py-2.5 px-3 text-left">{comparison.product_b.product_name}</th>
                    <th className="py-2.5 px-3 text-left">{t('Comparison', 'तुलना')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-aubergine-border/60">
                  {comparison.nutritional_comparison.rows.map((row) => (
                    <tr key={row.nutrient} className="hover:bg-jet/40">
                      <td className="py-2.5 px-3 font-semibold text-white">{row.nutrient}</td>
                      <td className="py-2.5 px-3 text-silver">
                        {comparison.nutritional_comparison.normalized && row.normalized_a
                          ? `${row.normalized_a} (${t('raw', 'कच्चा')}: ${row.value_a})`
                          : row.value_a || t('Not available', 'उपलब्ध नहीं')}
                      </td>
                      <td className="py-2.5 px-3 text-silver">
                        {comparison.nutritional_comparison.normalized && row.normalized_b
                          ? `${row.normalized_b} (${t('raw', 'कच्चा')}: ${row.value_b})`
                          : row.value_b || t('Not available', 'उपलब्ध नहीं')}
                      </td>
                      <td className={`py-2.5 px-3 text-xs font-medium ${row.comparable ? 'text-cyan' : 'text-silver-dark italic'}`}>
                        {row.difference_note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Ingredients & Allergens Comparison */}
          <Card className="p-5 border-aubergine-border space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-cyan" aria-hidden="true" />
              {t('Ingredient & Allergen Comparison', 'सामग्री और एलर्जेन तुलना')}
            </h3>

            {comparison.ingredient_comparison.missing_note && (
              <p className="text-xs text-marigold font-medium">
                {comparison.ingredient_comparison.missing_note}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-jet border border-aubergine-border space-y-2">
                <span className="font-bold text-white block">
                  {t(`${comparison.product_a.product_name} Allergens`, `${comparison.product_a.product_name} एलर्जेन`)}
                </span>
                {comparison.ingredient_comparison.allergens_a.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {comparison.ingredient_comparison.allergens_a.map((a) => (
                      <Badge key={a} variant="warning" size="sm" className="gap-1">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" /> {a}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-silver-muted italic">{t('None listed', 'कोई सूचीबद्ध नहीं')}</span>
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-jet border border-aubergine-border space-y-2">
                <span className="font-bold text-white block">
                  {t(`${comparison.product_b.product_name} Allergens`, `${comparison.product_b.product_name} एलर्जेन`)}
                </span>
                {comparison.ingredient_comparison.allergens_b.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {comparison.ingredient_comparison.allergens_b.map((a) => (
                      <Badge key={a} variant="warning" size="sm" className="gap-1">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" /> {a}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-silver-muted italic">{t('None listed', 'कोई सूचीबद्ध नहीं')}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="font-bold text-cyan block mb-1">{t('Shared Ingredients', 'साझा सामग्री')}</span>
                <p className="text-silver">
                  {comparison.ingredient_comparison.shared_ingredients.length > 0
                    ? comparison.ingredient_comparison.shared_ingredients.join(', ')
                    : t('None', 'कोई नहीं')}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="font-bold text-white block mb-1">
                  {t(`Only in ${comparison.product_a.product_name}`, `केवल ${comparison.product_a.product_name} में`)}
                </span>
                <p className="text-silver-muted">
                  {comparison.ingredient_comparison.has_data_a
                    ? comparison.ingredient_comparison.unique_to_a.join(', ') || t('None', 'कोई नहीं')
                    : t('Not available', 'उपलब्ध नहीं')}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-jet border border-aubergine-border">
                <span className="font-bold text-white block mb-1">
                  {t(`Only in ${comparison.product_b.product_name}`, `केवल ${comparison.product_b.product_name} में`)}
                </span>
                <p className="text-silver-muted">
                  {comparison.ingredient_comparison.has_data_b
                    ? comparison.ingredient_comparison.unique_to_b.join(', ') || t('None', 'कोई नहीं')
                    : t('Not available', 'उपलब्ध नहीं')}
                </p>
              </div>
            </div>
          </Card>

          {/* Spoken Comparison Summary */}
          <Card className="p-5 border-cyan/50 bg-jet-surface space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                {t('Spoken Comparison Summary', 'बोली गई तुलना सारांश')}
              </span>
              <span className="text-[11px] font-mono text-silver-muted">
                {comparison.detected_language}
              </span>
            </div>
            <p className="text-sm text-silver italic">"{comparison.spoken_summary}"</p>
            {speechError && (
              <p role="status" className="text-sm text-marigold" aria-live="polite">
                {speechError}
              </p>
            )}
            {isPreparingSpeech && (
              <p role="status" className="text-sm text-silver-muted" aria-live="polite">
                {t(
                  'Preparing Hindi speech (the voice model downloads on first use)...',
                  'हिंदी भाषण तैयार हो रहा है (पहली बार आवाज़ का मॉडल डाउनलोड होगा)...'
                )}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => speak(comparison.spoken_summary, language)}
                disabled={(!ttsSupported && !isHindi) || isPreparingSpeech}
                leftIcon={<Volume2 className="w-4 h-4 text-cyan" aria-hidden="true" />}
              >
                {t('Speak Comparison Summary', 'तुलना सारांश सुनें')}
              </Button>
              {isSpeaking && (
                <Button
                  variant="warning"
                  size="md"
                  onClick={stopSpeaking}
                  leftIcon={<VolumeX className="w-4 h-4" aria-hidden="true" />}
                >
                  {t('Stop Speaking', 'बोलना बंद करें')}
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
