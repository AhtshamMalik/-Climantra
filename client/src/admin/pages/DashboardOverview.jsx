import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  Image,
  Mail,
  MessageSquareQuote,
  Newspaper,
  Users,
} from 'lucide-react';
import api from '../../services/api';

const PIE_COLORS = ['#6EA343', '#294145', '#4D8B55', '#8CC152', '#3B6978', '#204051', '#A4D879'];

export default function DashboardOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard/stats')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-24 bg-white rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  const k = data?.kpis || {};
  const charts = data?.charts || {};

  const statCards = [
    { label: 'Total Pages', value: k.totalPages ?? 0, icon: FileText, to: '/admin/pages', color: 'bg-[#F4F9F0] text-[#6EA343]' },
    { label: 'Published Pages', value: k.publishedPages ?? 0, icon: CheckCircle2, to: '/admin/pages', color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Draft Pages', value: k.draftPages ?? 0, icon: FileEdit, to: '/admin/pages', color: 'bg-amber-50 text-amber-600' },
    { label: 'Services', value: k.totalServices ?? 0, icon: Briefcase, to: '/admin/services', color: 'bg-teal-50 text-teal-700' },
    { label: 'Experts', value: k.totalExperts ?? 0, icon: Users, to: '/admin/experts', color: 'bg-sky-50 text-sky-700' },
    { label: 'Blogs', value: k.totalBlogs ?? 0, icon: Newspaper, to: '/admin/blogs', color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Media Assets', value: k.totalMedia ?? 0, icon: Image, to: '/admin/media', color: 'bg-purple-50 text-purple-700' },
    { label: 'Testimonials', value: k.totalTestimonials ?? 0, icon: MessageSquareQuote, to: '/admin/testimonials', color: 'bg-lime-50 text-lime-700' },
    { label: 'Contact Inquiries', value: k.totalInquiries ?? 0, icon: Mail, to: '/admin/contacts', color: 'bg-rose-50 text-rose-700' },
    { label: 'Subscribers', value: k.totalSubscribers ?? 0, icon: Bell, to: '/admin/newsletter', color: 'bg-cyan-50 text-cyan-700' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid (100% Real SQLite Counts) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:border-[#6EA343] transition-all flex items-center gap-3.5"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-2xl font-bold text-[#294145] leading-none">{card.value}</p>
                <p className="text-xs text-gray-500 mt-1 truncate">{card.label}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="font-heading text-lg text-[#294145] mb-4">Published vs Draft Content</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.publishedVsDraft || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="published" name="Published" fill="#6EA343" radius={[6, 6, 0, 0]} />
                <Bar dataKey="draft" name="Draft" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="font-heading text-lg text-[#294145] mb-4">Content Category Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.contentDistribution || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {(charts.contentDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="font-heading text-lg text-[#294145] mb-4">Content Growth (By Month)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.contentGrowth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="items" name="Records Added" stroke="#6EA343" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="font-heading text-lg text-[#294145] mb-4">Monthly Blog Publishing</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyBlogs || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Blogs" fill="#294145" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="font-heading text-lg text-[#294145] mb-4">Contact Inquiries</h2>
          <div className="h-56">
            {(charts.monthlyInquiries || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                No contact inquiries submitted yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyInquiries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Inquiries" fill="#6EA343" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg text-[#294145]">Recent Activity</h2>
            <Link to="/admin/activity-logs" className="text-xs text-[#6EA343] hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {(data?.recentActivity || []).length === 0 ? (
              <p className="text-xs text-gray-400">No admin activity recorded yet.</p>
            ) : (
              data.recentActivity.slice(0, 6).map((act) => (
                <div key={act.id} className="text-xs border-b border-gray-50 pb-2.5 last:border-0">
                  <p className="font-medium text-[#294145]">{act.summary}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" /> {act.created_at} • {act.admin_email || 'System'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Latest Contact Submissions */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg text-[#294145]">Latest Inquiries</h2>
            <Link to="/admin/contacts" className="text-xs text-[#6EA343] hover:underline">Manage</Link>
          </div>
          <div className="space-y-3">
            {(data?.latestInquiries || []).length === 0 ? (
              <p className="text-xs text-gray-400">No inquiries yet.</p>
            ) : (
              data.latestInquiries.map((inq) => (
                <div key={inq.id} className="text-xs border-b border-gray-50 pb-2.5 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#294145] truncate">{inq.full_name}</p>
                    {!inq.is_read && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">New</span>}
                  </div>
                  <p className="text-gray-500 truncate">{inq.subject || inq.email}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recently Edited Content */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg text-[#294145]">Recently Edited Content</h2>
            <Link to="/admin/pages" className="text-xs text-[#6EA343] hover:underline">Pages</Link>
          </div>
          <div className="space-y-3">
            {(data?.recentlyEdited || []).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 text-xs border-b border-gray-50 pb-2.5 last:border-0">
                <div className="min-w-0">
                  <p className="font-medium text-[#294145] truncate">{item.title}</p>
                  <p className="text-[11px] text-gray-400 capitalize">{item.type} • /{item.slug}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                    item.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
