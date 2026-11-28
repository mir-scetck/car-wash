import { useEffect, useState } from 'react';
import { Code2, Menu } from 'lucide-react';
import { CarWashView } from './components/CarWashView';
import { InventoryView } from './components/InventoryView';
import { InvoiceModal } from './components/InvoiceModal';
import { MiniPosView } from './components/MiniPosView';
import { PythonCodeView } from './components/PythonCodeView';
import { Sidebar, type NavPage } from './components/Sidebar';
import { TeamMembersView } from './components/TeamMembersView';
import {
  INITIAL_PRODUCTS,
  completeSaleTransaction,
  getLowStockProducts,
  type CartItem,
  type PosInvoice,
  type Product,
  type WashOrderRecord,
} from './utils/posLogic';

const STORAGE_KEYS = {
  products: 'cw_pos_products_v1',
  washOrders: 'cw_pos_wash_orders_v1',
  invoices: 'cw_pos_invoices_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const PAGE_TITLES: Record<NavPage, string> = {
  car_wash: 'نظام مغسلة السيارات التفاعلي',
  inventory: 'إدارة المنتجات والمخزون',
  pos: 'الكاشير ونقطة البيع (Mini POS)',
  team: 'فريق العمل (Team Members)',
  python_code: 'الكود البرمجي الكامل بلغة Python',
};

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('car_wash');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS)
  );
  const [washOrders, setWashOrders] = useState<WashOrderRecord[]>(() =>
    loadFromStorage<WashOrderRecord[]>(STORAGE_KEYS.washOrders, [])
  );
  const [invoices, setInvoices] = useState<PosInvoice[]>(() =>
    loadFromStorage<PosInvoice[]>(STORAGE_KEYS.invoices, [])
  );

  const [invoiceModal, setInvoiceModal] = useState<{
    title: string;
    content: string;
    filename: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.washOrders, JSON.stringify(washOrders));
    } catch {
      // ignore storage quota errors
    }
  }, [washOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(invoices));
    } catch {
      // ignore storage quota errors
    }
  }, [invoices]);

  const lowStockCount = getLowStockProducts(products).length;

  const handleAddWashOrder = (record: WashOrderRecord) => {
    setWashOrders((prev) => [record, ...prev]);
  };

  const handleAddProduct = (name: string, price: number, quantity: number) => {
    setProducts((prev) => {
      const maxId = prev.reduce((max, p) => (p.id > max ? p.id : max), 0);
      return [{ id: maxId + 1, name, price, quantity }, ...prev];
    });
  };

  const handleUpdateProduct = (id: number, name: string, price: number, quantity: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name, price, quantity } : p))
    );
  };

  const handleDeleteProduct = (id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCheckout = (
    cart: CartItem[]
  ): { ok: true; invoice: PosInvoice } | { ok: false; error: string } => {
    const nextInvoiceId =
      invoices.reduce((max, inv) => (inv.id > max ? inv.id : max), 100) + 1;
    const now = new Date();
    const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(
      2,
      '0'
    )}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(
      2,
      '0'
    )}`;

    const res = completeSaleTransaction(products, cart, nextInvoiceId, createdAt);
    if (!res.ok) {
      return res;
    }

    setProducts(res.updatedProducts);
    setInvoices((prev) => [res.invoice, ...prev]);
    return { ok: true, invoice: res.invoice };
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        lowStockCount={lowStockCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح قائمة التنقل"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('python_code')}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Code2 className="h-4 w-4 text-sky-400" />
            <span>كود Python والتشغيل</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-5 lg:p-8">
          {activePage === 'car_wash' && (
            <CarWashView
              orders={washOrders}
              onAddOrder={handleAddWashOrder}
              onOpenInvoice={(title, content, filename) =>
                setInvoiceModal({ title, content, filename })
              }
            />
          )}

          {activePage === 'inventory' && (
            <InventoryView
              products={products}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activePage === 'pos' && (
            <MiniPosView
              products={products}
              invoices={invoices}
              onCheckout={handleCheckout}
              onOpenInvoice={(title, content, filename) =>
                setInvoiceModal({ title, content, filename })
              }
            />
          )}

          {activePage === 'team' && <TeamMembersView />}

          {activePage === 'python_code' && <PythonCodeView />}
        </main>
      </div>

      {invoiceModal && (
        <InvoiceModal
          title={invoiceModal.title}
          content={invoiceModal.content}
          filename={invoiceModal.filename}
          onClose={() => setInvoiceModal(null)}
        />
      )}
    </div>
  );
}
