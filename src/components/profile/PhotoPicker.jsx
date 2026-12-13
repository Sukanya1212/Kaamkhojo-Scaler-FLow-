import React, { useRef, useState } from 'react';
import { Camera, Check, Image as ImageIcon, RotateCcw, Trash2 } from 'lucide-react';
import WorkerAvatar from '../common/WorkerAvatar';
import WebcamCapture from './WebcamCapture';
import { fileToSquareJpeg } from '../../utils/imageUtils';

const buttonClass =
  'flex-1 py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform';

const hasWebcam = () =>
  Boolean(navigator.mediaDevices?.getUserMedia) && window.matchMedia('(pointer: fine)').matches;

/**
 * Take a photo or choose one, check it, then keep it.
 * onChange receives a small JPEG data URL, or null when the photo is removed.
 */
export default function PhotoPicker({ name, photo, isHi, onChange }) {
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const [mode, setMode] = useState('idle'); // idle | webcam | preview
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  const showPreview = (dataUrl) => {
    setPreview(dataUrl);
    setError(null);
    setMode('preview');
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    try {
      showPreview(await fileToSquareJpeg(file));
    } catch (err) {
      setError(isHi ? 'यह फोटो नहीं खुल पाई। कृपया दूसरी फोटो चुनें।' : 'Could not open this photo. Please choose another.');
    }
  };

  const takePhoto = () => {
    setError(null);
    if (hasWebcam()) setMode('webcam');
    else cameraRef.current.click();
  };

  const handleWebcamError = () => {
    setMode('idle');
    setError(
      isHi
        ? 'कैमरा नहीं खुला। अनुमति दें या गैलरी से फोटो चुनें।'
        : 'Camera did not open. Allow access, or choose from gallery.'
    );
  };

  const close = () => {
    setPreview(null);
    setMode('idle');
  };

  return (
    <div className="bg-brandBg border border-brandBorder rounded-2xl p-3 space-y-2.5 text-center">
      <input ref={cameraRef} type="file" accept="image/*" capture="user" onChange={handleFile} className="hidden" />
      <input ref={galleryRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />

      {mode === 'webcam' ? (
        <>
          <WebcamCapture isHi={isHi} onCapture={showPreview} onError={handleWebcamError} />
          <button type="button" onClick={close} className="text-[11px] font-semibold text-brandMuted">
            {isHi ? 'रद्द करें' : 'Cancel'}
          </button>
        </>
      ) : (
        <>
          <div className="flex justify-center">
            <WorkerAvatar
              name={name}
              src={preview || photo}
              className={mode === 'preview' ? 'w-40 h-40 text-5xl' : 'w-20 h-20 text-3xl'}
            />
          </div>

          {mode === 'preview' ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={close}
                className={`${buttonClass} bg-brandSurface border-brandBorder text-brandCharcoal`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isHi ? 'दोबारा लें' : 'Retake'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(preview);
                  close();
                }}
                className={`${buttonClass} bg-primary border-primary text-white`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isHi ? 'यह फोटो रखें' : 'Use Photo'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <button type="button" onClick={takePhoto} className={`${buttonClass} bg-primary border-primary text-white`}>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isHi ? 'फोटो खींचें' : 'Take Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryRef.current.click()}
                  className={`${buttonClass} bg-brandSurface border-brandBorder text-brandCharcoal`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{isHi ? 'गैलरी से चुनें' : 'Gallery'}</span>
                </button>
              </div>
              {photo && (
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brandRed"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isHi ? 'फोटो हटाएं' : 'Remove photo'}</span>
                </button>
              )}
            </>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-brandRed">
          {error}
        </p>
      )}
      <p className="text-[10px] text-brandMuted leading-relaxed">
        {isHi
          ? 'फोटो लगाएं, ठेकेदार का भरोसा बढ़ाएं (ज़रूरी नहीं)। यह उन ठेकेदारों को दिखेगी जिनके काम पर आप अप्लाई करेंगे।'
          : 'Optional. A photo builds trust. Contractors whose jobs you apply to will see it.'}
      </p>
    </div>
  );
}
