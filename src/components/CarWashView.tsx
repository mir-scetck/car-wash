import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Download, FileText } from 'lucide-react';
import {
  CAR_SIZES,
  CarWashOrder,
  EXTRA_SERVICES,
  type CarSizeKey,
  type ExtraServiceKey,
  type WashOrderRecord,
} from '../utils/posLogic';

interface CarWashViewProps {
  orders: WashOrderRecord[];
  onAddOrder: (record: WashOrderRecord) => void;
  onOpenInvoice: (title: string, content: string, filename: string) => void;
}

export function CarWashView({ orders, onAddOrder, onOpenInvoice }: CarWashViewProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [carSize, setCarSize] = useState<CarSizeKey>('سيدان');
  const [extraServices, setExtraServices] = useState<ExtraServiceKey[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewOrder = new CarWashOrder(name, phone, plateNumber, carSize, extraServices);
  const { totalCost, estimatedMinutes } = previewOrder.calculate();

  const toggleService = (service: ExtraServiceKey) => {
    setExtraServices((prev) =>
      prev.includes(service) ? prev.filter((item) => item !== service) : [...prev, service]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const order = new CarWashOrder(name, phone, plateNumber, carSize, extraServices);
    const validationError = order.validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg(null);
    const now = new Date();
    const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const invoiceText = order.formatInvoice(createdAt);
    const record: WashOrderRecord = {
      id: Date.now(),
      name: order.name,
      phone: order.phone,
      plateNumber: order.plateNumber,
      carSize: order.carSize,
      extraServices: [...order.extraServices],
      totalCost,
      estimatedMinutes,
      createdAt,
      invoiceText,
    };

    onAddOrder(record);
    onOpenInvoice('فاتورة غسيل سيارة', invoiceText, 'wash_orders.txt');

    setName('');
    setPhone('');
    setPlateNumber('');
    setCarSize('سيدان');
    setExtraServices([]);
  };

  const handleDownloadAllLogs = () => {
    if (orders.length === 0) return;
    const allText = orders.map((o) => o.invoiceText).join('\n\n');
    const blob = new Blob([allText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'wash_orders.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* نموذج تسجيل الطلب */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <h2 className="text-lg font-bold text-slate-900">تسجيل طلب غسيل سيارة</h2>
        <p className="mt-1 text-sm text-slate-500">
          يتم حساب التكلفة والوقت المتوقع تلقائياً وفق كلاس CarWashOrder الموروث من Customer.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="wash-name" className="block text-sm font-medium text-slate-700">
                اسم العميل
              </label>
              <input
                id="wash-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد محمد"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wash-phone" className="block text-sm font-medium text-slate-700">
                رقم الهاتف
              </label>
              <input
                id="wash-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wash-plate" className="block text-sm font-medium text-slate-700">
                رقم اللوحة
              </label>
              <input
                id="wash-plate"
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="د م ط 1234"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">حجم السيارة</legend>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(Object.keys(CAR_SIZES) as CarSizeKey[]).map((sizeKey) => {
                const info = CAR_SIZES[sizeKey];
                const selected = carSize === sizeKey;
                return (
                  <label
                    key={sizeKey}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-sm transition-colors ${
                      selected
                        ? 'border-sky-600 bg-sky-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <input
                        type="radio"
                        name="car-size"
                        value={sizeKey}
                        checked={selected}
                        onChange={() => setCarSize(sizeKey)}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>{sizeKey}</span>
                    </span>
                    <span className="text-xs text-slate-600 tabular-nums">
                      {info.price} ج · {info.time} د
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">الخدمات الإضافية</legend>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(Object.keys(EXTRA_SERVICES) as ExtraServiceKey[]).map((srvKey) => {
                const info = EXTRA_SERVICES[srvKey];
                const checked = extraServices.includes(srvKey);
                return (
                  <label
                    key={srvKey}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border px-4 py-3 text-sm ${
                      checked
                        ? 'border-sky-600 bg-sky-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(srvKey)}
                        className="h-4 w-4 rounded accent-sky-600"
                      />
                      <span>{srvKey}</span>
                    </span>
                    <span className="pr-6 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      +{info.price} ج · +{info.time} دقيقة
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* شريط الحساب الفوري */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-sky-200 bg-sky-50 px-5 py-4">
            <div>
              <p className="text-xs font-medium text-slate-600">التكلفة الإجمالية المتوقعة</p>
              <p
                data-testid="wash-total-cost"
                className="mt-0.5 text-2xl font-bold text-slate-900 tabular-nums"
              >
                {totalCost} ج.م
              </p>
            </div>
            <div className="h-8 w-px bg-sky-200 hidden sm:block" />
            <div>
              <p className="text-xs font-medium text-slate-600">الوقت المتوقع للتنفيذ</p>
              <p
                data-testid="wash-estimated-time"
                className="mt-0.5 text-2xl font-bold text-sky-700 tabular-nums"
              >
                {estimatedMinutes} دقيقة
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>تأكيد الطلب وإصدار الفاتورة</span>
            </button>
          </div>
        </form>
      </section>

      {/* سجل طلبات الغسيل */}
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">سجل الطلبات</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              إجمالي الطلبات المسجلة: {orders.length}
            </p>
          </div>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAllLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تنزيل wash_orders.txt</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex-1 overflow-y-auto max-h-[460px]">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <FileText className="h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">لا توجد طلبات غسيل مسجلة بعد</p>
              <p className="mt-1 text-xs text-slate-500">
                أدخل بيانات العميل والسيارة واضغط تأكيد الطلب لعرض السجل والفاتورة هنا.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100" aria-label="سجل طلبات الغسيل">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-center justify-between gap-3 py-3.5 hover:bg-slate-50 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {order.name} · {order.plateNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {order.carSize} · {order.extraServices.length} خدمات إضافية · {order.createdAt.slice(11, 16)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {order.totalCost} ج.م
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {order.estimatedMinutes} دقيقة
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInvoice(
                          `فاتورة غسيل - ${order.name}`,
                          order.invoiceText,
                          'wash_orders.txt'
                        )
                      }
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50 whitespace-nowrap"
                    >
                      عرض الفاتورة
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
