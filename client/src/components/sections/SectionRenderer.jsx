import React, { Suspense, lazy } from 'react';
import {
  AboutSection,
  HeroBannerSection,
  ImageSection,
  StatisticsSection,
  TextImageSection,
  TextSection,
  VisionMissionSection,
} from './HeroAndContentSections';
import {
  BlogGridSection,
  ExpertsGridSection,
  ServicesGridSection,
  TestimonialsSection,
  TrainingGridSection,
  VolunteerGridSection,
} from './CollectionSections';
import {
  ContactFormSection,
  CtaSection,
  ImageGallerySection,
  NewsletterSection,
  VideoSection,
} from './InteractiveSections';

// Lazy-load CustomHtmlSection so DOMPurify is only downloaded on pages that use custom HTML
const CustomHtmlSection = lazy(() => import('./CustomHtmlSection'));

const SECTION_MAP = {
  hero_banner: HeroBannerSection,
  text_section: TextSection,
  image_section: ImageSection,
  text_image: TextImageSection,
  about_section: AboutSection,
  vision_mission: VisionMissionSection,
  services_grid: ServicesGridSection,
  experts_grid: ExpertsGridSection,
  volunteer_grid: VolunteerGridSection,
  training_grid: TrainingGridSection,
  blog_grid: BlogGridSection,
  testimonials: TestimonialsSection,
  statistics: StatisticsSection,
  image_gallery: ImageGallerySection,
  video_section: VideoSection,
  cta: CtaSection,
  contact_form: ContactFormSection,
  newsletter: NewsletterSection,
  custom_html: CustomHtmlSection,
};

// Sections that contain fixed modals must not use content-visibility: auto (breaks fixed positioning)
const MODAL_SECTIONS = new Set(['experts_grid', 'image_gallery']);

export const SECTION_TYPES_META = [
  { type: 'hero_banner', label: 'Hero Banner', category: 'Layout' },
  { type: 'text_section', label: 'Text Section', category: 'Content' },
  { type: 'image_section', label: 'Image Section', category: 'Media' },
  { type: 'text_image', label: 'Text + Image', category: 'Content' },
  { type: 'about_section', label: 'About Section', category: 'Brand' },
  { type: 'vision_mission', label: 'Vision & Mission', category: 'Brand' },
  { type: 'services_grid', label: 'Services Grid', category: 'Dynamic' },
  { type: 'experts_grid', label: 'Experts Grid', category: 'Dynamic' },
  { type: 'volunteer_grid', label: 'Volunteer Grid', category: 'Dynamic' },
  { type: 'training_grid', label: 'Training Grid', category: 'Dynamic' },
  { type: 'blog_grid', label: 'Blog Grid', category: 'Dynamic' },
  { type: 'testimonials', label: 'Testimonials', category: 'Dynamic' },
  { type: 'statistics', label: 'Statistics', category: 'Highlights' },
  { type: 'image_gallery', label: 'Image Gallery', category: 'Media' },
  { type: 'video_section', label: 'Video Section', category: 'Media' },
  { type: 'cta', label: 'Call to Action', category: 'Conversion' },
  { type: 'contact_form', label: 'Contact Form', category: 'Interactive' },
  { type: 'newsletter', label: 'Newsletter', category: 'Interactive' },
  { type: 'custom_html', label: 'Custom HTML Content', category: 'Advanced' },
];

export default function SectionRenderer({ section, collections = null, sectionIndex = 0 }) {
  if (!section) return null;
  const Component = SECTION_MAP[section.section_type];

  if (!Component) {
    return (
      <section className="py-8 bg-[#F9F9F9] border-y border-dashed border-gray-200">
        <div className="climantra-container text-center text-xs text-gray-500">
          Unsupported section block ({section.section_type}) skipped safely.
        </div>
      </section>
    );
  }

  const shouldDeferPaint = sectionIndex >= 2 && !MODAL_SECTIONS.has(section.section_type);
  const content =
    section.section_type === 'custom_html' ? (
      <Suspense fallback={<div className="h-32" />}>
        <Component section={section} collections={collections} />
      </Suspense>
    ) : (
      <Component section={section} collections={collections} />
    );

  if (shouldDeferPaint) {
    return <div className="cv-auto">{content}</div>;
  }

  return content;
}
