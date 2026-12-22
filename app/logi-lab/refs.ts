// The same calls as tools/logi/render_poses.py --refs, written for the TypeScript rig.
import type { PosePatch } from "../../components/logi/rig";

type Ref = PosePatch & { left?: true; aboutHead?: number };
const two = (a: number): [number, number] => [a, a];
export const REFS: Record<string, Ref> = {
  pose_berdiri: {},
  pose_dadah: { eyes: "happy", mouth: "grin", armR: [-50, -100] },
  pose_nunjuk_kiri: { look: [-1, 0], armL: [175, 170] },
  pose_nunjuk_kanan: { look: [1, 0], armR: [5, 10] },
  pose_nunjuk_atas: { look: [0.4, -1], mouth: "o", armR: [-60, -85] },
  pose_kaget_tangan_ke_atas: { eyes: "wide", mouth: "open", brow: -6, sweat: true, armL: [200, 240], armR: [-20, -60] },
  pose_garuk_kepala: { look: [-1, -0.5], mouth: "wavy", brow: -3, armR: [-40, -125] },
  pose_lap_keringat_lega: { eyes: "closed", blush: true, sweat: true, armR: [-60, -150] },
  pose_tangan_di_pinggang: { mouth: "grin", brow: 3, armL: [130, 20], armR: [50, 160] },
  pose_semangat: { eyes: "happy", mouth: "grin", armL: [200, 250], armR: [-20, -70], legL: two(105), legR: two(75) },
  pose_duduk: { legs: "sit", legL: [102.2, 90], legR: [77.8, 90] },
  pose_jalan_samping_kanan: { view: "side", armR: [70, 80], armL: [110, 100] },
  pose_terbang: { eyes: "wide", mouth: "open", brow: -6, armL: [-120, -105], armR: [-60, -75], sweat: true, legL: two(100), legR: two(80), aboutHead: 80 },
  pose_depan: {},
  pose_tiga_perempat_kanan: { view: "threequarter" },
  pose_samping_kanan: { view: "side" },
  pose_belakang: { view: "back" },
  pose_samping_kiri: { view: "side", left: true },
  pose_tiga_perempat_kiri: { view: "threequarter", left: true },
  expr_netral: {},
  expr_senyum: { look: [0.3, 0] },
  expr_senang: { eyes: "happy", mouth: "grin", blush: true },
  expr_kaget: { eyes: "wide", mouth: "open", brow: -6, sweat: true },
  expr_bingung: { look: [-1, -0.6], mouth: "wavy", brow: -4, headTilt: -8 },
  expr_mikir: { eyes: "squint", look: [1, -1], mouth: "flat", brow: 2 },
  expr_serius: { eyes: "squint", mouth: "flat", brow: 5 },
  expr_lega: { eyes: "closed", blush: true },
  expr_ngomong: { mouth: "o" },
  expr_sedih: { look: [0, 1], mouth: "frown", brow: -6 },
  expr_pusing: { eyes: "spiral", mouth: "wavy", sweat: true },
  expr_panik: { eyes: "wide", mouth: "wavy", brow: -7, sweat: true },
};
