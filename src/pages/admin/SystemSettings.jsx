import React, { useState, useEffect } from 'react';
import { Save, Globe, Phone, Share2, FileText, Wrench, CheckCircle2 } from 'lucide-react';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    siteName: 'TayfBook',
    siteTagline: 'Cửa hàng sách trực tuyến',
    siteDescription: '',
    contactEmail: 'support@tayfbook.com',
    contactPhone: '0123 456 789',
    contactAddress: 'Hà Nội, Việt Nam',
    facebookUrl: '',
    instagramUrl: '',
    youtubeUrl: '',
    tiktokUrl: '',
    returnPolicy: '',
    warrantyPolicy: '',
    termsOfUse: '',
    maintenanceMode: false,
    maintenanceTime: '23:00 - 01:00',
    maintenanceMessage: 'Hệ thống đang được bảo trì để nâng cấp trải nghiệm. Vui lòng quay lại sau.'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    fetch('http://localhost:3000/settings')
      .then(res => res.json())
      .then(data => {
        if (data) setSettings(prev => ({ ...prev, ...data }));
      })
      .catch(err => console.error('Lỗi tải cài đặt hệ thống:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('http://localhost:3000/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 3000);
      }
    } catch (err) {
      console.error('Lỗi lưu cài đặt:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-cam-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8 animate-fade-in-up pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy-900 tracking-tight">Cài đặt hệ thống</h1>
          <p className="text-slate-500 font-medium mt-1">Quản lý thông tin website, liên hệ, chính sách và chế độ bảo trì.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-navy-900 text-white rounded-2xl font-black shadow-lg shadow-navy-900/20 hover:bg-navy-800 transition-all disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </button>
      </div>

      {savedToast && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 text-green-700 rounded-2xl text-sm font-bold">
          <CheckCircle2 className="w-5 h-5" /> Đã lưu cài đặt hệ thống thành công!
        </div>
      )}

      {/* Chế độ bảo trì */}
      <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-navy-900">Chế độ bảo trì</h2>
              <p className="text-sm text-slate-500">Khi bật, khách hàng sẽ thấy màn hình thông báo bảo trì kèm thời gian dự kiến.</p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={!!settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            />
            <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-cam-500"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Thời gian bảo trì dự kiến</label>
            <input
              type="text"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              placeholder="VD: 23:00 - 01:00 (12/12/2026)"
              value={settings.maintenanceTime || ''}
              onChange={(e) => setSettings({ ...settings, maintenanceTime: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Thông báo bảo trì</label>
            <input
              type="text"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.maintenanceMessage || ''}
              onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Thông tin website & Liên hệ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-navy-50 text-navy-900 rounded-2xl"><Globe className="w-5 h-5" /></div>
            <h2 className="text-lg font-black text-navy-900">Thông tin website</h2>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tên website</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.siteName || ''} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Khẩu hiệu (Tagline)</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.siteTagline || ''} onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Mô tả ngắn</label>
            <textarea rows="3" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.siteDescription || ''} onChange={(e) => setSettings({ ...settings, siteDescription: e.target.value })} />
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-cam-50 text-cam-600 rounded-2xl"><Phone className="w-5 h-5" /></div>
            <h2 className="text-lg font-black text-navy-900">Thông tin liên hệ</h2>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Email hỗ trợ</label>
            <input type="email" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.contactEmail || ''} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Số điện thoại</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.contactPhone || ''} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Địa chỉ</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              value={settings.contactAddress || ''} onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })} />
          </div>
        </div>
      </div>

      {/* Mạng xã hội */}
      <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Share2 className="w-5 h-5" /></div>
          <h2 className="text-lg font-black text-navy-900">Liên kết mạng xã hội</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { key: 'facebookUrl', label: 'Facebook URL', placeholder: 'https://facebook.com/...' },
            { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
            { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://youtube.com/...' },
            { key: 'tiktokUrl', label: 'TikTok URL', placeholder: 'https://tiktok.com/...' }
          ].map(item => (
            <div key={item.key}>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{item.label}</label>
              <input type="url" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
                placeholder={item.placeholder}
                value={settings[item.key] || ''} onChange={(e) => setSettings({ ...settings, [item.key]: e.target.value })} />
            </div>
          ))}
        </div>
      </div>

      {/* Chính sách & Điều khoản */}
      <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><FileText className="w-5 h-5" /></div>
          <h2 className="text-lg font-black text-navy-900">Chính sách & Điều khoản (Hiển thị cho khách hàng)</h2>
        </div>
        <div className="space-y-5">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Chính sách đổi trả</label>
            <textarea rows="4" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              placeholder="Nhập nội dung chính sách đổi trả..."
              value={settings.returnPolicy || ''} onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Chính sách bảo hành</label>
            <textarea rows="4" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              placeholder="Nhập nội dung chính sách bảo hành..."
              value={settings.warrantyPolicy || ''} onChange={(e) => setSettings({ ...settings, warrantyPolicy: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Điều khoản sử dụng</label>
            <textarea rows="4" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
              placeholder="Nhập nội dung điều khoản sử dụng..."
              value={settings.termsOfUse || ''} onChange={(e) => setSettings({ ...settings, termsOfUse: e.target.value })} />
          </div>
        </div>
      </div>
    </form>
  );
};

export default SystemSettings;

