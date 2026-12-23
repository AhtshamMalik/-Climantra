import React from 'react';
import DOMPurify from 'dompurify';
import { SectionHeading } from './HeroAndContentSections';

export default function CustomHtmlSection({ section }) {
  const cfg = section.config || {};
  const cleanHtml = DOMPurify.sanitize(cfg.html || '', {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy'],
  });
  return (
    <section className="py-14" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        {(section.title || section.subtitle) && (
          <SectionHeading subtitle={section.subtitle} title={section.title} description={section.description} />
        )}
        <div className="climantra-prose" dangerouslySetInnerHTML={{ __html: cleanHtml }} />
      </div>
    </section>
  );
}
