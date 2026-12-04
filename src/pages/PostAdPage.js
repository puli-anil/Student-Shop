import React, { useState, useEffect } from 'react';
import { Icon } from '../components/Icons.js';
import { CAMPUSES, CATEGORIES } from '../seedData.js';
import { uploadProductImage, createListing, updateListing } from '../store.js';
import { compressImage } from '../utils/imageCompressor.js';
import { FALLBACK_LISTING_IMAGE, handleListingImageError } from '../utils/formatters.js';

const e = React.createElement;

export const PostAdPage = ({
  currentUser,
  editingListing,
  onOpenAuth,
  onSaved,
  onCancel
}) => {
  const isEditing = Boolean(editingListing?.id);

  const [title, setTitle] = useState(editingListing?.title || '');
  const [category, setCategory] = useState(editingListing?.category || CATEGORIES[0].id);
  const [condition, setCondition] = useState(editingListing?.condition || 'Good');
  const [price, setPrice] = useState(editingListing?.price !== undefined ? String(editingListing.price) : '');
  const [campus, setCampus] = useState(editingListing?.campus || CAMPUSES[0].id);
  const [hostel, setHostel] = useState(editingListing?.hostel || CAMPUSES[0].hostels[0]);
  const [description, setDescription] = useState(editingListing?.description || '');

  const [pendingUpload, setPendingUpload] = useState(null); // { dataUrl, mimeType }
  const [previewUrl, setPreviewUrl] = useState(editingListing?.image_url || '');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editingListing) return;
    setTitle(editingListing.title || '');
    setCategory(editingListing.category || CATEGORIES[0].id);
    setCondition(editingListing.condition || 'Good');
    setPrice(editingListing.price !== undefined ? String(editingListing.price) : '');
    setCampus(editingListing.campus || CAMPUSES[0].id);
    setHostel(editingListing.hostel || '');
    setDescription(editingListing.description || '');
    setPreviewUrl(editingListing.image_url || '');
    setPendingUpload(null);
  }, [editingListing]);

  if (!currentUser) {
    return e('div', { className: 'max-w-lg mx-auto px-4 py-14 text-center' },
      e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-8' },
        e('div', { className: 'w-12 h-12 rounded-xl bg-[#0052FF]/15 text-blue-400 flex items-center justify-center mx-auto mb-3' },
          e(Icon, { name: 'Lock', className: 'w-6 h-6' })
        ),
        e('h2', { className: 'font-display font-bold text-xl text-white mb-2' }, 'Sign In to Post an Advertisement'),
        e('p', { className: 'text-sm text-slate-400 mb-5' }, 'Verified accounts help keep campus listings safe and authentic.'),
        e('button', {
          type: 'button',
          onClick: () => onOpenAuth('login'),
          className: 'px-6 py-2.5 rounded-xl bg-[#CCFF00] text-[#060911] font-extrabold text-sm'
        }, 'Login / Register')
      )
    );
  }

  const handleFileChange = async ev => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMsg('Preparing image...');
    try {
      const processed = await compressImage(file);
      setPendingUpload(processed);
      setPreviewUrl(processed.dataUrl);
      setStatusMsg('');
    } catch (err) {
      setError(err.message || 'Invalid image file.');
      setStatusMsg('');
    }
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    setError('');

    if (!isEditing && !pendingUpload) {
      setError('Please upload a JPG, PNG, or WEBP product photo (max 1.5 MB).');
      return;
    }

    setSubmitting(true);
    try {
      let imageMeta = null;

      if (pendingUpload) {
        setStatusMsg('Uploading image to cloud storage...');
        imageMeta = await uploadProductImage(pendingUpload);
      }

      setStatusMsg(isEditing ? 'Updating advertisement...' : 'Publishing advertisement...');

      if (isEditing) {
        const payload = {
          id: editingListing.id,
          title: title.trim(),
          description: description.trim(),
          price: Number(price) || 0,
          category,
          condition,
          campus,
          hostel: hostel.trim()
        };
        if (imageMeta) {
          payload.image_url = imageMeta.image_url;
          payload.image_path = imageMeta.image_path;
          payload.image_size = imageMeta.image_size;
          payload.image_mime = imageMeta.image_mime;
        }
        const updated = await updateListing(payload);
        onSaved(updated);
      } else {
        const created = await createListing({
          title: title.trim(),
          description: description.trim(),
          price: Number(price) || 0,
          category,
          condition,
          campus,
          hostel: hostel.trim(),
          image_url: imageMeta.image_url,
          image_path: imageMeta.image_path,
          image_size: imageMeta.image_size,
          image_mime: imageMeta.image_mime
        });
        onSaved(created);
      }
    } catch (err) {
      setError(err.message || 'Failed to save advertisement.');
    } finally {
      setSubmitting(false);
      setStatusMsg('');
    }
  };

  const activeCampusObj = CAMPUSES.find(c => c.id === campus);

  return e('div', { className: 'page-enter max-w-2xl mx-auto px-4 sm:px-6 pt-6 pb-10' },
    e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6 sm:p-8' },
      e('div', { className: 'flex items-center justify-between mb-6' },
        e('div', null,
          e('h1', { className: 'font-display font-bold text-2xl text-white' },
            isEditing ? 'Edit Advertisement' : 'Post New Advertisement'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-1' },
            'Images are stored securely in cloud storage (JPG, PNG, WEBP under 1.5 MB).'
          )
        ),
        e('button', {
          type: 'button',
          onClick: onCancel,
          className: 'text-xs font-semibold text-slate-400 hover:text-white'
        }, 'Cancel')
      ),

      error ? e('div', { className: 'mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300' }, error) : null,

      e('form', { onSubmit: handleSubmit, className: 'space-y-4' },
        // Image Upload
        e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1.5' },
            'Product Photo (JPG, PNG, WEBP • max 1.5 MB)'
          ),
          e('div', { className: 'flex flex-col sm:flex-row items-center gap-4 bg-[#060911] border border-dashed border-[#1A2640] rounded-xl p-4' },
            previewUrl ? e('img', {
              src: previewUrl || FALLBACK_LISTING_IMAGE,
              alt: 'Preview',
              onError: handleListingImageError,
              className: 'w-28 h-24 object-cover rounded-lg border border-[#1A2640] flex-shrink-0'
            }) : e('div', { className: 'w-28 h-24 rounded-lg bg-[#0C1220] border border-[#1A2640] flex items-center justify-center text-slate-500 flex-shrink-0' },
              e(Icon, { name: 'UploadCloud', className: 'w-7 h-7' })
            ),
            e('div', { className: 'flex-1 text-center sm:text-left' },
              e('input', {
                type: 'file',
                accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
                onChange: handleFileChange,
                className: 'block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#0052FF] file:text-white hover:file:bg-[#2563EB] cursor-pointer'
              }),
              e('p', { className: 'text-[11px] text-slate-500 mt-1.5' },
                isEditing ? 'Optional: choose a new photo to replace the current one.' : 'Required: clear photo of the item you are selling.'
              )
            )
          )
        ),

        e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Product Title'),
          e('input', {
            type: 'text',
            required: true,
            minLength: 3,
            value: title,
            onChange: ev => setTitle(ev.target.value),
            placeholder: 'e.g. Casio FX-991EX Scientific Calculator',
            className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none'
          })
        ),

        e('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-3' },
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Category'),
            e('select', {
              value: category,
              onChange: ev => setCategory(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2.5 text-sm text-white outline-none'
            },
              CATEGORIES.map(c => e('option', { key: c.id, value: c.id }, c.name))
            )
          ),
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Condition'),
            e('select', {
              value: condition,
              onChange: ev => setCondition(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2.5 text-sm text-white outline-none'
            },
              ['Brand New', 'Like New', 'Good', 'Fair'].map(cond => e('option', { key: cond, value: cond }, cond))
            )
          ),
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Price (₹ INR)'),
            e('input', {
              type: 'number',
              required: true,
              min: 0,
              value: price,
              onChange: ev => setPrice(ev.target.value),
              placeholder: '500',
              className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2.5 text-sm text-white outline-none'
            })
          )
        ),

        e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'College'),
            e('select', {
              value: campus,
              onChange: ev => {
                const next = ev.target.value;
                setCampus(next);
                const found = CAMPUSES.find(c => c.id === next);
                if (found && found.hostels[0]) setHostel(found.hostels[0]);
              },
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2.5 text-sm text-white outline-none'
            },
              CAMPUSES.map(c => e('option', { key: c.id, value: c.id }, c.name)),
              e('option', { value: 'all-campuses' }, 'All Colleges')
            )
          ),
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Pickup Spot / Hostel'),
            e('input', {
              type: 'text',
              value: hostel,
              list: 'pickup-spots',
              onChange: ev => setHostel(ev.target.value),
              placeholder: 'Main Canteen / Library',
              className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2.5 text-sm text-white outline-none'
            }),
            activeCampusObj ? e('datalist', { id: 'pickup-spots' },
              activeCampusObj.hostels.map(h => e('option', { key: h, value: h }))
            ) : null
          )
        ),

        e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Description'),
          e('textarea', {
            required: true,
            minLength: 5,
            rows: 4,
            value: description,
            onChange: ev => setDescription(ev.target.value),
            placeholder: 'Mention age of item, included accessories, and when buyers can inspect it.',
            className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none resize-none'
          })
        ),

        e('button', {
          type: 'submit',
          disabled: submitting,
          className: 'w-full py-3 rounded-xl bg-[#CCFF00] hover:bg-[#d9ff33] disabled:opacity-60 text-[#060911] font-extrabold text-sm transition-colors'
        }, submitting ? (statusMsg || 'Saving...') : (isEditing ? 'Save Changes' : 'Publish Advertisement'))
      )
    )
  );
};
