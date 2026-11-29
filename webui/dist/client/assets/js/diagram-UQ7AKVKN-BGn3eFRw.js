import{h as X}from"./src-CBNlZdZv.js";import{n as Y,r as j}from"./mermaid-parser.core-pGty4a7h.js";import{n as c,r as K}from"./chunk-Y2CYZVJY-DYPKwUd4.js";import{Bt as _,zt as J}from"./src-L7UDyvLE.js";import{D as N,U as q,W as Q,a as tt,b as A,c as et,f as at,j as rt,q as nt,v as st,w as it,y as ot}from"./chunk-DU6HZSFF-5-YdOHap.js";import{n as lt,t as ct}from"./chunk-JWPE2WC7-Bkiq_HMc.js";import{d as dt,i as v}from"./chunk-75Z2AOVW-DKvjVe_t.js";import{_ as ut,g as mt}from"./mermaid.core-tnzQb-WD.js";function M(a,t,e,r,n,o,l){const s=t.length,i=Math.min(l.width,l.height)/2;e.forEach((d,u)=>{if(d.entries.length!==s)return;const p=d.entries.map((g,f)=>{const y=2*Math.PI*f/s-Math.PI/2,b=H(g,r,n,i);return{x:b*Math.cos(y),y:b*Math.sin(y)}});o==="circle"?a.append("path").attr("d",U(p,l.curveTension)).attr("class",`radarCurve-${u}`):o==="polygon"&&a.append("polygon").attr("points",p.map(g=>`${g.x},${g.y}`).join(" ")).attr("class",`radarCurve-${u}`)})}function H(a,t,e,r){return r*(Math.min(Math.max(a,t),e)-t)/(e-t)}function U(a,t){const e=a.length;let r=`M${a[0].x},${a[0].y}`;for(let n=0;n<e;n++){const o=a[(n-1+e)%e],l=a[n],s=a[(n+1)%e],i=a[(n+2)%e],d={x:l.x+(s.x-o.x)*t,y:l.y+(s.y-o.y)*t},u={x:s.x-(i.x-l.x)*t,y:s.y-(i.y-l.y)*t};r+=` C${d.x},${d.y} ${u.x},${u.y} ${s.x},${s.y}`}return`${r} Z`}function L(a,t,e,r){if(!e)return;const n=(r.width/2+r.marginRight)*3/4,o=-(r.height/2+r.marginTop)*3/4,l=20;t.forEach((s,i)=>{const d=a.append("g").attr("transform",`translate(${n}, ${o+i*l})`);d.append("rect").attr("width",12).attr("height",12).attr("class",`radarLegendBox-${i}`),d.append("text").attr("x",16).attr("y",0).attr("class","radarLegendText").text(s.label)})}var h,$,C,m,k,T,w,S,O,F,I,R,x,D,E,P,W,z,G,B,V,Z,pt,gt=X((()=>{ct(),mt(),dt(),rt(),J(),K(),Y(),h={showLegend:!0,ticks:5,max:null,min:0,graticule:"circle"},$=32,C={axes:[],curves:[],options:h},m=structuredClone(C),k=at.radar,T=c(()=>v({...k,...A().radar}),"getConfig"),w=c(()=>m.axes,"getAxes"),S=c(()=>m.curves,"getCurves"),O=c(()=>m.options,"getOptions"),F=c(a=>{m.axes=a.map(t=>({name:t.name,label:t.label??t.name}))},"setAxes"),I=c(a=>{m.curves=a.map(t=>({name:t.name,label:t.label??t.name,entries:R(t.entries)}))},"setCurves"),R=c(a=>{if(a[0].axis==null)return a.map(e=>e.value);const t=w();if(t.length===0)throw new Error("Axes must be populated before curves for reference entries");return t.map(e=>{const r=a.find(n=>n.axis?.$refText===e.name);if(r===void 0)throw new Error("Missing entry for axis "+e.label);return r.value})},"computeCurveEntries"),x={getAxes:w,getCurves:S,getOptions:O,setAxes:F,setCurves:I,setOptions:c(a=>{const t=a.reduce((e,r)=>(e[r.name]=r,e),{});m.options={showLegend:t.showLegend?.value??h.showLegend,ticks:t.ticks?.value??h.ticks,max:t.max?.value??h.max,min:t.min?.value??h.min,graticule:t.graticule?.value??h.graticule},m.options.ticks>$&&(_.warn(`Radar diagram ticks (${m.options.ticks}) exceeds maximum allowed (${$}). Using ${$} instead.`),m.options.ticks=$)},"setOptions"),getConfig:T,clear:c(()=>{tt(),m=structuredClone(C)},"clear"),setAccTitle:Q,getAccTitle:ot,setDiagramTitle:nt,getDiagramTitle:it,getAccDescription:st,setAccDescription:q},D=c(a=>{lt(a,x);const{axes:t,curves:e,options:r}=a;x.setAxes(t),x.setCurves(e),x.setOptions(r)},"populate"),E={parse:c(async a=>{const t=await j("radar",a);_.debug(t),D(t)},"parse")},P=c((a,t,e,r)=>{const n=r.db,o=n.getAxes(),l=n.getCurves(),s=n.getOptions(),i=n.getConfig(),d=n.getDiagramTitle(),u=W(ut(t),i),p=s.max??Math.max(...l.map(y=>Math.max(...y.entries))),g=s.min,f=Math.min(i.width,i.height)/2;z(u,o,f,s.ticks,s.graticule),G(u,o,f,i),M(u,o,l,g,p,s.graticule,i),L(u,l,s.showLegend,i),u.append("text").attr("class","radarTitle").text(d).attr("x",0).attr("y",-i.height/2-i.marginTop)},"draw"),W=c((a,t)=>{const e=t.width+t.marginLeft+t.marginRight,r=t.height+t.marginTop+t.marginBottom,n={x:t.marginLeft+t.width/2,y:t.marginTop+t.height/2};return et(a,r,e,t.useMaxWidth??!0),a.attr("viewBox",`0 0 ${e} ${r}`).attr("overflow","visible"),a.append("g").attr("transform",`translate(${n.x}, ${n.y})`)},"drawFrame"),z=c((a,t,e,r,n)=>{if(n==="circle")for(let o=0;o<r;o++){const l=e*(o+1)/r;a.append("circle").attr("r",l).attr("class","radarGraticule")}else if(n==="polygon"){const o=t.length;for(let l=0;l<r;l++){const s=e*(l+1)/r,i=t.map((d,u)=>{const p=2*u*Math.PI/o-Math.PI/2;return`${s*Math.cos(p)},${s*Math.sin(p)}`}).join(" ");a.append("polygon").attr("points",i).attr("class","radarGraticule")}}},"drawGraticule"),G=c((a,t,e,r)=>{const n=t.length;for(let o=0;o<n;o++){const l=t[o].label,s=2*o*Math.PI/n-Math.PI/2,i=Math.cos(s),d=Math.sin(s);a.append("line").attr("x1",0).attr("y1",0).attr("x2",e*r.axisScaleFactor*i).attr("y2",e*r.axisScaleFactor*d).attr("class","radarAxisLine");const u=i>.01?"start":i<-.01?"end":"middle",p=d>.01?"hanging":d<-.01?"auto":"central",g=4;a.append("text").text(l).attr("x",e*r.axisLabelFactor*i+g*i).attr("y",e*r.axisLabelFactor*d+g*d).attr("text-anchor",u).attr("dominant-baseline",p).attr("class","radarAxisLabel")}},"drawAxes"),c(M,"drawCurves"),c(H,"relativeRadius"),c(U,"closedRoundCurve"),c(L,"drawLegend"),B={draw:P},V=c((a,t)=>{let e="";for(let r=0;r<a.THEME_COLOR_LIMIT;r++){const n=a[`cScale${r}`];e+=`
		.radarCurve-${r} {
			color: ${n};
			fill: ${n};
			fill-opacity: ${t.curveOpacity};
			stroke: ${n};
			stroke-width: ${t.curveStrokeWidth};
		}
		.radarLegendBox-${r} {
			fill: ${n};
			fill-opacity: ${t.curveOpacity};
			stroke: ${n};
		}
		`}return e},"genIndexStyles"),Z=c(a=>{const t=N(),e=A(),r=v(t,e.themeVariables);return{themeVariables:r,radarOptions:v(r.radar,a)}},"buildRadarStyleOptions"),pt={parser:E,db:x,renderer:B,styles:c(({radar:a}={})=>{const{themeVariables:t,radarOptions:e}=Z(a);return`
	.radarTitle {
		font-size: ${t.fontSize};
		color: ${t.titleColor};
		dominant-baseline: hanging;
		text-anchor: middle;
	}
	.radarAxisLine {
		stroke: ${e.axisColor};
		stroke-width: ${e.axisStrokeWidth};
	}
	.radarAxisLabel {
		font-size: ${e.axisLabelFontSize}px;
		color: ${e.axisColor};
	}
	.radarGraticule {
		fill: ${e.graticuleColor};
		fill-opacity: ${e.graticuleOpacity};
		stroke: ${e.graticuleColor};
		stroke-width: ${e.graticuleStrokeWidth};
	}
	.radarLegendText {
		text-anchor: start;
		font-size: ${e.legendFontSize}px;
		dominant-baseline: hanging;
	}
	${V(t,e)}
	`},"styles")}}));gt();export{pt as diagram};
