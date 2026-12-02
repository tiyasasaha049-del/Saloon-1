import React from 'react';
import { List, LayoutGrid } from 'lucide-react';

/** Segmented List / Card view toggle shared across Admin Portal pages. */
export default function ViewModeToggle({ viewMode, onChange }) {
  return (
    <div
      className="inline-flex items-center bg-sand-100 p-1 rounded-xl border border-sand-200 shrink-0"
      role="group"
      aria-label="View Mode"
    >
      <button
        type="button"
        onClick={() => onChange('list')}
        className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider transition ${
          viewMode === 'list'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'text-charcoal-600 hover:text-charcoal-900'
        }`}
        title="List View"
      >
        <List className="w-3.5 h-3.5 shrink-0" />
        <span>List</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('card')}
        className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider transition ${
          viewMode === 'card'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'text-charcoal-600 hover:text-charcoal-900'
        }`}
        title="Card View"
      >
        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
        <span>Card</span>
      </button>
    </div>
  );
}
