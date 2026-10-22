import React from 'react';

type DcSectionHeaderProps = {
  eyebrow?: string;
  title?: string;
  trailing?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
};

/**
 * Shared dashboard header. Supports both the standard eyebrow/title variant
 * and composed page headers that supply custom children.
 */
export const DcSectionHeader: React.FC<DcSectionHeaderProps> = ({
  eyebrow,
  title,
  trailing,
  children,
  className = '',
}) => (
  <div className={['dc-dashboard-section-heading', className].filter(Boolean).join(' ')}>
    {children ?? (
      <>
        <div>
          {eyebrow && <p className="dc-dashboard-section-label">{eyebrow}</p>}
          {title && <h3 className="dc-dashboard-section-title">{title}</h3>}
        </div>
        {trailing}
      </>
    )}
  </div>
);
