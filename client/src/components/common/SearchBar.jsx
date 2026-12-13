import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';

export default function SearchBar({
  value: controlledValue,
  onSearch,
  placeholder = 'Search…',
  delay = 300,
  className = '',
}) {
  const [query, setQuery] = useState(controlledValue ?? '');

  // Sync with controlled value
  useEffect(() => {
    if (controlledValue !== undefined) setQuery(controlledValue);
  }, [controlledValue]);

  // Debounced callback
  useEffect(() => {
    if (!onSearch) return;
    const timer = setTimeout(() => {
      onSearch(query);
    }, delay);
    return () => clearTimeout(timer);
  }, [query, delay, onSearch]);

  return (
    <div className={`relative w-full ${className}`}>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
        <Search className="h-5 w-5" />
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="block w-full rounded-full border border-gray-300 bg-white py-2.5 pl-11 pr-4 text-gray-900 placeholder-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
    </div>
  );
}
export { SearchBar };
