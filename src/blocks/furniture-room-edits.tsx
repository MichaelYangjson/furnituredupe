import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';

import { Link, useRouter } from '@/core/i18n/navigation';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import { furnitureUsPrice } from '@/lib/furniture-prices';
import {
  roomEditCopy,
  roomEditRooms,
  type RoomEdit,
  type RoomEditLocale,
  type RoomEditRoom,
} from '@/lib/room-edits';
import { m } from '@/paraglide/messages.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  FurnitureImage,
  furniturePrice,
  FurnitureProductCard,
} from '@/blocks/furniture-products';
import { FurnitureSite, useFurnitureSaved } from '@/blocks/furniture-site';

import '@/styles/room-edits.css';

const archivePageSize = 2;

function editHref(edit: RoomEdit) {
  return `/room-edits/${edit.slug}`;
}

function RoomEditCover({
  edit,
  eager = false,
}: {
  edit: RoomEdit;
  eager?: boolean;
}) {
  const [failedCover, setFailedCover] = useState<string>();
  return (
    <div className="fde-cover" data-tone={edit.tone} aria-hidden="true">
      {edit.cover && edit.cover !== failedCover ? (
        <img
          alt=""
          src={edit.cover}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedCover(edit.cover)}
        />
      ) : (
        <div className="fde-cover-pieces">
          {edit.products.slice(0, 2).map((product) => (
            <div key={product.id}>
              <FurnitureImage src={product.image} alt="" lazy={!eager} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RoomEditMeta({
  edit,
  locale,
}: {
  edit: RoomEdit;
  locale: RoomEditLocale;
}) {
  const copy = roomEditCopy[locale];
  const now = useFurniturePriceExpiry(
    edit.products.map((product) => product.offer)
  );
  const startingPrice = Math.min(
    ...edit.products.map(
      (product) => furnitureUsPrice(product, now) ?? Infinity
    )
  );
  return (
    <p className="fde-meta">
      <span>{copy.count(edit.itemCount)}</span>
      {Number.isFinite(startingPrice) && (
        <span>{copy.from(furniturePrice(startingPrice))}</span>
      )}
    </p>
  );
}

export function RoomEditCard({
  edit,
  locale,
  eager,
}: {
  edit: RoomEdit;
  locale: RoomEditLocale;
  eager?: boolean;
}) {
  const copy = roomEditCopy[locale];
  return (
    <article className="fde-card">
      <Link href={editHref(edit)} className="fde-card-link">
        <RoomEditCover edit={edit} eager={eager} />
        <div className="fde-card-copy">
          <div>
            <span className="fde-label">{copy[edit.room]}</span>
            <h3>{edit.title}</h3>
          </div>
          <ArrowUpRight size={21} strokeWidth={1.6} aria-hidden />
        </div>
        <p>{edit.description}</p>
      </Link>
      <RoomEditMeta edit={edit} locale={locale} />
    </article>
  );
}

function EditPreview({
  product,
  edit,
  showPrice,
}: {
  product: FurnitureProduct;
  edit: RoomEdit;
  showPrice?: boolean;
}) {
  const now = useFurniturePriceExpiry([product.offer]);
  return (
    <Link
      href={editHref(edit)}
      className="fde-preview"
      aria-label={product.title}
    >
      <div>
        <FurnitureImage src={product.image} alt="" />
      </div>
      <strong>{product.title}</strong>
      {showPrice && (
        <small>
          {furniturePrice(furnitureUsPrice(product, now))}{' '}
          <span>{product.retailer}</span>
        </small>
      )}
    </Link>
  );
}

function FeaturedEdit({
  edit,
  locale,
}: {
  edit: RoomEdit;
  locale: RoomEditLocale;
}) {
  const copy = roomEditCopy[locale];
  return (
    <article className="fde-feature">
      <div className="fde-feature-copy">
        <p className="fde-label">{copy.headline}</p>
        <h2>
          <Link href={editHref(edit)}>{edit.title}</Link>
        </h2>
        <p className="fde-feature-description">{edit.description}</p>
        <RoomEditMeta edit={edit} locale={locale} />
        <div className="fde-previews">
          {edit.products.slice(0, 4).map((product) => (
            <EditPreview
              key={product.id}
              product={product}
              edit={edit}
              showPrice
            />
          ))}
        </div>
        <Link className="fde-action" href={editHref(edit)}>
          {copy.view}
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
      <Link
        className="fde-feature-visual"
        href={editHref(edit)}
        aria-label={edit.title}
      >
        <RoomEditCover edit={edit} eager />
      </Link>
    </article>
  );
}

function FocusEdit({
  edit,
  locale,
}: {
  edit: RoomEdit;
  locale: RoomEditLocale;
}) {
  const copy = roomEditCopy[locale];
  return (
    <article className="fde-focus-row">
      <div className="fde-focus-text">
        <span className="fde-label">{copy[edit.room]}</span>
        <h3>
          <Link href={editHref(edit)}>{edit.title}</Link>
        </h3>
        <p>{edit.description}</p>
      </div>
      <div className="fde-focus-previews">
        {edit.products.slice(0, 3).map((product) => (
          <EditPreview
            key={product.id}
            product={product}
            edit={edit}
            showPrice
          />
        ))}
      </div>
      <Link className="fde-action fde-action-secondary" href={editHref(edit)}>
        {copy.view}
        <ArrowUpRight size={17} aria-hidden />
      </Link>
    </article>
  );
}

export function RoomEditsList({
  edits,
  locale,
}: {
  edits: RoomEdit[];
  locale: RoomEditLocale;
}) {
  const [room, setRoom] = useState<RoomEditRoom | 'all'>('all');
  const [archiveSize, setArchiveSize] = useState(archivePageSize);
  const copy = roomEditCopy[locale];
  const archive = edits.slice(6);
  const matchingEdits = edits.filter((edit) => edit.room === room);

  function selectRoom(value: RoomEditRoom | 'all') {
    setRoom(value);
    setArchiveSize(archivePageSize);
  }

  return (
    <FurnitureSite section="edits">
      <main className="fde-page">
        <div className="fde-masthead">
          <div className="fde-width">
            <h1>{copy.title}</h1>
            <p>{copy.description}</p>
          </div>
        </div>
        <div className="fde-width">
          <nav className="fde-filters" aria-label={copy.all}>
            {(['all', ...roomEditRooms] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={room === value}
                onClick={() => selectRoom(value)}
              >
                {copy[value]}
              </button>
            ))}
          </nav>
          {room === 'all' ? (
            <>
              {edits[0] && <FeaturedEdit edit={edits[0]} locale={locale} />}
              <div className="fde-cards fde-featured-cards">
                {edits.slice(1, 4).map((edit) => (
                  <RoomEditCard key={edit.slug} edit={edit} locale={locale} />
                ))}
              </div>
              <section className="fde-section" aria-labelledby="fde-focus">
                <h2 id="fde-focus">{copy.focus}</h2>
                <div>
                  {edits.slice(4, 6).map((edit) => (
                    <FocusEdit key={edit.slug} edit={edit} locale={locale} />
                  ))}
                </div>
              </section>
              <section className="fde-section" aria-labelledby="fde-archive">
                <h2 id="fde-archive">{copy.archive}</h2>
                <p className="fde-showing" aria-live="polite">
                  {copy.showing(
                    Math.min(archiveSize, archive.length),
                    archive.length
                  )}
                </p>
                <div className="fde-archive">
                  {archive.slice(0, archiveSize).map((edit) => (
                    <article key={edit.slug}>
                      <Link href={editHref(edit)}>
                        <RoomEditCover edit={edit} />
                        <div>
                          <span className="fde-label">{copy[edit.room]}</span>
                          <h3>{edit.title}</h3>
                          <RoomEditMeta edit={edit} locale={locale} />
                        </div>
                        <ArrowUpRight size={20} aria-hidden />
                      </Link>
                    </article>
                  ))}
                </div>
                {archiveSize < archive.length && (
                  <button
                    className="fde-action fde-action-secondary"
                    type="button"
                    onClick={() =>
                      setArchiveSize((size) => size + archivePageSize)
                    }
                  >
                    {copy.showMore}
                    <ArrowDown size={17} aria-hidden />
                  </button>
                )}
              </section>
            </>
          ) : (
            <section
              className="fde-section fde-section-filtered"
              aria-labelledby="fde-filtered"
            >
              <h2 id="fde-filtered">{copy[room]}</h2>
              <p className="fde-showing" aria-live="polite">
                {copy.showing(matchingEdits.length, matchingEdits.length)}
              </p>
              <div className="fde-cards">
                {matchingEdits.map((edit) => (
                  <RoomEditCard key={edit.slug} edit={edit} locale={locale} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </FurnitureSite>
  );
}

export function RoomEditDetail({
  edit,
  related,
  locale,
}: {
  edit: RoomEdit;
  related: RoomEdit[];
  locale: RoomEditLocale;
}) {
  const copy = roomEditCopy[locale];
  const router = useRouter();
  const { isSaved, toggleSaved } = useFurnitureSaved();

  return (
    <FurnitureSite section="edits">
      <main className="fde-page fde-detail">
        <section
          className="fde-detail-hero"
          data-photo={!!edit.cover}
          aria-labelledby="fde-detail-title"
        >
          <RoomEditCover edit={edit} eager />
          <div className="fde-width">
            <Link className="fde-back" href="/room-edits">
              <ArrowLeft size={17} aria-hidden />
              {copy.title}
            </Link>
            <p className="fde-label">{copy[edit.room]}</p>
            <h1 id="fde-detail-title">{edit.title}</h1>
            <p className="fde-detail-description">{edit.description}</p>
            <RoomEditMeta edit={edit} locale={locale} />
          </div>
        </section>
        <div className="fde-width">
          <section
            className="fde-section fde-detail-shop"
            aria-labelledby="fde-detail-shop"
          >
            <div className="fde-detail-note">
              <h2 id="fde-detail-shop">{copy.shop}</h2>
              <p>{edit.roomNote}</p>
            </div>
            <div className="fd-product-grid">
              {edit.products.map((product) => (
                <FurnitureProductCard
                  key={product.id}
                  product={product}
                  saved={isSaved(product.id)}
                  onSave={toggleSaved}
                  onSimilar={({ url }) =>
                    router.push(`/search?q=${encodeURIComponent(url)}`)
                  }
                />
              ))}
            </div>
            <p className="fd-price-note">{m['furniture.pricing_note']()}</p>
          </section>
          {related.length > 0 && (
            <section
              className="fde-section fde-related"
              aria-labelledby="fde-related"
            >
              <h2 id="fde-related">{copy.related}</h2>
              <div className="fde-cards">
                {related.map((item) => (
                  <RoomEditCard key={item.slug} edit={item} locale={locale} />
                ))}
              </div>
              <Link
                className="fde-action fde-action-secondary"
                href="/room-edits"
              >
                {copy.allEdits}
                <ArrowRight size={18} aria-hidden />
              </Link>
            </section>
          )}
        </div>
      </main>
    </FurnitureSite>
  );
}
