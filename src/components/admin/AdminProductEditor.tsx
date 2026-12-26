import { ArrowLeft, ArrowRight, ImagePlus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { EditorialImage } from '../EditorialImage.tsx';
import type { GenderLine, Product, ProductCategory } from '../../types/index.ts';

const CATEGORIES: ProductCategory[] = [
  'Oversized T-Shirts',
  'T-Shirts',
  'Hoodies',
  'Sweatshirts',
  'Shirts',
  'Trousers',
  'Accessories',
];

interface AdminProductEditorProps {
  editingProduct: Partial<Product>;
  setEditingProduct: (next: Partial<Product> | null) => void;
  prodSizesText: string;
  setProdSizesText: (v: string) => void;
  prodColorsText: string;
  setProdColorsText: (v: string) => void;
  prodImages: string[];
  setProdImages: React.Dispatch<React.SetStateAction<string[]>>;
  onUploadSingle: (file: File) => Promise<string | null>;
  onSave: (e: React.FormEvent) => Promise<void>;
}

export function AdminProductEditor({
  editingProduct,
  setEditingProduct,
  prodSizesText,
  setProdSizesText,
  prodColorsText,
  setProdColorsText,
  prodImages,
  setProdImages,
  onUploadSingle,
  onSave,
}: AdminProductEditorProps) {
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingBatch, setUploadingBatch] = useState(false);

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingBatch(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await onUploadSingle(file);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setProdImages((prev) => [...prev, ...uploaded]);
      }
    } finally {
      setUploadingBatch(false);
      e.target.value = '';
    }
  };

  const handleReplaceImage = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBatch(true);
    try {
      const url = await onUploadSingle(file);
      if (url) {
        setProdImages((prev) => prev.map((item, i) => (i === index ? url : item)));
      }
    } finally {
      setUploadingBatch(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setProdImages((prev) => [...prev, clean]);
    setImageUrlInput('');
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= prodImages.length) return;
    setProdImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeImage = (index: number) => {
    setProdImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <form onSubmit={onSave} className="bg-[#FFFFFF] border border-[#101010] p-6 space-y-5">
      <div className="flex justify-between items-center border-b border-[#101010]/10 pb-3">
        <h3 className="font-display text-2xl">
          {editingProduct.id ? 'Edit Product' : 'New ZEVRN Product'}
        </h3>
        <button
          type="button"
          onClick={() => setEditingProduct(null)}
          className="text-xs underline cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input
          type="text"
          required
          value={editingProduct.name || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
          placeholder="Product Name *"
          className="sm:col-span-2 border border-[#101010]/20 px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          value={editingProduct.sku || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
          placeholder="SKU *"
          className="border border-[#101010]/20 px-3 py-2 text-sm font-mono uppercase"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <select
          value={editingProduct.category || 'Oversized T-Shirts'}
          onChange={(e) =>
            setEditingProduct({ ...editingProduct, category: e.target.value as ProductCategory })
          }
          className="border border-[#101010]/20 px-3 py-2 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={editingProduct.gender || 'Unisex'}
          onChange={(e) =>
            setEditingProduct({ ...editingProduct, gender: e.target.value as GenderLine })
          }
          className="border border-[#101010]/20 px-3 py-2 text-sm"
        >
          <option value="Unisex">Unisex</option>
          <option value="Men">Men</option>
          <option value="Women">Women</option>
        </select>
        <input
          type="number"
          required
          value={editingProduct.price || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
          placeholder="Price (INR) *"
          className="border border-[#101010]/20 px-3 py-2 text-sm font-mono"
        />
        <input
          type="number"
          value={editingProduct.discountPrice ?? ''}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              discountPrice: e.target.value ? Number(e.target.value) : null,
            })
          }
          placeholder="Discount Price"
          className="border border-[#101010]/20 px-3 py-2 text-sm font-mono"
        />
      </div>

      <textarea
        rows={3}
        value={editingProduct.description || ''}
        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
        placeholder="Product Description"
        className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">Stock Qty</label>
          <input
            type="number"
            value={editingProduct.stock ?? 0}
            onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">Sizes (comma separated)</label>
          <input
            type="text"
            value={prodSizesText}
            onChange={(e) => setProdSizesText(e.target.value)}
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">Collection Slug</label>
          <input
            type="text"
            value={editingProduct.collectionSlug || 'signature-monolith'}
            onChange={(e) => setEditingProduct({ ...editingProduct, collectionSlug: e.target.value })}
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">
            Colours (Name:#HEX, comma separated)
          </label>
          <input
            type="text"
            value={prodColorsText}
            onChange={(e) => setProdColorsText(e.target.value)}
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">Fabric &amp; Material Details</label>
          <input
            type="text"
            value={editingProduct.fabricDetails || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, fabricDetails: e.target.value })}
            placeholder="e.g. 280 GSM Heavyweight Combed Cotton · Pre-Washed"
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">Fit &amp; Size Recommendation</label>
          <input
            type="text"
            value={editingProduct.fitDetails || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, fitDetails: e.target.value })}
            placeholder="e.g. Relaxed boxy fit · Model is 6'0 wearing L"
            className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1">
            Mark Sold-Out Sizes (click to toggle)
          </label>
          <div className="flex flex-wrap gap-1.5 min-h-[38px] items-center">
            {prodSizesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .map((size) => {
                const unavailable = (editingProduct.unavailableSizes || []).includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      const current = editingProduct.unavailableSizes || [];
                      const next = unavailable
                        ? current.filter((item) => item !== size)
                        : [...current, size];
                      setEditingProduct({ ...editingProduct, unavailableSizes: next });
                    }}
                    className={`px-2.5 py-1.5 text-xs font-mono border transition-colors cursor-pointer ${
                      unavailable
                        ? 'bg-[#101010] text-[#F5F1E8] border-[#101010] line-through'
                        : 'bg-[#FFFFFF] text-[#101010] border-[#101010]/20 hover:border-[#101010]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            {!prodSizesText.trim() && (
              <span className="text-xs text-[#292929]/50">Add sizes above first.</span>
            )}
          </div>
          <p className="text-[11px] text-[#292929]/60 mt-1">
            Crossed-out sizes appear disabled on the product page.
          </p>
        </div>
      </div>

      {/* Multi-Image Gallery Manager */}
      <div className="border border-[#101010]/15 bg-[#F5F1E8]/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold">
              Multi-Image Product Gallery ({prodImages.length} {prodImages.length === 1 ? 'photo' : 'photos'})
            </p>
            <p className="text-xs text-[#292929]/75 mt-0.5">
              Upload 2+ images, reorder with arrows, replace individual photos, or set the cover image (Position #1).
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-wider cursor-pointer hover:bg-[#292929]">
            <ImagePlus className="w-3.5 h-3.5 text-[#B49A68]" />
            <span>{uploadingBatch ? 'Uploading...' : 'Upload Multiple Images'}</span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={uploadingBatch}
              onChange={(e) => void handleMultiFileUpload(e)}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="Or paste an image URL (/uploads/... or https://...)"
            className="flex-1 bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs font-mono"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="px-4 py-2 border border-[#101010] bg-[#FFFFFF] hover:bg-[#101010] hover:text-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Add URL
          </button>
        </div>

        {prodImages.length < 2 && (
          <p className="text-[11px] text-[#B49A68] font-medium">
            Tip: Add at least 2 photos so customers can swipe, inspect thumbnails, and zoom multiple angles.
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {prodImages.map((img, idx) => (
            <div key={`${img}-${idx}`} className="bg-[#FFFFFF] border border-[#101010]/15 p-2 space-y-2">
              <div className="relative aspect-[3/4] bg-[#EBE5D8] overflow-hidden">
                <EditorialImage src={img} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider bg-[#101010] text-[#F5F1E8]">
                  {idx === 0 ? 'Cover #1' : `#${idx + 1}`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    title="Move Left"
                    className="p-1 border border-[#101010]/15 disabled:opacity-30 hover:bg-[#F5F1E8] cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === prodImages.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    title="Move Right"
                    className="p-1 border border-[#101010]/15 disabled:opacity-30 hover:bg-[#F5F1E8] cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <label
                    title="Replace Image"
                    className="p-1 border border-[#101010]/15 hover:bg-[#F5F1E8] cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handleReplaceImage(idx, e)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    title="Delete Image"
                    className="p-1 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-5 text-xs">
        {[
          { k: 'isNewArrival', label: 'New Arrival' },
          { k: 'isBestSeller', label: 'Best Seller' },
          { k: 'isFeatured', label: 'Featured' },
          { k: 'isVisible', label: 'Visible on Storefront' },
        ].map((flag) => (
          <label key={flag.k} className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean((editingProduct as Record<string, unknown>)[flag.k])}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, [flag.k]: e.target.checked })
              }
            />
            <span>{flag.label}</span>
          </label>
        ))}
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 px-6 py-3 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5 text-[#B49A68]" />
        <span>Save Product</span>
      </button>
    </form>
  );
}
