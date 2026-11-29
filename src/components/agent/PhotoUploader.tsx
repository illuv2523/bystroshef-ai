'use client';

import { useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { compressImageForGemini } from '@/lib/imageCompressor';
import type { UploadedImageState } from '@/store/appStore';

interface PhotoUploaderProps {
  image: UploadedImageState | null;
  onChange: (img: UploadedImageState | null) => void;
  onError: (msg: string | null) => void;
  disabled?: boolean;
}

export function PhotoUploader({ image, onChange, onError, disabled }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageForGemini(file);
      onChange({
        mimeType: compressed.mimeType,
        base64Data: compressed.base64Data,
        previewDataUrl: compressed.previewDataUrl,
      });
      toast.success('Фото прикреплено к чату', {
        description: 'EXIF и GPS метаданные удалены перед отправкой.',
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка загрузки фото.');
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleSelect}
        className="hidden"
      />
      {image ? (
        <div className="relative flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.previewDataUrl}
            alt="Прикреплённое фото"
            className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-emerald-500/70"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Удалить прикреплённое фото"
            className="pressable absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#171412] text-white hover:bg-red-600"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || compressing}
          aria-label="Прикрепить фото продуктов"
          title="Прикрепить фото продуктов (EXIF удаляется)"
          className="pressable surface-hairline flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F7] text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#D94E1F] disabled:opacity-50 dark:bg-[#1F1C19] dark:text-[#A19990] dark:hover:text-[#F06533]"
        >
          {compressing ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#D94E1F]" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );
}
