import { CarFront, Code2, Package, ShoppingCart, Users, X } from 'lucide-react';

export type NavPage = 'car_wash' | 'inventory' | 'pos' | 'team' | 'python_code';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  lowStockCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof CarFront }[] = [
  { id: 'car_wash', label: 'نظام مغسلة السيارات', icon: CarFront },
  { id: 'inventory', label: 'إدارة المنتجات والمخزون', icon: Package },
  { id: 'pos', label: 'الكاشير ونقطة البيع', icon: ShoppingCart },
  { id: 'team', label: 'فريق العمل', icon: Users },
  { id: 'python_code', label: 'كود Python والتشغيل', icon: Code2 },
];

export function Sidebar({
  activePage,
  onSelectPage,
  lowStockCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handlePick = (page: NavPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="القائمة الجانبية"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
          <div>
            <p className="text-base font-bold text-white whitespace-nowrap">
              بوابة المغسلة والمبيعات
            </p>
            <p className="mt-0.5 text-xs text-sky-400 whitespace-nowrap">
              Car Wash &amp; Mini POS
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="إغلاق القائمة"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-3 text-right text-sm font-medium whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'inventory' && lowStockCount > 0 && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      isActive ? 'text-sky-100' : 'text-rose-400'
                    }`}
                  >
                    تنبيه {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 px-5 py-4 text-xs text-slate-400">
          <p className="font-medium text-slate-300">جامعة دمياط · كلية التربية النوعية</p>
          <p className="mt-1">قسم الحاسب الآلي · الفرقة الثالثة</p>
        </div>
      </aside>
    </>
  );
}
