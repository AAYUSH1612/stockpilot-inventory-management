import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { productAPI, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProductForm from '../components/products/ProductForm';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await productAPI.getById(id);
        if (active) setProduct(res.data.data);
      } catch (err) {
        if (active) setLoadError(extractErrorMessage(err, 'Product not found.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const res = await productAPI.update(id, payload);
      toast.success(`"${res.data.data.name}" updated successfully.`);
      navigate(`/products/${id}`);
    } catch (err) {
      const message = extractErrorMessage(err, 'Failed to update product.');
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24">
        <LoadingSpinner size="lg" label="Loading product..." />
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <div className="card max-w-xl mx-auto">
        <EmptyState
          icon={AlertCircle}
          title="Unable to load product"
          description={loadError || 'This product could not be found.'}
          action={
            <Link to="/products" className="btn-primary">
              Back to Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Link
        to={`/products/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Product Details
      </Link>

      <div className="card p-6 sm:p-7">
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">Edit {product.name}</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Update pricing, category, or reorder level. Stock quantity is locked to preserve audit accuracy.
          </p>
        </div>

        <ProductForm
          initialValues={product}
          isEdit
          submitting={submitting}
          serverError={serverError}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/products/${id}`)}
        />
      </div>
    </div>
  );
};

export default EditProduct;
