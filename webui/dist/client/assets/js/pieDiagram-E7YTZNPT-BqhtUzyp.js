import{h as st}from"./src-CBNlZdZv.js";import{n as ot,r as lt}from"./mermaid-parser.core-pGty4a7h.js";import{n,r as ct}from"./chunk-Y2CYZVJY-DYPKwUd4.js";import{Bt as F,H as Z,L as dt,t as ht,xt as pt,zt as gt}from"./src-L7UDyvLE.js";import{U as ft,W as ut,a as mt,c as _t,f as St,j as xt,q as wt,v as Ct,w as Dt,x as $t,y as vt}from"./chunk-DU6HZSFF-5-YdOHap.js";import{n as yt,t as Tt}from"./chunk-JWPE2WC7-Bkiq_HMc.js";import{d as kt,i as At,m as bt}from"./chunk-75Z2AOVW-DKvjVe_t.js";import{_ as Et,g as Wt}from"./mermaid.core-tnzQb-WD.js";var H,w,m,C,B,z,U,Y,V,X,Lt,Ft=st((()=>{Tt(),Wt(),kt(),xt(),gt(),ct(),ot(),ht(),H=St.pie,w={sections:new Map,showData:!1,config:H},m=w.sections,C=w.showData,B=structuredClone(H),z={getConfig:n(()=>structuredClone(B),"getConfig"),clear:n(()=>{m=new Map,C=w.showData,mt()},"clear"),setDiagramTitle:wt,getDiagramTitle:Dt,setAccTitle:ut,getAccTitle:vt,setAccDescription:ft,getAccDescription:Ct,addSection:n(({label:t,value:a})=>{if(a<0)throw new Error(`"${t}" has invalid value: ${a}. Negative values are not allowed in pie charts. All slice values must be >= 0.`);m.has(t)||(m.set(t,a),F.debug(`added new section: ${t}, with value: ${a}`))},"addSection"),getSections:n(()=>m,"getSections"),setShowData:n(t=>{C=t},"setShowData"),getShowData:n(()=>C,"getShowData")},U=n((t,a)=>{yt(t,a),a.setShowData(t.showData),t.sections.map(a.addSection)},"populateDb"),Y={parse:n(async t=>{const a=await lt("pie",t);F.debug(a),U(a,z)},"parse")},V=n(t=>`
  .pieCircle{
    stroke: ${t.pieStrokeColor};
    stroke-width : ${t.pieStrokeWidth};
    opacity : ${t.pieOpacity};
  }
  .pieCircle.highlighted{
    scale: 1.05;
    opacity: 1;
  }
  .pieCircle.highlightedOnHover:hover{
    transition-duration: 250ms;
    scale: 1.05;
    opacity: 1;
  }
  .pieOuterCircle{
    stroke: ${t.pieOuterStrokeColor};
    stroke-width: ${t.pieOuterStrokeWidth};
    fill: none;
  }
  .pieTitleText {
    text-anchor: middle;
    font-size: ${t.pieTitleTextSize};
    fill: ${t.pieTitleTextColor};
    font-family: ${t.fontFamily};
  }
  .slice {
    font-family: ${t.fontFamily};
    fill: ${t.pieSectionTextColor};
    font-size:${t.pieSectionTextSize};
    // fill: white;
  }
  .legend text {
    fill: ${t.pieLegendTextColor};
    font-family: ${t.fontFamily};
    font-size: ${t.pieLegendTextSize};
  }
`,"getStyles"),X=n(t=>{const a=[...t.values()].reduce((o,l)=>o+l,0),P=[...t.entries()].map(([o,l])=>({label:o,value:l})).filter(o=>o.value/a*100>=1);return dt().value(o=>o.value).sort(null)(P)},"createPieArcs"),Lt={parser:Y,db:z,renderer:{draw:n((t,a,P,o)=>{F.debug(`rendering pie chart
`+t);const l=o.db,M=$t(),c=At(l.getConfig(),M.pie),J=40,D=18,j=4,$=450,v=$,y=Et(a),_=y.append("g");_.attr("transform","translate(225,225)");const{themeVariables:r}=M;let[T]=bt(r.pieOuterStrokeWidth);T??(T=2);const q=c.legendPosition,O=c.textPosition,K=c.donutHole>0&&c.donutHole<=.9?c.donutHole:0,p=Math.min(v,$)/2-J,Q=Z().innerRadius(K*p).outerRadius(p),tt=Z().innerRadius(p*O).outerRadius(p*O),f=_.append("g");f.append("circle").attr("cx",0).attr("cy",0).attr("r",p+T/2).attr("class","pieOuterCircle");const S=l.getSections(),et=X(S),at=[r.pie1,r.pie2,r.pie3,r.pie4,r.pie5,r.pie6,r.pie7,r.pie8,r.pie9,r.pie10,r.pie11,r.pie12];let k=0;S.forEach(e=>{k+=e});const G=et.filter(e=>(e.data.value/k*100).toFixed(0)!=="0"),A=pt(at).domain([...S.keys()]);f.selectAll("mySlices").data(G).enter().append("path").attr("d",Q).attr("fill",e=>A(e.data.label)).attr("class",e=>{let i="pieCircle";return c.highlightSlice==="hover"?i+=" highlightedOnHover":c.highlightSlice===e.data.label&&(i+=" highlighted"),i}),f.selectAll("mySlices").data(G).enter().append("text").text(e=>(e.data.value/k*100).toFixed(0)+"%").attr("transform",e=>"translate("+tt.centroid(e)+")").style("text-anchor","middle").attr("class","slice");const it=_.append("text").text(l.getDiagramTitle()).attr("x",0).attr("y",-200).attr("class","pieTitleText"),u=[...S.entries()].map(([e,i])=>({label:e,value:i})),d=_.selectAll(".legend").data(u).enter().append("g").attr("class","legend");d.append("rect").attr("width",D).attr("height",D).style("fill",e=>A(e.label)).style("stroke",e=>A(e.label)),d.append("text").attr("x",22).attr("y",14).text(e=>l.getShowData()?`${e.label} [${e.value}]`:e.label);const g=Math.max(...d.selectAll("text").nodes().map(e=>e?.getBoundingClientRect().width??0));let x=$,b=490;const s=22,E=u.length*s;switch(q){case"center":d.attr("transform",(e,i)=>{const h=s*u.length/2,W=-g/2-22,L=i*s-h;return"translate("+W+","+L+")"});break;case"top":x+=E,d.attr("transform",(e,i)=>{const h=p;return`translate(${-g/2-22}, ${i*s-h})`}),f.attr("transform",()=>`translate(0, ${E+s})`);break;case"bottom":x+=E,d.attr("transform",(e,i)=>{const W=-g/2-22,L=i*s- -207;return"translate("+W+","+L+")"});break;case"left":b+=22+g,d.attr("transform",(e,i)=>{const h=s*u.length/2;return"translate(-207,"+(i*s-h)+")"}),f.attr("transform",()=>`translate(${g+D+j}, 0)`);break;default:b+=22+g,d.attr("transform",(e,i)=>{const h=s*u.length/2;return"translate(216,"+(i*s-h)+")"})}const R=it.node()?.getBoundingClientRect().width??0,rt=v/2-R/2,nt=v/2+R/2,I=Math.min(0,rt),N=Math.max(b,nt)-I;y.attr("viewBox",`${I} 0 ${N} ${x}`),_t(y,x,N,c.useMaxWidth)},"draw")},styles:V}}));Ft();export{Lt as diagram};
