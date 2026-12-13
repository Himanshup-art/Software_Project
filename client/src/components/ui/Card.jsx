import React from 'react';

export default function Card({ image, imageAlt = '', children, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl overflow-hidden bg-white shadow-md hover:shadow-lg transition-shadow duration-300 ${className}`}
      {...props}
    >
      {image && (
        <div className="w-full overflow-hidden">
          <img
            src={image}
            alt={imageAlt}
            className="h-48 w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export { Card };
