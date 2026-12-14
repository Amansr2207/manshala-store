import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, X, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createProductInDb,
  updateProductInDb,
  uploadProductImages,
} from '../../lib/productService';
import type { CategoryRecord, Product, ProductStatus } from '../../types/product';

interface PreviewFile {
  file: File;
  previewUrl: string;
}

interface ProductUploaderProps {
  categories: CategoryRecord[];
  editingProduct: Product | null;
  onCancelEdit: () => void;
  onProductSaved: () => Promise<void>;
}

function splitCommaList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function ProductUploader({
  categories,
  editingProduct,
  onCancelEdit,
  onProductSaved,
}: ProductUploaderProps) {
  const { user } = useAuth();

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('MANSHALA');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProductStatus>('published');
  const [featured, setFeatured] = useState(true);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setErrorMsg('');
    setSuccessMsg('');
    setPreviews([]);

    if (editingProduct) {
      const currentImages =
        editingProduct.images && editingProduct.images.length > 0
          ? editingProduct.images
          : editingProduct.image
            ? [editingProduct.image]
            : [];

      setExistingImages(currentImages);
      setName(editingProduct.name);
      setBrand(editingProduct.brand);
      setCategoryId(editingProduct.categoryId ?? categories[0]?.id ?? '');
      setPrice(String(editingProduct.price));
      setDiscountPrice(
        editingProduct.discountPrice ? String(editingProduct.discountPrice) : ''
      );
      setStock(String(editingProduct.stock));
      setSizesInput((editingProduct.sizes ?? []).join(', '));
      setColorsInput((editingProduct.colors ?? []).join(', '));
      setTagsInput((editingProduct.tags ?? []).join(', '));
      setDescription(editingProduct.description);
      setStatus(editingProduct.status ?? 'published');
      setFeatured(Boolean(editingProduct.featured));
    } else {
      setExistingImages([]);
      setName('');
      setBrand('MANSHALA');
      setCategoryId((prev) => prev || categories[0]?.id || '');
      setPrice('');
      setDiscountPrice('');
      setStock('10');
      setSizesInput('');
      setColorsInput('');
      setTagsInput('');
      setDescription('');
      setStatus('published');
      setFeatured(true);
    }
  }, [editingProduct, categories]);

  const handleFilePick = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    setErrorMsg('');

    const validFiles: PreviewFile[] = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Please select image files only (JPG, PNG, or WebP).');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" is larger than 5 MB. Pick a smaller image.`);
        continue;
      }
      validFiles.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPreviews((prev) => [...prev, ...validFiles]);
    event.target.value = '';
  };

  const handleRemoveExisting = (indexToRemove: number) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleRemovePreview = (indexToRemove: number) => {
    setPreviews((prev) => {
      const target = prev[indexToRemove];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== indexToRemove);
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setErrorMsg('');
    setSuccessMsg('');

    const numericPrice = Number(price);
    const numericDiscount = discountPrice ? Number(discountPrice) : null;
    const numericStock = Number(stock);

    if (!name.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setErrorMsg('Please enter a valid product name and price.');
      return;
    }

    if (numericDiscount !== null && numericDiscount >= numericPrice) {
      setErrorMsg('Discounted price should be lower than the regular price.');
      return;
    }

    if (existingImages.length + previews.length === 0) {
      setErrorMsg('Please keep or select at least 1 product photo.');
      return;
    }

    setSaving(true);
    try {
      const newFiles = previews.map((p) => p.file);
      const uploadedUrls =
        newFiles.length > 0 ? await uploadProductImages(newFiles, user.id) : [];

      const finalImages = [...existingImages, ...uploadedUrls];
      const resolvedCategoryId = categoryId || categories[0]?.id || '';

      const payload = {
        name: name.trim(),
        description: description.trim(),
        categoryId: resolvedCategoryId,
        price: numericPrice,
        discountedPrice: numericDiscount,
        stock: Number.isNaN(numericStock) ? 0 : Math.max(0, numericStock),
        sizes: splitCommaList(sizesInput),
        colors: splitCommaList(colorsInput),
        brand: brand.trim() || 'MANSHALA',
        tags: splitCommaList(tagsInput),
        status,
        featured,
        imageUrls: finalImages,
      };

      if (editingProduct) {
        await updateProductInDb(editingProduct.id, payload);
        await onProductSaved();
        onCancelEdit();
      } else {
        await createProductInDb(payload);
        previews.forEach((p) => URL.revokeObjectURL(p.previewUrl));
        setPreviews([]);
        setName('');
        setPrice('');
        setDiscountPrice('');
        setSizesInput('');
        setColorsInput('');
        setTagsInput('');
        setDescription('');
        await onProductSaved();
        setSuccessMsg(
          status === 'published'
            ? 'Product published! It is now live on your storefront.'
            : 'Saved as Draft.'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            {editingProduct ? `Edit: ${editingProduct.name}` : 'Post a New Product'}
          </h2>
          <p className="text-sm text-stone-500">
            {editingProduct
              ? 'Update details, swap photos, or adjust pricing below.'
              : 'Pick photos from your device, preview them, and publish straight to your store.'}
          </p>
        </div>

        {editingProduct && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-2 text-xs font-medium text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200 cursor-pointer w-fit"
          >
            Cancel Editing
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 text-xs sm:text-sm bg-rose-50 border border-rose-200 text-rose-800 rounded-lg">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 text-xs sm:text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Product Photos
          </label>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-2xl p-6 text-center bg-stone-50 hover:bg-stone-100/80 transition-colors cursor-pointer">
            <ImagePlus className="w-8 h-8 text-stone-500 mb-2 stroke-[1.5]" />
            <span className="text-sm font-medium text-stone-800">
              Click to add product photos
            </span>
            <span className="text-xs text-stone-500 mt-1">
              JPG, PNG or WebP (max 5 MB each)
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilePick}
              className="sr-only"
            />
          </label>

          {(existingImages.length > 0 || previews.length > 0) && (
            <div className="grid grid-cols-2 gap-3">
              {existingImages.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 bg-stone-100"
                >
                  <img
                    src={url}
                    alt={`Saved photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-medium bg-stone-900/85 text-white rounded">
                      Cover Photo
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveExisting(index)}
                    aria-label="Remove existing photo"
                    className="absolute top-2 right-2 p-1 rounded-full bg-white/90 text-stone-800 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {previews.map((item, index) => (
                <div
                  key={item.previewUrl}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-amber-300 bg-stone-100"
                >
                  <img
                    src={item.previewUrl}
                    alt={`New preview ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {existingImages.length === 0 && index === 0 && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-medium bg-stone-900/85 text-white rounded">
                      Cover Photo
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePreview(index)}
                    aria-label="Remove new photo"
                    className="absolute top-2 right-2 p-1 rounded-full bg-white/90 text-stone-800 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Handcrafted Terracotta Lamp"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Category
              </label>
              <select
                value={categoryId || categories[0]?.id || ''}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Brand
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="MANSHALA Atelier"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Regular Price (₹) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="2999"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Discounted Price (₹, optional)
              </label>
              <input
                type="number"
                min="1"
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="2499"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Publish Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              >
                <option value="published">Published (Visible to All)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Sizes (comma-separated, optional)
              </label>
              <input
                type="text"
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                placeholder="S, M, L, XL"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Colors (comma-separated, optional)
              </label>
              <input
                type="text"
                value={colorsInput}
                onChange={(e) => setColorsInput(e.target.value)}
                placeholder="Warm Alabaster, Charcoal"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Tags (comma-separated, optional)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="minimalist, handmade, living room"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe materials, dimensions, and care instructions..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-stone-900 rounded"
            />
            <span>Feature this product on the Home page</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving
              ? 'Saving changes...'
              : editingProduct
                ? 'Save Changes'
                : status === 'published'
                  ? 'Publish Product'
                  : 'Save as Draft'}
          </button>
        </div>
      </div>
    </form>
  );
}