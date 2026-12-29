import { v } from '../lib.js';
import { walletFor, wallets } from '../wallet.js';

export default [
  ['GET', '/rewards', async ({ db, me }) => {
    const list = (await wallets(db.query, me.id)).filter((w) => w.points || w.pending || w.credit);
    const names = new Map((await db.query('select id, name, city, image from zestrun.restaurants')).map((r) => [r.id, r]));
    return { rewards: list.map((w) => ({ ...w, ...names.get(w.restaurantId), id: undefined })).sort((a, b) => b.points + b.credit - (a.points + a.credit)) };
  }],
  ['GET', '/rewards/:id', async ({ db, me, params }) => ({ wallet: await walletFor(db.query, me.id, v.id(params.id, 'Restaurant')) })],
];
