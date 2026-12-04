import React from 'react';
import { Icon } from '../components/Icons.js';
import { CATEGORIES, CAMPUSES } from '../seedData.js';
import { store } from '../store.js';
import { compressImage } from '../utils/imageCompressor.js';

const e = React.createElement;

export const PostAdPage = ({ onNavigate, onPublished, onOpenAuthModal }) => {
  const [, setStoreTick] = React.useState(0);
  React.useEffect(() => {
    return store.subscribe(() => setStoreTick(t => t + 1));
  }, []);

  const user = store.currentUser;
  const campus = store.selectedCampus;

  const [step, setStep] = React.useState(1);
  const [kind, setKind] = React.useState('marketplace');
  const [category, setCategory] = React.useState('calci-drafters');
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [price, setPrice] = React.useState('');
  const [condition, setCondition] = React.useState('Good');
  const [targetCampusId, setTargetCampusId] = React.useState(campus.id);
  const [hostel, setHostel] = React.useState(user?.hostel || campus.hostels[0]);

  const activeTargetCampus = CAMPUSES.find(c => c.id === targetCampusId);
  const availableSpots = targetCampusId === 'all-campuses'
    ? [...new Set(CAMPUSES.flatMap(c => c.hostels))]
    : (activeTargetCampus?.hostels || campus.hostels);

  React.useEffect(() => {
    if (!availableSpots.includes(hostel)) {
      setHostel(availableSpots[0]);
    }
  }, [targetCampusId, campus.id, hostel]);
  const [imageUrl, setImageUrl] = React.useState('');
  const [isCompressing, setIsCompressing] = React.useState(false);
  const [isPublishing, setIsPublishing] = React.useState(false);
  const [publishError, setPublishError] = React.useState('');
  const [featured, setFeatured] = React.useState(false);

  const [occupancy, setOccupancy] = React.useState('3 Sharing AC');
  const [lostFoundStatus, setLostFoundStatus] = React.useState('LOST');
  const [subject, setSubject] = React.useState('Engineering Maths / CAD');

  if (!user) {
    return e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-10 text-center max-w-lg mx-auto space-y-4 shadow-2xl glow-cobalt my-8 page-enter relative overflow-hidden" },
      e('div', { className: "absolute -top-16 -right-16 w-40 h-40 bg-[#0052FF]/20 rounded-full blur-2xl pointer-events-none animate-float" }),
      e('div', { className: "w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0052FF] to-[#060911] border border-[#3874FF] text-[#CCFF00] flex items-center justify-center mx-auto shadow-lg relative z-10 animate-float" },
        e(Icon, { name: "User", className: "w-8 h-8" })
      ),
      e('h2', { className: "font-display font-black text-2xl text-white relative z-10" }, 'Sign In Required'),
      e('p', { className: "text-xs text-stone-400 max-w-sm mx-auto relative z-10" }, `You must be signed in with your verified student account to post ads on ${campus.name}.`),
      e('div', { className: "flex flex-col sm:flex-row items-center justify-center gap-3 pt-3 relative z-10" },
        e('button', {
          onClick: onOpenAuthModal,
          className: "w-full sm:w-auto bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black px-6 py-2.5 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/25 transition-all shimmer-btn cursor-pointer"
        }, 'Sign In / Register with OTP'),
        e('button', {
          onClick: () => onNavigate('home'),
          className: "w-full sm:w-auto bg-[#060911] hover:bg-[#111A2E] border border-[#1A2640] hover:border-[#0052FF] text-stone-200 px-6 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition-all"
        }, 'Return to Home')
      )
    );
  }

  const defaultSampleImages = {
    'books-notes': 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
    'calci-drafters': 'https://images.unsplash.com/photo-1611125832047-1d7ad1e8e48b?auto=format&fit=crop&w=800&q=80',
    'laptops-gadgets': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    'phones': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
    'cycles': 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=800&q=80',
    'furniture': 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    'hostel-essentials': 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
    'fashion': 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
    'sports-hobbies': 'https://images.unsplash.com/photo-1517649763962-0c623266010b?auto=format&fit=crop&w=800&q=80',
    'roommates': 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
    'lost-found': 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80',
    'tutoring-services': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80'
  };

  const handleFileSelect = async (evt) => {
    const file = evt.target.files?.[0];
    if (!file) return;

    try {
      setIsCompressing(true);
      setPublishError('');
      const compressedDataUrl = await compressImage(file, 800, 0.65);
      setImageUrl(compressedDataUrl);
    } catch (err) {
      console.error('Image compression failed:', err);
      setPublishError('Failed to process image. Please try a different photo.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handlePublish = async (evt) => {
    evt.preventDefault();
    setPublishError('');
    setIsPublishing(true);

    try {
      const finalImage = imageUrl || defaultSampleImages[category] || defaultSampleImages['calci-drafters'];

      const extra = {};
      if (kind === 'roommate') extra.occupancy = occupancy;
      if (kind === 'lostfound') extra.status = lostFoundStatus;
      if (kind === 'service') extra.subject = subject;

      const newAd = await store.addListing({
        title: title.trim(),
        description: description.trim(),
        price: Number(price) || 0,
        price_label: Number(price) > 0 ? `₹ ${Number(price).toLocaleString('en-IN')}` : 'Free',
        category,
        condition,
        campus: targetCampusId,
        hostel,
        image_url: finalImage,
        featured,
        listing_kind: kind,
        extra
      });

      setIsPublishing(false);
      if (newAd && onPublished) {
        onPublished(newAd);
      }
    } catch (err) {
      setIsPublishing(false);
      setPublishError(err.message || 'Failed to publish ad. Please check your connection.');
    }
  };

  const inputClass = "w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl px-3.5 py-2.5 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all";
  const optionClass = "bg-[#0C1220] text-white";

  return e('div', { className: "max-w-2xl mx-auto space-y-6 pb-12 page-enter" },
    
    /* Header progress */
    e('div', { className: "bg-gradient-to-br from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] text-white p-6 rounded-3xl shadow-2xl space-y-3 relative overflow-hidden" },
      e('div', { className: "absolute -top-16 -right-16 w-48 h-48 bg-[#0052FF]/25 rounded-full blur-3xl pointer-events-none animate-float" }),
      e('div', { className: "flex items-center justify-between text-xs font-bold relative z-10" },
        e('span', { className: "text-blue-300 flex items-center gap-1.5" },
          e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse" }),
          targetCampusId === 'all-campuses'
            ? 'Posting to All Colleges'
            : `Posting on ${activeTargetCampus?.name || campus.name}`
        ),
        e('span', { className: "text-[#CCFF00]" }, `Step ${step} of 3`)
      ),

      e('h1', { className: "font-display font-black text-2xl text-white relative z-10" },
        step === 1 && 'Step 1: Select Ad Kind & Category',
        step === 2 && 'Step 2: Enter Ad Details & Upload Photo',
        step === 3 && 'Step 3: Preview & Boost Listing'
      ),

      e('div', { className: "w-full bg-[#060911] border border-[#1A2640] h-2.5 rounded-full overflow-hidden relative z-10" },
        e('div', {
          className: "bg-gradient-to-r from-[#0052FF] to-[#CCFF00] h-full transition-all duration-500 ease-out glow-acid",
          style: { width: `${(step / 3) * 100}%` }
        })
      )
    ),

    store.cloudStatus === 'offline' && e('div', { className: "bg-amber-950/60 border border-amber-500/50 text-amber-200 px-4 py-3 rounded-2xl text-xs flex items-start gap-2.5 animate-in" },
      e(Icon, { name: "AlertCircle", className: "w-4 h-4 shrink-0 text-[#CCFF00] mt-0.5" }),
      e('div', { className: "space-y-1" },
        e('div', { className: "font-bold text-white" }, 'Cloud Database Currently Offline — Saved Locally Only'),
        e('div', { className: "text-[11px] text-amber-200/90" }, 'Your ad will appear on this browser right away, but other students on other phones cannot see it until the Supabase cloud database is active again.')
      )
    ),

    publishError && e('div', { className: "bg-rose-950/60 border border-rose-500/50 text-rose-300 px-4 py-3 rounded-2xl text-xs flex items-center gap-2 animate-in" },
      e(Icon, { name: "AlertCircle", className: "w-4 h-4 shrink-0 text-rose-400" }),
      e('span', null, publishError)
    ),

    /* Form Container */
    e('div', { className: "bg-[#0C1220] border border-[#1A2640] p-6 sm:p-8 rounded-3xl shadow-2xl" },
      
      /* STEP 1 */
      step === 1 && e('div', { className: "space-y-6 animate-in" },
        e('div', null,
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider mb-2.5" }, 'What are you posting?'),
          e('div', { className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5" },
            [
              { id: 'marketplace', label: 'Sell / Rent Item', icon: 'Tag' },
              { id: 'roommate', label: 'Roommate Finder', icon: 'Users' },
              { id: 'lostfound', label: 'Lost & Found', icon: 'Search' },
              { id: 'service', label: 'Peer Service', icon: 'GraduationCap' }
            ].map(k => 
              e('button', {
                key: k.id,
                type: "button",
                onClick: () => {
                  setKind(k.id);
                  if (k.id === 'roommate') setCategory('roommates');
                  else if (k.id === 'lostfound') setCategory('lost-found');
                  else if (k.id === 'service') setCategory('tutoring-services');
                },
                className: `p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-2 cursor-pointer ${kind === k.id ? 'border-[#CCFF00] bg-[#CCFF00]/15 text-[#CCFF00] font-bold shadow-md shadow-[#CCFF00]/15' : 'bg-[#060911] border-[#1A2640] hover:border-[#0052FF] text-stone-300 hover:text-white'}`
              },
                e(Icon, { name: k.icon, className: `w-5 h-5 ${kind === k.id ? 'text-[#CCFF00]' : 'text-[#3874FF]'}` }),
                e('span', { className: "text-xs" }, k.label)
              )
            )
          )
        ),

        e('div', null,
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider mb-2.5" }, 'Select Category'),
          e('div', { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1" },
            CATEGORIES.map(cat => 
              e('button', {
                key: cat.id,
                type: "button",
                onClick: () => setCategory(cat.id),
                className: `p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${category === cat.id ? 'border-[#0052FF] bg-[#0052FF]/25 text-white font-semibold shadow-md shadow-[#0052FF]/20' : 'bg-[#060911] border-[#1A2640] hover:border-[#3874FF] text-stone-300 hover:text-white'}`
              },
                e('div', { className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${category === cat.id ? 'bg-[#CCFF00] text-[#060911]' : 'bg-[#0C1220] border border-[#1A2640] text-[#3874FF]'}` },
                  e(Icon, { name: cat.icon, className: "w-4 h-4" })
                ),
                e('div', { className: "min-w-0" },
                  e('div', { className: "text-xs font-semibold truncate" }, cat.name),
                  e('div', { className: `text-[10px] truncate ${category === cat.id ? 'text-blue-200' : 'text-stone-500'}` }, cat.blurb)
                )
              )
            )
          )
        ),

        e('div', { className: "pt-4 flex justify-end" },
          e('button', {
            type: "button",
            onClick: () => setStep(2),
            className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black px-6 py-3 rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/25 shimmer-btn cursor-pointer transition-all hover:-translate-y-0.5"
          },
            e('span', null, 'Continue to Details'),
            e(Icon, { name: "ChevronRight", className: "w-4 h-4 stroke-[3]" })
          )
        )
      ),

      /* STEP 2 */
      step === 2 && e('div', { className: "space-y-4 animate-in" },
        e('div', null,
          e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Ad Title *'),
          e('input', {
            type: "text",
            required: true,
            value: title,
            onChange: (evt) => setTitle(evt.target.value),
            placeholder: "e.g. Casio FX-991CW Classwiz Scientific Calculator",
            className: inputClass
          })
        ),

        /* Direct Image File Picker & Preview */
        e('div', { className: "space-y-1.5" },
          e('label', { className: "block text-xs font-bold text-stone-300" }, 'Upload Photo (Phone / PC Gallery)'),
          e('div', { className: "border-2 border-dashed border-[#1A2640] hover:border-[#CCFF00] rounded-2xl p-5 text-center bg-[#060911] transition-colors relative" },
            !imageUrl && e('input', {
              type: "file",
              accept: "image/*",
              onChange: handleFileSelect,
              className: "absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            }),
            imageUrl ? e('div', { className: "flex flex-col items-center gap-2.5" },
              e('img', { src: imageUrl, alt: "Uploaded Preview", className: "w-36 h-28 object-cover rounded-xl border border-[#3874FF] shadow-lg" }),
              e('div', { className: "flex items-center gap-2" },
                e('span', { className: "text-[11px] text-[#CCFF00] font-bold flex items-center gap-1" },
                  e(Icon, { name: "CheckCircle2", className: "w-3.5 h-3.5" }),
                  'Photo Attached'
                ),
                e('button', {
                  type: "button",
                  onClick: () => setImageUrl(''),
                  className: "text-[11px] text-rose-400 hover:text-rose-300 underline font-semibold cursor-pointer ml-2"
                }, 'Remove / Change Photo')
              )
            ) : e('div', { className: "space-y-1.5 text-stone-400" },
              e(Icon, { name: "UploadCloud", className: "w-8 h-8 mx-auto text-[#3874FF]" }),
              e('div', { className: "text-xs font-semibold text-white" },
                isCompressing ? 'Compressing photo...' : 'Click or drop a photo from your gallery'
              ),
              e('div', { className: "text-[10px] text-stone-500" }, 'Photo will be stored in cloud database with your ad')
            )
          )
        ),

        e('div', { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
          e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'College / Visibility *'),
            e('select', {
              value: targetCampusId,
              onChange: (evt) => setTargetCampusId(evt.target.value),
              className: inputClass
            },
              CAMPUSES.map(c => e('option', { key: c.id, value: c.id, className: optionClass }, `${c.name} (${c.city})`)),
              e('option', { value: "all-campuses", className: optionClass }, '🌐 All Colleges (Visible Everywhere)')
            )
          ),
          e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Preferred On-Campus Pickup Spot'),
            e('select', {
              value: hostel,
              onChange: (evt) => setHostel(evt.target.value),
              className: inputClass
            },
              availableSpots.map(h => e('option', { key: h, value: h, className: optionClass }, h))
            )
          )
        ),

        e('div', { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
          e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Price (₹) *'),
            e('input', {
              type: "number",
              required: true,
              value: price,
              onChange: (evt) => setPrice(evt.target.value),
              placeholder: "e.g. 500 (0 for free/negotiable)",
              className: inputClass
            })
          ),
          kind === 'marketplace' && e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Item Condition'),
            e('select', {
              value: condition,
              onChange: (evt) => setCondition(evt.target.value),
              className: inputClass
            },
              e('option', { value: "Brand new", className: optionClass }, 'Brand New'),
              e('option', { value: "Like new", className: optionClass }, 'Like New'),
              e('option', { value: "Good", className: optionClass }, 'Good Condition'),
              e('option', { value: "Fair", className: optionClass }, 'Fair / Usable')
            )
          ),
          kind === 'roommate' && e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Occupancy Type'),
            e('input', {
              type: "text",
              value: occupancy,
              onChange: (evt) => setOccupancy(evt.target.value),
              placeholder: "e.g. 3 Sharing AC / 2 BHK",
              className: inputClass
            })
          ),
          kind === 'lostfound' && e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Lost or Found Status'),
            e('select', {
              value: lostFoundStatus,
              onChange: (evt) => setLostFoundStatus(evt.target.value),
              className: inputClass
            },
              e('option', { value: "LOST", className: optionClass }, 'LOST Item'),
              e('option', { value: "FOUND", className: optionClass }, 'FOUND Item')
            )
          ),
          kind === 'service' && e('div', null,
            e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Subject / Skill'),
            e('input', {
              type: "text",
              value: subject,
              onChange: (evt) => setSubject(evt.target.value),
              placeholder: "e.g. Engineering Maths / AutoCAD",
              className: inputClass
            })
          )
        ),

        e('div', null,
          e('label', { className: "block text-xs font-bold text-stone-300 mb-1.5" }, 'Full Description *'),
          e('textarea', {
            required: true,
            rows: 3,
            value: description,
            onChange: (evt) => setDescription(evt.target.value),
            placeholder: "Include item age, condition, reasons for selling, and preferred canteen / hostel meeting spot...",
            className: "w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl p-3 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all"
          })
        ),

        e('div', { className: "pt-4 flex items-center justify-between" },
          e('button', {
            type: "button",
            onClick: () => setStep(1),
            className: "px-4 py-2 text-xs font-semibold text-stone-400 hover:text-white hover:bg-[#111A2E] rounded-xl cursor-pointer transition-colors"
          }, 'Back'),
          e('button', {
            type: "button",
            disabled: !title.trim() || !description.trim() || isCompressing,
            onClick: () => setStep(3),
            className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/25 disabled:opacity-50 shimmer-btn cursor-pointer transition-all"
          },
            e('span', null, 'Preview & Boost'),
            e(Icon, { name: "ChevronRight", className: "w-4 h-4 stroke-[3]" })
          )
        )
      ),

      /* STEP 3 */
      step === 3 && e('form', { onSubmit: handlePublish, className: "space-y-6 animate-in" },
        e('div', { className: "bg-[#0052FF]/15 border border-[#0052FF]/50 p-4 rounded-2xl space-y-2" },
          e('div', { className: "flex items-center gap-2 text-[#CCFF00] font-bold text-xs" },
            e(Icon, { name: "Sparkles", className: "w-4 h-4 text-[#CCFF00] fill-[#CCFF00]" }),
            e('span', null, 'Feature This Listing (Free During Beta)')
          ),
          e('p', { className: "text-xs text-stone-300" },
            `Pin your ad to the top of ${campus.name} homepage and browse lists for maximum visibility.`
          ),
          e('label', { className: "flex items-center gap-2 pt-1 cursor-pointer" },
            e('input', {
              type: "checkbox",
              checked: featured,
              onChange: (evt) => setFeatured(evt.target.checked),
              className: "w-4 h-4 accent-[#CCFF00] rounded"
            }),
            e('span', { className: "text-xs font-bold text-white" }, 'Pin as "Featured Ad" on campus')
          )
        ),

        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Ad Summary Preview'),
          e('div', { className: "bg-[#060911] border border-[#1A2640] p-4 rounded-2xl flex items-center gap-4" },
            e('img', {
              src: imageUrl || defaultSampleImages[category] || defaultSampleImages['calci-drafters'],
              alt: "Preview",
              className: "w-20 h-20 rounded-xl object-cover border border-[#3874FF] shadow-md"
            }),
            e('div', null,
              e('div', { className: "font-bold text-white text-sm" }, title || 'Untitled Ad'),
              e('div', { className: "font-display font-black text-xl text-[#CCFF00]" }, `₹ ${price || '0'}`),
              e('div', { className: "text-xs text-stone-400" }, `${hostel} • ${targetCampusId === 'all-campuses' ? 'All Colleges' : (activeTargetCampus?.name || campus.name)}`)
            )
          )
        ),

        e('div', { className: "pt-4 flex items-center justify-between border-t border-[#1A2640]" },
          e('button', {
            type: "button",
            onClick: () => setStep(2),
            disabled: isPublishing,
            className: "px-4 py-2 text-xs font-semibold text-stone-400 hover:text-white hover:bg-[#111A2E] rounded-xl cursor-pointer transition-colors"
          }, 'Back to Edit'),
          e('button', {
            type: "submit",
            disabled: isPublishing,
            className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black px-8 py-3 rounded-xl text-xs flex items-center gap-2 shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/45 transition-all transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 shimmer-btn cursor-pointer uppercase tracking-wider"
          },
            isPublishing 
              ? e(React.Fragment, null, e('div', { className: "w-4 h-4 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Publishing to Campus Marketplace...'))
              : e(React.Fragment, null, e(Icon, { name: "CheckCircle2", className: "w-4 h-4 stroke-[2.5]" }), e('span', null, 'Publish Campus Ad'))
          )
        )
      )

    )
  );
};
