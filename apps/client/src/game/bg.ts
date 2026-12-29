import type { MgKind } from '@pad/shared';
import boardUrl from '../assets/ban-co.webp';
import photoUrl from '../assets/san-anh.webp';
import brakeUrl from '../assets/san-cau.webp';
import ferryUrl from '../assets/san-do.webp';
import chickenUrl from '../assets/san-ga.webp';
import feastUrl from '../assets/san-mam.webp';
import rainUrl from '../assets/san-mua.webp';
import hideUrl from '../assets/san-vuon.webp';
import noodlesUrl from '../assets/san-quan.webp';
import oddUrl from '../assets/san-nha.webp';
import taxiUrl from '../assets/san-duong.webp';
import pearlUrl from '../assets/san-leu.webp';
import hotpotUrl from '../assets/san-noi.webp';
import grandpaUrl from '../assets/san-phong.webp';
import palanquinUrl from '../assets/san-cauda.webp';
import portraitUrl from '../assets/san-don.webp';
import shuttleUrl from '../assets/san-nghia.webp';
import sealUrl from '../assets/san-so.webp';
import auctionUrl from '../assets/san-dau.webp';

/** Tranh nền của bàn cờ và từng minigame */
export type Bg = MgKind | 'ban';
export const BG: Record<Bg, string> = { chicken: chickenUrl, ferry: ferryUrl, brake: brakeUrl, feast: feastUrl, coffin: rainUrl, photo: photoUrl, odd: oddUrl, noodles: noodlesUrl, hide: hideUrl, taxi: taxiUrl, pearl: pearlUrl, hotpot: hotpotUrl, grandpa: grandpaUrl, fan: taxiUrl, auction: auctionUrl, palanquin: palanquinUrl, portrait: portraitUrl, kitchen: noodlesUrl, shuttle: shuttleUrl, seal: sealUrl, ban: boardUrl };
/** Màu tô phía trên và phía dưới tranh nền khi màn hình cao hơn tranh */
export const EDGE: Partial<Record<Bg, [number, number]>> = { coffin: [0x6a35a0, 0x5b3a7d], pearl: [0x6b3f92, 0x5a3480], hotpot: [0x8a4e5e, 0x8a4e5e], grandpa: [0x4d3a86, 0x7a4a62], auction: [0x3f6478, 0x8c5a62], palanquin: [0x3c6fa0, 0x3c6fa0], portrait: [0x3f3a74, 0x7c6a92], kitchen: [0x6a35a0, 0x6c4384], shuttle: [0x5b3a9a, 0x4c8468], seal: [0x8a4e42, 0x8a4e42], fan: [0x6a35a0, 0x6c4384], taxi: [0x6a35a0, 0x6c4384] };
