import React from 'react';

type DcSectionHeaderProps = {
  eyebrow?: string;
  title?: string;
  trailing?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export const DcSectionHeader: React.FC<DcSectionHeaderProps> = ({
  eyebrow,
  title,
  trailing,
  className = '',
  children,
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
