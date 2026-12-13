import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import api from '../../services/api';

// The server stores photo links as "/photos/<id>"; photos not uploaded yet are data URLs
const resolvePhoto = (src) => {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;
  return src.startsWith('/photos/') ? `${api.defaults.baseURL}${src}` : null;
};

/**
 * Worker's photo, or the first letter of their name when there is no photo or it fails to load.
 * With `zoomable`, tapping the photo opens it large.
 */
export default function WorkerAvatar({ name, src, zoomable = false, className = 'w-11 h-11 text-base' }) {
  const url = resolvePhoto(src);
  const [failed, setFailed] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const shape = `rounded-2xl shrink-0 shadow-xs ${className}`;

  if (!url || failed) {
    return (
      <div className={`bg-primary text-white flex items-center justify-center font-bold ${shape}`}>
        {(name || '?').trim().charAt(0)}
      </div>
    );
  }

  const photo = (
    <img
      src={url}
      alt={name ? `${name} की फोटो` : 'फोटो'}
      onError={() => setFailed(true)}
      className={`object-cover bg-brandBg ${shape}`}
    />
  );
  if (!zoomable) return photo;

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} title="फोटो बड़ी करें" className="shrink-0 rounded-2xl">
        {photo}
      </button>
      {isOpen &&
        createPortal(
          <div
            role="dialog"
            aria-label={name}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[60] bg-black/80 flex flex-col items-center justify-center gap-3 p-6"
          >
            <button type="button" aria-label="बंद करें" className="absolute top-4 right-4 p-2 text-white">
              <X className="w-6 h-6" />
            </button>
            <img src={url} alt={name} className="w-full max-w-sm rounded-3xl object-contain" />
            <p className="text-white text-sm font-bold font-hindi">{name}</p>
          </div>,
          document.body
        )}
    </>
  );
}
