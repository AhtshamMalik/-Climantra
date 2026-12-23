import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { SiteProvider } from './context/SiteContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './admin/components/AdminUI';
import PublicLayout from './layouts/PublicLayout';

// Public Pages (lazy code-splitting for performance)
const DynamicCmsPage = lazy(() => import('./pages/DynamicCmsPage'));
const BlogDetailPage = lazy(() => import('./pages/BlogDetailPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Admin Dashboard & Modules
const AdminLoginPage = lazy(() => import('./admin/pages/AdminLoginPage'));
const AdminLayout = lazy(() => import('./admin/AdminLayout'));
const DashboardOverview = lazy(() => import('./admin/pages/DashboardOverview'));
const PagesManager = lazy(() => import('./admin/pages/PagesManager'));
const PageBuilderPage = lazy(() => import('./admin/pages/PageBuilderPage'));
const MediaLibraryPage = lazy(() => import('./admin/pages/MediaLibraryPage'));
const ServicesAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.ServicesAdminPage })));
const ExpertsAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.ExpertsAdminPage })));
const VolunteersAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.VolunteersAdminPage })));
const TrainingsAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.TrainingsAdminPage })));
const BlogsAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.BlogsAdminPage })));
const CategoriesAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.CategoriesAdminPage })));
const TestimonialsAdminPage = lazy(() => import('./admin/pages/ContentModules').then((m) => ({ default: m.TestimonialsAdminPage })));
const MenusAdminPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.MenusAdminPage })));
const ContactsAdminPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.ContactsAdminPage })));
const NewsletterAdminPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.NewsletterAdminPage })));
const SeoManagerPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.SeoManagerPage })));
const WebsiteSettingsPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.WebsiteSettingsPage })));
const AdminUsersPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.AdminUsersPage })));
const ActivityLogsPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.ActivityLogsPage })));
const ChangePasswordPage = lazy(() => import('./admin/pages/SiteAdminModules').then((m) => ({ default: m.ChangePasswordPage })));

function Loader() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center">
      <div className="w-9 h-9 border-4 border-[#6EA343] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <SiteProvider>
            <ToastProvider>
              <Suspense fallback={<Loader />}>
                <Routes>
                  {/* Admin Auth & Dashboard */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<DashboardOverview />} />
                    <Route path="pages" element={<PagesManager />} />
                    <Route path="page-builder" element={<PageBuilderPage />} />
                    <Route path="media" element={<MediaLibraryPage />} />
                    <Route path="services" element={<ServicesAdminPage />} />
                    <Route path="experts" element={<ExpertsAdminPage />} />
                    <Route path="volunteers" element={<VolunteersAdminPage />} />
                    <Route path="trainings" element={<TrainingsAdminPage />} />
                    <Route path="blogs" element={<BlogsAdminPage />} />
                    <Route path="categories" element={<CategoriesAdminPage />} />
                    <Route path="testimonials" element={<TestimonialsAdminPage />} />
                    <Route path="menus" element={<MenusAdminPage />} />
                    <Route path="contacts" element={<ContactsAdminPage />} />
                    <Route path="newsletter" element={<NewsletterAdminPage />} />
                    <Route path="seo" element={<SeoManagerPage />} />
                    <Route path="settings" element={<WebsiteSettingsPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="activity-logs" element={<ActivityLogsPage />} />
                    <Route path="change-password" element={<ChangePasswordPage />} />
                  </Route>

                  {/* Public Website Routes */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<DynamicCmsPage forcedSlug="home" />} />
                    <Route path="/about" element={<DynamicCmsPage forcedSlug="about" />} />
                    <Route path="/experts" element={<DynamicCmsPage forcedSlug="experts" />} />
                    <Route path="/volunteers" element={<DynamicCmsPage forcedSlug="volunteers" />} />
                    <Route path="/services" element={<DynamicCmsPage forcedSlug="services" />} />
                    <Route path="/trainings" element={<DynamicCmsPage forcedSlug="trainings" />} />
                    <Route path="/contact" element={<DynamicCmsPage forcedSlug="contact" />} />
                    <Route
                      path="/official-documents-downloads"
                      element={<DynamicCmsPage forcedSlug="official-documents-downloads" />}
                    />
                    <Route path="/insights" element={<DynamicCmsPage forcedSlug="insights" />} />
                    <Route path="/blog" element={<DynamicCmsPage forcedSlug="blog" />} />
                    <Route path="/blog/:slug" element={<BlogDetailPage />} />
                    <Route path="/hello-world" element={<BlogDetailPage forcedSlug="hello-world" />} />
                    <Route path="/search" element={<SearchPage />} />
                    {/* Dynamic CMS Custom Pages */}
                    <Route path="/:slug" element={<DynamicCmsPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </ToastProvider>
          </SiteProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
