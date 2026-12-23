import React from 'react';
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
  CustomHtmlSection,
  ImageGallerySection,
  NewsletterSection,
  VideoSection,
} from './InteractiveSections';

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

export default function SectionRenderer({ section }) {
  if (!section) return null;
  const Component = SECTION_MAP[section.section_type];

  // Unknown section types fail gracefully without crashing the page
  if (!Component) {
    return (
      <section className="py-8 bg-[#F9F9F9] border-y border-dashed border-gray-200">
        <div className="climantra-container text-center text-xs text-gray-500">
          Unsupported section block ({section.section_type}) skipped safely.
        </div>
      </section>
    );
  }

  return <Component section={section} />;
}
