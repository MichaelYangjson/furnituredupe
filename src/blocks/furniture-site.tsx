import { useSyncExternalStore, type ReactNode } from 'react';
import { getRouteApi, Link as RouterLink } from '@tanstack/react-router';
import { Bookmark, Search } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { openCookieSettings } from '@/lib/cookie-consent';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import { m } from '@/paraglide/messages.js';
import { getLocale, setLocale } from '@/paraglide/runtime.js';

import '@/styles/furniture.css';

type Section = 'catalog' | 'edits' | 'deals' | 'tools' | 'saved';
const rootRoute = getRouteApi('__root__');

const sections = [
  {
    section: 'catalog',
    href: '/shop/furniture',
    label: () => m['furniture.nav_catalog'](),
  },
  {
    section: 'edits',
    href: '/room-edits',
    label: () => m['furniture.nav_edits'](),
  },
  { section: 'deals', href: '/deals', label: () => m['furniture.nav_deals']() },
  { section: 'tools', href: '/tools', label: () => m['furniture.nav_tools']() },
] as const;

const savedKey = 'furniture-dupe.saved.v1';
const emptySaved: FurnitureProduct[] = [];
const listeners = new Set<() => void>();
let saved = emptySaved;
let initialized = false;

function readSaved() {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(savedKey) ?? '[]');
    if (!Array.isArray(data)) return emptySaved;
    return data
      .filter(
        (entry) =>
          entry &&
          typeof entry.id === 'string' &&
          typeof entry.title === 'string' &&
          typeof entry.retailer === 'string' &&
          typeof entry.url === 'string' &&
          entry.url.startsWith('https://') &&
          Array.isArray(entry.tags) &&
          entry.tags.every((tag: unknown) => typeof tag === 'string') &&
          (entry.price === null ||
            (typeof entry.price === 'number' && Number.isFinite(entry.price)))
      )
      .slice(0, 100) as FurnitureProduct[];
  } catch {
    return emptySaved;
  }
}

function notifySaved() {
  for (const listener of listeners) listener();
}

function receiveSaved(event: StorageEvent) {
  if (event.key !== savedKey && event.key !== null) return;
  saved = readSaved();
  notifySaved();
}

function subscribeSaved(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    saved = readSaved();
    window.addEventListener('storage', receiveSaved);
  }
  return () => {
    listeners.delete(listener);
  };
}

function toggleSaved(product: FurnitureProduct) {
  const exists = saved.some(({ id }) => id === product.id);
  if (!exists && saved.length >= 100) return;
  saved = exists
    ? saved.filter(({ id }) => id !== product.id)
    : [...saved, product];
  try {
    localStorage.setItem(savedKey, JSON.stringify(saved));
  } catch {
    // In-memory saves remain available when browser storage is disabled.
  }
  notifySaved();
}

export function useFurnitureSaved() {
  const products = useSyncExternalStore(
    subscribeSaved,
    () => saved,
    () => emptySaved
  );
  return {
    saved: products,
    toggleSaved,
    isSaved: (id: string) => products.some((p) => p.id === id),
  };
}

export function FurnitureMark() {
  return (
    <span className="fd-mark">
      <img src="/logo.png" alt="" width={35} height={35} />
    </span>
  );
}

function FurnitureBrand({ onClick }: { onClick?: () => void }) {
  const label = (
    <>
      <FurnitureMark />
      <span>
        Furniture<strong>Dupe</strong>
      </span>
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="fd-brand"
      aria-label="Furniture Dupe"
    >
      {label}
    </button>
  ) : (
    <RouterLink
      to="/"
      search={{ q: undefined }}
      className="fd-brand"
      aria-label="Furniture Dupe"
    >
      {label}
    </RouterLink>
  );
}

export function FurnitureHeader({
  section,
  onHome,
  actions,
  solid = false,
}: {
  section?: Section;
  onHome?: () => void;
  actions?: ReactNode;
  solid?: boolean;
}) {
  const { saved } = useFurnitureSaved();
  return (
    <header
      className={
        solid
          ? 'fd-header fd-site-header fd-site-header-solid'
          : 'fd-header fd-site-header'
      }
    >
      <FurnitureBrand onClick={onHome} />
      <nav className="fd-site-nav" aria-label={m['furniture.nav_explore']()}>
        {sections.map((item) => (
          <Link
            key={item.section}
            href={item.href}
            aria-current={section === item.section ? 'page' : undefined}
          >
            {item.label()}
          </Link>
        ))}
      </nav>
      <div className="fd-nav fd-site-actions">
        {actions ?? (
          <>
            <RouterLink
              to="/"
              search={{ q: undefined }}
              className="fd-nav-new"
              aria-label={m['furniture.nav_new']()}
              title={m['furniture.nav_new']()}
            >
              <Search size={17} aria-hidden />
              <span>{m['furniture.nav_new']()}</span>
            </RouterLink>
            <Link
              href="/saved"
              className="fd-nav-saved"
              aria-current={section === 'saved' ? 'page' : undefined}
              aria-label={m['furniture.nav_saved']()}
              title={m['furniture.nav_saved']()}
            >
              <Bookmark size={17} aria-hidden />
              <span>{m['furniture.nav_saved']()}</span>
              {saved.length > 0 && (
                <span className="fd-saved-count">{saved.length}</span>
              )}
            </Link>
          </>
        )}
      </div>
    </header>
  );
}

export function FurnitureFooter() {
  const locale = getLocale();
  const cookieConsentEnabled = rootRoute.useLoaderData()?.cookieConsentEnabled;
  return (
    <footer className="fd-footer">
      <div className="fd-section">
        <FurnitureBrand />
        <nav
          className="fd-footer-links"
          aria-label={m['furniture.nav_explore']()}
        >
          {sections.map((item) => (
            <Link key={item.section} href={item.href}>
              {item.label()}
            </Link>
          ))}
          <Link href="/blog">{m['blog.title']()}</Link>
          <Link href="/about">{m['furniture.about']()}</Link>
          <Link href="/affiliate-disclosure">
            {m['furniture.disclosure_link']()}
          </Link>
          <Link href="/contact">{m['furniture.contact']()}</Link>
          <Link href="/privacy-policy">{m['furniture.privacy']()}</Link>
          <Link href="/terms-of-service">{m['furniture.terms']()}</Link>
          {cookieConsentEnabled && (
            <button type="button" onClick={openCookieSettings}>
              {m['landing.footer.cookie_settings']()}
            </button>
          )}
          <button
            type="button"
            onClick={() => void setLocale(locale === 'en' ? 'zh' : 'en')}
          >
            {m['furniture.nav_language']()}
          </button>
        </nav>
      </div>
    </footer>
  );
}

export function FurnitureSite({
  children,
  section,
  preview = false,
}: {
  children: ReactNode;
  section?: Section;
  preview?: boolean;
}) {
  return (
    <div className="fd-page fd-interior">
      <FurnitureHeader section={section} />
      {children}
      {!preview && <FurnitureFooter />}
    </div>
  );
}
