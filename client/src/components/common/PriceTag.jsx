import React from 'react';
import Badge from '../ui/Badge';

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function PriceTag({
  price,
  originalPrice,
  discount,
  className = '',
}) {
  const showDiscount = originalPrice && originalPrice > price;
  const discountPercent =
    discount || (showDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0);

  return (
    <div className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
      <span className="text-xl font-bold text-gray-900">{formatINR(price)}</span>

      {showDiscount && (
        <span className="text-sm text-gray-400 line-through">
          {formatINR(originalPrice)}
        </span>
      )}

      {discountPercent > 0 && (
        <Badge color="green">{discountPercent}% OFF</Badge>
      )}
    </div>
  );
}
export { PriceTag };
