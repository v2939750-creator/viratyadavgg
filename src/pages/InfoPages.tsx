import { ChevronDown, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { useStore } from '../context/StoreContext.tsx';

export function AboutPage() {
  const { siteSettings, navigate } = useStore();
  const { aboutPage, brandStory } = siteSettings;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-20 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs tracking-[0.22em] uppercase text-[#B49A68]">The House of ZEVRN</p>
          <h1 className="font-display text-4xl sm:text-6xl text-[#101010] leading-tight text-balance">
            {aboutPage.headline}
          </h1>
          <p className="text-base sm:text-lg text-[#292929]/85 leading-relaxed">{aboutPage.lead}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-7 py-3.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#292929] cursor-pointer"
            >
              Explore Archive
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-[#101010] overflow-hidden">
          <EditorialImage
            src={brandStory.imageUrl}
            alt="ZEVRN Atelier"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#101010]/10">
        {aboutPage.sections.map((sec, i) => (
          <div key={i} className="bg-[#FFFFFF] border border-[#101010]/10 p-8 space-y-3">
            <p className="font-mono text-xs text-[#B49A68]">0{i + 1}.</p>
            <h2 className="font-display text-2xl text-[#101010]">{sec.title}</h2>
            <p className="text-sm text-[#292929]/85 leading-relaxed">{sec.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { siteSettings, showToast } = useStore();
  const { contact } = siteSettings;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const whatsappUrl = `https://wa.me/${contact.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    contact.whatsappPrefill
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to send message');
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Message received by ZEVRN Client Concierge.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Message failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-20">
      <div className="border-b border-[#101010]/10 pb-6 max-w-2xl">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Client Concierge</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">Contact ZEVRN</h1>
        <p className="text-sm text-[#292929]/80 mt-2">
          Direct assistance with sizing, Cash on Delivery orders, and atelier inquiries.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#101010]">Official Channels</h2>

            <a
              href={`tel:${contact.phone.replace(/\s+/g, '')}`}
              className="flex items-start gap-3 text-sm hover:text-[#B49A68]"
            >
              <Phone className="w-4 h-4 text-[#B49A68] mt-1 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#292929]/60">Phone</p>
                <p className="font-mono font-medium">{contact.phone}</p>
              </div>
            </a>

            <a href={`mailto:${contact.email}`} className="flex items-start gap-3 text-sm hover:text-[#B49A68]">
              <Mail className="w-4 h-4 text-[#B49A68] mt-1 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#292929]/60">Email</p>
                <p className="font-medium">{contact.email}</p>
              </div>
            </a>

            <a
              href={contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 text-sm hover:text-[#B49A68]"
            >
              <Instagram className="w-4 h-4 text-[#B49A68] mt-1 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#292929]/60">Instagram</p>
                <p className="font-medium">{contact.instagramHandle}</p>
              </div>
            </a>

            <div className="flex items-start gap-3 text-sm">
              <MapPin className="w-4 h-4 text-[#B49A68] mt-1 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#292929]/60">Atelier</p>
                <p>{contact.atelierAddress}</p>
                <p className="text-xs text-[#292929]/70 mt-0.5">{contact.supportHours}</p>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#B49A68]" />
              <span>Message on WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#101010]/10 p-8">
          <h2 className="font-display text-2xl text-[#101010] mb-6">Send a Direct Inquiry</h2>
          {sent ? (
            <div className="bg-[#F5F1E8] border border-[#B49A68] p-6 space-y-3">
              <p className="font-display text-2xl">Inquiry Received</p>
              <p className="text-sm text-[#292929]">
                Thank you for contacting ZEVRN. Our concierge team will respond via email or phone shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="text-xs underline uppercase tracking-wider cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject *"
                  className="border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can our team assist you? *"
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
              />
              <button
                type="submit"
                disabled={sending}
                className="px-8 py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
              >
                {sending ? 'Sending...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const { siteSettings } = useStore();
  const [openId, setOpenId] = useState<string | null>(siteSettings.faqs[0]?.id || null);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-20 space-y-10">
      <div className="border-b border-[#101010]/10 pb-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Client Knowledge Base</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="space-y-3">
        {siteSettings.faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="bg-[#FFFFFF] border border-[#101010]/10">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full px-6 py-5 flex items-center justify-between text-left gap-4 cursor-pointer"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#B49A68]">
                    {faq.category}
                  </span>
                  <h2 className="font-sans text-base font-semibold text-[#101010] mt-0.5">
                    {faq.question}
                  </h2>
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 text-sm text-[#292929]/85 leading-relaxed border-t border-[#101010]/10 pt-4">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SizeGuidePage() {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const conv = (val: number) => (unit === 'in' ? val : Math.round(val * 2.54));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 lg:py-20 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#101010]/10 pb-6">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Architectural Proportions</p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">ZEVRN Size Guide</h1>
        </div>
        <div className="inline-flex border border-[#101010]/15 bg-[#FFFFFF] p-1 self-start">
          <button
            type="button"
            onClick={() => setUnit('in')}
            className={`px-4 py-1.5 text-xs font-medium uppercase cursor-pointer ${
              unit === 'in' ? 'bg-[#101010] text-[#F5F1E8]' : ''
            }`}
          >
            Inches
          </button>
          <button
            type="button"
            onClick={() => setUnit('cm')}
            className={`px-4 py-1.5 text-xs font-medium uppercase cursor-pointer ${
              unit === 'cm' ? 'bg-[#101010] text-[#F5F1E8]' : ''
            }`}
          >
            Centimeters
          </button>
        </div>
      </div>

      <div className="space-y-10">
        <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 sm:p-8 overflow-x-auto">
          <h2 className="font-display text-2xl mb-4">Oversized T-Shirts & Sweatshirts</h2>
          <table className="w-full text-sm text-left font-mono tabular-nums">
            <thead className="border-b border-[#101010]/15 text-xs uppercase text-[#292929]/70">
              <tr>
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 px-4">Chest ({unit})</th>
                <th className="py-3 px-4">Length ({unit})</th>
                <th className="py-3 px-4">Shoulder ({unit})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101010]/10">
              {[
                { s: 'XS', c: 42, l: 27, sh: 20.5 },
                { s: 'S', c: 44, l: 28, sh: 21.5 },
                { s: 'M', c: 46, l: 29, sh: 22.5 },
                { s: 'L', c: 48, l: 30, sh: 23.5 },
                { s: 'XL', c: 50, l: 31, sh: 24.5 },
                { s: 'XXL', c: 52, l: 32, sh: 25.5 },
              ].map((r) => (
                <tr key={r.s}>
                  <td className="py-3 pr-4 font-semibold">{r.s}</td>
                  <td className="py-3 px-4">{conv(r.c)}</td>
                  <td className="py-3 px-4">{conv(r.l)}</td>
                  <td className="py-3 px-4">{conv(r.sh)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 sm:p-8 overflow-x-auto">
          <h2 className="font-display text-2xl mb-4">Tailored & Wide-Leg Trousers</h2>
          <table className="w-full text-sm text-left font-mono tabular-nums">
            <thead className="border-b border-[#101010]/15 text-xs uppercase text-[#292929]/70">
              <tr>
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 px-4">Waist ({unit})</th>
                <th className="py-3 px-4">Outseam ({unit})</th>
                <th className="py-3 px-4">Hem Opening ({unit})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101010]/10">
              {[
                { s: '28', w: 28, o: 41, h: 9.5 },
                { s: '30', w: 30, o: 41.5, h: 10 },
                { s: '32', w: 32, o: 42, h: 10.5 },
                { s: '34', w: 34, o: 42.5, h: 11 },
                { s: '36', w: 36, o: 43, h: 11.5 },
              ].map((r) => (
                <tr key={r.s}>
                  <td className="py-3 pr-4 font-semibold">{r.s}</td>
                  <td className="py-3 px-4">{conv(r.w)}</td>
                  <td className="py-3 px-4">{conv(r.o)}</td>
                  <td className="py-3 px-4">{conv(r.h)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({
  type,
}: {
  type: 'shipping' | 'return' | 'privacy' | 'terms';
}) {
  const { siteSettings } = useStore();
  const { policies } = siteSettings;

  const map = {
    shipping: { title: 'Shipping Policy', body: policies.shippingPolicy },
    return: { title: 'Return & Refund Policy', body: policies.returnPolicy },
    privacy: { title: 'Privacy Policy', body: policies.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: policies.termsConditions },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-20 space-y-6">
      <div className="border-b border-[#101010]/10 pb-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">ZEVRN House Policies</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">{map.title}</h1>
      </div>
      <div className="bg-[#FFFFFF] border border-[#101010]/10 p-8 sm:p-10 text-sm sm:text-base text-[#292929] leading-relaxed whitespace-pre-line">
        {map.body}
      </div>
    </div>
  );
}
