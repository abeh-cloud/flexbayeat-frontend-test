// src/app/buyer/account/layout.tsx
import React from 'react';
import { BuyerAccountSidebar } from '@/features/Auth/components/account/BuyerAccountSidebar';
import Header from '@/components/landing/Header';
import Newsletter from '@/components/landing/Newsletter';
import Footer from '@/components/landing/Footer';

export default function BuyerAccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <div className="min-h-screen bg-stone-50">
        <div className=" md:flex max-w-7xl mx-auto">
          <BuyerAccountSidebar />
          <main className="flex-1 min-w-0">
            <div className="px-5 py-6 lg:px-10 lg:py-8">
              {children}
            </div>
          </main>
        </div>

        <div className="bg-amber-100 border-t border-amber-200">
          <div className="max-w-7xl mx-auto px-5 py-4">
            <p className="text-sm text-amber-800">
              Need help? <a href="/contact" className="font-semibold text-amber-600 hover:text-amber-700">Contact us</a>
            </p>
          </div>
        </div>
      </div>
      <Newsletter />
      <Footer />
    </>
  );
}