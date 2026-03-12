"use client";

import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { XCircle, ArrowRight, RefreshCw } from "lucide-react";

export default function CheckoutCancelPage() {
  const { subdomain } = useParams();
  const searchParams = useSearchParams();
  const itemType = searchParams.get("type") || "";
  const itemId = searchParams.get("id") || "";

  const checkoutUrl = itemType && itemId
    ? `/s/${subdomain}/checkout?type=${itemType}&id=${itemId}`
    : `/s/${subdomain}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8f9fb] to-red-50/20 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 sm:p-10 text-center shadow-sm">
          <div className="w-20 h-20 rounded-full bg-red-100 mx-auto mb-5 flex items-center justify-center">
            <XCircle size={40} className="text-red-500" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            ❌ התשלום בוטל
          </h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            התשלום לא הושלם. לא חויבתם.
            <br />
            ניתן לנסות שוב בכל עת.
          </p>

          <div className="space-y-3">
            <Link
              href={checkoutUrl}
              className="block w-full bg-blue-600 text-white text-center py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25"
            >
              <span className="flex items-center justify-center gap-2">
                <RefreshCw size={16} />
                נסו שוב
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
        </div>
      </div>
    </div>
  );
}
