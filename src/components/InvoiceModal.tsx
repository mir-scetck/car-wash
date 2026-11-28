import { Download, X } from 'lucide-react';

interface InvoiceModalProps {
  title: string;
  content: string;
  filename: string;
  onClose: () => void;
}

export function InvoiceModal({ title, content, filename, onClose }: InvoiceModalProps) {
  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
          <h3 id="invoice-modal-title" className="text-base font-bold">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الفاتورة"
            className="rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <pre
            dir="rtl"
            className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-right font-mono-num text-xs leading-6 text-slate-800 whitespace-pre-wrap"
          >
            {content}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>حفظ الفاتورة (.txt)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
