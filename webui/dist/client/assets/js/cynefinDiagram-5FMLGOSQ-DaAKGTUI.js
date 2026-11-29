import{h as Ct}from"./src-CBNlZdZv.js";import{n as wt,r as Dt}from"./mermaid-parser.core-pGty4a7h.js";import{n as i,r as kt}from"./chunk-Y2CYZVJY-DYPKwUd4.js";import{Bt as V,zt as _t}from"./src-L7UDyvLE.js";import{D as at,U as At,W as Tt,a as Bt,b as U,c as St,f as vt,j as Mt,q as Lt,v as zt,w as Wt,y as Ft}from"./chunk-DU6HZSFF-5-YdOHap.js";import{n as It,t as Nt}from"./chunk-JWPE2WC7-Bkiq_HMc.js";import{d as Pt,i as q}from"./chunk-75Z2AOVW-DKvjVe_t.js";import{_ as Ht,g as Rt}from"./mermaid.core-tnzQb-WD.js";function G(t){let e=t+1831565813|0;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function ht(t){let e=0;for(let n=0;n<t.length;n++){const o=t.charCodeAt(n);e=(e<<5)-e+o,e|=0}return e}function rt(t,e){return typeof t=="number"&&Number.isFinite(t)&&t!==0?t:ht(e)}function it(t,e,n,o){const c=t/2,m=o??t*.015,D=7,W=e/D,d=[];for(let a=0;a<=D;a++){const p=G(n+a*17)*m*2-m;d.push({x:c+p,y:a*W})}let k=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){const p=d[a],s=d[a+1],f=(p.y+s.y)/2,b=a%2===0?1:-1,h=m*1.5*b*G(n+a*31+7),F=p.x+h,I=f,N=s.x-h;k+=` C${F},${I} ${N},${f} ${s.x},${s.y}`}return k}function st(t,e,n,o){const c=e/2,m=o??e*.015,D=7,W=t/D,d=[];for(let a=0;a<=D;a++){const p=G(n+a*23)*m*2-m;d.push({x:a*W,y:c+p})}let k=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){const p=d[a],s=d[a+1],f=(p.x+s.x)/2,b=a%2===0?1:-1,h=m*1.5*b*G(n+a*37+11),F=f,I=p.y+h,N=f,P=s.y-h;k+=` C${F},${I} ${N},${P} ${s.x},${s.y}`}return k}function ct(t,e){const n=t/2,o=e*.5,c=e,m=t*.03;return[`M${n},${o}`,`C${n+m},${o+(c-o)*.2}`,`${n-m*1.5},${o+(c-o)*.55}`,`${n+m*.5},${o+(c-o)*.75}`,`C${n-m},${o+(c-o)*.85}`,`${n+m*.3},${o+(c-o)*.95}`,`${n},${c}`].join(" ")}function lt(t,e,n,o){return[`M${t-n},${e}`,`A${n},${o} 0 1,1 ${t+n},${e}`,`A${n},${o} 0 1,1 ${t-n},${e}`,"Z"].join(" ")}var J,Y,E,dt,ft,Q,mt,pt,X,yt,ut,Yt,Et=Ct((()=>{Nt(),Rt(),Pt(),Mt(),_t(),kt(),wt(),J=i(()=>({domains:new Map,transitions:[]}),"createDefaultData"),Y=J(),E={getDomains:i(()=>Y.domains,"getDomains"),getTransitions:i(()=>Y.transitions,"getTransitions"),setDomains:i(t=>{if(t)for(const e of t){const n=e.domain,o=(e.items??[]).map(c=>({label:c.label}));Y.domains.set(n,{name:n,items:o})}},"setDomains"),setTransitions:i(t=>{t&&(Y.transitions=t.filter(e=>e.from===e.to?(V.warn(`Cynefin: self-loop transition on domain "${e.from}" is not meaningful and will be skipped.`),!1):!0).map(e=>({from:e.from,to:e.to,label:e.label||void 0})))},"setTransitions"),getConfig:i(()=>q({...vt.cynefin,...U().cynefin}),"getConfig"),clear:i(()=>{Bt(),Y=J()},"clear"),setAccTitle:Tt,getAccTitle:Ft,setDiagramTitle:Lt,getDiagramTitle:Wt,getAccDescription:zt,setAccDescription:At},dt=i(t=>{It(t,E),E.setDomains(t.domains),E.setTransitions(t.transitions)},"populate"),ft={parse:i(async t=>{const e=await Dt("cynefin",t);V.debug(e),dt(e)},"parse")},i(G,"seededRandom"),i(ht,"hashString"),i(rt,"resolveSeed"),i(it,"generateFoldPath"),i(st,"generateHorizontalBoundary"),i(ct,"generateCliffPath"),i(lt,"generateConfusionPath"),Q={complex:{model:"Probe → Sense → Respond",practice:"Emergent Practices"},complicated:{model:"Sense → Analyse → Respond",practice:"Good Practices"},clear:{model:"Sense → Categorise → Respond",practice:"Best Practices"},chaotic:{model:"Act → Sense → Respond",practice:"Novel Practices"},confusion:{model:"",practice:"Disorder"}},mt=i((t,e)=>{const n=t/2,o=e/2;return{complex:{cx:n/2,cy:o/2,x:0,y:0,w:n,h:o},complicated:{cx:n+n/2,cy:o/2,x:n,y:0,w:n,h:o},chaotic:{cx:n/2,cy:o+o/2,x:0,y:o,w:n,h:o},clear:{cx:n+n/2,cy:o+o/2,x:n,y:o,w:n,h:o},confusion:{cx:n,cy:o,x:n*.7,y:o*.7,w:n*.6,h:o*.6}}},"getDomainLayouts"),pt=i(()=>{const t=at(),e=U();return q(t,e.themeVariables).cynefin},"getCynefinDomainColors"),X=3,yt={draw:i((t,e,n,o)=>{const c=o.db,m=c.getDomains(),D=c.getTransitions(),W=c.getDiagramTitle(),d=c.getAccTitle(),k=c.getAccDescription(),a=c.getConfig(),p=pt();V.debug("Rendering Cynefin diagram");const s=a.width,f=a.height,b=a.padding,h=a.showDomainDescriptions,F=a.boundaryAmplitude,I=s+b*2,N=f+b*2,P={complex:p.complexBg,complicated:p.complicatedBg,clear:p.clearBg,chaotic:p.chaoticBg,confusion:p.confusionBg},_=Ht(e);St(_,N,I,a.useMaxWidth??!0),_.attr("viewBox",`0 0 ${I} ${N}`),d&&_.append("title").text(d),k&&_.append("desc").text(k);const A=_.append("g").attr("transform",`translate(${b}, ${b})`),H=mt(s,f),K=rt(a.seed,e),xt=A.append("g").attr("class","cynefin-backgrounds"),Z=["complex","complicated","chaotic","clear"];for(const l of Z){const r=H[l];xt.append("rect").attr("class","cynefinDomain").attr("x",r.x).attr("y",r.y).attr("width",r.w).attr("height",r.h).attr("fill",P[l]).attr("fill-opacity",.4).attr("stroke","none")}const j=A.append("g").attr("class","cynefin-boundaries");j.append("path").attr("class","cynefinBoundary").attr("d",it(s,f,K,F)).attr("fill","none"),j.append("path").attr("class","cynefinBoundary").attr("d",st(s,f,K+100,F)).attr("fill","none"),j.append("path").attr("class","cynefinCliff").attr("d",ct(s,f)).attr("fill","none");const gt=s*.15,$t=f*.15;A.append("path").attr("class","cynefinConfusion").attr("d",lt(s/2,f/2,gt,$t)).attr("fill",P.confusion).attr("fill-opacity",.5);const tt=A.append("g").attr("class","cynefin-labels");for(const l of Z){const r=H[l];tt.append("text").attr("class","cynefinDomainLabel").attr("x",r.cx).attr("y",h?r.cy-30:r.cy).attr("text-anchor","middle").attr("dominant-baseline","middle").text(l.charAt(0).toUpperCase()+l.slice(1))}if(tt.append("text").attr("class","cynefinDomainLabel").attr("x",s/2).attr("y",h?f/2-10:f/2).attr("text-anchor","middle").attr("dominant-baseline","middle").text("Confusion"),h){const l=A.append("g").attr("class","cynefin-subtitles");for(const r of Z){const u=H[r],y=Q[r];l.append("text").attr("class","cynefinSubtitle").attr("x",u.cx).attr("y",u.cy-10).attr("text-anchor","middle").attr("dominant-baseline","middle").text(y.model),l.append("text").attr("class","cynefinSubtitle").attr("x",u.cx).attr("y",u.cy+5).attr("text-anchor","middle").attr("dominant-baseline","middle").text(y.practice)}l.append("text").attr("class","cynefinSubtitle").attr("x",s/2).attr("y",f/2+8).attr("text-anchor","middle").attr("dominant-baseline","middle").text(Q.confusion.practice)}const et=A.append("g").attr("class","cynefin-items"),R=26;for(const l of["complex","complicated","chaotic","clear","confusion"]){const r=m.get(l);if(!r||r.items.length===0)continue;const u=H[l],y=l==="confusion";let v=r.items,M=0;y&&r.items.length>X&&(M=r.items.length-X,v=r.items.slice(0,X));let T;if(y){const g=h?22:14;T=u.cy+g}else T=u.cy+(h?25:15);if([...v].forEach((g,B)=>{const C=T+B*30,S=et.append("g"),L=S.append("text").attr("class","cynefinItemText").attr("x",0).attr("y",R/2).attr("text-anchor","middle").attr("dominant-baseline","central").text(g.label);let $=g.label.length*7;const x=L.node();if(x&&typeof x.getBBox=="function"){const O=x.getBBox();O.width>0&&($=O.width)}const w=$+20,z=u.cx-w/2;S.attr("transform",`translate(${z}, ${C})`),S.insert("rect","text").attr("class","cynefinItem").attr("x",0).attr("y",0).attr("width",w).attr("height",R).attr("rx",4).attr("ry",4).attr("fill",P[l]).attr("fill-opacity",.95),L.attr("x",w/2).attr("y",R/2)}),M>0){const g=T+v.length*30,B=`+${M} more`,C=et.append("g"),S=C.append("text").attr("class","cynefinItemText").attr("x",0).attr("y",R/2).attr("text-anchor","middle").attr("dominant-baseline","central").text(B);let L=B.length*7;const $=S.node();if($&&typeof $.getBBox=="function"){const z=$.getBBox();z.width>0&&(L=z.width)}const x=L+20,w=u.cx-x/2;C.attr("transform",`translate(${w}, ${g})`),C.insert("rect","text").attr("class","cynefinItemOverflow").attr("x",0).attr("y",0).attr("width",x).attr("height",R).attr("rx",4).attr("ry",4).attr("fill",P[l]).attr("fill-opacity",.6),S.attr("x",x/2).attr("y",R/2)}}if(D.length>0){const l=_.select("defs").empty()?_.append("defs"):_.select("defs"),r=`cynefin-arrow-${e}`;l.append("marker").attr("id",r).attr("viewBox","0 0 10 10").attr("refX",9).attr("refY",5).attr("markerWidth",6).attr("markerHeight",6).attr("orient","auto-start-reverse").append("path").attr("d","M 0 0 L 10 5 L 0 10 z").attr("class","cynefinArrowHead");const u=A.append("g").attr("class","cynefin-arrows");D.forEach(y=>{const v=H[y.from],M=H[y.to];if(!v||!M)return;if(y.from===y.to){V.warn(`Cynefin renderer: skipping self-loop on domain "${y.from}"`);return}const T=v.cx,g=v.cy,B=M.cx,C=M.cy,S=(T+B)/2,L=(g+C)/2,$=B-T,x=C-g,w=Math.sqrt($*$+x*x),z=w*.15,O=-x/w,bt=$/w,nt=S+O*z,ot=L+bt*z;u.append("path").attr("class","cynefinArrowLine").attr("d",`M${T},${g} Q${nt},${ot} ${B},${C}`).attr("fill","none").attr("marker-end",`url(#${r})`),y.label&&u.append("text").attr("class","cynefinArrowLabel").attr("x",nt).attr("y",ot-6).attr("text-anchor","middle").attr("dominant-baseline","auto").text(y.label)})}W&&A.append("text").attr("class","cynefinTitle").attr("x",s/2).attr("y",-b/2).attr("text-anchor","middle").attr("dominant-baseline","middle").text(W)},"draw")},ut=i(()=>{const t=at(),e=U();return q(t,e.themeVariables).cynefin},"getCynefinTheme"),Yt={parser:ft,db:E,renderer:yt,styles:i(()=>{const t=ut();return`
	.cynefinDomain {
		stroke: none;
	}
	.cynefinDomainLabel {
		font-size: ${t.domainFontSize}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	.cynefinSubtitle {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
		font-style: italic;
	}
	.cynefinItem {
		fill-opacity: 0.95;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
	}
	.cynefinItemText {
		font-size: ${t.itemFontSize}px;
		fill: ${t.textColor};
	}
	.cynefinItemOverflow {
		fill-opacity: 0.6;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}
	.cynefinBoundary {
		stroke: ${t.boundaryColor};
		stroke-width: ${t.boundaryWidth};
		stroke-dasharray: 6 3;
	}
	.cynefinCliff {
		stroke: ${t.cliffColor};
		stroke-width: ${t.cliffWidth};
	}
	.cynefinConfusion {
		stroke: ${t.boundaryColor};
		stroke-width: 1.5;
		stroke-dasharray: 4 2;
	}
	.cynefinArrowLine {
		stroke: ${t.arrowColor};
		stroke-width: ${t.arrowWidth};
		fill: none;
	}
	.cynefinArrowHead {
		fill: ${t.arrowColor};
		stroke: none;
	}
	.cynefinArrowLabel {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
	}
	.cynefinTitle {
		font-size: ${t.domainFontSize+2}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	`},"styles")}}));Et();export{Yt as diagram};
