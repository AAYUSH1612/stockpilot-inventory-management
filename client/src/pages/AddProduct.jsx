import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { productAPI, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProductForm from '../components/products/ProductForm';

const AddProduct = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const res = await productAPI.create(payload);
      toast.success(`"${res.data.data.name}" added to your inventory.`);
      navigate(`/products/${res.data.data._id}`);
    } catch (err) {
      const message = extractErrorMessage(err, 'Failed to create product.');
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Products
      </Link>

      <div className="card p-6 sm:p-7">
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">New Product Details</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Complete the fields below to register a new SKU in StockPilot.
          </p>
        </div>

        <ProductForm
          submitting={submitting}
          serverError={serverError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
        />
      </div>
    </div>
  );
};

export default AddProduct;
