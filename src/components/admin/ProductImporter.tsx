import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  FileSpreadsheet,
  Link2,
  Sparkles,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  defaultUrlConnector,
  downloadSampleCsv,
  parseProductsCsv,
} from '../../lib/importUtils';
import {
  clearDemoProductsFromDb,
  importCsvRowsToDb,
  seedDemoProductsToDb,
  type ImportSummary,
} from '../../lib/importService';
import { createProductInDb } from '../../lib/productService';
import type { CategoryRecord, Product, ProductStatus } from '../../types/product';

interface ProductImporterProps {
  categories: CategoryRecord[];
  existingProducts: Product[];
  onImportComplete: () => Promise<void>;
}

export default function ProductImporter({
  categories,
  existingProducts,
  onImportComplete,
}: ProductImporterProps) {
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvReport, setCsvReport] = useState<ImportSummary | null>(null);

  const [sourceUrl, setSourceUrl] = useState('');
  const [urlNotice, setUrlNotice] = useState('');
  const [urlAllowed, setUrlAllowed] = useState(true);
  const [draftName, setDraftName] = useState('');
  const [draftBrand, setDraftBrand] = useState('');
  const [draftCategoryId, setDraftCategoryId] = useState(categories[0]?.id ?? '');
  const [draftPrice, setDraftPrice] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftStatus, setDraftStatus] = useState<ProductStatus>('draft');
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftResult, setDraftResult] = useState('');

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoMessage, setDemoMessage] = useState('');

  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportingCsv(true);
    setCsvReport(null);

    try {
      const text = await file.text();
      const parsed = parseProductsCsv(text);
      const existingNames = existingProducts.map((p) => p.name);
      const summary = await importCsvRowsToDb(
        parsed.validRows,
        parsed.errors,
        categories,
        existingNames
      );
      setCsvReport(summary);
      if (summary.importedCount > 0) {
        await onImportComplete();
      }
    } catch (err) {
      setCsvReport({
        totalRows: 0,
        importedCount: 0,
        skippedDuplicates: 0,
        errors: [err instanceof Error ? err.message : 'CSV import failed.'],
      });
    } finally {
      setImportingCsv(false);
      event.target.value = '';
    }
  };

  const handleCheckUrl = async () => {
    setDraftResult('');
    const result = await defaultUrlConnector.fetchDraftFromUrl(sourceUrl);
    setUrlAllowed(result.allowed);
    setUrlNotice(result.message);
    if (result.allowed) {
      if (result.suggestedName) setDraftName(result.suggestedName);
      if (result.suggestedBrand) setDraftBrand(result.suggestedBrand);
    }
  };

  const handleSaveManualDraft = async (event: FormEvent) => {
    event.preventDefault();
    setDraftResult('');
    const numericPrice = Number(draftPrice);
    if (!draftName.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setDraftResult('Please enter a valid product title and price.');
      return;
    }

    const isDuplicate = existingProducts.some(
      (p) => p.name.toLowerCase().trim() === draftName.toLowerCase().trim()
    );
    if (isDuplicate) {
      setDraftResult(`"${draftName}" already exists in your catalog.`);
      return;
    }

    setSavingDraft(true);
    try {
      await createProductInDb({
        name: draftName.trim(),
        description: draftDescription.trim(),
        categoryId: draftCategoryId || categories[0]?.id || '',
        price: numericPrice,
        discountedPrice: null,
        stock: 10,
        sizes: [],
        colors: [],
        brand: draftBrand.trim() || 'MANSHALA',
        tags: ['imported'],
        status: draftStatus,
        featured: false,
        imageUrls: draftImageUrl.trim() ? [draftImageUrl.trim()] : [],
      });
      setSourceUrl('');
      setDraftName('');
      setDraftBrand('');
      setDraftPrice('');
      setDraftImageUrl('');
      setDraftDescription('');
      await onImportComplete();
      setDraftResult(
        `Saved "${draftName.trim()}" as ${draftStatus}. Review it anytime in the Products tab!`
      );
    } catch (err) {
      setDraftResult(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSeedDemo = async () => {
    setDemoLoading(true);
    setDemoMessage('');
    try {
      const added = await seedDemoProductsToDb(
        categories,
        existingProducts.map((p) => p.name)
      );
      await onImportComplete();
      setDemoMessage(
        added > 0
          ? `Added ${added} demo products (flagged is_demo: true).`
          : 'All demo products are already in your database.'
      );
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Demo seeding failed.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleClearDemo = async () => {
    setDemoLoading(true);
    setDemoMessage('');
    try {
      await clearDemoProductsFromDb();
      await onImportComplete();
      setDemoMessage('Removed all demo products. Your real inventory was kept safe.');
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Clear demo failed.');
    } finally {
      setDemoLoading(false);
    }
  };

  const demoCount = existingProducts.filter((p) => p.isDemo).length;

  return (
    <div className="space-y-8">
      {/* 1. CSV Bulk Import */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bulk Catalog Import</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Import Products from CSV
            </h2>
            <p className="text-sm text-stone-500">
              Upload multiple products at once using our template. Duplicate
              product names are skipped automatically.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadSampleCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer w-fit shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download Sample CSV</span>
          </button>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-xl p-6 bg-stone-50 hover:bg-stone-100/80 transition-colors cursor-pointer text-center">
          <FileSpreadsheet className="w-7 h-7 text-stone-500 mb-2 stroke-[1.5]" />
          <span className="text-sm font-medium text-stone-800">
            {importingCsv ? 'Importing CSV rows...' : 'Click to upload a .csv file'}
          </span>
          <span className="text-xs text-stone-500 mt-1">
            Required columns: name, price · Separate multiple sizes/colors with |
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={importingCsv}
            onChange={handleCsvUpload}
            className="sr-only"
          />
        </label>

        {csvReport && (
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-4 font-medium text-stone-900">
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Imported: {csvReport.importedCount}
              </span>
              <span className="text-stone-600">
                Skipped duplicates: {csvReport.skippedDuplicates}
              </span>
              <span className="text-rose-700">
                Issues: {csvReport.errors.length}
              </span>
            </div>
            {csvReport.errors.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-rose-700 space-y-1 pt-1">
                {csvReport.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* 2. External URL Check + Manual Review Draft */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1 border-b border-stone-100 pb-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Link2 className="w-4 h-4" />
            <span>Permitted URL & Review</span>
          </div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Import & Review Before Publishing
          </h2>
          <p className="text-sm text-stone-500">
            Paste a product link to check integration eligibility, then review
            and edit details before saving as Draft or Published.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://example.com/products/brass-desk-lamp"
            className="flex-1 px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
          />
          <button
            type="button"
            onClick={handleCheckUrl}
            className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer shrink-0"
          >
            Check URL
          </button>
        </div>

        {urlNotice && (
          <div
            className={`p-3.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2 ${
              urlAllowed
                ? 'bg-stone-50 border-stone-200 text-stone-700'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{urlNotice}</span>
          </div>
        )}

        <form onSubmit={handleSaveManualDraft} className="space-y-4 pt-2">
          {draftResult && (
            <p className="p-3 text-xs sm:text-sm rounded-lg bg-stone-100 text-stone-800">
              {draftResult}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Product Title *"
              className="px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
            <input
              type="text"
              value={draftBrand}
              onChange={(e) => setDraftBrand(e.target.value)}
              placeholder="Brand / Supplier"
              className="px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
            <select
              value={draftCategoryId || categories[0]?.id || ''}
              onChange={(e) => setDraftCategoryId(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              required
              value={draftPrice}
              onChange={(e) => setDraftPrice(e.target.value)}
              placeholder="Price in ₹ *"
              className="px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
            <input
              type="url"
              value={draftImageUrl}
              onChange={(e) => setDraftImageUrl(e.target.value)}
              placeholder="Approved Image URL (optional)"
              className="sm:col-span-2 px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
            <textarea
              rows={2}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Product description..."
              className="sm:col-span-2 px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as ProductStatus)}
              className="px-3.5 py-2 text-sm border border-stone-200 rounded-lg"
            >
              <option value="draft">Save as Draft for Approval</option>
              <option value="published">Publish Immediately</option>
            </select>

            <button
              type="submit"
              disabled={savingDraft}
              className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer disabled:opacity-50"
            >
              {savingDraft ? 'Saving...' : 'Save Reviewed Product'}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Demo Catalog Seeding Controls */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Sparkles className="w-4 h-4" />
            <span>Demo Catalog ({demoCount} active)</span>
          </div>
          <h3 className="text-base font-semibold text-stone-900">
            Sample Products Flagged as Demo
          </h3>
          <p className="text-xs text-stone-500 max-w-xl">
            Populate your store with sample items for testing, and clear them in
            1 click before launching to real customers.
          </p>
          {demoMessage && (
            <p className="text-xs font-medium text-emerald-700 pt-1">
              {demoMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            disabled={demoLoading}
            onClick={handleSeedDemo}
            className="px-4 py-2 text-xs font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 cursor-pointer disabled:opacity-50"
          >
            Seed Demo Products
          </button>
          <button
            type="button"
            disabled={demoLoading || demoCount === 0}
            onClick={handleClearDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-stone-200 text-stone-700 rounded-lg hover:bg-rose-50 hover:text-rose-700 cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
}