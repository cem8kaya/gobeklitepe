// Styles of the community screens: conversation, exchange, people grid, relation notches.
export const COMMUNITY_CSS = `
.nts{display:inline-flex;gap:6px;align-items:flex-end;height:32px;padding:2px 3px}
.nts>i{position:relative;display:block;width:9px;height:28px;border-radius:5px 4px 5px 4px;background:rgba(66,48,32,.36);box-shadow:inset 1.6px 1.6px 2px rgba(40,28,18,.55),0 1px 0 rgba(255,248,228,.6);overflow:hidden;transform:rotate(3deg)}.nts>i:nth-child(2n){transform:rotate(-2deg);height:26px}.nts>i:nth-child(3n){transform:rotate(5deg)}
.nts>i>b{position:absolute;left:0;right:0;bottom:0;height:calc(var(--f)*100%);background:var(--ochre) center/200px 60px,var(--red);transition:height .9s cubic-bezier(.3,.1,.2,1)}
.nts.sm{height:17px;gap:4px;padding:0}.nts.sm>i{width:6px;height:15px;border-radius:3px}.nts.sm>i:nth-child(2n){height:14px}.nts.lv{height:22px;gap:5px}.nts.lv>i{width:8px;height:20px}
.face{display:block;object-fit:contain}
.vlay{z-index:25;background:linear-gradient(transparent 20%,rgba(16,10,6,.5))}
.vil{width:min(880px,100%);padding:30px 36px 30px}.vin{display:grid;grid-template-columns:190px minmax(0,1fr);gap:0 26px;min-height:0;transition:opacity .2s}.vil.wait .vin{opacity:.6;pointer-events:none}
.vil.wide{width:min(1010px,100%);height:min(640px,100%);align-self:center;margin:0;padding:26px 40px 30px}.vil.wide .vin{display:flex;flex-direction:column;height:100%}
.who{display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center}.who .pt{filter:drop-shadow(3px 4px 4px rgba(30,18,8,.35))}.who .idn{display:flex;flex-direction:column;align-items:center;gap:1px}.who .nts{margin-top:5px}
.vil:not(.wide)[data-view=main]{min-height:300px}
.say{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}.say .words{flex:0 1 auto}.vil .line{font-size:18px;line-height:1.45}.vil .line.new{animation:wipe .45s ease-out}.vil .words{padding-right:10px}
.opts{display:flex;flex-direction:column;gap:1px;margin:0 -6px;flex:none}.vil:not(.wide) .say>.opts{margin-top:auto}
.opt{display:flex!important;align-items:center;gap:11px;text-align:left;min-height:44px;width:100%;padding:4px 14px 6px 10px!important;background:center/100% 100% no-repeat}.opt:hover:not([disabled]),.opt:focus-visible{background-image:var(--sel);color:var(--red)}
.opt .n{width:22px;flex:none;color:var(--ink2);text-align:center}.opt .lb{min-width:0}.opt small{display:block;font-size:14.5px;line-height:1.3;color:var(--ink2)}.opt .r{margin-left:auto;display:flex;align-items:center;gap:8px;text-align:right;flex:none}.opt .r img{width:30px;height:30px;object-fit:contain}.opt .ready{color:var(--red)}.opt[disabled]{color:var(--ink2)}.opt[disabled]>.sign{opacity:.55}
.words .opts.jobs{margin:6px 0 0}.vil .words>.opts.jobs .opt{min-height:46px}
.vil .acts{align-items:center;margin-top:auto;padding-top:4px;flex:none}.vil .acts .btn.main{margin-left:auto}.vil .bk{min-height:44px;gap:6px}.vil .acts .sl{margin-left:auto}
.wq{display:flex;gap:16px;align-items:center;margin:4px 0}.wq .big{width:84px;height:84px;display:grid;place-content:center;flex:none;margin:0}.wq .nts{margin:3px 0}.short{color:var(--red)}.upd{color:var(--red);font-size:19px}
.gain{margin-top:10px}.gi{display:flex;flex-wrap:wrap;gap:4px 18px}.gi span{display:flex;align-items:center;gap:8px}.gi img{width:40px;height:40px;object-fit:contain}
.th{display:flex;align-items:center;gap:14px;flex:none}.th h2{color:var(--ink)}.vil .th .thw{font-size:18px;padding-top:4px}
.trade{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 190px minmax(0,1fr);grid-template-rows:minmax(0,1fr) 148px auto;gap:8px 16px;grid-template-areas:"you mood they" "give mood get" "load load load"}
.trade section{display:flex;flex-direction:column;min-height:0;min-width:0}.trade section h3{color:var(--ink2);font-size:17px;margin-bottom:2px}.trade .goods{flex:1}.yours{grid-area:you}.theirs{grid-area:they}.trade .grid{grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:5px}
.like{position:absolute;left:8px;top:8px;width:12px;height:12px;border-radius:52% 48% 50% 46%;background:var(--red);box-shadow:0 0 0 1.5px rgba(240,230,206,.75)}
.mat{position:relative;isolation:isolate;min-width:0;padding:15px 22px 14px;display:flex;flex-direction:column}.mat.give{grid-area:give}.mat.get{grid-area:get}.mat .mt{font-size:15px;line-height:1.2;color:#4a3420}.mat .mc{flex:1;display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start;overflow-y:auto;min-height:0;padding:3px;scrollbar-width:thin;scrollbar-color:#7b5c36 transparent}.mat .cell{width:60px;height:60px;flex:none}
.mood{grid-area:mood;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center}.mood .face{filter:drop-shadow(2px 3px 3px rgba(30,18,8,.35))}.mood b{display:block;font-weight:400;font-size:20px;line-height:1.15;color:var(--ink)}.mood.fair b,.mood.generous b{color:var(--red)}.mood p{font-size:15px;line-height:1.35;margin-top:3px}.mood .btn{margin-top:6px;min-width:140px}
.trade .weight{grid-area:load;margin:0}.trade .weight .over>b{animation:throb 1s infinite}.trade .weight{max-width:420px}.mh{position:absolute;left:24px;right:24px;top:38px;font-size:14.5px;line-height:1.3;color:#5b4128}
/* people grid */
.people{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px 8px}
.pers{position:relative;display:grid!important;justify-items:center;align-content:start;gap:1px;padding:7px 4px 8px!important;background:center/100% 100% no-repeat;min-height:44px}.pers:hover{color:var(--red)}.pers[aria-pressed=true]{background-image:var(--sel)}.pers .pf{position:relative}.pers .pn{font-size:16.5px;line-height:1.2}.pers .ps{font-size:13.5px;line-height:1.2;color:var(--ink2);margin-top:3px}
.bdg{position:absolute;right:-15px;bottom:-3px;width:36px;height:36px;display:grid;place-content:center;background:var(--peb2) center/100% 100% no-repeat}.bdg img{width:24px;height:24px;object-fit:contain}.bdg.wk{right:auto;left:-15px;background-image:var(--peb5)}.bdg.tc{top:-7px;bottom:auto;background-image:var(--peb6)}
.pdet{gap:11px}.phd{display:flex;gap:14px;align-items:center}.phd .nts{margin:4px 0 2px}.pq{display:flex;gap:10px;align-items:center}.pq small{display:block;font-size:14.5px}.pq img{width:30px;height:30px;object-fit:contain}.pls{display:grid;gap:3px}.pls>div{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center}.gt .slt{padding:6px 4px 0;flex:none}
/* requests waiting, under the day's tasks */
.todo li>span{min-width:0}.todo li.ask{color:var(--bone2);font-size:.94em}.todo li.ask .n{color:inherit}.todo li.ask.ready{color:#ecb080}.toast .face{width:34px!important;height:auto!important;margin:-3px 0}
.lookhint,.movehint{position:absolute;display:flex;flex-direction:column;align-items:center;gap:0;pointer-events:none;color:var(--bone);font-size:14.5px;line-height:1.2;text-align:center;transition:opacity .7s;background:var(--sootB) center/100% 100% no-repeat;padding:9px 20px 12px}
.lookhint{left:50%;top:44%;transform:translate(-50%,-50%)}.movehint{left:50%;bottom:22%;transform:translateX(-50%)}.lookhint.off,.movehint.off{opacity:0}
.herd{display:flex;gap:8px;align-items:flex-start}
.gt.touchy .tabs button,.gt.touchy .btn,.gt.touchy .btn.sm,.gt.touchy .seg button,.gt.touchy .x,.gt.touchy .talk .ch button{min-height:44px}.gt.touchy .tabs button{min-width:44px;justify-content:center}.gt.touchy .opt .n{display:none}
@media (max-width:760px) and (orientation:portrait){
 .gt.touchy .todo li:nth-child(n+2):not(.ask){display:none}.gt.touchy .todo li.ask~li.ask{display:none}.gt.touchy .todo li.ask:nth-child(n){display:flex}.gt.touchy .todo{padding:5px 14px 7px 12px}.gt.touchy .todo li+li{margin-top:2px}.mood .op{display:none}
 .gt.touchy .tabs:not(.sub-tabs) button{padding:4px 7px 6px}
 .vil{padding:24px 24px 24px}.vin{grid-template-columns:minmax(0,1fr);gap:10px}.who{flex-direction:row;text-align:left;gap:14px}.who .face{width:92px!important;height:auto!important}.who .idn{align-items:flex-start}.vil[data-view=main]{min-height:0!important}
 .vil.wide{height:100%;padding:18px 24px 26px}.trade{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 98px auto 98px minmax(0,1fr) auto;grid-template-areas:"they they" "get get" "mood mood" "give give" "you you" "load load";gap:5px 10px}.mh{top:28px;left:20px;right:20px;font-size:14px;line-height:1.25}
 .theirs .grid{display:flex;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.theirs .grid .cell{width:58px;height:58px;aspect-ratio:auto;flex:none}.theirs .goods{overflow:visible;padding:2px 0}.mat{padding:9px 18px 8px}.mat .cell{width:54px;height:54px}.mat .mc{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
 .mood{flex-direction:row;text-align:left;justify-content:flex-start;gap:12px}.mood .face{width:62px!important;height:auto!important}.mood .mw{flex:1;min-width:0}.mood p{font-size:14.5px;line-height:1.28;margin:1px 0 0;min-height:2.56em}.mood .btn{margin:0;min-width:104px}
 .people{grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 6px}.pbody>.pmain{flex:1 1 54%!important}.pbody>.pdet{max-height:44%;flex:0 1 44%!important}
}
@media (max-height:480px){
 .vil{padding:18px 30px 18px;width:min(800px,100%)}.vin{grid-template-columns:140px minmax(0,1fr);gap:0 18px;height:100%}.vil:not(.wide){height:auto;max-height:100%}.vil[data-view=main]{min-height:0!important}.who{gap:3px}.who .face{width:112px!important;height:auto!important}.who .nts{margin-top:1px;height:26px;transform:scale(.86)}.vil .line{font-size:16px;line-height:1.36}
 .vil[data-view=main] .say>.opts{display:grid;grid-template-columns:1fr 1fr}.wq .big{width:58px;height:58px}.wq .big img,.wq .big .sign{width:58px!important;height:58px!important}
 .vil.wide{height:100%;width:100%;padding:14px 30px 18px}.vil.wide .vin{height:100%}.th h2{font-size:19px}.trade{grid-template-columns:minmax(0,1fr) 176px minmax(0,1fr);grid-template-rows:minmax(0,1fr) 98px 24px;gap:4px 12px;grid-template-areas:"you mood they" "give mood get" "load mood load2"}.trade section h3{font-size:15px;margin:0}.mat{padding:9px 18px 8px}.mat .cell{width:52px;height:52px}.mat .mc{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
 .mood{gap:2px}.mood .face{width:74px!important;height:auto!important}.mood b{font-size:17px}.mood p{font-size:14px;line-height:1.25;margin:0}.mood .btn{margin-top:4px}.mh{top:26px;left:18px;right:18px;font-size:13.5px;line-height:1.2}.trade .weight{font-size:14px}
 .people{grid-template-columns:repeat(6,minmax(0,1fr));gap:0 4px}.pers{padding:3px 2px 4px!important}.pers .pn{font-size:15px}.pers .ps{font-size:12.5px;margin-top:1px}.pers .ps:not(.away){display:none}.bdg{width:32px;height:32px;right:-9px}.bdg.wk{left:-9px}.pbody>.pdet{flex:0 0 264px!important;gap:7px}.phd{gap:10px}
 .lookhint{left:40%;top:64%}.movehint{bottom:3%}.mood .op{display:none}.gt.touchy .todo li:nth-child(n+2):not(.ask){display:none}.gt.touchy .todo li.ask:nth-child(n){display:flex}
}`;
