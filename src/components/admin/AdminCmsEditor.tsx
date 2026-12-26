import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { HomepageSectionKey, Product, SiteSettings } from '../../types/index.ts';

type CmsSubTab = 'order' | 'headerHero' | 'catalogBanners' | 'storySocial' | 'footerPolicies';

const SECTION_LABELS: Record<HomepageSectionKey, string> = {
  hero: 'Hero Banner',
  curatedShelf: 'New Arrivals & Best Sellers Shelf',
  categories: 'Shop By Category Grid',
  collections: 'Featured Collections',
  featuredProducts: 'Signature Featured Products',
  promotionalBanners: 'Promotional / Exclusive Banners',
  brandStory: 'Brand Story & Craft',
  testimonials: 'Client Reviews & Testimonials',
  instagram: 'Instagram Lookbook (@zevrn.in)',
  newsletter: 'Newsletter Subscription',
};

interface AdminCmsEditorProps {
  cmsDraft: SiteSettings;
  setCmsDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  hasDraftChanges: boolean;
  products: Product[];
  savingCms: boolean;
  onSaveDraft: () => Promise<void>;
  onPublish: () => Promise<void>;
  onLivePreview: () => void;
  onUploadSingle: (file: File) => Promise<string | null>;
}

export function AdminCmsEditor({
  cmsDraft,
  setCmsDraft,
  hasDraftChanges,
  products,
  savingCms,
  onSaveDraft,
  onPublish,
  onLivePreview,
  onUploadSingle,
}: AdminCmsEditorProps) {
  const [subTab, setSubTab] = useState<CmsSubTab>('order');

  const uploadField = async (
    e: React.ChangeEvent<HTMLInputElement>,
    applyUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await onUploadSingle(file);
    if (url) applyUrl(url);
    e.target.value = '';
  };

  const getSectionVisible = (key: HomepageSectionKey): boolean => {
    switch (key) {
      case 'hero':
        return cmsDraft.hero.visible;
      case 'categories':
        return cmsDraft.homepageCategories.visible;
      case 'collections':
        return cmsDraft.collectionsSection.visible;
      case 'featuredProducts':
        return cmsDraft.featuredProductsSection.visible;
      case 'promotionalBanners':
        return cmsDraft.promotionalBanners.some((b) => b.visible);
      case 'brandStory':
        return cmsDraft.brandStory.visible;
      case 'testimonials':
        return cmsDraft.testimonialsSection.visible;
      case 'instagram':
        return cmsDraft.instagramGallery.visible;
      case 'newsletter':
        return cmsDraft.newsletterSection.visible;
      case 'curatedShelf':
      default:
        return true;
    }
  };

  const toggleSectionVisible = (key: HomepageSectionKey) => {
    setCmsDraft((prev) => {
      switch (key) {
        case 'hero':
          return { ...prev, hero: { ...prev.hero, visible: !prev.hero.visible } };
        case 'categories':
          return {
            ...prev,
            homepageCategories: { ...prev.homepageCategories, visible: !prev.homepageCategories.visible },
          };
        case 'collections':
          return {
            ...prev,
            collectionsSection: { ...prev.collectionsSection, visible: !prev.collectionsSection.visible },
          };
        case 'featuredProducts':
          return {
            ...prev,
            featuredProductsSection: {
              ...prev.featuredProductsSection,
              visible: !prev.featuredProductsSection.visible,
            },
          };
        case 'promotionalBanners': {
          const anyVisible = prev.promotionalBanners.some((b) => b.visible);
          return {
            ...prev,
            promotionalBanners: prev.promotionalBanners.map((b) => ({ ...b, visible: !anyVisible })),
          };
        }
        case 'brandStory':
          return { ...prev, brandStory: { ...prev.brandStory, visible: !prev.brandStory.visible } };
        case 'testimonials':
          return {
            ...prev,
            testimonialsSection: { ...prev.testimonialsSection, visible: !prev.testimonialsSection.visible },
          };
        case 'instagram':
          return {
            ...prev,
            instagramGallery: { ...prev.instagramGallery, visible: !prev.instagramGallery.visible },
          };
        case 'newsletter':
          return {
            ...prev,
            newsletterSection: { ...prev.newsletterSection, visible: !prev.newsletterSection.visible },
          };
        default:
          return prev;
      }
    });
  };

  const moveSectionOrder = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= cmsDraft.homepageSectionOrder.length) return;
    setCmsDraft((prev) => {
      const next = [...prev.homepageSectionOrder];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, homepageSectionOrder: next };
    });
  };

  const moveArrayItem = <T,>(arr: T[], idx: number, delta: -1 | 1): T[] => {
    const target = idx + delta;
    if (target < 0 || target >= arr.length) return arr;
    const next = [...arr];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    return next;
  };

  return (
    <div className="space-y-6">
      {/* Top Sticky Action Bar */}
      <div className="bg-[#101010] text-[#F5F1E8] p-5 flex flex-wrap items-center justify-between gap-4 sticky top-20 z-20 border border-[#B49A68]/30">
        <div>
          <div className="flex items-center gap-2.5">
            <p className="text-xs uppercase tracking-[0.16em] text-[#B49A68]">Complete Homepage & Storefront CMS</p>
            {hasDraftChanges && (
              <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[#B49A68] text-[#101010]">
                Draft Saved
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl">Design, Reorder & Publish Live Website</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={savingCms}
            onClick={() => void onSaveDraft()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#F5F1E8]/30 text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-[#B49A68]" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={onLivePreview}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#B49A68] text-[#B49A68] hover:bg-[#B49A68] hover:text-[#101010] text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
          <button
            type="button"
            disabled={savingCms}
            onClick={() => void onPublish()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B49A68] text-[#101010] hover:bg-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{savingCms ? 'Saving...' : 'Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Section Switcher */}
      <div className="flex flex-wrap gap-2 bg-[#FFFFFF] border border-[#101010]/10 p-3">
        {[
          { id: 'order', label: '1. Section Order & Visibility' },
          { id: 'headerHero', label: '2. Announcement, Header & Hero' },
          { id: 'catalogBanners', label: '3. Featured Products, Categories & Banners' },
          { id: 'storySocial', label: '4. Story, Reviews, Instagram & Newsletter' },
          { id: 'footerPolicies', label: '5. Footer, Contact & Policies' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id as CmsSubTab)}
            className={`px-3.5 py-2 text-xs font-medium tracking-wide cursor-pointer transition-colors ${
              subTab === item.id
                ? 'bg-[#101010] text-[#F5F1E8]'
                : 'bg-[#F5F1E8] text-[#292929] hover:bg-[#101010]/10'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* SUBTAB 1: SECTION ORDER & VISIBILITY */}
      {subTab === 'order' && (
        <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
          <div>
            <h3 className="font-display text-2xl">Homepage Section Ordering & Visibility</h3>
            <p className="text-xs text-[#292929]/75 mt-1">
              Move sections up or down to reshape the homepage flow, and hide or reveal any section instantly.
            </p>
          </div>
          <div className="space-y-2">
            {cmsDraft.homepageSectionOrder.map((secKey, idx) => {
              const visible = getSectionVisible(secKey);
              return (
                <div
                  key={secKey}
                  className={`flex items-center justify-between gap-4 border p-3.5 ${
                    visible ? 'border-[#101010]/15 bg-[#FFFFFF]' : 'border-[#101010]/10 bg-[#F5F1E8]/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#B49A68] w-6">0{idx + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-[#101010]">{SECTION_LABELS[secKey] || secKey}</p>
                      <p className="text-[11px] font-mono text-[#292929]/60">{secKey}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {secKey !== 'curatedShelf' && (
                      <button
                        type="button"
                        onClick={() => toggleSectionVisible(secKey)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs cursor-pointer ${
                          visible ? 'border-[#101010]/20 text-[#101010]' : 'bg-[#101010] text-[#F5F1E8]'
                        }`}
                      >
                        {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{visible ? 'Visible' : 'Hidden'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSectionOrder(idx, -1)}
                      className="p-1.5 border border-[#101010]/20 disabled:opacity-30 hover:bg-[#F5F1E8] cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cmsDraft.homepageSectionOrder.length - 1}
                      onClick={() => moveSectionOrder(idx, 1)}
                      className="p-1.5 border border-[#101010]/20 disabled:opacity-30 hover:bg-[#F5F1E8] cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ANNOUNCEMENT, NAVIGATION & HERO */}
      {subTab === 'headerHero' && (
        <div className="space-y-6">
          {/* Announcement Bar */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Announcement Bar</h3>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsDraft.announcementBar.enabled}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      announcementBar: { ...cmsDraft.announcementBar, enabled: e.target.checked },
                    })
                  }
                />
                <span>Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={cmsDraft.announcementBar.text}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    announcementBar: { ...cmsDraft.announcementBar, text: e.target.value },
                  })
                }
                placeholder="Announcement Copy"
                className="sm:col-span-2 border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.announcementBar.linkLabel}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    announcementBar: { ...cmsDraft.announcementBar, linkLabel: e.target.value },
                  })
                }
                placeholder="CTA Label"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={cmsDraft.announcementBar.linkHref}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    announcementBar: { ...cmsDraft.announcementBar, linkHref: e.target.value },
                  })
                }
                placeholder="Link Path (e.g. /shop)"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <label className="flex items-center gap-2 border border-[#101010]/20 px-3 py-1.5 text-xs">
                <input
                  type="color"
                  value={cmsDraft.announcementBar.bgColor || '#101010'}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      announcementBar: { ...cmsDraft.announcementBar, bgColor: e.target.value },
                    })
                  }
                />
                <span>Background: {cmsDraft.announcementBar.bgColor}</span>
              </label>
              <label className="flex items-center gap-2 border border-[#101010]/20 px-3 py-1.5 text-xs">
                <input
                  type="color"
                  value={cmsDraft.announcementBar.textColor || '#F5F1E8'}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      announcementBar: { ...cmsDraft.announcementBar, textColor: e.target.value },
                    })
                  }
                />
                <span>Text Color: {cmsDraft.announcementBar.textColor}</span>
              </label>
            </div>
          </div>

          {/* Navigation & Logo */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Navigation Header & Brand Mark</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={cmsDraft.navigation.logoText}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    navigation: { ...cmsDraft.navigation, logoText: e.target.value },
                  })
                }
                placeholder="Logo Wordmark (ZEVRN)"
                className="border border-[#101010]/20 px-3 py-2 text-sm font-display"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cmsDraft.navigation.logoImageUrl}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      navigation: { ...cmsDraft.navigation, logoImageUrl: e.target.value },
                    })
                  }
                  placeholder="Optional Logo Image URL"
                  className="flex-1 border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                />
                <label className="px-3 py-2 border border-[#101010]/20 text-xs cursor-pointer flex items-center">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void uploadField(e, (url) =>
                        setCmsDraft((prev) => ({
                          ...prev,
                          navigation: { ...prev.navigation, logoImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={cmsDraft.navigation.promoText}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    navigation: { ...cmsDraft.navigation, promoText: e.target.value },
                  })
                }
                placeholder="Header Promo Note"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider font-semibold">Menu Links</p>
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      navigation: {
                        ...cmsDraft.navigation,
                        links: [
                          ...cmsDraft.navigation.links,
                          { id: `nav-${Date.now()}`, label: 'New Link', href: '/shop', visible: true },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Nav Item
                </button>
              </div>
              {cmsDraft.navigation.links.map((link, idx) => (
                <div key={link.id} className="grid grid-cols-12 gap-2 items-center border border-[#101010]/10 p-2">
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        navigation: {
                          ...cmsDraft.navigation,
                          links: cmsDraft.navigation.links.map((l, i) =>
                            i === idx ? { ...l, label: e.target.value } : l
                          ),
                        },
                      })
                    }
                    className="col-span-4 border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={link.href}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        navigation: {
                          ...cmsDraft.navigation,
                          links: cmsDraft.navigation.links.map((l, i) =>
                            i === idx ? { ...l, href: e.target.value } : l
                          ),
                        },
                      })
                    }
                    className="col-span-4 border border-[#101010]/20 px-2.5 py-1.5 text-xs font-mono"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={link.visible}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          navigation: {
                            ...cmsDraft.navigation,
                            links: cmsDraft.navigation.links.map((l, i) =>
                              i === idx ? { ...l, visible: e.target.checked } : l
                            ),
                          },
                        })
                      }
                    />
                    <span>Show</span>
                  </label>
                  <div className="col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          navigation: {
                            ...cmsDraft.navigation,
                            links: moveArrayItem(cmsDraft.navigation.links, idx, -1),
                          },
                        })
                      }
                      className="p-1 border border-[#101010]/15 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          navigation: {
                            ...cmsDraft.navigation,
                            links: cmsDraft.navigation.links.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-1 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Section */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-2xl">Hero Section</h3>
              <div className="flex items-center gap-4">
                <select
                  value={cmsDraft.hero.layout}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      hero: { ...cmsDraft.hero, layout: e.target.value as SiteSettings['hero']['layout'] },
                    })
                  }
                  className="border border-[#101010]/20 px-3 py-1.5 text-xs"
                >
                  <option value="full-bleed">Layout: Full-Bleed Editorial</option>
                  <option value="split">Layout: Split Studio + Visual</option>
                  <option value="centered">Layout: Centered Runway</option>
                </select>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cmsDraft.hero.visible}
                    onChange={(e) =>
                      setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, visible: e.target.checked } })
                    }
                  />
                  <span>Visible</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cmsDraft.hero.eyebrow}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, eyebrow: e.target.value } })
                }
                placeholder="Eyebrow Tag"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.hero.headline}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, headline: e.target.value } })
                }
                placeholder="Hero Headline"
                className="border border-[#101010]/20 px-3 py-2 text-sm font-display"
              />
              <textarea
                rows={2}
                value={cmsDraft.hero.description}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, description: e.target.value } })
                }
                placeholder="Hero Description"
                className="sm:col-span-2 border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.hero.primaryCtaLabel}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, primaryCtaLabel: e.target.value } })
                }
                placeholder="Primary CTA Label"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.hero.primaryCtaHref}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, primaryCtaHref: e.target.value } })
                }
                placeholder="Primary CTA Link (/shop)"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                value={cmsDraft.hero.secondaryCtaLabel}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, secondaryCtaLabel: e.target.value } })
                }
                placeholder="Secondary CTA Label"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.hero.secondaryCtaHref}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, secondaryCtaHref: e.target.value } })
                }
                placeholder="Secondary CTA Link (/collections)"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <div className="sm:col-span-2 flex gap-2">
                <input
                  type="text"
                  value={cmsDraft.hero.imageUrl}
                  onChange={(e) =>
                    setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, imageUrl: e.target.value } })
                  }
                  placeholder="Hero Banner Image URL"
                  className="flex-1 border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                />
                <label className="px-4 py-2 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-wider cursor-pointer flex items-center">
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void uploadField(e, (url) =>
                        setCmsDraft((prev) => ({ ...prev, hero: { ...prev.hero, imageUrl: url } }))
                      )
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: FEATURED PRODUCTS, CATEGORIES, COLLECTIONS & PROMO BANNERS */}
      {subTab === 'catalogBanners' && (
        <div className="space-y-6">
          {/* Featured Products */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Featured Products Section</h3>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsDraft.featuredProductsSection.visible}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      featuredProductsSection: {
                        ...cmsDraft.featuredProductsSection,
                        visible: e.target.checked,
                      },
                    })
                  }
                />
                <span>Visible</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={cmsDraft.featuredProductsSection.eyebrow}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    featuredProductsSection: { ...cmsDraft.featuredProductsSection, eyebrow: e.target.value },
                  })
                }
                placeholder="Eyebrow"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.featuredProductsSection.heading}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    featuredProductsSection: { ...cmsDraft.featuredProductsSection, heading: e.target.value },
                  })
                }
                placeholder="Section Heading"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={cmsDraft.featuredProductsSection.maxCount}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    featuredProductsSection: {
                      ...cmsDraft.featuredProductsSection,
                      maxCount: Math.max(1, Math.min(12, Number(e.target.value) || 4)),
                    },
                  })
                }
                placeholder="Products to Show"
                className="border border-[#101010]/20 px-3 py-2 text-sm font-mono"
              />
            </div>
            <input
              type="text"
              value={cmsDraft.featuredProductsSection.description}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  featuredProductsSection: { ...cmsDraft.featuredProductsSection, description: e.target.value },
                })
              }
              placeholder="Section Subtitle / Description"
              className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
            />
            <div>
              <p className="text-xs uppercase tracking-wider mb-2">
                Select Specific Products (Leave unselected to auto-show featured catalog items)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto border border-[#101010]/10 p-3">
                {products.map((p) => {
                  const selected = cmsDraft.featuredProductsSection.selectedProductIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center gap-2 text-xs p-2 border cursor-pointer ${
                        selected ? 'border-[#101010] bg-[#F5F1E8]' : 'border-[#101010]/10'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => {
                          setCmsDraft((prev) => {
                            const current = prev.featuredProductsSection.selectedProductIds;
                            const next = e.target.checked
                              ? [...current, p.id]
                              : current.filter((id) => id !== p.id);
                            return {
                              ...prev,
                              featuredProductsSection: {
                                ...prev.featuredProductsSection,
                                selectedProductIds: next,
                              },
                            };
                          });
                        }}
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Promotional Banners */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Promotional & Exclusive Banners</h3>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    promotionalBanners: [
                      ...cmsDraft.promotionalBanners,
                      {
                        id: `banner-${Date.now()}`,
                        eyebrow: 'LIMITED RELEASE',
                        headline: 'NEW SEASON CAPSULE',
                        description: 'Explore architectural luxury silhouettes.',
                        ctaLabel: 'Shop Capsule',
                        ctaHref: '/shop',
                        imageUrl: cmsDraft.hero.imageUrl,
                        visible: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B49A68]" /> Add Banner
              </button>
            </div>
            <div className="space-y-4">
              {cmsDraft.promotionalBanners.map((b, idx) => (
                <div key={b.id} className="border border-[#101010]/15 p-4 space-y-3 bg-[#F5F1E8]/35">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {b.imageUrl && (
                        <img
                          src={b.imageUrl}
                          alt={b.headline || `Banner ${idx + 1}`}
                          className="w-16 h-10 object-cover border border-[#101010]/15 bg-[#EBE5D8]"
                        />
                      )}
                      <span className="text-xs font-mono uppercase">Banner #{idx + 1}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setCmsDraft({
                            ...cmsDraft,
                            promotionalBanners: moveArrayItem(cmsDraft.promotionalBanners, idx, -1),
                          })
                        }
                        title="Move Banner Up"
                        className="p-1 border border-[#101010]/20 bg-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === cmsDraft.promotionalBanners.length - 1}
                        onClick={() =>
                          setCmsDraft({
                            ...cmsDraft,
                            promotionalBanners: moveArrayItem(cmsDraft.promotionalBanners, idx, 1),
                          })
                        }
                        title="Move Banner Down"
                        className="p-1 border border-[#101010]/20 bg-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <label className="flex items-center gap-1.5 text-xs cursor-pointer ml-1">
                        <input
                          type="checkbox"
                          checked={b.visible}
                          onChange={(e) => {
                            const updated = cmsDraft.promotionalBanners.map((item, i) =>
                              i === idx ? { ...item, visible: e.target.checked } : item
                            );
                            setCmsDraft({ ...cmsDraft, promotionalBanners: updated });
                          }}
                        />
                        <span>Visible</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setCmsDraft({
                            ...cmsDraft,
                            promotionalBanners: cmsDraft.promotionalBanners.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-red-700 text-xs underline cursor-pointer ml-1"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={b.eyebrow}
                      onChange={(e) => {
                        const updated = cmsDraft.promotionalBanners.map((item, i) =>
                          i === idx ? { ...item, eyebrow: e.target.value } : item
                        );
                        setCmsDraft({ ...cmsDraft, promotionalBanners: updated });
                      }}
                      placeholder="Eyebrow"
                      className="bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={b.headline}
                      onChange={(e) => {
                        const updated = cmsDraft.promotionalBanners.map((item, i) =>
                          i === idx ? { ...item, headline: e.target.value } : item
                        );
                        setCmsDraft({
                          ...cmsDraft,
                          promotionalBanners: updated,
                          exclusiveBanner:
                            idx === 0 ? { ...cmsDraft.exclusiveBanner, headline: e.target.value } : cmsDraft.exclusiveBanner,
                        });
                      }}
                      placeholder="Banner Headline"
                      className="bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={b.description}
                      onChange={(e) => {
                        const updated = cmsDraft.promotionalBanners.map((item, i) =>
                          i === idx ? { ...item, description: e.target.value } : item
                        );
                        setCmsDraft({
                          ...cmsDraft,
                          promotionalBanners: updated,
                          exclusiveBanner:
                            idx === 0
                              ? { ...cmsDraft.exclusiveBanner, description: e.target.value }
                              : cmsDraft.exclusiveBanner,
                        });
                      }}
                      placeholder="Description"
                      className="sm:col-span-2 bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={b.ctaLabel}
                      onChange={(e) => {
                        const updated = cmsDraft.promotionalBanners.map((item, i) =>
                          i === idx ? { ...item, ctaLabel: e.target.value } : item
                        );
                        setCmsDraft({ ...cmsDraft, promotionalBanners: updated });
                      }}
                      placeholder="Button Label"
                      className="bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={b.ctaHref}
                      onChange={(e) => {
                        const updated = cmsDraft.promotionalBanners.map((item, i) =>
                          i === idx ? { ...item, ctaHref: e.target.value } : item
                        );
                        setCmsDraft({ ...cmsDraft, promotionalBanners: updated });
                      }}
                      placeholder="Button Link (/shop)"
                      className="bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                    />
                    <div className="sm:col-span-2 flex gap-2">
                      <input
                        type="text"
                        value={b.imageUrl}
                        onChange={(e) => {
                          const updated = cmsDraft.promotionalBanners.map((item, i) =>
                            i === idx ? { ...item, imageUrl: e.target.value } : item
                          );
                          setCmsDraft({ ...cmsDraft, promotionalBanners: updated });
                        }}
                        placeholder="Banner Image URL"
                        className="flex-1 bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                      />
                      <label className="px-3 py-2 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer flex items-center">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void uploadField(e, (url) =>
                              setCmsDraft((prev) => ({
                                ...prev,
                                promotionalBanners: prev.promotionalBanners.map((item, i) =>
                                  i === idx ? { ...item, imageUrl: url } : item
                                ),
                              }))
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Categories & Featured Collections */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Homepage Categories Showcase</h3>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    homepageCategories: {
                      ...cmsDraft.homepageCategories,
                      items: [
                        ...cmsDraft.homepageCategories.items,
                        {
                          id: `cat-${Date.now()}`,
                          name: 'New Category',
                          slug: 'Hoodies',
                          description: 'Heavyweight capsule edit',
                          imageUrl: cmsDraft.hero.imageUrl,
                          visible: true,
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B49A68]" /> Add Category
              </button>
            </div>
            <div className="space-y-3">
              {cmsDraft.homepageCategories.items.map((cat, idx) => (
                <div key={cat.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-[#101010]/10 p-3">
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        homepageCategories: {
                          ...cmsDraft.homepageCategories,
                          items: cmsDraft.homepageCategories.items.map((c, i) =>
                            i === idx ? { ...c, name: e.target.value } : c
                          ),
                        },
                      })
                    }
                    placeholder="Title"
                    className="sm:col-span-3 border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={cat.slug}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        homepageCategories: {
                          ...cmsDraft.homepageCategories,
                          items: cmsDraft.homepageCategories.items.map((c, i) =>
                            i === idx ? { ...c, slug: e.target.value } : c
                          ),
                        },
                      })
                    }
                    placeholder="Category Filter"
                    className="sm:col-span-2 border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={cat.imageUrl}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        homepageCategories: {
                          ...cmsDraft.homepageCategories,
                          items: cmsDraft.homepageCategories.items.map((c, i) =>
                            i === idx ? { ...c, imageUrl: e.target.value } : c
                          ),
                        },
                      })
                    }
                    placeholder="Image URL"
                    className="sm:col-span-4 border border-[#101010]/20 px-2.5 py-1.5 text-xs font-mono"
                  />
                  <label className="sm:col-span-1 text-[11px] underline text-center cursor-pointer">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void uploadField(e, (url) =>
                          setCmsDraft((prev) => ({
                            ...prev,
                            homepageCategories: {
                              ...prev.homepageCategories,
                              items: prev.homepageCategories.items.map((c, i) =>
                                i === idx ? { ...c, imageUrl: url } : c
                              ),
                            },
                          }))
                        )
                      }
                    />
                  </label>
                  <label className="sm:col-span-1 flex items-center justify-center gap-1 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cat.visible}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          homepageCategories: {
                            ...cmsDraft.homepageCategories,
                            items: cmsDraft.homepageCategories.items.map((c, i) =>
                              i === idx ? { ...c, visible: e.target.checked } : c
                            ),
                          },
                        })
                      }
                    />
                    <span>Show</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCmsDraft({
                        ...cmsDraft,
                        homepageCategories: {
                          ...cmsDraft.homepageCategories,
                          items: cmsDraft.homepageCategories.items.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="sm:col-span-1 text-red-700 justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Featured Collections ({cmsDraft.featuredCollections.length})</h3>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    featuredCollections: [
                      ...cmsDraft.featuredCollections,
                      {
                        slug: `capsule-${Date.now().toString().slice(-4)}`,
                        title: 'New Capsule',
                        subtitle: 'Limited Architectural Drop',
                        description: 'Heavyweight cotton essentials.',
                        season: 'DROP 04',
                        image: cmsDraft.hero.imageUrl,
                        visible: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B49A68]" /> Add Collection
              </button>
            </div>
            <div className="space-y-3">
              {cmsDraft.featuredCollections.map((col, idx) => (
                <div key={col.slug} className="border border-[#101010]/10 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={col.title}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        featuredCollections: cmsDraft.featuredCollections.map((c, i) =>
                          i === idx ? { ...c, title: e.target.value } : c
                        ),
                      })
                    }
                    placeholder="Title"
                    className="sm:col-span-3 border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={col.season}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        featuredCollections: cmsDraft.featuredCollections.map((c, i) =>
                          i === idx ? { ...c, season: e.target.value } : c
                        ),
                      })
                    }
                    placeholder="Season"
                    className="sm:col-span-2 border border-[#101010]/20 px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={col.image}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        featuredCollections: cmsDraft.featuredCollections.map((c, i) =>
                          i === idx ? { ...c, image: e.target.value } : c
                        ),
                      })
                    }
                    placeholder="Image URL"
                    className="sm:col-span-5 border border-[#101010]/20 px-2.5 py-1.5 text-xs font-mono"
                  />
                  <label className="sm:col-span-1 text-[11px] underline text-center cursor-pointer">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void uploadField(e, (url) =>
                          setCmsDraft((prev) => ({
                            ...prev,
                            featuredCollections: prev.featuredCollections.map((c, i) =>
                              i === idx ? { ...c, image: url } : c
                            ),
                          }))
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCmsDraft({
                        ...cmsDraft,
                        featuredCollections: cmsDraft.featuredCollections.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 text-red-700 justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: BRAND STORY, TESTIMONIALS, INSTAGRAM & NEWSLETTER */}
      {subTab === 'storySocial' && (
        <div className="space-y-6">
          {/* Brand Story */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Brand Story & Editorial Narrative</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cmsDraft.brandStory.eyebrow}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    brandStory: { ...cmsDraft.brandStory, eyebrow: e.target.value },
                  })
                }
                placeholder="Eyebrow"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cmsDraft.brandStory.headline}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    brandStory: { ...cmsDraft.brandStory, headline: e.target.value },
                  })
                }
                placeholder="Headline"
                className="border border-[#101010]/20 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={cmsDraft.brandStory.paragraphs.join('\n\n')}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  brandStory: {
                    ...cmsDraft.brandStory,
                    paragraphs: e.target.value.split('\n\n').filter(Boolean),
                  },
                })
              }
              className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={cmsDraft.brandStory.imageUrl}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    brandStory: { ...cmsDraft.brandStory, imageUrl: e.target.value },
                  })
                }
                placeholder="Brand Story Image URL"
                className="flex-1 border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <label className="px-4 py-2 bg-[#101010] text-[#F5F1E8] text-xs uppercase cursor-pointer">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    void uploadField(e, (url) =>
                      setCmsDraft((prev) => ({
                        ...prev,
                        brandStory: { ...prev.brandStory, imageUrl: url },
                      }))
                    )
                  }
                />
              </label>
            </div>
          </div>

          {/* Dedicated About Us Page Editor */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl">About Us Page Content (/about)</h3>
                <p className="text-xs text-[#292929]/70 mt-0.5">
                  Control the headline, lead manifesto, and editorial pillars displayed on the About ZEVRN page.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    aboutPage: {
                      ...cmsDraft.aboutPage,
                      sections: [
                        ...cmsDraft.aboutPage.sections,
                        { title: 'New Pillar', body: 'Describe your atelier craft or brand promise.' },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B49A68]" /> Add Pillar
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={cmsDraft.aboutPage.headline}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    aboutPage: { ...cmsDraft.aboutPage, headline: e.target.value },
                  })
                }
                placeholder="About Page Headline"
                className="w-full border border-[#101010]/20 px-3 py-2 text-sm font-display"
              />
              <textarea
                rows={2}
                value={cmsDraft.aboutPage.lead}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    aboutPage: { ...cmsDraft.aboutPage, lead: e.target.value },
                  })
                }
                placeholder="About Page Lead Manifesto"
                className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-3 pt-2 border-t border-[#101010]/10">
              {cmsDraft.aboutPage.sections.map((sec, idx) => (
                <div key={idx} className="border border-[#101010]/10 p-3 space-y-2 bg-[#F5F1E8]/35">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          aboutPage: {
                            ...cmsDraft.aboutPage,
                            sections: cmsDraft.aboutPage.sections.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            ),
                          },
                        })
                      }
                      placeholder="Section Title"
                      className="flex-1 bg-[#FFFFFF] border border-[#101010]/20 px-2.5 py-1.5 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          aboutPage: {
                            ...cmsDraft.aboutPage,
                            sections: cmsDraft.aboutPage.sections.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="text-red-700 text-xs underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={sec.body}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        aboutPage: {
                          ...cmsDraft.aboutPage,
                          sections: cmsDraft.aboutPage.sections.map((item, i) =>
                            i === idx ? { ...item, body: e.target.value } : item
                          ),
                        },
                      })
                    }
                    placeholder="Section Body Copy"
                    className="w-full bg-[#FFFFFF] border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Testimonials */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Customer Reviews & Testimonials</h3>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    testimonials: [
                      ...cmsDraft.testimonials,
                      {
                        id: `t-${Date.now()}`,
                        name: 'New Client',
                        city: 'Mumbai',
                        garment: 'ZEVRN Monolith Tee',
                        quote: 'Exceptional heavyweight drape and finish.',
                        rating: 5,
                        visible: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B49A68]" /> Add Testimonial
              </button>
            </div>
            <div className="space-y-3">
              {cmsDraft.testimonials.map((t, idx) => (
                <div key={t.id} className="border border-[#101010]/10 p-3 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          testimonials: cmsDraft.testimonials.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          ),
                        })
                      }
                      placeholder="Client Name"
                      className="border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={t.city}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          testimonials: cmsDraft.testimonials.map((item, i) =>
                            i === idx ? { ...item, city: e.target.value } : item
                          ),
                        })
                      }
                      placeholder="City"
                      className="border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={t.garment}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          testimonials: cmsDraft.testimonials.map((item, i) =>
                            i === idx ? { ...item, garment: e.target.value } : item
                          ),
                        })
                      }
                      placeholder="Garment"
                      className="border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setCmsDraft({
                            ...cmsDraft,
                            testimonials: cmsDraft.testimonials.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-red-700 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={t.quote}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        testimonials: cmsDraft.testimonials.map((item, i) =>
                          i === idx ? { ...item, quote: e.target.value } : item
                        ),
                      })
                    }
                    placeholder="Quote"
                    className="w-full border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Instagram & Newsletter */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Instagram Gallery & Newsletter</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cmsDraft.instagramGallery.handle}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    instagramGallery: { ...cmsDraft.instagramGallery, handle: e.target.value },
                  })
                }
                placeholder="Instagram Handle"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={cmsDraft.instagramGallery.profileUrl}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    instagramGallery: { ...cmsDraft.instagramGallery, profileUrl: e.target.value },
                  })
                }
                placeholder="Instagram URL"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
            </div>

            {/* Instagram Posts */}
            <div className="space-y-3 pt-2 border-t border-[#101010]/10">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider font-semibold">
                  Gallery Posts ({cmsDraft.instagramGallery.posts.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      instagramGallery: {
                        ...cmsDraft.instagramGallery,
                        posts: [
                          ...cmsDraft.instagramGallery.posts,
                          {
                            id: `ig-${Date.now()}`,
                            imageUrl: cmsDraft.hero.imageUrl,
                            caption: 'ZEVRN Editorial Look',
                          },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#B49A68]" /> Add Post
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cmsDraft.instagramGallery.posts.map((post, idx) => (
                  <div key={post.id} className="border border-[#101010]/10 p-2.5 flex gap-3 items-start bg-[#F5F1E8]/35">
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt={post.caption}
                        className="w-14 h-14 object-cover shrink-0 bg-[#EBE5D8]"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        value={post.caption}
                        onChange={(e) =>
                          setCmsDraft({
                            ...cmsDraft,
                            instagramGallery: {
                              ...cmsDraft.instagramGallery,
                              posts: cmsDraft.instagramGallery.posts.map((p, i) =>
                                i === idx ? { ...p, caption: e.target.value } : p
                              ),
                            },
                          })
                        }
                        placeholder="Caption"
                        className="w-full bg-[#FFFFFF] border border-[#101010]/20 px-2 py-1 text-xs"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={post.imageUrl}
                          onChange={(e) =>
                            setCmsDraft({
                              ...cmsDraft,
                              instagramGallery: {
                                ...cmsDraft.instagramGallery,
                                posts: cmsDraft.instagramGallery.posts.map((p, i) =>
                                  i === idx ? { ...p, imageUrl: e.target.value } : p
                                ),
                              },
                            })
                          }
                          placeholder="Image URL"
                          className="flex-1 min-w-0 bg-[#FFFFFF] border border-[#101010]/20 px-2 py-1 text-[11px] font-mono"
                        />
                        <label className="px-2 py-1 bg-[#101010] text-[#F5F1E8] text-[10px] cursor-pointer flex items-center shrink-0">
                          Up
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void uploadField(e, (url) =>
                                setCmsDraft((prev) => ({
                                  ...prev,
                                  instagramGallery: {
                                    ...prev.instagramGallery,
                                    posts: prev.instagramGallery.posts.map((p, i) =>
                                      i === idx ? { ...p, imageUrl: url } : p
                                    ),
                                  },
                                }))
                              )
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCmsDraft({
                              ...cmsDraft,
                              instagramGallery: {
                                ...cmsDraft.instagramGallery,
                                posts: cmsDraft.instagramGallery.posts.filter((_, i) => i !== idx),
                              },
                            })
                          }
                          className="text-red-700 p-1 cursor-pointer shrink-0"
                          title="Remove Post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#101010]/10">
              <input
                type="text"
                value={cmsDraft.newsletterSection.heading}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    newsletterSection: { ...cmsDraft.newsletterSection, heading: e.target.value },
                  })
                }
                placeholder="Newsletter Heading"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={cmsDraft.newsletterSection.buttonLabel}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    newsletterSection: { ...cmsDraft.newsletterSection, buttonLabel: e.target.value },
                  })
                }
                placeholder="Newsletter Button Label"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={cmsDraft.newsletterSection.description}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    newsletterSection: { ...cmsDraft.newsletterSection, description: e.target.value },
                  })
                }
                placeholder="Newsletter Description"
                className="sm:col-span-2 border border-[#101010]/20 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: FOOTER, CONTACT, CHECKOUT & POLICIES */}
      {subTab === 'footerPolicies' && (
        <div className="space-y-6">
          {/* Footer & Social Links */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Footer Content, Menus & Social Links</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cmsDraft.footer.tagline}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, footer: { ...cmsDraft.footer, tagline: e.target.value } })
                }
                placeholder="Brand Tagline"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={cmsDraft.footer.copyright}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, footer: { ...cmsDraft.footer, copyright: e.target.value } })
                }
                placeholder="Copyright Notice"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={cmsDraft.footer.description}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, footer: { ...cmsDraft.footer, description: e.target.value } })
                }
                placeholder="Footer Brand Description"
                className="sm:col-span-2 border border-[#101010]/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#101010]/10">
              <p className="text-xs uppercase tracking-wider font-semibold">Footer Menus</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {cmsDraft.footer.menus.map((col, colIdx) => (
                  <div key={col.id} className="border border-[#101010]/15 p-3 space-y-2">
                    <input
                      type="text"
                      value={col.title}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          footer: {
                            ...cmsDraft.footer,
                            menus: cmsDraft.footer.menus.map((m, i) =>
                              i === colIdx ? { ...m, title: e.target.value } : m
                            ),
                          },
                        })
                      }
                      className="w-full border border-[#101010]/20 px-2.5 py-1.5 text-xs font-semibold uppercase"
                    />
                    {col.links.map((lk, lkIdx) => (
                      <div key={lk.id} className="flex gap-1.5">
                        <input
                          type="text"
                          value={lk.label}
                          onChange={(e) =>
                            setCmsDraft({
                              ...cmsDraft,
                              footer: {
                                ...cmsDraft.footer,
                                menus: cmsDraft.footer.menus.map((m, i) =>
                                  i === colIdx
                                    ? {
                                        ...m,
                                        links: m.links.map((l, li) =>
                                          li === lkIdx ? { ...l, label: e.target.value } : l
                                        ),
                                      }
                                    : m
                                ),
                              },
                            })
                          }
                          className="flex-1 border border-[#101010]/15 px-2 py-1 text-[11px]"
                        />
                        <input
                          type="text"
                          value={lk.href}
                          onChange={(e) =>
                            setCmsDraft({
                              ...cmsDraft,
                              footer: {
                                ...cmsDraft.footer,
                                menus: cmsDraft.footer.menus.map((m, i) =>
                                  i === colIdx
                                    ? {
                                        ...m,
                                        links: m.links.map((l, li) =>
                                          li === lkIdx ? { ...l, href: e.target.value } : l
                                        ),
                                      }
                                    : m
                                ),
                              },
                            })
                          }
                          className="w-24 border border-[#101010]/15 px-2 py-1 text-[11px] font-mono"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Social Media Links */}
            <div className="space-y-2.5 pt-3 border-t border-[#101010]/10">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider font-semibold">Social Media Links</p>
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      footer: {
                        ...cmsDraft.footer,
                        socialLinks: [
                          ...cmsDraft.footer.socialLinks,
                          {
                            id: `soc-${Date.now()}`,
                            label: 'Instagram',
                            url: 'https://www.instagram.com/zevrn.in/',
                            visible: true,
                          },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#101010] text-[#F5F1E8] text-xs cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#B49A68]" /> Add Social Link
                </button>
              </div>
              <div className="space-y-2">
                {cmsDraft.footer.socialLinks.map((soc, idx) => (
                  <div key={soc.id} className="grid grid-cols-12 gap-2 items-center border border-[#101010]/10 p-2">
                    <input
                      type="text"
                      value={soc.label}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          footer: {
                            ...cmsDraft.footer,
                            socialLinks: cmsDraft.footer.socialLinks.map((s, i) =>
                              i === idx ? { ...s, label: e.target.value } : s
                            ),
                          },
                        })
                      }
                      placeholder="Label (e.g. Instagram)"
                      className="col-span-4 border border-[#101010]/20 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="url"
                      value={soc.url}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          footer: {
                            ...cmsDraft.footer,
                            socialLinks: cmsDraft.footer.socialLinks.map((s, i) =>
                              i === idx ? { ...s, url: e.target.value } : s
                            ),
                          },
                        })
                      }
                      placeholder="https://..."
                      className="col-span-5 border border-[#101010]/20 px-2.5 py-1.5 text-xs font-mono"
                    />
                    <label className="col-span-2 flex items-center justify-center gap-1 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={soc.visible}
                        onChange={(e) =>
                          setCmsDraft({
                            ...cmsDraft,
                            footer: {
                              ...cmsDraft.footer,
                              socialLinks: cmsDraft.footer.socialLinks.map((s, i) =>
                                i === idx ? { ...s, visible: e.target.checked } : s
                              ),
                            },
                          })
                        }
                      />
                      <span>Show</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          footer: {
                            ...cmsDraft.footer,
                            socialLinks: cmsDraft.footer.socialLinks.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="col-span-1 text-red-700 justify-self-end cursor-pointer"
                      title="Remove Social Link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Checkout & Contact */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Checkout, Shipping & Contact Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={cmsDraft.contact.phone}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, phone: e.target.value } })
                }
                placeholder="Phone"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <input
                type="email"
                value={cmsDraft.contact.email}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, email: e.target.value } })
                }
                placeholder="Support Email"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={cmsDraft.contact.instagramHandle}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, instagramHandle: e.target.value } })
                }
                placeholder="Instagram Handle"
                className="border border-[#101010]/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center pt-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsDraft.checkoutConfig.guestCheckoutEnabled}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      checkoutConfig: {
                        ...cmsDraft.checkoutConfig,
                        guestCheckoutEnabled: e.target.checked,
                      },
                    })
                  }
                />
                <span>Allow Guest COD Checkout</span>
              </label>
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">Shipping Fee (₹)</label>
                <input
                  type="number"
                  value={cmsDraft.checkoutConfig.standardShippingFee}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      checkoutConfig: {
                        ...cmsDraft.checkoutConfig,
                        standardShippingFee: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">Free Shipping Over (₹)</label>
                <input
                  type="number"
                  value={cmsDraft.checkoutConfig.freeShippingThreshold}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      checkoutConfig: {
                        ...cmsDraft.checkoutConfig,
                        freeShippingThreshold: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Policies */}
          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h3 className="font-display text-2xl">Store Policies & Marketing Analytics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Shipping Policy</label>
                <textarea
                  rows={3}
                  value={cmsDraft.policies.shippingPolicy}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      policies: { ...cmsDraft.policies, shippingPolicy: e.target.value },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Return & Refund Policy</label>
                <textarea
                  rows={3}
                  value={cmsDraft.policies.returnPolicy}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      policies: { ...cmsDraft.policies, returnPolicy: e.target.value },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Privacy Policy</label>
                <textarea
                  rows={3}
                  value={cmsDraft.policies.privacyPolicy}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      policies: { ...cmsDraft.policies, privacyPolicy: e.target.value },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Terms & Conditions</label>
                <textarea
                  rows={3}
                  value={cmsDraft.policies.termsConditions}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      policies: { ...cmsDraft.policies, termsConditions: e.target.value },
                    })
                  }
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cmsDraft.marketing.googleAnalyticsId}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    marketing: { ...cmsDraft.marketing, googleAnalyticsId: e.target.value },
                  })
                }
                placeholder="Google Analytics ID (G-XXXXXXXXXX)"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                value={cmsDraft.marketing.metaPixelId}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    marketing: { ...cmsDraft.marketing, metaPixelId: e.target.value },
                  })
                }
                placeholder="Meta Pixel ID"
                className="border border-[#101010]/20 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
