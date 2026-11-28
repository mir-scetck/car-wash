import { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import pythonSource from '../../python_app/car_wash_pos.py?raw';

export function PythonCodeView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pythonSource);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([pythonSource], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'car_wash_pos.py';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              الكود البرمجي الكامل بلغة Python + Tkinter + SQLite3
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              ملف واحد جاهز للتشغيل المباشر بدون أي مكتبات خارجية (يعتمد على مكتبات Python القياسية فقط).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الكود بالكامل'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>تحميل car_wash_pos.py</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
          <div>
            <p className="text-xs font-bold text-sky-700">1. حفظ الملف</p>
            <p className="mt-1 text-sm text-slate-700">
              حمّل الملف باسم <code className="font-mono text-xs">car_wash_pos.py</code> في مجلد مستقل.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-sky-700">2. تشغيل التطبيق</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700">
              <Terminal className="h-4 w-4 shrink-0 text-slate-500" />
              <code dir="ltr" className="font-mono text-xs font-semibold">
                python car_wash_pos.py
              </code>
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-sky-700">3. الملفات التلقائية</p>
            <p className="mt-1 text-sm text-slate-700">
              يُنشئ تلقائياً <code className="font-mono text-xs">pos_inventory.db</code> و{' '}
              <code className="font-mono text-xs">wash_orders.txt</code> وفواتير المبيعات.
            </p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3 text-xs text-slate-300">
          <span className="font-mono">python_app/car_wash_pos.py</span>
          <span className="tabular-nums">{pythonSource.split('\n').length} سطر</span>
        </div>
        <pre
          dir="ltr"
          className="max-h-[540px] overflow-auto p-5 text-left font-mono text-xs leading-6 text-slate-100"
        >
          <code>{pythonSource}</code>
        </pre>
      </section>
    </div>
  );
}
