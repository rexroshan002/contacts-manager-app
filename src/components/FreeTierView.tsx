import React from 'react';
import { ArrowRight } from 'lucide-react';

interface FreeTierViewProps {
  onGoClaim: () => void;
  onGoDiscover: () => void;
}

export const FreeTierView: React.FC<FreeTierViewProps> = ({ onGoClaim, onGoDiscover }) => {
  return (
    <div className="space-y-10 max-w-4xl">
      <section>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Permanent contact discovery with zero subscriptions
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
          This directory runs on Firebase Firestore&apos;s built-in free tier (Spark plan). People can claim a unique @username, update their details whenever their phone or email changes, and stay reachable forever at $0/month.
        </p>
      </section>

      <section aria-labelledby="quota-heading" className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 id="quota-heading" className="text-base font-semibold text-slate-900">
            Included Free-Tier Capacity (Resets Daily)
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            No credit card or recurring subscription is required for normal personal or community directory usage.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Daily Lookups (Reads)</p>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">50,000</p>
            <p className="mt-1 text-xs text-slate-500">Per day · Resets midnight Pacific</p>
          </div>
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Profile &amp; Vault Writes</p>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">40,000</p>
            <p className="mt-1 text-xs text-slate-500">Claims, edits, and saved contacts</p>
          </div>
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Monthly Subscription</p>
            <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">$0</p>
            <p className="mt-1 text-xs text-slate-500">Open vCard (.vcf) export anytime</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">01. One Unique @username</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Handles are reserved atomically in Firestore so no two people can claim the same username. Share your permalink (?u=yourhandle) anywhere.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">02. Strict Privacy Isolation</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Your personal Contacts Vault is private to your Google account. Your Public Card only shows details you explicitly opt in to share, and directory listing can be toggled off anytime.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">03. Portable Forever</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Every public card and saved contact exports as a standard RFC 6350 vCard (.vcf) compatible with iOS, Android, macOS, and Google Contacts.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onGoClaim}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <span>Claim your @username</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onGoDiscover}
          className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          Browse Public Directory
        </button>
      </div>
    </div>
  );
};
