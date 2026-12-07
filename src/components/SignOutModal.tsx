'use client';

import React, { useState } from 'react';
import { signOut } from 'next-auth/react';

interface SignOutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SignOutModal({ isOpen, onClose }: SignOutModalProps) {
  const [signingOut, setSigningOut] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setSigningOut(true);
    await signOut({ callbackUrl: '/' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-modal-title"
    >
      <div className="w-[95vw] max-w-sm max-h-[90dvh] overflow-y-auto bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-xl p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-sm">
              logout
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h2
              id="signout-modal-title"
              className="font-headline text-headline-sm text-[#0F172A]"
            >
              Sign out of CareerPilot AI?
            </h2>
            <p className="font-body text-body-md text-slate-600 leading-relaxed">
              Are you sure you want to sign out? You will need to sign in again
              to access your saved CV reports.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={signingOut}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-[#0F172A] hover:bg-slate-50 font-body text-label-md transition-colors cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-body text-label-md transition-colors cursor-pointer disabled:opacity-60"
          >
            {signingOut ? 'Signing out...' : 'Yes, Sign Out'}
          </button>
        </div>
      </div>
    </div>
  );
}
