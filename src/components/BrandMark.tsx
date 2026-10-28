import React from 'react';

export type BrandMarkProps = {
  size?: number;
  framed?: boolean;
  className?: string;
};

/** One shared brand symbol across navigation, browser favicon and installable icon. */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 38, framed = true, className }) => (
  <img
    src={framed ? '/brand/forward-d-app.svg' : '/brand/forward-d.svg'}
    width={size}
    height={size}
    className={className}
    alt=""
    aria-hidden="true"
    draggable={false}
    loading="eager"
    decoding="async"
    style={{ display: 'block', flexShrink: 0, objectFit: 'contain' }}
  />
);
