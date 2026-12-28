// All interface CSS. Four pigments (red ochre, yellow ochre, charcoal, lime) on limestone, hide and soot.
import fontLatin from './fonts/faculty-glyphic-latin.woff2';
import fontExt from './fonts/faculty-glyphic-latin-ext.woff2';
const FONT = `@font-face{font-family:"Faculty Glyphic";font-display:block;src:url(${fontExt}) format("woff2");unicode-range:U+100-113,U+116-130,U+132-137,U+139-13E,U+141-148,U+14C-151,U+154-165,U+168-17E,U+218-21B}
@font-face{font-family:"Faculty Glyphic";font-display:block;src:url(${fontLatin}) format("woff2");unicode-range:U+20-7E,U+A0-FF,U+131,U+152-153,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2212}`;
import { COMMUNITY_CSS } from './style_community.js';
import { HANDS_CSS } from './style_hands.js';
import { JOURNEY_CSS } from './style_journey.js';
import { YEAR_CSS } from './style_year.js';
import { GUIDE_CSS } from './style_guide.js';
import { ACCESS_CSS } from './style_access.js';
import { scaleType } from './access.js';
export const FAMILY = '"Faculty Glyphic",Optima,Candara,"Segoe UI",sans-serif';
export const CSS = FONT + scaleType(`
.gt{--ink:#2a2019;--ink2:#54432f;--red:#7f2613;--bone:#f2e9d6;--bone2:#d9ccb2;--pad:clamp(10px,2vmin,24px);--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px);--st:env(safe-area-inset-top,0px);
 position:absolute;inset:0;overflow:hidden;font:16px/1.42 ${FAMILY};color:var(--ink);-webkit-font-smoothing:antialiased;text-size-adjust:100%;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent;touch-action:pan-x pan-y}
/* no menu, no selection, no magnifier under a resting finger; links keep their menu (see guard.js) */
.gt,.gt *{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}.gt a[href]{-webkit-touch-callout:default}.gt img,.gt canvas,.gt .sign{pointer-events:none}
.gt *{box-sizing:border-box}
.gt [hidden]{display:none!important}
.gt h1,.gt h2,.gt h3,.gt p,.gt ul,.gt ol,.gt dl,.gt dd{margin:0;padding:0;font-weight:400}
.gt ul,.gt ol{list-style:none}
.gt h2{font-size:clamp(22px,2.6vmin + 8px,32px);line-height:1.15;text-wrap:balance}.gt h3{font-size:19px;line-height:1.25}
.gt button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation}
.gt button[disabled]{cursor:default}
.gt :focus{outline:none}
.gt :focus-visible{outline:3px solid var(--red);outline-offset:2px;border-radius:9px}
.gt .on-soot :focus-visible,.gt .title :focus-visible{outline-color:var(--bone)}
.gt.mouse :focus-visible{outline:none}
.gt a{color:var(--red)}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sign{display:inline-block;flex:none;background:center/contain no-repeat;vertical-align:middle}
.ground{position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none}
/* pressed-in line, used as a gauge everywhere */
.groove{position:relative;display:block;height:9px;border-radius:5px;background:rgba(66,48,32,.34);box-shadow:inset 1.5px 1.5px 2px rgba(40,28,18,.5),0 1px 0 rgba(255,248,228,.55);overflow:hidden;pointer-events:none}
.groove>b{position:absolute;left:0;top:0;bottom:0;width:calc(var(--f)*100%);background:var(--ochre) left center/260px 200%,var(--red)}
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:8px 20px 9px!important;text-align:center;line-height:1.2;transition:filter .12s,transform .08s}
/* the stone of a button lies in ::before, so that a resting finger finds no picture (guard.js) */
.btn,.rtb,.fg,.rq1{position:relative;isolation:isolate}.btn::before,.rtb::before,.fg::before,.rq1::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:var(--bg,var(--bar)) center/100% 100% no-repeat}
.btn.alt{--bg:var(--bar2)}.btn:hover:not([disabled]){filter:brightness(1.07);color:var(--red)}.btn:active:not([disabled]){transform:translateY(1px);filter:brightness(.95)}
.btn[disabled]{opacity:.62}
.btn.main{--bg:var(--ochre);color:var(--bone)}.btn.main:hover:not([disabled]){color:#fff;filter:brightness(1.18)}
.btn.main[disabled]{--bg:var(--bar);color:var(--ink2)}
.btn.sm{min-height:38px;padding:5px 14px 6px!important;--bg:var(--chip);font-size:15px}
.seg{display:inline-flex;gap:2px;flex-wrap:wrap}
.seg button{min-height:38px;min-width:40px;padding:5px 13px 7px;color:var(--ink2);background:center/100% 100% no-repeat}
.seg button:hover{color:var(--red)}.seg button[aria-checked=true],.seg button[aria-pressed=true]{color:var(--bone);background-image:var(--ochre2)}
/* ---------------------------------------------------------------- veil, fade, loading */
.fade{position:absolute;inset:0;background:#0f0b08;opacity:0;pointer-events:none;z-index:60}
.loading{position:absolute;inset:0;z-index:70;background:#17130f;color:var(--bone);display:grid;place-content:center;justify-items:center;gap:26px;pointer-events:auto;text-align:center;padding:20px}
.loading .walk{display:flex;gap:clamp(5px,1.4vw,16px);align-items:center;height:64px}.loading .walk .sign{opacity:.16;transition:opacity .5s}.loading .walk .sign.on{opacity:1}
.loading .name{font-size:clamp(26px,5vmin + 6px,46px);line-height:1.1}
/* ---------------------------------------------------------------- title */
.title{position:absolute;inset:0;pointer-events:auto;overflow:hidden}
.title .stela{position:absolute;transform-origin:50% 100%}
.title .stela canvas{position:absolute;left:0;top:0;width:100%;height:100%;filter:drop-shadow(10px 6px 9px rgba(20,12,6,.42))}
.title .sub{position:absolute;text-align:center;color:var(--ink);text-wrap:balance;line-height:1.25}
.title .menu{position:absolute;display:flex;flex-direction:column}
.title .menu button.item{position:relative;display:flex;align-items:center;gap:12px;text-align:left;min-height:42px;padding:5px 14px 7px;font-size:clamp(18px,1.5vmin + 10px,23px);line-height:1.15;background:center/100% 100% no-repeat}
.title .menu button.item:hover{color:var(--red)}.title .menu button.item.first{color:var(--bone);background-image:var(--ochre)}.title .menu button.item.first:hover{color:#fff;filter:brightness(1.15)}
.title .opts{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:center;font-size:15px;color:var(--ink2);padding-left:14px}
.title .opts .seg{flex-wrap:nowrap}.title .opts .seg button{min-height:34px;padding:3px 7px 5px;min-width:32px;font-size:15px}
.scr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vmin,24px);padding:calc(var(--pad) + var(--st)) calc(var(--pad) + var(--sr)) calc(var(--pad) + var(--sb)) calc(var(--pad) + var(--sl));pointer-events:auto}
.scr .head{color:var(--bone);text-align:center;background:var(--soot) center/100% 100% no-repeat;padding:12px 52px 16px;max-width:100%}
.scr .head p{color:var(--bone2)}
.seasons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(8px,1.5vw,22px);width:min(1180px,100%)}
.season{position:relative;isolation:isolate;display:flex!important;flex-direction:column;text-align:left;padding:clamp(12px,1.5vw,20px)!important;transition:transform .16s,filter .16s;min-height:0}
.season .ground{filter:drop-shadow(5px 6px 7px rgba(20,12,6,.4))}
.season:hover,.season:focus-visible{transform:translateY(-5px);filter:brightness(1.06)}
.season canvas.scene{display:block;width:100%;height:auto;aspect-ratio:6/5;margin-bottom:10px}
.season .lvl{font-size:clamp(20px,1.7vw,25px);line-height:1.1;color:var(--red)}
.season .nm{display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--ink2);margin:1px 0 8px}
.season .tx{font-size:clamp(14px,1.15vw,16px);line-height:1.38}
.marks{display:inline-flex;gap:0}
/* ---------------------------------------------------------------- HUD */
.hud{position:absolute;inset:0;pointer-events:none;color:var(--bone);transition:opacity .3s}
.hud.dim{opacity:0;visibility:hidden}
.gt .at{position:absolute}
.stonelit{filter:brightness(var(--lum,1))}
.clock{left:calc(var(--pad) + var(--sl));top:calc(var(--pad) + var(--st));width:176px;height:112px;color:var(--ink);background:var(--card) center/100% 100% no-repeat;padding:58px 14px 0;text-align:center;line-height:1.2}
.clock canvas{position:absolute;left:10px;top:7px;width:156px;height:54px}
.clock b{font-weight:400;font-size:17px;display:block;white-space:nowrap}.clock span{font-size:13px;color:var(--ink2);display:block;white-space:nowrap}
.compass{left:50%;top:calc(var(--pad) + var(--st) - 4px);transform:translateX(-50%);width:min(430px,38vw);height:50px;background:var(--soot) center/100% 100% no-repeat}
.compass canvas{width:100%;height:100%;display:block}
.gt .todo{width:max-content;right:calc(var(--pad) + var(--sr));top:calc(var(--pad) + var(--st));max-width:min(300px,30vw);background:var(--sootB) center/100% 100% no-repeat;padding:11px 20px 13px 18px;font-size:15px;line-height:1.3}
.todo li{display:flex;gap:9px;align-items:flex-start}.todo li+li{margin-top:7px}.todo .sign{margin-top:1px}.todo li.done{color:var(--bone2)}.todo li.done span.tt{text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px}.todo .n{color:var(--bone2);white-space:nowrap}
.vit{left:calc(var(--pad) + var(--sl));bottom:calc(var(--pad) + var(--sb));display:flex;gap:5px;align-items:flex-end}
.v{position:relative;width:52px;height:56px;background:center/100% 100% no-repeat;pointer-events:auto}
.v i{position:absolute;left:11px;top:12px;width:30px;height:30px;background:center/contain no-repeat}
.v i.g{opacity:.42}.v i.f{clip-path:inset(calc(94% - var(--f)*88%) 0 0 0);transition:clip-path .5s}
.v .tag{position:absolute;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);white-space:nowrap;font-size:13.5px;line-height:1.2;color:var(--bone);background:var(--sootS) center/100% 100% no-repeat;padding:3px 11px 5px;opacity:0;transition:opacity .4s;pointer-events:none}
.v.low .tag,.v:hover .tag,.vit.intro .tag{opacity:1}
.v.low{animation:throb 1.5s ease-in-out infinite}.v.crit{animation-duration:.75s}
.v.low::after{content:"";position:absolute;inset:1px 0 0 1px;border:3px solid var(--red);border-radius:47% 46% 48% 45%}
@keyframes throb{50%{transform:translateY(-3px) scale(1.07)}}
.v.warm{width:132px;height:40px;margin:0 0 7px 2px}.v.warm .sign{position:absolute;top:10px}.v.warm .sign:first-of-type{left:9px}.v.warm .sign:nth-of-type(2){left:auto;right:9px}
.v.warm .groove{position:absolute;left:33px;right:33px;top:16px;height:8px;overflow:visible}
.v.warm .groove::after{content:"";position:absolute;left:50%;top:-4px;height:16px;width:2px;margin-left:-1px;background:rgba(66,48,32,.55)}
.v.warm .groove>b{width:13px;height:15px;top:-4px;left:calc(var(--f)*100% - 7px);background:radial-gradient(circle at 36% 30%,#fff9ea,#e3d3ae 45%,#9a8258 95%);border-radius:50%;z-index:1;transition:left .5s;box-shadow:1px 2px 2px rgba(40,26,14,.5)}
.v.warm.low::after{border-radius:22px}
.v.breath{opacity:0;transition:opacity .35s}.v.breath.on{opacity:1}
.gear{right:calc(var(--pad) + var(--sr));bottom:calc(var(--pad) + var(--sb));display:flex;gap:4px;align-items:flex-end}
.slot{position:relative;isolation:isolate;width:52px;height:52px;opacity:.86}.slot::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--cell1) center/100% 100% no-repeat;pointer-events:none}.slot:nth-child(2n)::before{background-image:var(--cell2)}
.slot.on{width:66px;height:66px;opacity:1}.slot img{position:absolute;inset:13%;width:74%;height:74%;object-fit:contain}
.slot kbd,.k{font:inherit}.slot kbd{position:absolute;left:4px;top:2px;font-size:13px;color:var(--ink2);line-height:1}
.slot .q{position:absolute;right:4px;bottom:3px;font-size:15px;line-height:1;color:var(--ink);background:rgba(217,205,176,.86);border-radius:6px;padding:1px 4px 2px}
.slot .groove{position:absolute;left:9px;right:9px;bottom:5px;height:5px}
.heavy{right:calc(var(--pad) + var(--sr));bottom:calc(var(--pad) + var(--sb) + 74px);font-size:14px;background:var(--sootS) center/100% 100% no-repeat;padding:4px 14px 6px}
.prompt{left:50%;bottom:clamp(76px,18vh,170px);transform:translateX(-50%);display:flex;align-items:center;gap:4px;max-width:calc(100vw - 24px)}
.prompt .ring{position:relative;width:58px;height:58px;flex:none;background:var(--peb3) center/50px 53px no-repeat;color:var(--ink);display:grid;place-content:center;font-size:21px;line-height:1;padding-bottom:3px}
.prompt svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
.prompt circle{fill:none;stroke:var(--red);stroke-width:5.5;stroke-linecap:round;stroke-dasharray:calc(var(--p)*163.4) 200;opacity:var(--po)}
.prompt circle.bg{stroke:rgba(24,16,10,.55);stroke-width:7;stroke-dasharray:none}
.prompt .tx{background:var(--soot) center/100% 100% no-repeat;padding:8px 24px 11px 18px;font-size:18px;line-height:1.22}.prompt small{display:block;font-size:14px;color:var(--bone2)}
.toasts{color:var(--bone);pointer-events:none;z-index:45;left:calc(var(--pad) + var(--sl));bottom:calc(var(--pad) + var(--sb) + 92px);display:flex;flex-direction:column;align-items:flex-start;gap:4px;width:min(380px,56vw)}
.toasts.mid{left:50%;transform:translateX(-50%);bottom:6px;align-items:center}
.toast{display:flex;align-items:center;gap:9px;background:var(--soot) center/100% 100% no-repeat;padding:7px 22px 9px 14px;font-size:15.5px;line-height:1.28;max-width:100%;transition:opacity .5s;animation:wipe .28s ease-out}
.toast.out{opacity:0}.toast img{width:28px;height:28px}
@keyframes wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.banner{left:50%;top:21%;transform:translateX(-50%);text-align:center;background:var(--soot) center/100% 100% no-repeat;padding:16px 76px 22px;max-width:min(680px,94vw);transition:opacity .9s;animation:wipe .7s cubic-bezier(.3,.1,.2,1)}
.banner b{display:block;font-weight:400;font-size:clamp(28px,4.4vmin + 8px,46px);line-height:1.1}.banner p{color:var(--bone2);text-wrap:balance}
.cross{left:50%;top:50%;width:64px;height:64px;margin:-32px}
.cross path{fill:none;stroke-linecap:round}
.seq{left:50%;top:78px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px}
.seq p{background:var(--sootS) center/100% 100% no-repeat;padding:4px 20px 7px}.seq .row{display:flex;gap:4px}
.seq .m{position:relative;width:62px;height:66px;background:var(--peb2) center/100% 100% no-repeat;display:grid;place-content:center;opacity:.8}.seq .m:nth-child(2n){background-image:var(--peb5)}.seq .m.now{opacity:1;transform:translateY(-5px) scale(1.12)}.seq .m.done{opacity:1}.seq .m .sign.g{position:absolute;left:11px;top:12px}
/* ---------------------------------------------------------------- panels */
.layer{position:absolute;inset:0;pointer-events:auto;display:grid;place-items:center;padding:calc(var(--pad)*.7 + var(--st)) calc(var(--pad)*.7 + var(--sr)) calc(var(--pad)*.7 + var(--sb)) calc(var(--pad)*.7 + var(--sl));background:radial-gradient(ellipse at center,rgba(20,13,8,.5),rgba(20,13,8,.24));z-index:20;overflow:hidden}
.panel{position:relative;isolation:isolate;width:min(1060px,100%);height:min(680px,100%);display:flex;flex-direction:column;padding:clamp(16px,3.2vmin,34px) clamp(20px,4.4vmin,46px) clamp(20px,3.8vmin,38px);min-height:0}
.panel>.ground{filter:drop-shadow(8px 10px 12px rgba(16,9,4,.45))}
.panel.fit{height:auto;max-height:100%}
.phead{display:flex;align-items:center;gap:4px 18px;margin-bottom:10px;flex:none}
.phead h2{white-space:nowrap}
.tabs{display:flex;gap:0;margin-left:auto;flex-wrap:nowrap}
.tabs button{display:flex;align-items:center;gap:6px;min-height:42px;padding:4px 12px 6px;color:var(--ink2);background:center/100% 100% no-repeat;white-space:nowrap}
.tabs button:hover{color:var(--red)}.tabs button[aria-current=page],.tabs button[aria-selected=true]{color:var(--bone);background-image:var(--ochre2)}
.x{width:46px;height:46px;display:grid!important;place-content:center;flex:none;margin-right:-10px!important}.x:hover{filter:brightness(1.35)}
.pbody{flex:1;min-height:0;display:flex;gap:clamp(12px,2vw,26px)}
.scroll{overflow-y:auto;overflow-x:hidden;min-height:0;scrollbar-width:thin;scrollbar-color:#8a7353 transparent;overscroll-behavior:contain;padding:4px 6px 8px 4px}
.scroll::-webkit-scrollbar{width:10px}.scroll::-webkit-scrollbar-thumb{background:#8a7353;border-radius:6px;border:2px solid transparent;background-clip:content-box}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px;align-content:start}
.cell{position:relative;isolation:isolate;aspect-ratio:1;transition:filter .12s}.cell::after{content:"";position:absolute;inset:0;z-index:-1;background:var(--cell1) center/100% 100% no-repeat;pointer-events:none}.cell:nth-child(4n+2)::after{background-image:var(--cell2)}.cell:nth-child(4n+3)::after{background-image:var(--cell3)}.cell:nth-child(4n)::after{background-image:var(--cell4)}
.cell:hover{filter:brightness(1.07)}.cell img{position:absolute;inset:14%;width:72%;height:72%;object-fit:contain;pointer-events:none}
.cell .q{position:absolute;right:7px;bottom:6px;font-size:15px;line-height:1;background:rgba(217,205,176,.9);border-radius:6px;padding:1px 4px 2px}
.cell .groove{position:absolute;left:12px;right:12px;bottom:8px;height:5px}.cell .worn{position:absolute;left:6px;top:6px}
.cell[aria-pressed=true]::before{content:"";position:absolute;inset:-3px;border:3.5px solid var(--red);border-radius:13px 11px 14px 10px}
.rule{height:5px;background:var(--line) center/100% 100% no-repeat;border:0;margin:12px 0;flex:none}
.side{flex:0 0 clamp(230px,33%,330px);display:flex;flex-direction:column;min-height:0}
.detail{display:flex;flex-direction:column;gap:9px;align-items:flex-start}
.detail .big{display:block;width:112px;height:112px;margin:-4px 0 -6px -6px}.big img{display:block;width:100%;height:100%}.detail p{line-height:1.42}.detail .soft,.soft{color:var(--ink2)}
.acts{display:flex;flex-wrap:wrap;gap:8px}
.fx{display:flex;flex-wrap:wrap;gap:5px 16px}.fx li{display:flex;align-items:center;gap:6px}
.weight{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;margin-top:10px;flex:none}
.list{display:flex;flex-direction:column;gap:2px}
.row{display:flex!important;align-items:center;gap:11px;text-align:left;width:100%;min-height:50px;padding:4px 12px 5px 8px!important;background:center/100% 100% no-repeat}
.row:hover{color:var(--red)}.row[aria-pressed=true],.row[aria-current=true]{background-image:var(--sel)}.row img{width:40px;height:40px;object-fit:contain;flex:none}.row .r{margin-left:auto;display:flex;align-items:center}.row.no{color:var(--ink2)}.row.no img{opacity:.62}
.need{display:grid;grid-template-columns:34px 1fr auto;gap:2px 10px;align-items:center;width:100%;max-width:370px}.need img{width:34px;height:34px;object-fit:contain}.need .bad{color:var(--red)}.need .bad::before{content:"";display:inline-block;width:9px;height:9px;border:2.5px solid var(--red);border-radius:50%;margin-right:7px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(14px,2.4vw,30px);flex:1;min-height:0}.cols>section{display:flex;flex-direction:column;min-height:0}.cols>section>.scroll{flex:1}
.bar{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;flex:none}
.day{display:grid;grid-template-columns:34px 1fr;gap:0 14px}
.day li{display:contents}.day .dot{position:relative;display:grid;justify-items:center}.day .dot::after{content:"";position:absolute;top:30px;bottom:-6px;width:3px;background:rgba(84,67,47,.4);border-radius:2px}.day li:last-child .dot::after{display:none}
.day .c{padding-bottom:15px}.day .now h3{color:var(--red)}.day h3 small{font-size:14px;color:var(--ink2);margin-left:8px;white-space:nowrap}.day .tk{display:flex;gap:8px;align-items:flex-start;margin-top:5px}
.ev{display:flex;gap:12px;align-items:flex-start}.ev .mk{flex:none;margin-top:3px}
.article{max-width:62ch;line-height:1.5;font-size:16.5px}.article>*+*{margin-top:11px}
.mapwrap{position:relative;flex:1;min-width:0;min-height:0;display:grid;place-items:center}
.mapbox{position:relative}.mapbox canvas{display:block;width:100%;height:100%}.mapbox .me{position:absolute;width:30px;height:30px;margin:-15px;left:0;top:0;background:center/contain no-repeat}
.form{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 18px;align-items:center;max-width:520px}
.gt input[type=range]{appearance:none;-webkit-appearance:none;width:100%;height:36px;background:none;margin:0;cursor:pointer}
.gt input[type=range]::-webkit-slider-runnable-track{height:9px;border-radius:5px;background:rgba(66,48,32,.36);box-shadow:inset 1.5px 1.5px 2px rgba(40,28,18,.5),0 1px 0 rgba(255,248,228,.55)}
.gt input[type=range]::-moz-range-track{height:9px;border-radius:5px;background:rgba(66,48,32,.36)}
.gt input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:27px;height:29px;margin-top:-10px;background:var(--peb4) center/100% 100% no-repeat;border:0}
.gt input[type=range]::-moz-range-thumb{width:27px;height:29px;background:var(--peb4) center/100% 100% no-repeat;border:0;border-radius:0}
.check{display:flex!important;align-items:center;gap:12px;min-height:40px;text-align:left}.check .bx{position:relative;width:32px;height:32px;flex:none;background:var(--cell3) center/100% 100% no-repeat}.check .bx .sign{position:absolute;left:4px;top:2px;opacity:0}.check[aria-checked=true] .bx .sign{opacity:1}
.keys{display:grid;grid-template-columns:auto 1fr;gap:7px 14px;align-items:center}.keys dt{display:flex;gap:3px;flex-wrap:wrap}
.k{display:inline-grid;place-content:center;min-width:34px;min-height:32px;padding:1px 9px 4px;background:var(--cell2) center/100% 100% no-repeat;font-size:15px;line-height:1;white-space:nowrap}.k.w{background-image:var(--chip)}
.signs{display:grid;gap:10px}.signs li{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start}.signs b{font-weight:400;font-size:17px}.signs p{color:var(--ink2);font-size:15px;line-height:1.35}
.credits li+li{margin-top:12px}.credits .notices{font:13px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink2);margin:10px 0 0}.credits small{color:var(--ink2);font-size:14.5px;display:block;line-height:1.38}
/* dialog */
.talk{align-self:end;position:relative;isolation:isolate;width:min(720px,100%);max-height:100%;padding:20px 28px 24px;margin-bottom:clamp(0px,5vh,50px);display:flex;flex-direction:column;gap:11px;min-height:0}
.talk>.ground{filter:drop-shadow(6px 8px 10px rgba(16,9,4,.45))}.talk h2{color:var(--red);font-size:23px}.talk .scroll>*+*{margin-top:9px}.talk p{white-space:pre-line;line-height:1.46}
.talk .ch{display:flex;flex-direction:column;gap:1px;margin:0 -6px;flex:none}.talk .ch.grid2{display:grid;grid-template-columns:1fr 1fr}.talk .ch button{display:flex;gap:11px;align-items:center;text-align:left;min-height:44px;padding:5px 14px 7px 10px;background:center/100% 100% no-repeat}.talk .ch button:hover,.talk .ch button:focus-visible{background-image:var(--sel);color:var(--red)}.talk .ch .n{width:24px;color:var(--ink2);text-align:center}
.motifs{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.motifs button{display:grid!important;justify-items:center;gap:0;padding-bottom:4px!important}.motifs canvas{width:100%;max-width:150px;aspect-ratio:1}.motifs button:hover{color:var(--red);filter:brightness(1.06)}
/* end */
.end{position:relative;isolation:isolate;width:min(860px,100%);max-height:100%;padding:clamp(18px,3.4vmin,38px);display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(14px,3vw,38px);align-items:center}
.end canvas.scene{width:100%;height:auto;aspect-ratio:1;display:block}.end h2{color:var(--red);font-size:clamp(26px,3vmin + 10px,38px)}.end .tx{display:flex;flex-direction:column;gap:12px;min-height:0}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:3px 26px}.stats div{display:flex;justify-content:space-between;gap:10px}.stats dt{color:var(--ink2)}
/* mini games */
.mini{position:absolute;inset:0;z-index:30;pointer-events:auto;color:var(--bone);background:radial-gradient(ellipse at 50% 52%,rgba(18,12,8,.5),rgba(12,8,5,.9) 75%);touch-action:none;overflow:hidden}
.mini canvas.stage{position:absolute;inset:0;width:100%;height:100%}
.mini .top{position:absolute;left:50%;top:calc(var(--pad) + var(--st));transform:translateX(-50%);width:min(700px,calc(100vw - 28px));text-align:center;pointer-events:none}
.mini .top h2{font-size:clamp(21px,2vmin + 12px,30px)}.mini .top p{color:var(--bone2);text-wrap:balance;line-height:1.35}
.mini .leave{position:absolute;right:calc(var(--pad) + var(--sr));bottom:calc(var(--pad) + var(--sb));color:var(--bone2);min-height:44px;padding:6px 14px!important;display:flex;gap:9px;align-items:center}.mini .leave:hover{color:var(--bone)}
.mini .hint{position:absolute;left:50%;bottom:calc(var(--pad) + var(--sb));transform:translateX(-50%);background:var(--ochre) center/100% 100% no-repeat;padding:11px 30px 14px;text-align:center;line-height:1.2;white-space:nowrap;pointer-events:none}.mini .hint small{display:block;font-size:14px;color:#f0dcc0}
.mini .verdict{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);font-size:clamp(32px,5vmin + 8px,54px);background:var(--ochre) center/100% 100% no-repeat;padding:12px 60px 20px;animation:wipe .35s ease-out;white-space:nowrap}
.tale{position:absolute;left:50%;bottom:calc(var(--pad) + var(--sb));transform:translateX(-50%);width:min(760px,calc(100vw - 24px));display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}
.tale p{font-size:clamp(16px,1.2vmin + 10px,20px);line-height:1.46;text-wrap:pretty;max-width:66ch}
.tale .ch{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.tale .btn{color:var(--ink)}.tale .btn.main{color:var(--bone)}
/* touch */
.touch{position:absolute;inset:0;pointer-events:none;z-index:4}.touch>*{pointer-events:auto;touch-action:none}
.touch .look{position:absolute;right:0;top:0;bottom:0;width:60%}.touch .move{position:absolute;left:0;top:34%;bottom:0;width:40%}
.stick{position:absolute;width:118px;height:118px;margin:-59px;border-radius:50%;border:5px solid rgba(242,233,214,.42);background:rgba(28,20,14,.3);pointer-events:none!important}.stick::after{content:"";position:absolute;left:50%;top:50%;width:52px;height:54px;margin:-27px -26px;transform:translate(var(--sx,0),var(--sy,0));background:var(--peb4) center/100% 100% no-repeat}
.tb{position:absolute!important;width:58px;height:60px;display:grid!important;place-content:center;opacity:.9}.tb::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--peb5) center/100% 100% no-repeat;pointer-events:none}.tb.on{filter:brightness(.78) sepia(.5) saturate(2.4)}.tb.big{width:82px;height:84px}.tb.big::before{background-image:var(--pebL)}
/* ---------------------------------------------------------------- narrow and low screens */
.gt.touchy .vit{bottom:auto;top:calc(var(--pad) + var(--st) + 88px);gap:2px}.gt.touchy .v{width:40px;height:43px}.gt.touchy .v i{left:8px;top:8px;width:24px;height:24px}.gt.touchy .v{pointer-events:none}
.gt.touchy .v.warm{width:104px;height:32px;margin-bottom:5px}.gt.touchy .v.warm .sign{top:7px;transform:scale(.82)}.gt.touchy .v.warm .groove{left:28px;right:28px;top:12px}
.gt.touchy .v .tag{bottom:auto;top:calc(100% - 1px);font-size:13px}.gt.touchy .vit.intro .v:not(.low) .tag{opacity:0}
.gt.touchy .clock{width:138px;height:90px;padding:46px 8px 0}.gt.touchy .clock canvas{left:9px;top:5px;width:120px;height:42px}.gt.touchy .clock b{font-size:14.5px}.gt.touchy .clock span{font-size:12px}
.gt.touchy .gear{right:auto;left:calc(var(--pad) + var(--sl));bottom:auto;top:calc(var(--pad) + var(--st) + 150px);flex-direction:row;align-items:flex-start}.gt.talking .banner{display:none}@media (orientation:portrait){.gt.touchy .banner{top:47%}}.gt.touchy .slot{width:44px;height:44px;pointer-events:auto}.gt.touchy .slot.on{width:48px;height:48px}.gt.touchy .slot kbd{display:none}
.gt.touchy .heavy{display:none}
.gt.touchy .prompt{bottom:calc(var(--sb) + 26vh)}.gt.touchy .prompt .ring{display:none}.gt.touchy .prompt .tx{padding:7px 22px 10px;text-align:center}
.gt.touchy .toasts:not(.mid){bottom:auto;top:calc(var(--pad) + var(--st) + 202px);width:min(300px,60vw)}
.gt.touchy .todo{top:calc(var(--pad) + var(--st) + 52px);max-width:46vw;font-size:13.5px;padding:8px 14px 10px 12px}.gt.touchy .todo li:nth-child(n+3){display:none}
.gt.touchy .compass{width:min(360px,34vw)}
.gt.touchy .keyonly{display:none}
@media (max-width:760px) and (orientation:portrait){
 .compass{top:calc(var(--pad) + var(--st) + 196px)}.gt.touchy .compass{width:calc(100vw - 2*var(--pad));top:calc(var(--pad) + var(--st) + 202px);height:44px}.gt.touchy .toasts:not(.mid){top:calc(var(--pad) + var(--st) + 254px);width:78vw}.gt.touchy .todo{max-width:calc(100vw - 138px - 3*var(--pad));top:calc(var(--pad) + var(--st) + 42px);font-size:13px}
 .gt.touchy .todo li:nth-child(n+2){display:none}
 .banner{padding:14px 40px 20px;width:94vw;top:32%}
 .seasons{grid-template-columns:1fr;grid-auto-rows:max-content;gap:8px;overflow-y:auto;min-height:0;padding:2px}.scr{justify-content:flex-start}.scr .head{padding:8px 34px 12px}.scr .head h2{font-size:23px}
 .scr .head p{display:none}.season{display:grid!important;grid-template-columns:104px 1fr;column-gap:14px;grid-template-rows:auto auto 1fr;padding:12px 18px 16px!important}.season canvas.scene{grid-row:1/4;margin:0;align-self:center;aspect-ratio:1}.season .tx{font-size:14.5px;line-height:1.3}
 .layer{padding:6px}.panel{padding:16px 20px 24px;height:100%}.panel.fit{height:auto}.phead{flex-wrap:wrap}.phead h2{order:1;flex:1}.phead .x{order:2}.tabs{order:3;margin:0;width:100%;justify-content:space-between}.tabs button{padding:4px 9px 6px;font-size:15px}
 .pbody{flex-direction:column}.side{flex:0 0 auto!important;max-height:46%;width:100%}.pbody>.main{flex:1;min-height:0}.detail .big{width:76px;height:76px}.detail{gap:7px}
 .cols{grid-template-columns:1fr;grid-template-rows:1fr 1fr}.grid{grid-template-columns:repeat(auto-fill,minmax(66px,1fr))}
 .end{grid-template-columns:1fr;overflow-y:auto}.end canvas.scene{max-height:32vh;width:auto;margin:auto}.motifs{grid-template-columns:repeat(3,1fr)}
 .form{grid-template-columns:1fr;gap:2px}.form>*:nth-child(2n){margin-bottom:8px}.talk{padding:16px 18px 20px}
 .mini .hint{bottom:calc(var(--pad) + var(--sb) + 54px)}.seq{top:auto;bottom:34vh}.seq .m{width:50px;height:54px}.seq .m .sign.g{left:9px;top:10px}
}
@media (max-height:480px){
 .gt{font-size:15px}.gt h2{font-size:21px}
 .seasons{gap:8px}.season{padding:9px 17px 18px!important}.season canvas.scene{aspect-ratio:5/2;margin-bottom:4px}.season .lvl{font-size:18px}.season .nm{margin:0 0 2px;font-size:14px}.season .tx{font-size:13.5px;line-height:1.28}.scr{gap:6px}.scr .head{padding:4px 40px 8px}.scr .head p{display:none}
 .layer{padding:5px}.panel{padding:10px 24px 17px;height:100%}.phead{margin-bottom:3px}.tabs button{min-height:36px;padding:2px 9px 4px}.x{height:38px}.btn{min-height:38px}.detail .big{width:64px;height:64px}.detail{gap:6px}.grid{grid-template-columns:repeat(auto-fill,minmax(62px,1fr))}.rule{margin:6px 0}.weight{margin-top:4px}
 .talk{margin-bottom:0;padding:12px 20px 14px;gap:6px}.talk .ch button{min-height:38px}.banner{top:16%;padding:8px 60px 14px}.end{padding:14px 20px;gap:18px;grid-template-columns:2fr 5fr}.end .tx{gap:7px}.motifs{gap:4px}.motifs canvas{max-width:92px}
 .mini .top{top:6px}.mini .top h2{font-size:18px}.mini .top p{font-size:14px}.mini .hint{padding:7px 24px 10px}
 .gt.touchy .prompt{bottom:12px}.gt.touchy .todo{max-width:32vw}.seq{top:52px}.seq .m{width:44px;height:47px}.seq .m .sign.g{left:6px;top:7px}
 .tale p{font-size:15px;line-height:1.36}
}
${COMMUNITY_CSS}
${HANDS_CSS}
${JOURNEY_CSS}
${YEAR_CSS}
${GUIDE_CSS}
${ACCESS_CSS}
@media (max-width:1000px){.tabs button span.lb{display:none}.tabs button[aria-current=page] span.lb{display:inline}.sub-tabs button span.lb{display:inline!important}}
@media (min-width:2200px){.hud{left:calc(50vw - 1100px);right:calc(50vw - 1100px)}}
@media (prefers-reduced-motion:reduce){.gt *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`);
