/** Kulit tampilan gaya kartun detail: ditumpuk di atas CSS game, cuma di cabang pratinjau. */
import { UI } from "./ui-art.ts";

/** papan kayu yang ditarik mengikuti panjang tombol; ujung talinya nggak ikut melar */
const plank = (url: string): string => `border-style:solid;border-color:transparent;border-width:9px 19px;border-image:url(${url}) 34 60 fill stretch;background:none;box-shadow:none`;
const whole = (url: string): string => `background:url(${url}) center/100% 100% no-repeat;border:0;border-image:none;box-shadow:none`;
const icon = (url: string): string => `background:url(${url}) center/contain no-repeat`;

export const SKIN_CSS = `
.act{${plank(UI.papan)};border-radius:0;padding:0 2px;min-height:38px;filter:drop-shadow(0 3px 0 rgba(28,13,6,.7))}
.act.go{${plank(UI.merah)}}
.act.gold{${plank(UI.emas)}}
.act:active:not(:disabled){transform:translateY(3px);box-shadow:none;filter:none}
.act[aria-pressed=true]{box-shadow:none;filter:drop-shadow(0 0 5px var(--go)) drop-shadow(0 0 3px var(--go))}
#help,#mute,#full,.pace .act,.dig{${whole(UI.bundar)}}
#help,#mute,#full{width:36px;height:36px}
.pace .act{width:46px;min-width:46px;height:46px;min-height:0;padding:0}
.pace .act:has(svg){${icon(UI.jeda)};filter:drop-shadow(0 3px 0 rgba(28,13,6,.7))}
.pace .act svg{display:none}
.dig{width:68px;height:68px;min-height:0}
.dig .art{width:34px;height:28px;${icon(UI.tangan)}}
.dig .art svg{display:none}

#card{border:22px solid transparent;border-image:url(${UI.bingkai}) 46 stretch;border-radius:0;background:linear-gradient(#5a3a20,#2e1a0e) padding-box;box-shadow:none;padding:4px 8px 8px;max-width:500px;filter:drop-shadow(0 10px 22px rgba(0,0,0,.55))}
#card:has(.squad){max-width:760px}
.squad-info,.note,.brief small{color:#f1ddb4}
.progress,.rules li,.units li{background:rgba(255,236,190,.1);border-color:#8a5a2c}

.card,.card.maker{${whole(UI.kartu)};border-radius:8px}
.card.maker{filter:drop-shadow(0 0 4px #ffd34d)}
.card .por{left:7px;width:calc(100% - 14px);top:6px;height:calc(100% - 24px)}
.squad .card .por{height:calc(100% - 36px)}
.card .price{left:4px;right:4px;bottom:3px;border-radius:5px;border:1.5px solid var(--ink)}
.squad .card .nm{left:6px;right:6px;bottom:21px;border-radius:4px}
.card::after{inset:4px;border-radius:6px}
.card[aria-pressed=true]{box-shadow:0 0 0 3px var(--go),0 0 14px var(--go)}
.card .price svg{display:none}
.card .price::before{content:"";width:15px;height:17px;${icon(UI.tetes)}}

.purse{border:0;background:none;box-shadow:none}
.purse[data-side] svg{display:none}
.purse::before{content:"";position:absolute;top:-2px;width:48px;height:50px;${icon(UI.tetes)};filter:drop-shadow(0 0 6px rgba(255,214,120,.8))}
.purse.gain::before{animation:gulp .28s ease}
.purse b{${plank(UI.papan)};border-width:4px 14px;filter:drop-shadow(0 2px 0 rgba(28,13,6,.7))}

.trail .flag{width:18px;height:28px;top:-12px;${icon(UI.obor)}}
.trail .flag svg{display:none}
.trail .road{border-color:var(--ink);background:#3a2412;box-shadow:0 0 0 2px #c99a52,0 4px 0 var(--ink)}
.found{${plank(UI.papan)};border-width:8px 18px}
/* petunjuk: pita tipis di atas papan, biar lapangannya nggak ketutupan */
#hint{${plank(UI.papan)};border-width:3px 12px;top:38px;padding:0 4px;max-width:min(470px,62cqw);font-size:11px;line-height:1.2}
#hint.show{animation-duration:4.5s}
.choose button,.choose button+button{border:16px solid transparent;border-image:url(${UI.bingkai}) 50 stretch;border-radius:0;background:linear-gradient(#7a4a22,#3a2210) padding-box;box-shadow:none}

#splash{background:#141a3a url(${UI.pembuka}) center/cover;justify-content:flex-start;padding-top:3cqh}
#splash-logo{height:min(64cqh,320px);max-width:46cqw}
#splash-bar{margin-top:auto;margin-bottom:4px;border-color:var(--ink);box-shadow:0 0 0 2px #c99a52}
#splash.ready #splash-bar{display:none}
#splash-text{margin-bottom:5cqh;${plank(UI.merah)};border-width:9px 24px;padding:0 6px;text-shadow:0 2px 0 var(--ink)}
#splash.ready #splash-text{margin-top:auto}
`;
