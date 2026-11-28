import { GraduationCap } from 'lucide-react';

const TEAM_MEMBERS = [
  {
    number: '01',
    name: 'ميرام حسني نبهان',
    focus: 'تصميم معمارية النظام والبرمجة كائنية التوجه (OOP)',
  },
  {
    number: '02',
    name: 'هبة الله محمد شعيب',
    focus: 'تصميم قاعدة البيانات SQLite3 والعلاقات والجداول',
  },
  {
    number: '03',
    name: 'حنين محمود العوادلي',
    focus: 'تصميم واجهة المستخدم الحديثة ونظام التنقل الجانبي',
  },
  {
    number: '04',
    name: 'مي ياسر معتمد',
    focus: 'تطوير شاشة الكاشير ونقطة البيع وإصدار الفواتير',
  },
  {
    number: '05',
    name: 'ندى نبيل الزيني',
    focus: 'التحقق من المدخلات واختبار الجودة وتنبيهات المخزون',
  },
];

export function TeamMembersView() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-slate-900 px-6 py-8 text-center text-white">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600/20 text-sky-400">
          <GraduationCap className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
          جامعة دمياط · كلية التربية النوعية
        </h2>
        <p className="mt-2 text-base font-medium text-sky-400">
          قسم الحاسب الآلي · الفرقة الثالثة
        </p>
        <p className="mt-1 text-sm text-slate-300">
          فريق تطوير نظام مغسلة السيارات وإدارة المبيعات والمخزون (Team Members)
        </p>
      </section>

      <section
        aria-label="أعضاء فريق العمل"
        className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6"
      >
        {TEAM_MEMBERS.map((member, index) => (
          <article
            key={member.number}
            className={`flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 hover:border-sky-300 ${
              index < 3 ? 'lg:col-span-2' : 'lg:col-span-3'
            }`}
          >
            <div>
              <p className="font-mono-num text-xs font-semibold text-sky-700">
                عضو الفريق {member.number}
              </p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">{member.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{member.focus}</p>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>قسم الحاسب الآلي</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>الفرقة الثالثة</span>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
