import React from 'react';

function getBarColor(percentage) {
  if (percentage <= 60) return 'bg-green-500';
  if (percentage <= 85) return 'bg-amber-500';
  return 'bg-red-500';
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function BudgetIndicator({
  spent,
  total,
  label = 'Budget',
  className = '',
}) {
  const percentage = total > 0 ? Math.min((spent / total) * 100, 100) : 0;
  const remaining = Math.max(total - spent, 0);

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm text-gray-500">
          {formatINR(spent)} / {formatINR(total)}
        </span>
      </div>

      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${getBarColor(percentage)}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="mt-1 text-xs text-gray-500">
        {formatINR(remaining)} remaining ({Math.round(100 - percentage)}%)
      </p>
    </div>
  );
}
export { BudgetIndicator };
