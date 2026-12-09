import { listPublishedFurniture } from '@/modules/furniture-catalog/service';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import type { RoomEdit, RoomEditLocale, RoomEditRoom } from '@/lib/room-edits';

type LocalizedEdit = Pick<RoomEdit, 'title' | 'description' | 'roomNote'>;
type EditSpec = {
  slug: string;
  room: RoomEditRoom;
  tone: RoomEdit['tone'];
  cover?: string;
  en: LocalizedEdit;
  zh: LocalizedEdit;
  productIds: readonly string[];
};

const edits = [
  {
    slug: 'olive-and-walnut',
    cover: '/imgs/room-edits/walnut-living.webp',
    room: 'living',
    tone: 'olive',
    en: {
      title: 'A Living Room in Olive & Walnut',
      description:
        'Earthy green upholstery, warm walnut grain, and low silhouettes for a room that feels lived in from day one.',
      roomNote:
        'Start with one green upholstered piece and repeat the darker wood in the table or shelving. A pale rug keeps the floor from feeling heavy.',
    },
    zh: {
      title: '橄榄绿与胡桃木的客厅',
      description: '橄榄绿软装、暖调胡桃木纹和低矮家具，让客厅多一点自然温度。',
      roomNote:
        '先选一件绿色软包家具，再用同色系的深木桌或置物架呼应。搭配浅色地毯，地面看起来更轻盈。',
    },
    productIds: [
      'world-market-57013350',
      'world-market-57013765',
      'ikea-90533485',
      'ikea-00585921',
      'world-market-655627',
      'world-market-648341',
      'world-market-660484',
      'ikea-80618512',
    ],
  },
  {
    slug: 'dinner-in-natural-wood',
    cover: '/imgs/room-edits/dining.webp',
    room: 'dining',
    tone: 'oat',
    en: {
      title: 'Dinner in Natural Wood',
      description:
        'Oak and ash tables, curved chairs, and soft overhead light for a dining room worth lingering in.',
      roomNote:
        'Choose a table with enough room to pull chairs out on all sides. An extendable top makes sense if you regularly set a few extra places.',
    },
    zh: {
      title: '餐桌上的自然木色',
      description:
        '橡木与白蜡木餐桌、弧线餐椅和柔和吊灯，适合慢慢吃完的一顿饭。',
      roomNote:
        '餐桌四周要留足拉开椅子的空间。如果经常多摆几副餐具，可以考虑能伸缩的桌面。',
    },
    productIds: [
      'ikea-40416498',
      'nathan-42969657278550',
      'edloe-40002107736182',
      'ikea-s79618198',
      'ikea-10562504',
      'ikea-40441025',
    ],
  },
  {
    slug: 'the-quiet-bedroom',
    cover: '/imgs/room-edits/bedroom.webp',
    room: 'bedroom',
    tone: 'sand',
    en: {
      title: 'The Quiet Bedroom',
      description:
        'Gentle wood tones, a low bed frame, and warm bedside lighting for a softer end to the day.',
      roomNote:
        'A small lamp on each side keeps the overhead light optional. Pick nightstands close to the mattress height so the surfaces are within reach.',
    },
    zh: {
      title: '安静一点的卧室',
      description: '柔和木色、低床架和暖色床头灯，留给一天最后的安静时刻。',
      roomNote:
        '床两侧各放一盏小灯，晚上可以少开顶灯。床头柜与床垫接近等高，顺手就能拿到东西。',
    },
    productIds: [
      'ikea-s29069796',
      'edloe-39339353178230',
      'ikea-80593597',
      'ikea-00404987',
      'world-market-655627',
      'ikea-60447677',
    ],
  },
  {
    slug: 'the-reading-corner',
    cover: '/imgs/room-edits/reading.webp',
    room: 'living',
    tone: 'clay',
    en: {
      title: 'The Reading Corner',
      description:
        'Sink-in chairs, lamps that put light where you need it, and small tables with room for a book and a cup.',
      roomNote:
        'Use a lamp that can sit just behind your shoulder. A round table takes up little space next to the chair and is easy to walk around.',
    },
    zh: {
      title: '给自己留一个阅读角',
      description: '舒服的扶手椅、照到书页的灯，和刚好能放下书与茶杯的小边桌。',
      roomNote:
        '把灯放在肩膀侧后方，阅读时光线更直接。圆形边桌占地小，也方便绕行。',
    },
    productIds: [
      'ikea-40618689',
      'edloe-38219612751',
      'world-market-655055',
      'world-market-662497',
      'ikea-80563581',
      'world-market-663696',
    ],
  },
  {
    slug: 'small-living-big-comfort',
    room: 'living',
    tone: 'sand',
    en: {
      title: 'Small Living, Big Comfort',
      description:
        'Compact sofas, nesting tables, and storage that use a small footprint well.',
      roomNote:
        'Before buying, mark out the sofa and table dimensions on the floor. Nesting or tray tables can move aside when you need the walkway back.',
    },
    zh: {
      title: '小客厅，也能坐得舒服',
      description: '用紧凑沙发、可叠放的边桌和灵活储物，把每一寸空间用好。',
      roomNote:
        '购买前可以在地板上标出沙发与桌子的尺寸。想腾出通道时，套几或托盘桌比较容易挪开。',
    },
    productIds: [
      'ikea-s19654127',
      'world-market-57011081',
      'ikea-30349452',
      'ikea-40541421',
      'ikea-s59614375',
      'ikea-40595942',
    ],
  },
  {
    slug: 'light-as-sculpture',
    room: 'details',
    tone: 'clay',
    en: {
      title: 'Light as Sculpture',
      description:
        'Opal globes, colored glass, and pleated shades that earn their spot even when switched off.',
      roomNote:
        'Try a lamp with a diffuser beside a sofa or bed. Clear or colored glass can work better farther from eye level, where you can enjoy the shape without glare.',
    },
    zh: {
      title: '像雕塑一样的灯',
      description: '奶白玻璃球、彩色玻璃和褶皱灯罩，关灯时也是空间的一道风景。',
      roomNote:
        '沙发或床边可以选有柔光罩的灯。透明玻璃灯放得稍高或稍低一些，能看到造型，也不会太刺眼。',
    },
    productIds: [
      'ikea-90525150',
      'world-market-666226',
      'ikea-80577700',
      'ikea-40437684',
      'ikea-10601204',
      'world-market-655402',
    ],
  },
  {
    slug: 'work-from-a-calm-corner',
    room: 'office',
    tone: 'oat',
    en: {
      title: 'A Calmer Corner for Work',
      description:
        'Wood-grain desks, open shelving, and a small pool of task light for a more relaxed home workspace.',
      roomNote:
        'Use a desk lamp that can light paper without reflecting in your screen. Open shelves above or beside the desk leave more room to work.',
    },
    zh: {
      title: '布置一个安静的工作角',
      description: '木纹书桌、开放书架和一盏台灯，在家也能好好工作。',
      roomNote:
        '让台灯照到纸面，但别在屏幕上形成反光。开放书架可以放在书桌侧面或上方，腾出桌面空间。',
    },
    productIds: [
      'ikea-30538198',
      'ikea-50609750',
      'world-market-667141',
      'ikea-80321380',
      'ikea-80487813',
      'ikea-s19529058',
    ],
  },
  {
    slug: 'around-the-bistro-table',
    room: 'dining',
    tone: 'clay',
    en: {
      title: 'Around the Bistro Table',
      description:
        'Round tables and compact seats for breakfast corners, apartments, and dining rooms for two.',
      roomNote:
        'A pedestal base is useful when chairs need to slip in from different sides. Measure the table with seats tucked away as well as pulled out.',
    },
    zh: {
      title: '两个人的小餐桌',
      description: '圆桌与紧凑餐椅，适合早餐角、小公寓和两个人的餐厅。',
      roomNote:
        '中柱桌腿便于从各个方向收起椅子。量空间时别漏掉椅子拉出来的距离。',
    },
    productIds: [
      'ikea-s19324995',
      'world-market-629191',
      'edloe-40259837903',
      'ikea-s49589970',
      'ikea-90596784',
    ],
  },
  {
    slug: 'a-place-to-put-things',
    room: 'details',
    tone: 'olive',
    en: {
      title: 'A Place to Put Things',
      description:
        'Low cabinets, textured shelves, and tables with built-in storage that look good in the open.',
      roomNote:
        'Mix a few open shelves with closed storage. Keep everyday objects within reach and reserve the visible shelf space for things you like seeing.',
    },
    zh: {
      title: '给物件找个位置',
      description: '带门矮柜、纹理书架和带储物的边桌，实用也好看。',
      roomNote:
        '开放架与封闭柜一起用。常用的东西放在顺手处，喜欢看见的物件留在开放架上。',
    },
    productIds: [
      'nathan-50869772091478',
      'world-market-660493',
      'ikea-s99581820',
      'world-market-659565',
      'edloe-11167248187428',
    ],
  },
  {
    slug: 'bedside-in-warm-wood',
    room: 'bedroom',
    tone: 'sand',
    en: {
      title: 'Bedside in Warm Wood',
      description:
        'Small nightstands and layered lighting for a better spot to leave your book, phone, or glass of water.',
      roomNote:
        'A drawer is handy for cables and a small catchall. Leave enough surface free for the objects you reach for at night.',
    },
    zh: {
      title: '床头的暖木色',
      description:
        '小巧的木质床头柜配上一盏暖灯，给睡前的书、手机和水杯留个位置。',
      roomNote: '用抽屉收起充电线和零碎小物，桌面留给晚上经常会用到的东西。',
    },
    productIds: [
      'nathan-50694892781654',
      'edloe-39356590981238',
      'ikea-80489322',
      'ikea-50601240',
      'world-market-655810',
      'ikea-60573576',
    ],
  },
] satisfies readonly EditSpec[];

function resolveEdit(
  spec: EditSpec,
  locale: RoomEditLocale,
  productsById: Map<string, FurnitureProduct>
): RoomEdit {
  const products = spec.productIds.flatMap((id) => productsById.get(id) ?? []);
  return {
    ...spec[locale],
    slug: spec.slug,
    room: spec.room,
    tone: spec.tone,
    cover: spec.cover,
    products,
    itemCount: products.length,
  };
}

export async function listRoomEdits(
  locale: RoomEditLocale,
  published?: FurnitureProduct[]
) {
  const products = published ?? (await listPublishedFurniture());
  const productsById = new Map(
    products.map((product) => [product.id, product])
  );
  return edits.map((spec) => {
    const edit = resolveEdit(spec, locale, productsById);
    return { ...edit, products: edit.products.slice(0, 5) };
  });
}

export async function getRoomEdit(slug: string, locale: RoomEditLocale) {
  const spec = edits.find((item) => item.slug === slug);
  if (!spec) return null;
  const products = await listPublishedFurniture();
  const otherEdits = (await listRoomEdits(locale, products)).filter(
    (item) => item.slug !== slug
  );
  const related = [
    ...otherEdits.filter(({ room }) => room === spec.room),
    ...otherEdits.filter(({ room }) => room !== spec.room),
  ].slice(0, 3);
  return {
    edit: resolveEdit(
      spec,
      locale,
      new Map(products.map((product) => [product.id, product]))
    ),
    related,
  };
}
