import { useState, type FormEvent } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  LOW_STOCK_THRESHOLD,
  getLowStockProducts,
  validateProductInput,
  type Product,
} from '../utils/posLogic';

interface InventoryViewProps {
  products: Product[];
  onAddProduct: (name: string, price: number, quantity: number) => void;
  onUpdateProduct: (id: number, name: string, price: number, quantity: number) => void;
  onDeleteProduct: (id: number) => void;
}

export function InventoryView({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}: InventoryViewProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const lowStockItems = getLowStockProducts(products);

  const resetForm = () => {
    setName('');
    setPrice('');
    setQuantity('');
    setEditingId(null);
    setErrorMsg(null);
  };

  const handleStartEdit = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(String(product.price));
    setQuantity(String(product.quantity));
    setErrorMsg(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateProductInput(name, price, quantity, products, editingId);
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }

    if (editingId !== null) {
      onUpdateProduct(editingId, check.name, check.price, check.quantity);
    } else {
      onAddProduct(check.name, check.price, check.quantity);
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* شريط التنبيه التلقائي عند انخفاض المخزون أقل من 5 قطع */}
      {lowStockItems.length > 0 && (
        <div
          role="alert"
          data-testid="low-stock-alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="text-sm">
            <p className="font-bold">
              تنبيه تلقائي: توجد منتجات قاربت على النفاد (أقل من {LOW_STOCK_THRESHOLD} قطع)
            </p>
            <p className="mt-1 text-rose-700 tabular-nums">
              {lowStockItems.map((p) => `${p.name} (${p.quantity} متاح)`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* نموذج إضافة أو تعديل منتج */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId !== null ? 'تعديل بيانات المنتج المحدد' : 'إضافة منتج جديد للمخزون'}
          </h2>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label htmlFor="inv-name" className="block text-sm font-medium text-slate-700">
              اسم المنتج
            </label>
            <input
              id="inv-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: شمع تلميع سريع"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="inv-price" className="block text-sm font-medium text-slate-700">
              السعر (ج.م)
            </label>
            <input
              id="inv-price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="inv-qty" className="block text-sm font-medium text-slate-700">
              الكمية المتاحة
            </label>
            <input
              id="inv-qty"
              type="text"
              inputMode="numeric"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{editingId !== null ? 'حفظ التعديلات' : 'إضافة للمخزون'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* جدول المخزون */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">جدول المنتجات المتاحة</h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            عدد الأصناف: {products.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-900 text-xs font-semibold text-white">
              <tr>
                <th className="px-5 py-3.5">الكود</th>
                <th className="px-5 py-3.5">اسم المنتج</th>
                <th className="px-5 py-3.5">السعر (ج.م)</th>
                <th className="px-5 py-3.5">الكمية المتاحة</th>
                <th className="px-5 py-3.5">الحالة</th>
                <th className="px-5 py-3.5 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    لا توجد منتجات مسجلة حالياً. أضف منتجاً جديداً من النموذج أعلاه.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const isLow = product.quantity < LOW_STOCK_THRESHOLD;
                  return (
                    <tr
                      key={product.id}
                      data-low-stock={isLow ? 'true' : 'false'}
                      className={
                        isLow
                          ? 'bg-rose-50/90 text-rose-950 hover:bg-rose-100/70'
                          : 'bg-white text-slate-800 hover:bg-slate-50'
                      }
                    >
                      <td className="px-5 py-3.5 font-mono-num text-xs text-slate-500">
                        #{product.id}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">{product.name}</td>
                      <td className="px-5 py-3.5 font-mono-num">
                        {product.price.toFixed(2)} ج.م
                      </td>
                      <td className="px-5 py-3.5 font-mono-num font-bold">
                        {product.quantity}
                      </td>
                      <td className="px-5 py-3.5">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>منخفض (قارب على النفاد)</span>
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-700">
                            متاح بالمخزون
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-left">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(product)}
                            aria-label={`تعديل ${product.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(product.id)}
                            aria-label={`حذف ${product.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
