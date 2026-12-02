import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ABAYA_KAFTAN_IMAGE,
  ACCESSORIES_IMAGE,
  BRIDAL_FESTIVE_IMAGE,
  DEFAULT_STORE_CATEGORIES,
  ELECTRONICS_HEADPHONES_IMAGE,
  ELECTRONICS_SMARTWATCH_IMAGE,
  FRAGRANCE_BEAUTY_IMAGE,
  HANDBAG_IMAGE,
  HERO_BRIDAL_COUTURE_IMAGE,
  HERO_EDITORIAL_IMAGE,
  HERO_LUXURY_ABAYA_IMAGE,
  JEWELRY_STUDIO_IMAGE,
  KNIT_LOOK_IMAGE,
  MENSWEAR_IMAGE,
  SNEAKERS_IMAGE,
} from '../data/catalog';
import type { Product, ProductColor, StoreCategory, UserProfile } from '../types';
import { SafeImage } from './SafeImage';

export interface ProductUpsertPayload {
  title: string;
  category: Product['category'];
  subCategory: string;
  price: number;
  originalPrice?: number;
  offerBadge?: string;
  badge: string;
  isFeatured: boolean;
  isTrending: boolean;
  isNewIn: boolean;
  description: string;
  details: string[];
  colors: ProductColor[];
  sizes: string[];
  image: string;
}

interface CatalogManagerViewProps {
  user: UserProfile | null;
  products: Product[];
  categories?: StoreCategory[];
  initialEditProductId?: string | null;
  onClearInitialEdit?: () => void;
  onBack: () => void;
  onRequireAuth: () => void;
  onViewProduct: (product: Product) => void;
  onUploadImage: (dataUrl: string) => Promise<string>;
  onCreateProduct: (payload: ProductUpsertPayload) => Promise<Product>;
  onUpdateProduct: (id: string, payload: ProductUpsertPayload) => Promise<Product>;
  onDeleteProduct: (id: string) => Promise<void>;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One Size', '36', '37', '38', '39', '40', '41'];

const PRESET_COLORS: ProductColor[] = [
  { name: 'Ivory', hex: '#EBE3D5' },
  { name: 'Warm Sand', hex: '#B99A7B' },
  { name: 'Obsidian', hex: '#1C1917' },
  { name: 'Blush Stone', hex: '#DFCFC5' },
  { name: 'Camel', hex: '#B49473' },
  { name: 'Brushed Gold', hex: '#B88E4A' },
];

const PRESET_IMAGES = [
  { label: 'Editorial Blazer', url: HERO_EDITORIAL_IMAGE },
  { label: 'Signature Handbag', url: HANDBAG_IMAGE },
  { label: 'Classic Sneakers', url: SNEAKERS_IMAGE },
  { label: 'Knitwear Look', url: KNIT_LOOK_IMAGE },
  { label: 'Menswear Jacket', url: MENSWEAR_IMAGE },
  { label: 'Gold Accessories', url: ACCESSORIES_IMAGE },
  { label: 'Abaya & Modest', url: ABAYA_KAFTAN_IMAGE },
  { label: 'Bridal & Festive', url: BRIDAL_FESTIVE_IMAGE },
  { label: 'Jewelry Suite', url: JEWELRY_STUDIO_IMAGE },
  { label: 'Fragrance & Beauty', url: FRAGRANCE_BEAUTY_IMAGE },
  { label: 'ANC Headphones', url: ELECTRONICS_HEADPHONES_IMAGE },
  { label: 'AMOLED Smartwatch', url: ELECTRONICS_SMARTWATCH_IMAGE },
  { label: 'Bridal Silk Campaign', url: HERO_BRIDAL_COUTURE_IMAGE },
  { label: 'Modest Kaftan Edit', url: HERO_LUXURY_ABAYA_IMAGE },
];

interface EditorFormState {
  title: string;
  category: Product['category'];
  subCategory: string;
  price: string;
  originalPrice: string;
  offerBadge: string;
  badge: string;
  description: string;
  detailsText: string;
  image: string;
  sizes: string[];
  colors: ProductColor[];
  isFeatured: boolean;
  isTrending: boolean;
  isNewIn: boolean;
}

function emptyFormState(): EditorFormState {
  return {
    title: '',
    category: 'Women',
    subCategory: 'Clothing',
    price: '129',
    originalPrice: '',
    offerBadge: '',
    badge: 'New',
    description: '',
    detailsText: '100% Italian natural fabric\nTailored atelier silhouette\nComplimentary 30-day returns',
    image: HERO_EDITORIAL_IMAGE,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [PRESET_COLORS[0], PRESET_COLORS[2]],
    isFeatured: true,
    isTrending: false,
    isNewIn: true,
  };
}

function productToFormState(product: Product): EditorFormState {
  return {
    title: product.title,
    category: product.category,
    subCategory: product.subCategory,
    price: String(product.price),
    originalPrice: product.originalPrice ? String(product.originalPrice) : '',
    offerBadge: product.offerBadge || '',
    badge: product.badge || '',
    description: product.description,
    detailsText: product.details.join('\n'),
    image: product.image,
    sizes: [...product.sizes],
    colors: [...product.colors],
    isFeatured: Boolean(product.isFeatured),
    isTrending: Boolean(product.isTrending),
    isNewIn: Boolean(product.isNewIn),
  };
}

export function CatalogManagerView({
  user,
  products,
  categories = DEFAULT_STORE_CATEGORIES,
  initialEditProductId,
  onClearInitialEdit,
  onBack,
  onRequireAuth,
  onViewProduct,
  onUploadImage,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
}: CatalogManagerViewProps) {
  const categoryOptions = Array.from(
    new Set([
      ...categories.map((c) => c.filterKey || c.name).filter((c) => c !== 'New In'),
      'Clothing',
    ])
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<EditorFormState>(emptyFormState);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialEditProductId) return;
    const match = products.find((p) => p.id === initialEditProductId);
    if (match) {
      setEditingId(match.id);
      setForm(productToFormState(match));
      setFormOpen(true);
      setError(null);
      onClearInitialEdit?.();
    }
  }, [initialEditProductId, products, onClearInitialEdit]);

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyFormState());
    setFormOpen(true);
    setError(null);
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setForm(productToFormState(product));
    setFormOpen(true);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });
      const uploadedUrl = await onUploadImage(dataUrl);
      setForm((prev) => ({ ...prev, image: uploadedUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const toggleSize = (size: string) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(size);
      const next = exists ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size];
      return { ...prev, sizes: next.length > 0 ? next : prev.sizes };
    });
  };

  const toggleColor = (color: ProductColor) => {
    setForm((prev) => {
      const exists = prev.colors.some((c) => c.name === color.name);
      const next = exists
        ? prev.colors.filter((c) => c.name !== color.name)
        : [...prev.colors, color];
      return { ...prev, colors: next.length > 0 ? next : prev.colors };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(form.price);
    if (!form.title.trim() || form.title.trim().length < 2) {
      setError('Please enter a product title (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price greater than $0.');
      return;
    }

    const details = form.detailsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const parsedOriginal = form.originalPrice.trim() ? Number(form.originalPrice) : undefined;
    const validOriginal =
      parsedOriginal !== undefined && Number.isFinite(parsedOriginal) && parsedOriginal > parsedPrice
        ? parsedOriginal
        : undefined;

    const payload: ProductUpsertPayload = {
      title: form.title.trim(),
      category: form.category,
      subCategory: form.subCategory.trim() || form.category,
      price: parsedPrice,
      originalPrice: validOriginal,
      offerBadge: form.offerBadge.trim() || undefined,
      badge: form.badge.trim(),
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
      isNewIn: form.isNewIn,
      description: form.description.trim() || 'Curated atelier piece crafted with timeless tailoring.',
      details: details.length > 0 ? details : ['Atelier signature edition'],
      colors: form.colors,
      sizes: form.sizes,
      image: form.image,
    };

    setSaving(true);
    try {
      if (editingId) {
        await onUpdateProduct(editingId, payload);
      } else {
        await onCreateProduct(payload);
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#EFEAE2] p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FAF5EE] border border-[#EFEAE2] mx-auto flex items-center justify-center text-[#9A7445]">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">Atelier Product Studio</h1>
          <p className="text-sm text-[#5C564F]">
            Sign in to add new pieces, upload product photography, or edit pricing and inventory in
            real time.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-6 py-3 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] cursor-pointer"
            >
              Sign In to Manage Catalog
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-3 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
            >
              Back to Discover
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9A7445] uppercase pt-1">
            CATALOG STUDIO
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
            Manage Products
            <span className="text-sm font-sans font-medium text-[#57534E] ml-2 tabular-nums">
              ({products.length})
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Add / Edit Product Panel */}
      {formOpen && (
        <section className="bg-white rounded-3xl border border-[#E5D7C3] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
                {editingId ? 'EDIT PIECE' : 'UPLOAD NEW PIECE'}
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                {editingId ? 'Edit Product Details' : 'Create Catalog Product'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close product editor"
              className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-2xl bg-[#FDF2F0] border border-[#E9C4BC] text-xs text-[#8C3325]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Photo Upload & Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#FAF9F7] p-3 border border-[#EFEAE2] flex items-center justify-center">
                <SafeImage
                  src={form.image}
                  alt={form.title || 'Product preview'}
                  className="w-full h-full object-contain"
                />
                {uploading && (
                  <div className="absolute inset-0 bg-black/45 text-white flex items-center justify-center text-xs font-medium">
                    Uploading photo…
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileSelected}
                  aria-label="Upload product photo"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full h-11 rounded-full bg-[#FAF7F2] border border-[#9A7445] text-xs font-medium text-[#1C1917] hover:bg-[#F3ECE1] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#9A7445]" />
                  <span>{uploading ? 'Uploading Photo…' : 'Upload Photo from Device'}</span>
                </button>
                <p className="text-[11px] text-[#78716C] text-center">
                  PNG, JPG, or WEBP up to 4 MB — saved directly to atelier storage.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#5C564F] flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5 text-[#9A7445]" />
                  <span>Or choose studio photography</span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_IMAGES.map((preset) => {
                    const selected = form.image === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, image: preset.url }))}
                        className={`relative aspect-square rounded-xl overflow-hidden bg-white border-2 cursor-pointer ${
                          selected ? 'border-[#9A7445]' : 'border-[#ECE7DF] opacity-85 hover:opacity-100'
                        }`}
                        title={preset.label}
                      >
                        <SafeImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right column: Fields */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1 text-xs sm:col-span-2">
                  <span className="text-[#5C564F] font-medium">Product Title *</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Cashmere Wrap Coat"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917] focus:outline-none focus:border-[#9A7445]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Category</span>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as Product['category'],
                      }))
                    }
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  >
                    {Array.from(new Set([...categoryOptions, form.category])).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Sub-category</span>
                  <input
                    type="text"
                    value={form.subCategory}
                    onChange={(e) => setForm((prev) => ({ ...prev, subCategory: e.target.value }))}
                    placeholder="e.g. Outerwear, Blazers"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Sale Price (USD) *</span>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Compare-at Price (Optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.originalPrice}
                    onChange={(e) => setForm((prev) => ({ ...prev, originalPrice: e.target.value }))}
                    placeholder="e.g. 175"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Offer / Discount Badge</span>
                  <input
                    type="text"
                    value={form.offerBadge}
                    onChange={(e) => setForm((prev) => ({ ...prev, offerBadge: e.target.value }))}
                    placeholder="e.g. 20% OFF, ATELIER OFFER"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#5C564F] font-medium">Collection Tag (Optional)</span>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm((prev) => ({ ...prev, badge: e.target.value }))}
                    placeholder="New, Essential, Bestseller"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-[#5C564F] font-medium">Description</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the silhouette, fabric composition, and styling..."
                  className="w-full p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917] focus:outline-none focus:border-[#9A7445]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-[#5C564F] font-medium">
                  Product Details (one bullet per line)
                </span>
                <textarea
                  rows={2}
                  value={form.detailsText}
                  onChange={(e) => setForm((prev) => ({ ...prev, detailsText: e.target.value }))}
                  className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs text-[#1C1917]"
                />
              </label>

              {/* Sizes */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#5C564F]">Available Sizes</span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SIZES.map((size) => {
                    const active = form.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleSize(size)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1C1917] text-white'
                            : 'bg-[#FAF7F2] border border-[#E5DDD1] text-[#5C564F]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colors */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#5C564F]">Color Palette</span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((color) => {
                    const active = form.colors.some((c) => c.name === color.name);
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => toggleColor(color)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs cursor-pointer border ${
                          active
                            ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917] font-medium'
                            : 'bg-white border-[#EFEAE2] text-[#5C564F]'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: color.hex }}
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                        />
                        <span>{color.name}</span>
                        {active && <Check className="w-3 h-3 text-[#9A7445]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap gap-4 pt-1">
                {[
                  { key: 'isFeatured' as const, label: 'Featured Pick' },
                  { key: 'isTrending' as const, label: 'Trending Now' },
                  { key: 'isNewIn' as const, label: 'New In' },
                ].map((flag) => (
                  <label
                    key={flag.key}
                    className="inline-flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form[flag.key]}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, [flag.key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#9A7445]"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-6 py-2.5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving…' : editingId ? 'Save Product Updates' : 'Publish Product'}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Existing Catalog List */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((product) => (
          <article
            key={product.id}
            className="bg-white rounded-2xl border border-[#ECE7DF] p-4 flex items-center gap-4 hover:border-[#D5C9B6] transition-colors"
          >
            <button
              type="button"
              onClick={() => onViewProduct(product)}
              className="w-22 h-24 rounded-xl overflow-hidden bg-[#FAF9F7] p-1.5 border border-[#ECE7DF] shrink-0 cursor-pointer flex items-center justify-center"
            >
              <SafeImage
                src={product.image}
                alt={product.title}
                className="w-full h-full object-contain"
              />
            </button>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onViewProduct(product)}
                  className="text-left font-medium text-[15px] text-[#1C1917] hover:text-[#9A7445] truncate cursor-pointer"
                >
                  {product.title}
                </button>
                <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-[#8C847B] line-through">
                      ${product.originalPrice.toFixed(2)}
                    </span>
                  )}
                  <span className="text-[15px] font-semibold text-[#1C1917]">
                    ${product.price.toFixed(2)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#6B655E]">
                {product.category} · {product.subCategory}
                {product.offerBadge ? ` · ${product.offerBadge}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => startEdit(product)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#FAF9F7] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] hover:bg-white cursor-pointer"
                >
                  <Pencil className="w-3 h-3 text-[#9A7445]" />
                  <span>Edit</span>
                </button>

                {confirmDeleteId === product.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteProduct(product.id);
                        setConfirmDeleteId(null);
                      }}
                      className="h-8 px-3 rounded-full bg-[#A34232] text-white text-xs font-medium cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-8 px-2.5 rounded-full bg-[#FAF9F7] text-xs text-[#5C564F] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(product.id)}
                    aria-label={`Delete ${product.title}`}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs text-[#6B655E] hover:text-[#A34232] hover:border-[#E5BBB3] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
