import { useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { ArrowUp, ImagePlus, LoaderCircle, X } from 'lucide-react';
import { z } from 'zod';

import { Link } from '@/core/i18n/navigation';
import {
  furnitureLensMaxImageBytes,
  type FurnitureObject,
} from '@/lib/furniture-search';
import { m } from '@/paraglide/messages.js';

export type SearchDraft = {
  message: string;
  image?: string;
  photoConsent?: true;
  selectedObject?: FurnitureObject;
};

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_PHOTO_SIDE = 1200;
const formats = new Set(['image/jpeg', 'image/png', 'image/webp']);

type SearchMode = 'text' | 'link' | 'photo';

const draftSchema = z.object({
  message: z.string().max(700),
  image: z.string(),
});

async function preparePhoto(file: File) {
  const photo = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      MAX_PHOTO_SIDE / Math.max(photo.width, photo.height)
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.width * scale));
    canvas.height = Math.max(1, Math.round(photo.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.72, 0.55, 0.35]) {
      const image = canvas.toDataURL('image/jpeg', quality);
      if (image.length <= Math.floor(furnitureLensMaxImageBytes / 3) * 4) {
        return image;
      }
    }
    throw new Error('Photo exceeds search upload limit');
  } finally {
    photo.close();
  }
}

export function FurnitureComposer({
  refinement = false,
  pending,
  onSend,
}: {
  refinement?: boolean;
  pending: boolean;
  onSend: (draft: SearchDraft) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<SearchMode>('text');
  const [linkError, setLinkError] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [readingPhoto, setReadingPhoto] = useState(false);
  const form = useForm({
    defaultValues: { message: '', image: '' },
    validators: { onSubmit: draftSchema },
    onSubmit: ({ value }) => {
      const message = value.message.trim();
      if (pending || readingPhoto || (!message && !value.image)) return;
      if ((mode === 'photo' && !value.image) || (value.image && !photoConsent))
        return;
      if (mode === 'link') {
        const url = URL.canParse(message) ? new URL(message) : undefined;
        if (
          !url ||
          !['http:', 'https:'].includes(url.protocol) ||
          url.username ||
          url.password ||
          url.port
        ) {
          setLinkError(true);
          return;
        }
      }
      onSend({
        message,
        image: value.image || undefined,
        photoConsent: value.image ? true : undefined,
      });
      form.reset();
      setPhotoConsent(false);
      setPhotoError('');
    },
  });
  const placeholder =
    mode === 'link'
      ? m['furniture.link_placeholder']()
      : mode === 'photo'
        ? m['furniture.photo_placeholder']()
        : refinement
          ? m['furniture.refine_placeholder']()
          : m['furniture.search_placeholder']();

  async function addPhoto(file: File) {
    if (pending || readingPhoto) return;
    if (!formats.has(file.type)) {
      setPhotoError(m['furniture.photo_error_format']());
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(m['furniture.photo_error_size']());
      return;
    }
    setPhotoError('');
    setPhotoConsent(false);
    setLinkError(false);
    setMode('photo');
    setPhotoConsent(false);
    setReadingPhoto(true);
    try {
      form.setFieldValue('image', await preparePhoto(file));
      setPhotoConsent(false);
    } catch {
      setPhotoError(m['furniture.photo_error_decode']());
    } finally {
      setReadingPhoto(false);
    }
  }

  return (
    <form
      id={refinement ? 'refine-search' : 'furniture-search'}
      className={dragging ? 'fd-composer fd-composer-dragging' : 'fd-composer'}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        const file = event.dataTransfer.files[0];
        if (!file) return;
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        void addPhoto(file);
      }}
      onPaste={(event) => {
        const file = Array.from(event.clipboardData.files).find(({ type }) =>
          type.startsWith('image/')
        );
        if (!file) return;
        event.preventDefault();
        void addPhoto(file);
      }}
    >
      <div
        className="fd-search-modes"
        role="group"
        aria-label={m['furniture.search_method']()}
      >
        {(
          [
            ['text', m['furniture.mode_text']()],
            ['link', m['furniture.mode_link']()],
            ['photo', m['furniture.mode_photo']()],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            disabled={pending || readingPhoto}
            onClick={() => {
              setMode(value);
              if (value !== 'photo') {
                form.setFieldValue('image', '');
                setPhotoConsent(false);
              }
              setLinkError(false);
              if (value === 'photo' && !form.getFieldValue('image'))
                fileInput.current?.click();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <form.Field name="image">
        {(field) =>
          field.state.value && (
            <>
              <div className="fd-attachment">
                <img src={field.state.value} alt="" />
                <span>{m['furniture.photo_attached']()}</span>
                <button
                  className="fd-icon-button"
                  type="button"
                  onClick={() => {
                    field.handleChange('');
                    setPhotoConsent(false);
                  }}
                  aria-label={m['furniture.remove_image']()}
                >
                  <X size={15} />
                </button>
              </div>
              <div className="fd-photo-consent">
                <label>
                  <input
                    type="checkbox"
                    checked={photoConsent}
                    onChange={(event) =>
                      setPhotoConsent(event.currentTarget.checked)
                    }
                  />{' '}
                  {m['furniture.photo_consent']()}
                </label>
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {m['furniture.privacy']()}
                </Link>
              </div>
            </>
          )
        }
      </form.Field>
      <form.Field name="message">
        {(field) => (
          <textarea
            name={field.name}
            value={field.state.value}
            onChange={(event) => {
              field.handleChange(event.target.value);
              setLinkError(false);
            }}
            inputMode={mode === 'link' ? 'url' : undefined}
            aria-invalid={linkError || undefined}
            aria-describedby={linkError ? 'fd-link-error' : undefined}
            onBlur={field.handleBlur}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void form.handleSubmit();
              }
            }}
            aria-label={placeholder}
            placeholder={placeholder}
            rows={refinement ? 1 : 2}
            maxLength={700}
          />
        )}
      </form.Field>
      {linkError && (
        <p id="fd-link-error" className="fd-photo-error" role="alert">
          {m['furniture.link_validation']()}
        </p>
      )}
      {photoError && (
        <p className="fd-photo-error" role="alert">
          {photoError}
        </p>
      )}
      <div className="fd-composer-actions">
        <input
          type="file"
          ref={fileInput}
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void addPhoto(file);
            event.currentTarget.value = '';
          }}
        />
        <button
          className="fd-upload"
          type="button"
          disabled={pending || readingPhoto}
          onClick={() => fileInput.current?.click()}
        >
          {readingPhoto ? (
            <LoaderCircle className="fd-spinner" size={17} />
          ) : (
            <ImagePlus size={17} />
          )}
          {m['furniture.upload']()}
        </button>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <button
              type="submit"
              className="fd-submit"
              disabled={
                pending ||
                readingPhoto ||
                (mode === 'photo' && !values.image) ||
                (Boolean(values.image) && !photoConsent) ||
                (!values.message.trim() && (mode === 'link' || !values.image))
              }
            >
              <span>
                {refinement
                  ? m['furniture.refine_submit']()
                  : m['furniture.search_submit']()}
              </span>
              {pending ? (
                <LoaderCircle className="fd-spinner" size={17} />
              ) : (
                <ArrowUp size={17} />
              )}
            </button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}
