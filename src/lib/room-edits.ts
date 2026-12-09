import type { FurnitureProduct } from '@/lib/furniture-catalog';

export const roomEditRooms = [
  'living',
  'dining',
  'bedroom',
  'office',
  'details',
] as const;

export type RoomEditRoom = (typeof roomEditRooms)[number];
export type RoomEditLocale = 'en' | 'zh';

export type RoomEdit = {
  slug: string;
  room: RoomEditRoom;
  title: string;
  description: string;
  roomNote: string;
  cover?: string;
  tone: 'olive' | 'oat' | 'clay' | 'sand';
  products: FurnitureProduct[];
  itemCount: number;
};

export const roomEditCopy = {
  en: {
    title: 'Room Edits',
    description:
      'Furniture collections for putting a room together, one piece at a time.',
    all: 'All rooms',
    living: 'Living room',
    dining: 'Dining room',
    bedroom: 'Bedroom',
    office: 'Home office',
    details: 'Lighting & accents',
    headline: 'Featured collection',
    view: 'View collection',
    focus: 'In focus',
    archive: 'The archive',
    showMore: 'Load more',
    showing: (shown: number, total: number) =>
      `Showing ${shown} of ${total} collections`,
    count: (count: number) => `${count} ${count === 1 ? 'piece' : 'pieces'}`,
    from: (price: string) => `From ${price}`,
    shop: 'Shop the edit',
    related: 'More room edits',
    allEdits: 'See all room edits',
  },
  zh: {
    title: '空间精选',
    description: '从单件家具开始，搭出自己想住的房间。',
    all: '全部空间',
    living: '客厅',
    dining: '餐厅',
    bedroom: '卧室',
    office: '家庭办公',
    details: '灯具与配件',
    headline: '本期精选',
    view: '查看专题',
    focus: '设计焦点',
    archive: '往期专题',
    showMore: '加载更多',
    showing: (shown: number, total: number) =>
      `已显示 ${shown} 个专题，共 ${total} 个`,
    count: (count: number) => `${count} 件家具`,
    from: (price: string) => `${price} 起`,
    shop: '选购专题商品',
    related: '更多空间精选',
    allEdits: '查看全部空间精选',
  },
} as const;
