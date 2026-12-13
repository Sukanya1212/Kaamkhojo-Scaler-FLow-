import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { toSquareJpeg } from '../../utils/imageUtils';

/** Live camera for laptops. Phones use their own camera app instead (see PhotoPicker). */
export default function WebcamCapture({ isHi, onCapture, onError }) {
  const videoRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let stream = null;
    let isClosed = false;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } } })
      .then((opened) => {
        if (isClosed) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        videoRef.current.srcObject = opened;
      })
      .catch(() => {
        if (!isClosed) onError();
      });

    return () => {
      isClosed = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const handleCapture = () => {
    const video = videoRef.current;
    onCapture(toSquareJpeg(video, video.videoWidth, video.videoHeight));
  };

  return (
    <div className="space-y-2">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        onLoadedData={() => setIsReady(true)}
        className="w-40 h-40 mx-auto rounded-2xl object-cover bg-black -scale-x-100"
      />
      <button
        type="button"
        onClick={handleCapture}
        disabled={!isReady}
        className="w-full py-2 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
      >
        <Camera className="w-3.5 h-3.5" />
        <span>{isHi ? 'फोटो खींचें' : 'Capture'}</span>
      </button>
    </div>
  );
}
