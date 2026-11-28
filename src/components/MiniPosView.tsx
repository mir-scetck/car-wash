import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Plus, Receipt, ShoppingBag, Trash2 } from 'lucide-react';
import {
  addItemToCart,
  calculateCartTotal,
  type CartItem,
  type PosInvoice,
  type Product,
} from '../utils/posLogic';

interface MiniPosViewProps {
  products: Product[];
  invoices: PosInvoice[];
  onCheckout: (cart: CartItem[]) => { ok: true; invoice: PosInvoice } | { ok: false; error: string };
  onOpenInvoice: (title: string, content: string, filename: string) => void;
}

export function MiniPosView({
  products,
  invoices,
  onCheckout,
  onOpenInvoice,
}: MiniPosViewProps) {
  const [selectedProductId, setSelectedProductId] = useState<number>(
    products[0]?.id ?? 0
  );
  const [qtyInput, setQtyInput] = useState('1');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeProduct =
    products.find((p) => p.id === selectedProductId) ?? products[0];

  const cartTotal = calculateCartTotal(cart);

  const handleAddToCart = (e: FormEvent) => {
    e.preventDefault();
    const res = addItemToCart(cart, activeProduct, qtyInput);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg(null);
    setCart(res.cart);
    setQtyInput('1');
  };

  const handleRemoveFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setErrorMsg(null);
  };

  const handleCompleteSale = () => {
    const result = onCheckout(cart);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setErrorMsg(null);
    setCart([]);
    onOpenInvoice(
      `فاتورة مبيعات #${result.invoice.id}`,
      result.invoice.textContent,
      `pos_invoice_${result.invoice.id}.txt`
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* اختيار المنتجات */}
      <section className="space-y-6 lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">اختيار المنتج</h2>
          <p className="mt-1 text-sm text-slate-500">
            يتم التحقق تلقائياً من الكمية المتاحة في المخزون قبل الإضافة للسلة.
          </p>

          {errorMsg && (
            <div
              role="alert"
              data-testid="pos-error"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleAddToCart} className="mt-5 space-y-4">
            <div>
              <label htmlFor="pos-product" className="block text-sm font-medium text-slate-700">
                المنتج المتاح
              </label>
              <select
                id="pos-product"
                value={activeProduct?.id ?? ''}
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
              >
                {products.length === 0 ? (
                  <option value="">لا توجد منتجات بالمخزون</option>
                ) : (
                  products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} — {prod.price.toFixed(2)} ج.م (المتاح: {prod.quantity})
                    </option>
                  ))
                )}
              </select>
            </div>

            {activeProduct && (
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500">سعر الوحدة</span>
                  <p className="font-mono-num font-bold text-slate-900">
                    {activeProduct.price.toFixed(2)} ج.م
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">المتاح بالمخزون</span>
                  <p
                    className={`font-mono-num font-bold ${
                      activeProduct.quantity < 5 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {activeProduct.quantity} قطعة
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="pos-qty" className="block text-sm font-medium text-slate-700">
                الكمية المطلوبة
              </label>
              <input
                id="pos-qty"
                type="text"
                inputMode="numeric"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!activeProduct}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة إلى السلة</span>
            </button>
          </form>
        </div>

        {/* آخر الفواتير الصادرة */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">الفواتير الصادرة مؤخراً</h3>
          {invoices.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">لم يتم إصدار فواتير مبيعات بعد.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {invoices.slice(0, 5).map((inv) => (
                <li key={inv.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 tabular-nums">
                      فاتورة #{inv.id}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">{inv.createdAt}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-slate-900">
                      {inv.total.toFixed(2)} ج.م
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInvoice(
                          `فاتورة مبيعات #${inv.id}`,
                          inv.textContent,
                          `pos_invoice_${inv.id}.txt`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>عرض</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* سلة الفاتورة */}
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">سلة الفاتورة الحالية</h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            أصناف السلة: {cart.length}
          </span>
        </div>

        <div className="mt-4 flex-1 overflow-x-auto">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">سلة المبيعات فارغة</p>
              <p className="mt-1 text-xs text-slate-500">
                اختر منتجاً وحدد الكمية لإضافته إلى الفاتورة وحساب الإجمالي تلقائياً.
              </p>
            </div>
          ) : (
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-900 text-xs font-semibold text-white">
                <tr>
                  <th className="px-4 py-3">المنتج</th>
                  <th className="px-4 py-3">السعر</th>
                  <th className="px-4 py-3">الكمية</th>
                  <th className="px-4 py-3">السعر الفرعي</th>
                  <th className="px-4 py-3 text-left">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <tr key={item.productId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                    <td className="px-4 py-3 font-mono-num text-slate-700">
                      {item.price.toFixed(2)} ج
                    </td>
                    <td className="px-4 py-3 font-mono-num font-semibold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 font-mono-num font-bold text-slate-900">
                      {item.subtotal.toFixed(2)} ج.م
                    </td>
                    <td className="px-4 py-3 text-left">
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(item.productId)}
                        aria-label={`حذف ${item.name} من السلة`}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-sky-200 bg-sky-50 px-5 py-4">
          <div>
            <p className="text-xs font-medium text-slate-600">الإجمالي الكلي للفاتورة</p>
            <p
              data-testid="pos-cart-total"
              className="mt-0.5 font-mono-num text-2xl font-bold text-slate-900"
            >
              {cartTotal.toFixed(2)} ج.م
            </p>
          </div>
          <button
            type="button"
            onClick={handleCompleteSale}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>إتمام البيع وإصدار الفاتورة</span>
          </button>
        </div>
      </section>
    </div>
  );
}
