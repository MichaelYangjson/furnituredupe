import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Archive,
  Armchair,
  ArrowUpRight,
  BedDouble,
  Bookmark,
  CircleHelp,
  Grid2X2,
  Image,
  LampFloor,
  LayoutGrid,
  Link2,
  LoaderCircle,
  MessageCircle,
  Plus,
  Scale,
  Share2,
  Sofa,
  Table,
  Table2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { Link, useRouter } from '@/core/i18n/navigation';
import { apiPost } from '@/lib/api-client';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import {
  filterFurnitureResults,
  initialFurnitureFilters,
} from '@/lib/furniture-comparison';
import { furnitureOutbound } from '@/lib/furniture-listing';
import { currentFurnitureOffer } from '@/lib/furniture-prices';
import type {
  FurnitureSearchInput,
  FurnitureSearchResult,
} from '@/lib/furniture-search';
import { roomEditCopy, type RoomEdit } from '@/lib/room-edits';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  FurnitureComposer,
  type SearchDraft,
} from '@/blocks/furniture-composer';
import {
  FurnitureCollectionDialog,
  FurnitureImage,
  FurnitureOfferDetails,
  furniturePrice,
  FurnitureProductCard,
  FurnitureResultFilters,
  FurnitureShipping,
  FurnitureSpecifications,
} from '@/blocks/furniture-products';
import { RoomEditCard } from '@/blocks/furniture-room-edits';
import {
  FurnitureFooter,
  FurnitureHeader,
  FurnitureMark,
  useFurnitureSaved,
} from '@/blocks/furniture-site';

import { FurniturePurchaseDisclosure } from './furniture-products';

const categories = [
  {
    id: 'sofas',
    icon: Sofa,
    label: m['furniture.category_sofas'],
  },
  {
    id: 'chairs',
    icon: Armchair,
    label: m['furniture.category_chairs'],
  },
  {
    id: 'coffee-tables',
    icon: Table2,
    label: m['furniture.category_coffee'],
  },
  {
    id: 'lighting',
    icon: LampFloor,
    label: m['furniture.category_lighting'],
  },
  {
    id: 'beds',
    icon: BedDouble,
    label: m['furniture.category_beds'],
  },
  {
    id: 'storage',
    icon: Archive,
    label: m['furniture.category_storage'],
  },
  {
    id: 'dining-tables',
    icon: Table,
    label: m['furniture.category_dining'],
  },
  {
    id: 'side-tables',
    icon: Table2,
    label: m['furniture.category_side'],
  },
  {
    id: 'nightstands',
    icon: LayoutGrid,
    label: m['furniture.category_nightstands'],
  },
  {
    id: 'desks',
    icon: Table2,
    label: m['furniture.category_desks'],
  },
  {
    id: 'rugs',
    icon: Grid2X2,
    label: m['furniture.category_rugs'],
  },
] as const;

const examples = [
  { label: m['furniture.example_sofa'], search: 'Green velvet sofa' },
  { label: m['furniture.example_chair'], search: 'Bouclé accent chair' },
  { label: m['furniture.example_table'], search: 'Walnut coffee table' },
];

const followUps = [
  m['furniture.follow_cheaper'],
  m['furniture.follow_color'],
  m['furniture.follow_compact'],
];

const faq = [
  [m['furniture.faq_dupe_q'], m['furniture.faq_dupe_a']],
  [m['furniture.faq_photo_q'], m['furniture.faq_photo_a']],
  [m['furniture.faq_stores_q'], m['furniture.faq_stores_a']],
] as const;

const MAX_COMPARE = 3;

// One browser-only handoff. Uploaded images never enter the URL or history state.
let pendingSearchDraft: SearchDraft | undefined;

type Turn = {
  draft: SearchDraft;
  result?: FurnitureSearchResult;
  error?: string;
};

function toggleProduct(
  products: FurnitureProduct[],
  product: FurnitureProduct,
  limit: number
) {
  if (products.some(({ id }) => id === product.id)) {
    return products.filter(({ id }) => id !== product.id);
  }
  return products.length < limit ? [...products, product] : products;
}

export function FurnitureHome({
  initialQuery,
  featured = [],
  edits = [],
  searchPage = false,
}: {
  initialQuery?: string;
  featured?: FurnitureProduct[];
  edits?: RoomEdit[];
  searchPage?: boolean;
}) {
  const locale = getLocale();
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([]);
  const { saved, toggleSaved, isSaved: displaySaved } = useFurnitureSaved();
  const [compared, setCompared] = useState<FurnitureProduct[]>([]);
  const [dialog, setDialog] = useState<'saved' | 'compare' | null>(null);
  const [filters, setFilters] = useState(initialFurnitureFilters);
  const [composerKey, setComposerKey] = useState(0);
  const requestId = useRef(0);
  const submitting = useRef(false);
  const openedQuery = useRef<string | undefined>(undefined);
  const latestTurn = useRef<HTMLLIElement>(null);
  const didFollowUp = useRef(false);
  const { mutateAsync, isPending, reset } = useMutation({
    mutationFn: (data: FurnitureSearchInput) =>
      apiPost<FurnitureSearchResult>('/api/furniture/search', data),
  });
  const result = turns.findLast((turn) => turn.result)?.result;
  const lastTurn = turns.at(-1);
  const photoTurn = turns.findLast(({ draft }) => draft.image);
  const isSearching = turns.length > 0;
  const showMatches =
    result &&
    ['results', 'limited_results', 'no_results'].includes(result.status);
  const reference = result?.context.source;
  const now = useFurniturePriceExpiry([
    reference?.offer,
    ...(result?.products.map((product) => product.offer) ?? []),
  ]);
  const referenceOffer = reference && currentFurnitureOffer(reference, now);
  const intent = result?.intent;
  const priceLimit = intent?.max_price_usd;
  const widthLimit = intent?.max_width_inches;
  const appliedLimits = [
    priceLimit !== undefined &&
      m[
        intent?.price_exclusive
          ? 'furniture.search_price_under'
          : 'furniture.search_price_up_to'
      ]({
        price: furniturePrice(priceLimit),
      }),
    widthLimit !== undefined &&
      m[
        intent?.width_exclusive
          ? 'furniture.search_width_under'
          : 'furniture.search_width_up_to'
      ]({
        width: new Intl.NumberFormat(locale, {
          maximumFractionDigits: 2,
        }).format(widthLimit),
      }),
  ].filter(Boolean);
  const visibleProducts = filterFurnitureResults(
    result?.products ?? [],
    filters,
    now,
    result?.intent,
    result?.matchOrder
  );
  const organicProducts = visibleProducts.filter(
    (product) => product.commercial !== 'sponsored'
  );
  const sponsoredProducts = visibleProducts.filter(
    (product) => product.commercial === 'sponsored'
  );

  const submit = useCallback(
    async (
      draft: SearchDraft,
      options?: {
        context?: FurnitureSearchInput['context'];
        restart?: boolean;
        retry?: boolean;
      }
    ) => {
      if (submitting.current) return;
      submitting.current = true;
      const id = ++requestId.current;
      const turn = { draft };
      didFollowUp.current = !options?.restart;
      setTurns((previous) => {
        if (options?.restart) return [turn];
        if (options?.retry) return [...previous.slice(0, -1), turn];
        return [...previous, turn];
      });
      if (options?.restart) {
        setFilters(initialFurnitureFilters);
        setComposerKey((value) => value + 1);
        window.scrollTo(0, 0);
      }

      try {
        const data = await mutateAsync({
          ...draft,
          context: options?.context,
          locale,
        });
        if (requestId.current === id) {
          setFilters((previous) => ({
            ...previous,
            sort: data.intent.sort === 'lowest_price' ? 'low' : 'match',
          }));
          setTurns((previous) => [
            ...previous.slice(0, -1),
            { ...turn, result: data },
          ]);
        }
      } catch {
        if (requestId.current === id) {
          setTurns((previous) => [
            ...previous.slice(0, -1),
            {
              ...turn,
              error: m['furniture.search_error'](),
            },
          ]);
        }
      } finally {
        if (requestId.current === id) submitting.current = false;
      }
    },
    [locale, mutateAsync]
  );

  useEffect(() => {
    if (!searchPage) return;
    const draft = pendingSearchDraft;
    pendingSearchDraft = undefined;
    if (draft) {
      void submit(draft, { restart: true });
    } else if (initialQuery && openedQuery.current !== initialQuery) {
      openedQuery.current = initialQuery;
      void submit({ message: initialQuery }, { restart: true });
    }
  }, [initialQuery, searchPage, submit]);

  useEffect(() => {
    if (didFollowUp.current)
      latestTurn.current?.scrollIntoView({ block: 'start' });
  }, [turns.length]);

  function newSearch() {
    requestId.current++;
    submitting.current = false;
    reset();
    setTurns([]);
    setFilters(initialFurnitureFilters);
    setComposerKey((value) => value + 1);
    openedQuery.current = undefined;
    if (searchPage) router.push('/');
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLTextAreaElement>('#furniture-search textarea')
        ?.focus({ preventScroll: true })
    );
  }

  function startDraft(draft: SearchDraft) {
    setDialog(null);
    if (searchPage) {
      void submit(draft, { restart: true });
    } else {
      pendingSearchDraft = draft;
      router.push('/search');
    }
  }

  function startSearch(message: string) {
    startDraft({ message });
  }

  function toggleCompared(product: FurnitureProduct) {
    setCompared((previous) => toggleProduct(previous, product, MAX_COMPARE));
  }

  const hasPhoto = turns.some(({ draft }) => draft.image);
  const initialSource = turns[0]?.draft.message;
  const hasLink = turns.some(({ draft }) =>
    /(?:[a-z][a-z0-9+.-]*:\/\/|\bwww\.)/i.test(draft.message)
  );
  const shareQuery =
    hasPhoto || hasLink ? '' : result?.context.query || initialSource || '';

  async function shareSearch() {
    if (!shareQuery) return;
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set('q', shareQuery);
    try {
      if (navigator.share) {
        await navigator.share({
          title: m['furniture.meta_title'](),
          url: url.href,
        });
        return;
      }
      await navigator.clipboard.writeText(url.href);
      toast.success(m['furniture.copied']());
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error(m['furniture.search_error']());
    }
  }

  const displayCompared = (id: string) =>
    compared.some((product) => product.id === id);
  const startSimilar = (product: FurnitureProduct) => startSearch(product.url);

  return (
    <div className={isSearching ? 'fd-page fd-page-results' : 'fd-page'}>
      <FurnitureHeader
        onHome={newSearch}
        actions={
          <>
            {isSearching && (
              <>
                {shareQuery && (
                  <button
                    type="button"
                    onClick={() => void shareSearch()}
                    className="fd-nav-share"
                    aria-label={m['furniture.shared']()}
                  >
                    <Share2 size={17} />
                    <span>{m['furniture.shared']()}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => newSearch()}
                  className="fd-nav-new"
                  aria-label={m['furniture.nav_new']()}
                  title={m['furniture.nav_new']()}
                >
                  <Plus size={17} /> <span>{m['furniture.nav_new']()}</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="fd-nav-saved"
              onClick={() => setDialog('saved')}
              aria-label={m['furniture.nav_saved']()}
            >
              <Bookmark size={17} /> <span>{m['furniture.nav_saved']()}</span>
              {saved.length > 0 && (
                <span className="fd-saved-count">{saved.length}</span>
              )}
            </button>
          </>
        }
      />

      {searchPage ? (
        <main className="fd-results">
          {!showMatches && (
            <h1 className="fd-search-title">{m['furniture.results']()}</h1>
          )}
          <ol className="fd-conversation">
            {turns.map((turn, index) => (
              <li
                className="fd-turn"
                key={index}
                ref={index === turns.length - 1 ? latestTurn : undefined}
              >
                <div className="fd-utterance">
                  {turn.draft.image && (
                    <img
                      src={turn.draft.image}
                      alt={m['furniture.photo_attached']()}
                    />
                  )}
                  {(turn.draft.selectedObject || turn.draft.message) && (
                    <p dir="auto">
                      {turn.draft.selectedObject?.label ?? turn.draft.message}
                    </p>
                  )}
                </div>
                {turn.result && (
                  <div className="fd-reply">
                    <FurnitureMark />
                    <p dir="auto">{turn.result.message}</p>
                  </div>
                )}
              </li>
            ))}
          </ol>

          <div aria-live="polite">
            {isPending && (
              <p className="fd-search-status">
                <LoaderCircle size={20} className="fd-spinner" />
                {m['furniture.working']()}
              </p>
            )}
          </div>
          {lastTurn?.error && (
            <div className="fd-result-error" role="alert">
              <p>{lastTurn.error}</p>
              <button
                type="button"
                onClick={() =>
                  void submit(lastTurn.draft, {
                    context: result?.context,
                    retry: true,
                  })
                }
              >
                {m['furniture.retry']()}
              </button>
            </div>
          )}

          {photoTurn?.result?.status === 'choose_object' && (
            <div
              className="fd-follow-ups"
              role="group"
              aria-label={photoTurn.result.message}
            >
              {photoTurn.result.objects?.map((object, index) => (
                <button
                  type="button"
                  key={index}
                  disabled={isPending}
                  onClick={() =>
                    void submit({
                      message: photoTurn.draft.message,
                      selectedObject: object,
                    })
                  }
                >
                  {object.label} <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
          )}
          {result && showMatches && (
            <section
              className="fd-matches"
              aria-labelledby="furniture-matches"
              aria-busy={isPending}
            >
              {result.context.source && (
                <div className="fd-source">
                  <div className="fd-source-photo">
                    <FurnitureImage src={result.context.source.image} alt="" />
                  </div>
                  <div>
                    <span>{m['furniture.original']()}</span>
                    <strong>{result.context.source.title}</strong>
                    <p>
                      {m['pricing.reference']()} ·{' '}
                      {furniturePrice(
                        referenceOffer
                          ? referenceOffer.amountMinor / 100
                          : null,
                        referenceOffer?.currency
                      )}
                    </p>
                    <p>
                      <FurnitureOfferDetails
                        offer={reference?.offer}
                        now={now}
                        commercial={reference?.commercial}
                      />
                    </p>
                    {referenceOffer && (
                      <p>
                        <FurnitureShipping offer={referenceOffer} />
                      </p>
                    )}
                    <FurnitureSpecifications offer={reference?.offer} />
                    <FurniturePurchaseDisclosure
                      commercial={result.context.source.commercial}
                    />
                  </div>
                  {result.context.source.id && (
                    <a
                      href={furnitureOutbound(result.context.source.id)}
                      target="_blank"
                      rel={
                        result.context.source.commercial
                          ? 'sponsored noopener noreferrer'
                          : 'noopener noreferrer'
                      }
                      aria-label={m['furniture.original']()}
                    >
                      <ArrowUpRight size={20} />
                    </a>
                  )}
                </div>
              )}
              {!result.context.source && (
                <div className="fd-source">
                  {hasPhoto && (
                    <div className="fd-source-photo">
                      <FurnitureImage
                        src={
                          turns.findLast(({ draft }) => draft.image)?.draft
                            .image
                        }
                        alt={m['furniture.photo_attached']()}
                      />
                    </div>
                  )}
                  <div>
                    <span>{m['furniture.search_cart_reference']()}</span>
                    <strong dir="auto">
                      {result.context.query ||
                        m['furniture.search_prompt_reference']()}
                    </strong>
                  </div>
                </div>
              )}
              <div className="fd-result-heading">
                <div>
                  <h1 id="furniture-matches">{m['furniture.results']()}</h1>
                  <p>{m['furniture.similarity_notice']()}</p>
                  {appliedLimits.length > 0 && (
                    <p>{appliedLimits.join(' · ')}</p>
                  )}
                  <p aria-live="polite">
                    {m['furniture.result_count']({
                      count: String(visibleProducts.length),
                    })}
                  </p>
                  <a className="fd-refine-link" href="#refine-search">
                    {m['furniture.refine_submit']()}{' '}
                    <ArrowUpRight size={14} aria-hidden />
                  </a>
                </div>
                <FurnitureResultFilters
                  filters={filters}
                  products={result.products}
                  onChange={setFilters}
                />
              </div>
              {visibleProducts.length > 0 && (
                <p className="fd-result-disclosure">
                  {m['furniture.affiliate_disclosure']()}{' '}
                  <Link href="/affiliate-disclosure">
                    {m['furniture.disclosure_link']()}
                  </Link>
                </p>
              )}
              {visibleProducts.length ? (
                <>
                  {[
                    { products: organicProducts, sponsored: false },
                    { products: sponsoredProducts, sponsored: true },
                  ].map(
                    ({ products, sponsored }) =>
                      products.length > 0 && (
                        <section
                          key={String(sponsored)}
                          aria-label={
                            sponsored
                              ? m['pricing.sponsored_results']()
                              : m['pricing.organic_results']()
                          }
                        >
                          {sponsored && (
                            <h2>{m['pricing.sponsored_results']()}</h2>
                          )}
                          <div className="fd-product-grid">
                            {products.map((product) => (
                              <FurnitureProductCard
                                key={product.id}
                                product={product}
                                comparison
                                reference={reference}
                                saved={displaySaved(product.id)}
                                compared={displayCompared(product.id)}
                                comparisonFull={compared.length >= MAX_COMPARE}
                                onSave={toggleSaved}
                                onCompare={toggleCompared}
                              />
                            ))}
                          </div>
                        </section>
                      )
                  )}
                </>
              ) : (
                <div className="fd-result-error">
                  {result.products.length > 0 && (
                    <p>{m['furniture.empty_results']()}</p>
                  )}
                  {result.products.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setFilters(initialFurnitureFilters)}
                    >
                      {m['furniture.clear_filters']()}
                    </button>
                  ) : (
                    <Link
                      href={
                        intent?.category
                          ? `/shop/furniture/${intent.category}`
                          : '/shop/furniture'
                      }
                    >
                      {m['furniture.nav_browse']()}
                    </Link>
                  )}
                </div>
              )}
              {visibleProducts.length > 0 && (
                <p className="fd-price-note">{m['pricing.basis']()}</p>
              )}
            </section>
          )}

          {compared.length > 0 && (
            <div className="fd-compare-toolbar">
              <span>{m['furniture.compare_tip']()}</span>
              <button
                type="button"
                disabled={compared.length < 2}
                className="fd-compare-open"
                onClick={() => setDialog('compare')}
              >
                <Scale size={17} /> {m['furniture.compare']()} (
                {compared.length})
              </button>
              <button
                type="button"
                className="fd-icon-button"
                onClick={() => setCompared([])}
                aria-label={m['furniture.remove_compare']()}
              >
                <X size={17} />
              </button>
            </div>
          )}
          <div className="fd-refiner">
            {result?.products.length ? (
              <div className="fd-follow-ups">
                {followUps.map((label) => (
                  <button
                    type="button"
                    key={label()}
                    disabled={isPending}
                    onClick={() =>
                      void submit(
                        { message: label() },
                        { context: result.context }
                      )
                    }
                  >
                    {label()} <ArrowUpRight size={14} />
                  </button>
                ))}
              </div>
            ) : null}
            <FurnitureComposer
              key={composerKey}
              refinement={!!result}
              pending={isPending}
              onSend={(draft) =>
                result
                  ? void submit(draft, { context: result.context })
                  : startDraft(draft)
              }
            />
          </div>
        </main>
      ) : (
        <main>
          <section className="fd-hero" aria-labelledby="furniture-heading">
            <div className="fd-hero-content">
              <h1 id="furniture-heading">
                {m['furniture.hero_first']()}{' '}
                <em>{m['furniture.hero_last']()}</em>
              </h1>
              <p>{m['furniture.hero_description']()}</p>
              <div className="fd-search-shell">
                <FurnitureComposer
                  key={composerKey}
                  pending={isPending}
                  onSend={startDraft}
                />
                <div className="fd-examples">
                  <span>{m['furniture.try']()}</span>
                  {examples.map(({ label, search }) => (
                    <button
                      type="button"
                      key={search}
                      onClick={() =>
                        startSearch(locale === 'zh' ? label() : search)
                      }
                    >
                      {label()} <ArrowUpRight size={13} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="fd-hero-foot">
              <Link href="/shop/furniture">
                {m['furniture.nav_browse']()} <ArrowUpRight size={14} />
              </Link>
              <span>{m['furniture.country']()}</span>
            </div>
          </section>

          <section
            className="fd-section fd-browse"
            id="browse"
            aria-labelledby="browse-heading"
          >
            <h2 id="browse-heading">{m['furniture.explore']()}</h2>
            <div className="fd-categories">
              {categories.map(({ id, label, icon: Icon }) => (
                <Link key={id} href={`/shop/furniture/${id}`}>
                  <Icon size={25} strokeWidth={1.45} />
                  <span>{label()}</span>
                  <ArrowUpRight className="fd-category-arrow" size={14} />
                </Link>
              ))}
            </div>
            {featured.length > 0 && (
              <div className="fd-featured">
                <h2>{m['furniture.selected']()}</h2>
                <div className="fd-product-grid">
                  {featured.map((product) => (
                    <FurnitureProductCard
                      key={product.id}
                      product={product}
                      saved={displaySaved(product.id)}
                      onSave={toggleSaved}
                      onSimilar={startSimilar}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>

          <section
            className="fd-section fd-home-edits"
            aria-labelledby="room-edits-heading"
          >
            <div className="fd-home-edits-head">
              <h2 id="room-edits-heading">{m['furniture.nav_edits']()}</h2>
              <Link href="/room-edits">
                {roomEditCopy[locale].allEdits}{' '}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            </div>
            <div className="fd-home-edits-grid">
              {edits.map((edit) => (
                <RoomEditCard key={edit.slug} edit={edit} locale={locale} />
              ))}
            </div>
          </section>

          <section
            className="fd-how"
            id="how-it-works"
            aria-labelledby="how-heading"
          >
            <div className="fd-section">
              <h2 id="how-heading">{m['furniture.nav_how']()}</h2>
              <div className="fd-methods">
                {[
                  {
                    icon: Link2,
                    title: m['furniture.link_title'](),
                    body: m['furniture.link_body'](),
                  },
                  {
                    icon: Image,
                    title: m['furniture.photo_title'](),
                    body: m['furniture.photo_body'](),
                  },
                  {
                    icon: MessageCircle,
                    title: m['furniture.chat_title'](),
                    body: m['furniture.chat_body'](),
                  },
                ].map(({ icon: Icon, title, body }) => (
                  <div className="fd-method" key={title}>
                    <Icon size={26} strokeWidth={1.5} />
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section
            className="fd-section fd-home-edits"
            aria-labelledby="guides-heading"
          >
            <div className="fd-home-edits-head">
              <h2 id="guides-heading">{m['blog.title']()}</h2>
              <Link href="/blog">
                {m['furniture.all_guides']()}{' '}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              <li>
                <Link
                  className="underline underline-offset-4"
                  href="/blog/find-furniture-from-a-picture"
                >
                  {m['furniture.photo_guide']()}
                </Link>
              </li>
              <li>
                <Link
                  className="underline underline-offset-4"
                  href="/blog/how-to-choose-a-coffee-table-size"
                >
                  {m['furniture.table_size_guide']()}
                </Link>
              </li>
            </ul>
          </section>

          <section className="fd-section fd-faq" aria-labelledby="faq-heading">
            <div>
              <CircleHelp size={25} strokeWidth={1.5} aria-hidden />
              <h2 id="faq-heading">{m['furniture.faq']()}</h2>
            </div>
            <div>
              {faq.map(([question, answer]) => (
                <details key={question()}>
                  <summary>
                    {question()} <Plus size={19} aria-hidden />
                  </summary>
                  <p>{answer()}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
      )}

      <FurnitureFooter />

      <FurnitureCollectionDialog
        mode={dialog}
        products={dialog === 'compare' ? compared : saved}
        isSaved={displaySaved}
        onClose={() => setDialog(null)}
        onSave={toggleSaved}
        onSimilar={startSimilar}
        onCompare={toggleCompared}
      />
    </div>
  );
}
