"use client";

import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, BookOpen, ArrowRight } from "lucide-react";

export default function CheckoutSuccessPage() {
  const { subdomain } = useParams();
  const searchParams = useSearchParams();
  const paymentId = searchParams.get("paymentId") || "";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8f9fb] to-green-50/30 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 sm:p-10 text-center shadow-sm">
          <div className="w-20 h-20 rounded-full bg-green-100 mx-auto mb-5 flex items-center justify-center">
            <CheckCircle size={40} className="text-green-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            ✅ התשלום התקבל בהצלחה!
          </h1>
          <p className="text-gray-500 mb-2 leading-relaxed">
            תודה על הרכישה! הגישה שלך מוכנה.
          </p>
          <p className="text-gray-400 text-xs mb-8">
            אישור נשלח לאימייל שלך
          </p>

          <div className="space-y-3">
            <Link
              href={`/s/${subdomain}/my-courses`}
              className="block w-full bg-blue-600 text-white text-center py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25"
            >
              <span className="flex items-center justify-center gap-2">
                <BookOpen size={18} />
                הקורסים שלי
              </span>
            </Link>
            <Link
              href={`/s/${subdomain}`}
              className="block w-full text-center py-3 rounded-xl font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <span className="flex items-center justify-center gap-2">
                <ArrowRight size={14} />
                חזרה לעמוד הראשי
              </span>
            </Link>
          </div>

          {paymentId && (
            <p className="text-[10px] text-gray-300 mt-6">
              מזהה תשלום: {paymentId}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
