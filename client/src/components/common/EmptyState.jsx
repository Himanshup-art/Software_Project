import React from 'react';
import Button from '../ui/Button';

export default function EmptyState({
  icon: Icon,
  title = 'Nothing here yet',
  message = '',
  actionLabel,
  onAction,
  actionTo,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}
    >
      {Icon && (
        <div className="mb-4 rounded-full bg-gray-100 p-4">
          <Icon className="h-10 w-10 text-gray-400" />
        </div>
      )}

      <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>

      {message && (
        <p className="max-w-sm text-sm text-gray-500 mb-6">{message}</p>
      )}

      {actionLabel && (onAction || actionTo) && (
        <Button
          variant="primary"
          size="sm"
          onClick={onAction}
          to={actionTo}
          as={actionTo ? 'link' : undefined}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
export { EmptyState };
