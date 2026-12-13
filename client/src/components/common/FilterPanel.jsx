import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

function FilterSection({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-gray-200 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
      >
        {title}
        <ChevronDown
          className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div
        className={`overflow-hidden transition-all duration-200 ${
          open ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 pb-4">{children}</div>
      </div>
    </div>
  );
}

export default function FilterPanel({ sections = [], className = '' }) {
  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white divide-y divide-gray-200 ${className}`}
    >
      {sections.map((section) => (
        <FilterSection
          key={section.title}
          title={section.title}
          defaultOpen={section.defaultOpen}
        >
          {section.content}
        </FilterSection>
      ))}
    </div>
  );
}

FilterPanel.Section = FilterSection;
export { FilterPanel };
