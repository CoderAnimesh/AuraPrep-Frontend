import React, { useEffect, useState } from 'react';

export interface SectionItem {
  id: string;
  label: string;
}

interface SideNavRailProps {
  sections: SectionItem[];
}

export const SideNavRail: React.FC<SideNavRailProps> = ({ sections }) => {
  const [activeSection, setActiveSection] = useState<string>(sections[0]?.id || '');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight / 3;

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = document.getElementById(sections[i].id);
        if (section) {
          const top = section.offsetTop;
          if (scrollPosition >= top) {
            setActiveSection(sections[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [sections]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: '28px',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        pointerEvents: 'all',
      }}
      className="desktop-only-rail"
    >
      <style>{`
        @media (max-width: 1200px) {
          .desktop-only-rail { display: none !important; }
        }
      `}</style>
      {sections.map((section) => {
        const isActive = activeSection === section.id;
        return (
          <div
            key={section.id}
            onClick={() => scrollToSection(section.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
            }}
          >
            {/* Dot */}
            <div
              style={{
                width: isActive ? '12px' : '6px',
                height: isActive ? '12px' : '6px',
                borderRadius: '50%',
                backgroundColor: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                boxShadow: isActive ? '0 0 12px var(--accent-primary)' : 'none',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
            {/* Text label */}
            <span
              style={{
                fontSize: '0.75rem',
                letterSpacing: '1.5px',
                fontFamily: "'Outfit', sans-serif",
                textTransform: 'uppercase',
                fontWeight: isActive ? 700 : 400,
                color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                opacity: isActive ? 1 : 0.6,
                transition: 'all 0.3s ease',
              }}
            >
              {section.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
