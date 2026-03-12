import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="text-2xl font-bold tracking-tight">
              XSIT<span className="text-blue-600">ER</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 px-4 py-2 transition-colors"
              >
                התחברות
              </Link>
              <Link
                href="/register"
                className="text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-5 py-2.5 rounded-xl transition-colors"
              >
                התחילו בחינם
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 overflow-hidden">
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900" />
        {/* Decorative blurs */}
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-1/4 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-blue-300 text-sm font-medium px-4 py-2 rounded-full mb-8 border border-white/10">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            14 ימי נסיון חינם — בלי כרטיס אשראי
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white leading-tight mb-6">
            צרו את האתר שלכם.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-blue-400 to-cyan-300">
              מכרו קורסים. גדלו.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            הפלטפורמה המלאה ליוצרי תוכן — קורסים, פגישות, וובינרים, תשלומים
            וניהול לידים. הכל במקום אחד.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto text-center bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-2xl text-lg transition-all hover:shadow-lg hover:shadow-blue-500/25 hover:-translate-y-0.5"
            >
              התחילו בחינם ←
            </Link>
            <a
              href="#features"
              className="w-full sm:w-auto text-center border border-white/20 text-white hover:bg-white/10 font-medium px-8 py-4 rounded-2xl text-lg transition-all"
            >
              גלה עוד
            </a>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-lg mx-auto mt-16 pt-10 border-t border-white/10">
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">99.9%</div>
              <div className="text-sm text-slate-400 mt-1">זמינות</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">5 דק&apos;</div>
              <div className="text-sm text-slate-400 mt-1">להקמת אתר</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">0%</div>
              <div className="text-sm text-slate-400 mt-1">עמלה על מכירות</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              כל מה שצריך כדי למכור אונליין
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              כלים מקצועיים בממשק פשוט — בלי צורך בידע טכני
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              {
                icon: "📚",
                title: "קורסים דיגיטליים",
                desc: "צרו קורסים עם וידאו, מצגות, מבחנים ותעודות. שלטו בקצב הלמידה.",
              },
              {
                icon: "📅",
                title: "פגישות 1-על-1",
                desc: "ייעוץ, מנטורינג, קאוצ'ינג — הלקוח קובע מועד, אתה מרוויח.",
              },
              {
                icon: "🎥",
                title: "וובינרים חיים",
                desc: "שידורים חיים עם צ'אט, שאלות ותשובות, והקלטה אוטומטית.",
              },
              {
                icon: "💳",
                title: "תשלומים ומנויים",
                desc: "קבלו תשלומים בכרטיס אשראי, Bit, PayPal. תמיכה במנויים חודשיים.",
              },
              {
                icon: "👥",
                title: "ניהול לידים",
                desc: "דפי נחיתה, טפסים, ומעקב אוטומטי אחרי כל ליד שנכנס.",
              },
              {
                icon: "📊",
                title: "אנליטיקס ודוחות",
                desc: "דשבורד בזמן אמת — מכירות, צפיות, התקדמות תלמידים.",
              },
            ].map((f, i) => (
              <div
                key={i}
                className="group relative bg-gray-50 hover:bg-white rounded-2xl p-8 border border-gray-100 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300"
              >
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 sm:py-28 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              איך זה עובד?
            </h2>
            <p className="text-lg text-gray-500">שלושה צעדים ואתה באוויר</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 sm:gap-12">
            {[
              {
                step: "01",
                title: "צרו חשבון",
                desc: "הירשמו בחינם, בחרו שם לאתר שלכם, וקבלו דומיין משלכם תוך שניות.",
              },
              {
                step: "02",
                title: "העלה תוכן",
                desc: "הוסיפו קורסים, הגדירו פגישות, צרו דפי מכירה — הכל בעורך הדראג & דרופ.",
              },
              {
                step: "03",
                title: "התחילו למכור",
                desc: "שתפו את הלינק, קבלו תשלומים, ונהלו את העסק שלכם מכל מקום.",
              },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 text-white text-xl font-bold rounded-2xl mb-6 shadow-lg shadow-blue-500/20">
                  {s.step}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{s.title}</h3>
                <p className="text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              תוכניות ומחירים
            </h2>
            <p className="text-lg text-gray-500">
              התחילו בחינם, שדרג כשתצטרך
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {/* Free Trial */}
            <div className="relative bg-white rounded-2xl p-8 border border-gray-200 hover:border-gray-300 transition-colors">
              <h3 className="text-lg font-bold text-gray-900 mb-2">נסיון חינם</h3>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-gray-900">₪0</span>
                <span className="text-gray-500 mr-1">/ 14 יום</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm text-gray-600">
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> קורס אחד
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> עד 10 תלמידים
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> דומיין xsiter.com
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> תמיכה במייל
                </li>
              </ul>
              <Link
                href="/register"
                className="block text-center w-full py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:border-blue-600 hover:text-blue-600 transition-colors"
              >
                התחילו בחינם
              </Link>
            </div>

            {/* Pro — highlighted */}
            <div className="relative bg-blue-600 rounded-2xl p-8 text-white shadow-xl shadow-blue-500/20 scale-[1.02]">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-amber-900 text-xs font-bold px-4 py-1 rounded-full">
                הכי פופולרי ⭐
              </div>
              <h3 className="text-lg font-bold mb-2">Pro</h3>
              <div className="mb-6">
                <span className="text-4xl font-extrabold">₪99</span>
                <span className="text-blue-200 mr-1">/ חודש</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm text-blue-100">
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> קורסים ללא הגבלה
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> תלמידים ללא הגבלה
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> דומיין מותאם אישית
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> פגישות + וובינרים
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> אנליטיקס מתקדם
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-200">✓</span> תמיכה בצ&apos;אט
                </li>
              </ul>
              <Link
                href="/register"
                className="block text-center w-full py-3 rounded-xl bg-white text-blue-600 font-semibold hover:bg-blue-50 transition-colors"
              >
                התחילו עכשיו
              </Link>
            </div>

            {/* Business */}
            <div className="relative bg-white rounded-2xl p-8 border border-gray-200 hover:border-gray-300 transition-colors">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Business</h3>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-gray-900">₪249</span>
                <span className="text-gray-500 mr-1">/ חודש</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm text-gray-600">
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> הכל ב-Pro
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> White Label
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> API גישה
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> מספר מנהלים
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-500">✓</span> תמיכה ייעודית
                </li>
              </ul>
              <Link
                href="/register"
                className="block text-center w-full py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:border-blue-600 hover:text-blue-600 transition-colors"
              >
                צרו קשר
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-28 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 relative overflow-hidden">
        <div className="absolute top-10 right-1/3 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
            מוכנים להתחיל למכור?
          </h2>
          <p className="text-lg text-slate-300 mb-10">
            הצטרפו לאלפי יוצרי תוכן שכבר מוכרים עם Xsiter.
            <br />
            14 ימי נסיון חינם, בלי התחייבות.
          </p>
          <Link
            href="/register"
            className="inline-block bg-blue-600 hover:bg-blue-500 text-white font-semibold px-10 py-4 rounded-2xl text-lg transition-all hover:shadow-lg hover:shadow-blue-500/25"
          >
            צרו חשבון חינם ←
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="text-xl font-bold text-white mb-4">
                XSIT<span className="text-blue-400">ER</span>
              </div>
              <p className="text-sm leading-relaxed">
                הפלטפורמה המלאה ליוצרי תוכן למכור קורסים, פגישות ווובינרים.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">מוצר</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition-colors">תכונות</a></li>
                <li><a href="#" className="hover:text-white transition-colors">מחירים</a></li>
                <li><a href="#" className="hover:text-white transition-colors">דוגמאות</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">חברה</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">אודות</a></li>
                <li><a href="#" className="hover:text-white transition-colors">בלוג</a></li>
                <li><a href="#" className="hover:text-white transition-colors">קריירה</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">תמיכה</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">מרכז עזרה</a></li>
                <li><a href="#" className="hover:text-white transition-colors">צרו קשר</a></li>
                <li><a href="#" className="hover:text-white transition-colors">תנאי שימוש</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-center text-sm">
            © {new Date().getFullYear()} Xsiter. כל הזכויות שמורות.
          </div>
        </div>
      </footer>
    </div>
  );
}
