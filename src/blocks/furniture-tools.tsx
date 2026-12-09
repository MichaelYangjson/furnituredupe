import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Download,
  GripVertical,
  Search,
} from 'lucide-react';

import { envConfigs } from '@/config';
import { getLocale, localizeUrl } from '@/paraglide/runtime.js';
import { FurnitureSite } from '@/blocks/furniture-site';

import '@/styles/furniture-tools.css';

export const furnitureToolsMetadata = {
  en: {
    title: 'Furniture Shopping Tools | Furniture Dupe',
    description:
      'Install Furniture Dupe as a web app or save a browser shortcut to find similar furniture from product pages.',
  },
  zh: {
    title: '家具搜索工具 | Furniture Dupe',
    description:
      '安装 Furniture Dupe 网页应用，或添加浏览器书签快捷方式，从商品页查找家具替代款。',
  },
};

const copy = {
  en: {
    title: 'Find dupes as you shop.',
    lead: 'Install the web app on your home screen or add a bookmark that searches from the furniture page you’re already browsing.',
    explore: 'Set up a shortcut',
    search: 'Open the finder',
    coverAlt:
      'A living room with a deep green sofa and a low stone coffee table',
    installTitle: 'Install the web app',
    installIntro:
      'Open the finder directly from your home screen, Dock, or app launcher.',
    install: 'Install web app',
    installed: 'Web app installed',
    instructions: 'Installation steps',
    ios: 'iPhone or iPad',
    iosSteps:
      'In Safari, tap Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
    mac: 'Safari on Mac',
    macSteps: 'Choose File → Add to Dock and confirm.',
    chromium: 'Chrome or Edge',
    chromiumSteps:
      'Choose the install icon in the address bar, or open the browser menu and look for Install this site as an app or Add to home screen.',
    bookmarkTitle: 'Search from a product page',
    bookmarkIntro:
      'Save this shortcut on your desktop. Click it from a public furniture listing to search for similar pieces in the same tab.',
    bookmarkAction: 'Find furniture dupes',
    bookmarkCopied: 'Bookmark URL copied',
    bookmarkHint: 'Drag to your bookmarks bar, or click to copy.',
    bookmarkInstructions: 'Add it manually',
    bookmarkSteps: [
      'Create a new bookmark in your browser and name it Find furniture dupes.',
      'Copy the shortcut below and paste it into the bookmark’s address field.',
      'Open a furniture listing and select the bookmark. You can also paste the item link into the finder.',
    ],
    bookmarkField: 'Bookmark address',
    bookmarkCopyAction: 'Copy bookmark address',
    copyFailed: 'Select and copy the bookmark address below.',
    examplesTitle: 'Try a search',
    examples: [
      'A round wood coffee table',
      'Bouclé and cane dining chairs',
      'A rust velvet sofa',
    ],
  },
  zh: {
    title: '逛家具时，顺手找相似款',
    lead: '把网页应用添加到主屏幕，或者保存一个书签，在浏览家具商品页时直接寻找相似款。',
    explore: '设置快捷入口',
    search: '打开搜索',
    coverAlt: '摆放深绿色沙发和矮石茶几的客厅',
    installTitle: '安装网页应用',
    installIntro: '从主屏幕、程序坞或应用启动器直接打开家具搜索。',
    install: '安装网页应用',
    installed: '网页应用已安装',
    instructions: '查看安装步骤',
    ios: 'iPhone 或 iPad',
    iosSteps:
      '在 Safari 中点按分享 → 添加到主屏幕。如果显示「作为网页 App 打开」，请打开该选项，然后点按添加。',
    mac: 'Mac 上的 Safari',
    macSteps: '选择文件 → 添加到程序坞，然后确认。',
    chromium: 'Chrome 或 Edge',
    chromiumSteps:
      '点击地址栏的安装图标，或从浏览器菜单选择「将此站点安装为应用」或「添加到主屏幕」。',
    bookmarkTitle: '从商品页直接找同款风格',
    bookmarkIntro:
      '在电脑上保存此快捷方式。浏览公开的家具商品页时点击书签，就会在当前标签页搜索相似款。',
    bookmarkAction: '查找家具替代款',
    bookmarkCopied: '已复制书签地址',
    bookmarkHint: '拖到书签栏，或点击复制。',
    bookmarkInstructions: '手动添加书签',
    bookmarkSteps: [
      '在浏览器中创建新书签，命名为「查找家具替代款」。',
      '复制下方快捷方式，粘贴到书签的地址栏。',
      '打开家具商品页后点击该书签。你也可以把商品链接直接粘贴到搜索框。',
    ],
    bookmarkField: '书签地址',
    bookmarkCopyAction: '复制书签地址',
    copyFailed: '请选择并复制下方的书签地址。',
    examplesTitle: '试试这些搜索',
    examples: ['圆形木茶几', '羊羔绒藤编餐椅', '铁锈色丝绒沙发'],
  },
};

const examples = [
  {
    query:
      'https://www.worldmarket.com/p/anish-round-natural-wood-ribbed-pedestal-coffee-table-638907.html',
    image: '/imgs/furniture/anish-pedestal-coffee-table.webp',
  },
  {
    query: 'bouclé cane dining chair',
    image: '/imgs/furniture/nora-boucle-dining-chair.webp',
  },
  {
    query: 'rust velvet sofa',
    image: '/imgs/furniture/daxton-rust-velvet-sofa.webp',
  },
];

type InstallPromptEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function InstallTool({ text }: { text: (typeof copy)['en'] }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null
  );
  const [installed, setInstalled] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    const display = window.matchMedia('(display-mode: standalone)');
    const ios = navigator as Navigator & { standalone?: boolean };
    const checkDisplay = () =>
      setInstalled(display.matches || ios.standalone === true);
    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const markInstalled = () => {
      setInstallPrompt(null);
      setInstalled(true);
    };

    checkDisplay();
    display.addEventListener('change', checkDisplay);
    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', markInstalled);
    return () => {
      display.removeEventListener('change', checkDisplay);
      window.removeEventListener('beforeinstallprompt', capturePrompt);
      window.removeEventListener('appinstalled', markInstalled);
    };
  }, []);

  function showInstructions() {
    if (details.current) details.current.open = true;
    summary.current?.focus();
  }

  async function install() {
    if (!installPrompt) {
      showInstructions();
      return;
    }

    setPrompting(true);
    setInstallPrompt(null);
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
    } catch {
      showInstructions();
    } finally {
      setPrompting(false);
    }
  }

  return (
    <section
      className="fd-tool"
      aria-labelledby="fd-install-title"
      id="install"
    >
      <Download className="fd-tool-icon" size={27} aria-hidden />
      <h2 id="fd-install-title">{text.installTitle}</h2>
      <p>{text.installIntro}</p>
      <div className="fd-tool-actions">
        <button
          type="button"
          className="fd-tools-primary"
          disabled={installed || prompting}
          onClick={() => void install()}
        >
          {installed ? (
            <Check size={17} aria-hidden />
          ) : (
            <Download size={17} aria-hidden />
          )}
          {installed ? text.installed : text.install}
        </button>
      </div>
      <details ref={details}>
        <summary ref={summary}>
          {text.instructions}
          <ChevronDown size={16} aria-hidden />
        </summary>
        <dl className="fd-install-steps">
          <div>
            <dt>{text.ios}</dt>
            <dd>{text.iosSteps}</dd>
          </div>
          <div>
            <dt>{text.mac}</dt>
            <dd>{text.macSteps}</dd>
          </div>
          <div>
            <dt>{text.chromium}</dt>
            <dd>{text.chromiumSteps}</dd>
          </div>
        </dl>
      </details>
    </section>
  );
}

function BookmarkTool({
  text,
  searchUrl,
}: {
  text: (typeof copy)['en'];
  searchUrl: string;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<'copied' | 'select'>();

  // The bookmark runs only when selected on a public HTTPS shopping page.
  // Its sole action is opening our finder with the current product URL.
  const bookmarklet = `javascript:(()=>{const product=new URL(location.href);if(product.protocol!=="https:"||product.username||product.password)return;product.hash="";const finder=new URL(${JSON.stringify(searchUrl)});finder.searchParams.set("q",product.href);location.assign(finder.href)})()`;

  async function copyBookmark() {
    try {
      await navigator.clipboard.writeText(bookmarklet);
      setFeedback('copied');
    } catch {
      if (details.current) details.current.open = true;
      address.current?.focus();
      address.current?.select();
      setFeedback('select');
    }
  }

  function selectAddress() {
    address.current?.select();
  }

  return (
    <section className="fd-tool" aria-labelledby="fd-bookmark-title">
      <Bookmark className="fd-tool-icon" size={27} aria-hidden />
      <h2 id="fd-bookmark-title">{text.bookmarkTitle}</h2>
      <p>{text.bookmarkIntro}</p>
      <div className="fd-tool-actions">
        <button
          type="button"
          className="fd-tools-bookmark"
          draggable
          aria-describedby="fd-bookmark-hint"
          onClick={() => void copyBookmark()}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'copy';
            event.dataTransfer.setData('text/uri-list', bookmarklet);
            event.dataTransfer.setData('text/plain', bookmarklet);
            event.dataTransfer.setDragImage(event.currentTarget, 18, 18);
          }}
        >
          <GripVertical size={17} aria-hidden />
          {text.bookmarkAction}
          {feedback === 'copied' ? (
            <Check size={15} aria-hidden />
          ) : (
            <Copy size={15} aria-hidden />
          )}
        </button>
        <span id="fd-bookmark-hint" className="fd-tool-hint" role="status">
          {feedback === 'copied'
            ? text.bookmarkCopied
            : feedback === 'select'
              ? text.copyFailed
              : text.bookmarkHint}
        </span>
      </div>
      <details ref={details}>
        <summary>
          {text.bookmarkInstructions}
          <ChevronDown size={16} aria-hidden />
        </summary>
        <ol className="fd-bookmark-steps">
          {text.bookmarkSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="fd-bookmark-address">
          <input
            ref={address}
            readOnly
            spellCheck={false}
            aria-label={text.bookmarkField}
            value={bookmarklet}
            onFocus={selectAddress}
          />
          <button
            type="button"
            aria-label={text.bookmarkCopyAction}
            onClick={() => void copyBookmark()}
          >
            {feedback === 'copied' ? (
              <Check size={16} aria-hidden />
            ) : (
              <Copy size={16} aria-hidden />
            )}
          </button>
        </div>
      </details>
    </section>
  );
}

export function FurnitureTools() {
  const locale = getLocale();
  const text = copy[locale];
  const searchUrl = localizeUrl(new URL('/', envConfigs.app_url), {
    locale,
  }).href;

  return (
    <FurnitureSite section="tools">
      <main className="fd-tools-page">
        <div className="fd-tools-hero">
          <div className="fd-tools-intro">
            <h1>{text.title}</h1>
            <p>{text.lead}</p>
            <div className="fd-tools-intro-actions">
              <a href="#install" className="fd-tools-primary">
                {text.explore}
                <ArrowDown size={16} aria-hidden />
              </a>
              <Link
                to="/"
                search={{ q: undefined }}
                className="fd-tools-text-action"
              >
                {text.search}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            </div>
          </div>
          <div className="fd-tools-hero-image">
            <img
              src="/imgs/editorial/furniture-hero-mobile.webp"
              alt={text.coverAlt}
              width={660}
              height={902}
            />
          </div>
        </div>

        <div className="fd-tools-grid">
          <InstallTool text={text} />
          <BookmarkTool text={text} searchUrl={searchUrl} />
        </div>

        <section
          className="fd-tools-examples"
          aria-labelledby="fd-tool-examples-title"
        >
          <h2 id="fd-tool-examples-title">{text.examplesTitle}</h2>
          <div className="fd-tools-example-grid">
            {examples.map(({ query, image }, index) => (
              <Link
                key={query}
                to="/"
                search={{ q: query }}
                className="fd-tools-example"
              >
                <img src={image} alt="" loading="lazy" />
                <span>{text.examples[index]}</span>
                <ArrowRight size={17} aria-hidden />
              </Link>
            ))}
          </div>
          <Link
            to="/"
            search={{ q: undefined }}
            className="fd-tools-text-action fd-tools-return"
          >
            <Search size={17} aria-hidden />
            {text.search}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </section>
      </main>
    </FurnitureSite>
  );
}
