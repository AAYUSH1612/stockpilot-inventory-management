import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, Lock } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../../utils/formatters';

const ProductForm = ({
  initialValues = null,
  isEdit = false,
  submitting = false,
  serverError = '',
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState({
    name: '',
    SKU: '',
    category: PRODUCT_CATEGORIES[0],
    customCategory: '',
    description: '',
    purchasePrice: '',
    sellingPrice: '',
    quantity: '0',
    reorderLevel: '5',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!initialValues) return;
    const isStandardCategory = PRODUCT_CATEGORIES.includes(initialValues.category);
    setForm({
      name: initialValues.name || '',
      SKU: initialValues.SKU || '',
      category: isStandardCategory ? initialValues.category : 'Other',
      customCategory: isStandardCategory ? '' : initialValues.category || '',
      description: initialValues.description || '',
      purchasePrice:
        initialValues.purchasePrice !== undefined ? String(initialValues.purchasePrice) : '',
      sellingPrice:
        initialValues.sellingPrice !== undefined ? String(initialValues.sellingPrice) : '',
      quantity:
        initialValues.quantity !== undefined ? String(initialValues.quantity) : '0',
      reorderLevel:
        initialValues.reorderLevel !== undefined ? String(initialValues.reorderLevel) : '5',
    });
  }, [initialValues]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const resolvedCategory =
      form.category === 'Other' && form.customCategory.trim()
        ? form.customCategory.trim()
        : form.category;

    if (!form.name.trim()) nextErrors.name = 'Product name is required.';
    if (!form.SKU.trim()) {
      nextErrors.SKU = 'SKU is required.';
    } else if (!/^[A-Za-z0-9\-_]+$/.test(form.SKU.trim())) {
      nextErrors.SKU = 'SKU may only contain letters, numbers, hyphens, and underscores.';
    }

    if (!resolvedCategory) nextErrors.category = 'Category is required.';

    const purchase = Number(form.purchasePrice);
    if (form.purchasePrice === '' || Number.isNaN(purchase) || purchase < 0) {
      nextErrors.purchasePrice = 'Enter a valid non-negative purchase price.';
    }

    const selling = Number(form.sellingPrice);
    if (form.sellingPrice === '' || Number.isNaN(selling) || selling < 0) {
      nextErrors.sellingPrice = 'Enter a valid non-negative selling price.';
    }

    if (!isEdit) {
      const qty = Number(form.quantity);
      if (form.quantity === '' || Number.isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
        nextErrors.quantity = 'Initial quantity must be a non-negative whole number.';
      }
    }

    const reorder = Number(form.reorderLevel);
    if (
      form.reorderLevel === '' ||
      Number.isNaN(reorder) ||
      reorder < 0 ||
      !Number.isInteger(reorder)
    ) {
      nextErrors.reorderLevel = 'Reorder level must be a non-negative whole number.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const category =
      form.category === 'Other' && form.customCategory.trim()
        ? form.customCategory.trim()
        : form.category;

    const payload = {
      name: form.name.trim(),
      SKU: form.SKU.trim().toUpperCase(),
      category,
      description: form.description.trim(),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      reorderLevel: Number(form.reorderLevel),
    };

    // Never send quantity when editing — stock adjustments must use Stock In/Out
    if (!isEdit) {
      payload.quantity = Number(form.quantity);
    }

    onSubmit(payload);
  };

  const margin =
    form.purchasePrice !== '' && form.sellingPrice !== ''
      ? Number(form.sellingPrice) - Number(form.purchasePrice)
      : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {serverError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label htmlFor="name" className="label-text">
            Product Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="name"
            type="text"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="e.g., Wireless Barcode Scanner"
            className={`input-field ${errors.name ? 'input-error' : ''}`}
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="sku" className="label-text">
            SKU (Stock Keeping Unit) <span className="text-rose-500">*</span>
          </label>
          <input
            id="sku"
            type="text"
            value={form.SKU}
            onChange={(e) =>
              handleChange('SKU')({
                target: { value: e.target.value.toUpperCase() },
              })
            }
            placeholder="e.g., ELC-1001"
            className={`input-field font-mono uppercase ${errors.SKU ? 'input-error' : ''}`}
          />
          {errors.SKU ? (
            <p className="mt-1 text-xs text-rose-600">{errors.SKU}</p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">Unique identifier within your inventory.</p>
          )}
        </div>

        <div>
          <label htmlFor="category" className="label-text">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            id="category"
            value={form.category}
            onChange={handleChange('category')}
            className={`input-field ${errors.category ? 'input-error' : ''}`}
          >
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {form.category === 'Other' && (
            <input
              type="text"
              value={form.customCategory}
              onChange={handleChange('customCategory')}
              placeholder="Optional custom category name"
              className="input-field mt-2"
            />
          )}
          {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
        </div>

        <div>
          <label htmlFor="purchasePrice" className="label-text">
            Purchase Price ($) <span className="text-rose-500">*</span>
          </label>
          <input
            id="purchasePrice"
            type="number"
            min="0"
            step="0.01"
            value={form.purchasePrice}
            onChange={handleChange('purchasePrice')}
            placeholder="0.00"
            className={`input-field tabular-nums ${errors.purchasePrice ? 'input-error' : ''}`}
          />
          {errors.purchasePrice && (
            <p className="mt-1 text-xs text-rose-600">{errors.purchasePrice}</p>
          )}
        </div>

        <div>
          <label htmlFor="sellingPrice" className="label-text">
            Selling Price ($) <span className="text-rose-500">*</span>
          </label>
          <input
            id="sellingPrice"
            type="number"
            min="0"
            step="0.01"
            value={form.sellingPrice}
            onChange={handleChange('sellingPrice')}
            placeholder="0.00"
            className={`input-field tabular-nums ${errors.sellingPrice ? 'input-error' : ''}`}
          />
          {errors.sellingPrice ? (
            <p className="mt-1 text-xs text-rose-600">{errors.sellingPrice}</p>
          ) : (
            margin !== null && !Number.isNaN(margin) && (
              <p
                className={`mt-1 text-xs tabular-nums ${
                  margin >= 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                Unit margin: {margin >= 0 ? '+' : ''}${margin.toFixed(2)}
              </p>
            )
          )}
        </div>

        <div>
          <label htmlFor="quantity" className="label-text">
            {isEdit ? 'Available Quantity (Read-only)' : 'Initial Stock Quantity'}
          </label>
          {isEdit ? (
            <div className="space-y-2">
              <div className="relative">
                <input
                  id="quantity"
                  type="text"
                  value={form.quantity}
                  readOnly
                  disabled
                  className="input-field pr-10 tabular-nums font-semibold"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>Adjust stock via:</span>
                {initialValues?._id && (
                  <>
                    <Link
                      to={`/stock/in?productId=${initialValues._id}`}
                      className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                    >
                      <ArrowDownToLine className="w-3 h-3" /> Stock In
                    </Link>
                    <Link
                      to={`/stock/out?productId=${initialValues._id}`}
                      className="inline-flex items-center gap-1 font-medium text-rose-700 hover:underline"
                    >
                      <ArrowUpFromLine className="w-3 h-3" /> Stock Out
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <input
                id="quantity"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleChange('quantity')}
                className={`input-field tabular-nums ${errors.quantity ? 'input-error' : ''}`}
              />
              {errors.quantity ? (
                <p className="mt-1 text-xs text-rose-600">{errors.quantity}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  Opening quantities greater than 0 are logged automatically as Stock In.
                </p>
              )}
            </>
          )}
        </div>

        <div>
          <label htmlFor="reorderLevel" className="label-text">
            Minimum Stock / Reorder Level <span className="text-rose-500">*</span>
          </label>
          <input
            id="reorderLevel"
            type="number"
            min="0"
            step="1"
            value={form.reorderLevel}
            onChange={handleChange('reorderLevel')}
            className={`input-field tabular-nums ${errors.reorderLevel ? 'input-error' : ''}`}
          />
          {errors.reorderLevel ? (
            <p className="mt-1 text-xs text-rose-600">{errors.reorderLevel}</p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              Triggers a low-stock alert when quantity is at or below this number.
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="description" className="label-text">
            Description
          </label>
          <textarea
            id="description"
            rows={3}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Optional product details, supplier reference, or specifications..."
            className="input-field resize-y"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting
            ? isEdit
              ? 'Saving Changes...'
              : 'Creating Product...'
            : isEdit
            ? 'Save Changes'
            : 'Create Product'}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
