import{h as Q}from"./src-CBNlZdZv.js";import{n as c,r as V}from"./chunk-Y2CYZVJY-DYPKwUd4.js";import{Bt as x,zt as ee}from"./src-L7UDyvLE.js";import{B as te,D as re,a as ie,b as P,c as ne,j as oe,x as ae}from"./chunk-DU6HZSFF-5-YdOHap.js";import{_ as le,g as se}from"./mermaid.core-tnzQb-WD.js";var A,M,z,v,b,_,$,C,y,L,D,O,X,f,H,I,q,E,G,U,d,B,S,Z,j,N,de,T,J,Y,ce,fe=Q((()=>{se(),oe(),ee(),V(),z="",v="",b="",_=[],$=new Map,C=c(e=>te(e,ae()),"sanitizeText"),y=c(e=>{switch(e.type){case"terminal":return{...e,value:C(e.value)};case"nonterminal":return{...e,name:C(e.name)};case"sequence":return{...e,elements:e.elements.map(y)};case"choice":return{...e,alternatives:e.alternatives.map(y)};case"optional":return{...e,element:y(e.element)};case"repetition":return{...e,element:y(e.element),separator:e.separator?y(e.separator):void 0};case"special":return{...e,text:C(e.text)}}},"sanitizeAstNode"),L=c(()=>{z="",v="",b="",_.length=0,$.clear(),ie(),x.debug("[Railroad] Database cleared")},"clear"),D=c(e=>{z=C(e),x.debug("[Railroad] Title set:",e)},"setTitle"),O=c(()=>z,"getTitle"),X={clear:L,setTitle:D,getTitle:O,addRule:c(e=>{const n={...e,name:C(e.name),definition:y(e.definition),comment:e.comment?C(e.comment):void 0};x.debug("[Railroad] Adding rule:",n.name),$.has(n.name)&&x.warn(`[Railroad] Rule '${n.name}' is already defined. Overwriting.`),_.push(n),$.set(n.name,n)},"addRule"),getRules:c(()=>_,"getRules"),getRule:c(e=>$.get(e),"getRule"),setAccTitle:c(e=>{v=C(e).replace(/^\s+/g,""),x.debug("[Railroad] Accessibility title set:",e)},"setAccTitle"),getAccTitle:c(()=>v,"getAccTitle"),setAccDescription:c(e=>{b=C(e).replace(/\n\s+/g,`
`),x.debug("[Railroad] Accessibility description set:",e)},"setAccDescription"),getAccDescription:c(()=>b,"getAccDescription"),setDiagramTitle:D,getDiagramTitle:O},f={compactMode:!1,padding:10,verticalSeparation:8,horizontalSeparation:10,arcRadius:10,fontSize:14,fontFamily:"monospace",terminalFill:"#FFFFC0",terminalStroke:"#000000",terminalTextColor:"#000000",nonTerminalFill:"#FFFFFF",nonTerminalStroke:"#000000",nonTerminalTextColor:"#000000",lineColor:"#000000",strokeWidth:2,markerFill:"#000000",commentFill:"#E8E8E8",commentStroke:"#888888",commentTextColor:"#666666",specialFill:"#F0E0FF",specialStroke:"#8800CC",ruleNameColor:"#000066",showMarkers:!0,markerRadius:5},H=/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$|^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\([\d\s%+,./-]+\)$|^[a-z]+$/i,I=/^[\w "',.-]+$/,q=new Set(["compactMode","padding","verticalSeparation","horizontalSeparation","arcRadius","fontSize","fontFamily","terminalFill","terminalStroke","terminalTextColor","nonTerminalFill","nonTerminalStroke","nonTerminalTextColor","lineColor","strokeWidth","markerFill","commentFill","commentStroke","commentTextColor","specialFill","specialStroke","ruleNameColor","showMarkers","markerRadius"]),E=c(e=>e?Object.keys(e).every(n=>n==="railroad"||q.has(n)):!1,"isRailroadStyleOptions"),G=c(e=>e?"railroad"in e&&e.railroad?e.railroad:E(e)?e:{}:{},"extractRailroadOverrides"),U=c(e=>{if(!e||E(e))return{};const{railroad:n,svgId:r,theme:t,look:i,...o}=e;return o},"extractThemeOverrides"),d=c((e,n)=>{if(typeof e!="string")return n;const r=e.trim();return H.test(r)?r:n},"sanitizeColorValue"),B=c((e,n)=>{if(typeof e!="string")return n;const r=e.trim();return I.test(r)?r:n},"sanitizeFontFamilyValue"),S=c((e,n)=>{const r=typeof e=="number"?e:typeof e=="string"?Number.parseFloat(e):NaN;return Number.isFinite(r)&&r>=0?r:n},"sanitizeNumberValue"),Z=c(e=>{const n=typeof e=="number"?e:typeof e=="string"?Number.parseFloat(e):NaN;return Number.isFinite(n)&&n>0?n:void 0},"parseThemeFontSize"),j=c(e=>{const n=B(e.fontFamily,f.fontFamily),r=Z(e.fontSize)??f.fontSize;return{...f,fontFamily:n,fontSize:r,terminalFill:d(e.secondBkg??e.secondaryColor,f.terminalFill),terminalStroke:d(e.secondaryBorderColor??e.lineColor,f.terminalStroke),terminalTextColor:d(e.secondaryTextColor??e.textColor,f.terminalTextColor),nonTerminalFill:d(e.mainBkg??e.background,f.nonTerminalFill),nonTerminalStroke:d(e.primaryBorderColor??e.lineColor,f.nonTerminalStroke),nonTerminalTextColor:d(e.primaryTextColor??e.textColor,f.nonTerminalTextColor),lineColor:d(e.lineColor,f.lineColor),markerFill:d(e.lineColor,f.markerFill),commentFill:d(e.labelBackground??e.tertiaryColor,f.commentFill),commentStroke:d(e.tertiaryBorderColor??e.lineColor,f.commentStroke),commentTextColor:d(e.tertiaryTextColor??e.textColor,f.commentTextColor),specialFill:d(e.tertiaryColor??e.secondaryColor,f.specialFill),specialStroke:d(e.tertiaryBorderColor??e.secondaryBorderColor,f.specialStroke),ruleNameColor:d(e.titleColor??e.textColor,f.ruleNameColor)}},"buildThemeDefaults"),N=c(e=>{const n=P(),r=j({...re(),...n.themeVariables??{},...U(e)}),t={...n.railroad??{},...G(e)};return{compactMode:t.compactMode??r.compactMode,padding:S(t.padding,r.padding),verticalSeparation:S(t.verticalSeparation,r.verticalSeparation),horizontalSeparation:S(t.horizontalSeparation,r.horizontalSeparation),arcRadius:S(t.arcRadius,r.arcRadius),fontSize:S(t.fontSize,r.fontSize),fontFamily:B(t.fontFamily,r.fontFamily),terminalFill:d(t.terminalFill,r.terminalFill),terminalStroke:d(t.terminalStroke,r.terminalStroke),terminalTextColor:d(t.terminalTextColor,r.terminalTextColor),nonTerminalFill:d(t.nonTerminalFill,r.nonTerminalFill),nonTerminalStroke:d(t.nonTerminalStroke,r.nonTerminalStroke),nonTerminalTextColor:d(t.nonTerminalTextColor,r.nonTerminalTextColor),lineColor:d(t.lineColor,r.lineColor),strokeWidth:S(t.strokeWidth,r.strokeWidth),markerFill:d(t.markerFill,r.markerFill),commentFill:d(t.commentFill,r.commentFill),commentStroke:d(t.commentStroke,r.commentStroke),commentTextColor:d(t.commentTextColor,r.commentTextColor),specialFill:d(t.specialFill,r.specialFill),specialStroke:d(t.specialStroke,r.specialStroke),ruleNameColor:d(t.ruleNameColor,r.ruleNameColor),showMarkers:t.showMarkers??r.showMarkers,markerRadius:S(t.markerRadius,r.markerRadius)}},"buildRailroadStyleOptions"),de=c(e=>{const{fontFamily:n,fontSize:r,terminalFill:t,terminalStroke:i,terminalTextColor:o,nonTerminalFill:p,nonTerminalStroke:s,nonTerminalTextColor:l,lineColor:u,strokeWidth:a,markerFill:g,commentFill:m,commentStroke:h,commentTextColor:k,specialFill:F,specialStroke:w,ruleNameColor:R}=N(e);return`
  .railroad-diagram {
    font-family: ${n};
    font-size: ${r}px;
  }

  .railroad-terminal rect {
    fill: ${t};
    stroke: ${i};
    stroke-width: ${a}px;
  }

  .railroad-terminal text {
    fill: ${o};
    font-family: ${n};
    font-size: ${r}px;
    text-anchor: middle;
    dominant-baseline: middle;
  }

  .railroad-nonterminal rect {
    fill: ${p};
    stroke: ${s};
    stroke-width: ${a}px;
  }

  .railroad-nonterminal text {
    fill: ${l};
    font-family: ${n};
    font-size: ${r}px;
    text-anchor: middle;
    dominant-baseline: middle;
  }

  .railroad-line {
    stroke: ${u};
    stroke-width: ${a}px;
    fill: none;
  }

  .railroad-start circle,
  .railroad-end circle {
    fill: ${g};
  }

  .railroad-comment ellipse {
    fill: ${m};
    stroke: ${h};
    stroke-width: ${a}px;
  }

  .railroad-comment text {
    fill: ${k};
    font-style: italic;
    font-family: ${n};
    font-size: ${r}px;
    text-anchor: middle;
    dominant-baseline: middle;
  }

  .railroad-special rect {
    fill: ${F};
    stroke: ${w};
    stroke-width: ${a}px;
    stroke-dasharray: 5,3;
  }

  .railroad-special text {
    fill: ${l};
    font-family: ${n};
    font-size: ${r}px;
    text-anchor: middle;
    dominant-baseline: middle;
  }

  .railroad-rule-name {
    font-weight: bold;
    fill: ${R};
    font-family: ${n};
    font-size: ${r}px;
  }

  .railroad-group {
    /* Grouping container, no specific styles */
  }
`},"getStyles"),T=(A=class{constructor(){this.d=""}moveTo(e,n){return this.d+=`M ${e} ${n} `,this}lineTo(e,n){return this.d+=`L ${e} ${n} `,this}horizontalTo(e){return this.d+=`H ${e} `,this}verticalTo(e){return this.d+=`V ${e} `,this}arcTo(e,n,r,t,i,o,p){return this.d+=`A ${e} ${n} ${r} ${t?1:0} ${i?1:0} ${o} ${p} `,this}build(){return this.d.trim()}},c(A,"PathBuilder"),A),J=(M=class{constructor(e,n=N()){this.textCache=new Map,this.svg=e,this.config=n}measureText(e){if(this.textCache.has(e))return this.textCache.get(e);const n=this.svg.append("text").attr("font-family",this.config.fontFamily).attr("font-size",this.config.fontSize).text(e),r=n.node().getBBox(),t={width:r.width,height:r.height};return n.remove(),this.textCache.set(e,t),t}renderTerminal(e,n){const r=this.measureText(n),t=r.width+this.config.padding*2,i=r.height+this.config.padding*2,o=e.append("g").attr("class","railroad-terminal");return o.append("rect").attr("x",0).attr("y",0).attr("width",t).attr("height",i).attr("rx",10).attr("ry",10),o.append("text").attr("x",t/2).attr("y",i/2).text(n),{element:o.node(),dimensions:{width:t,height:i,up:i/2,down:i/2}}}renderNonTerminal(e,n){const r=this.measureText(n),t=r.width+this.config.padding*2,i=r.height+this.config.padding*2,o=e.append("g").attr("class","railroad-nonterminal");return o.append("rect").attr("x",0).attr("y",0).attr("width",t).attr("height",i),o.append("text").attr("x",t/2).attr("y",i/2).text(n),{element:o.node(),dimensions:{width:t,height:i,up:i/2,down:i/2}}}renderSequence(e,n){const r=n.map(l=>this.renderExpression(e,l));let t=0,i=0,o=0;for(const l of r)t+=l.dimensions.width,i=Math.max(i,l.dimensions.up),o=Math.max(o,l.dimensions.down);t+=(r.length-1)*this.config.horizontalSeparation;const p=e.append("g").attr("class","railroad-sequence");let s=0;for(let l=0;l<r.length;l++){const u=r[l],a=i-u.dimensions.up;if(p.node().appendChild(u.element).setAttribute("transform",`translate(${s}, ${a})`),l<r.length-1){const g=s+u.dimensions.width,m=g+this.config.horizontalSeparation,h=i;p.append("path").attr("class","railroad-line").attr("d",new T().moveTo(g,h).lineTo(m,h).build())}s+=u.dimensions.width+this.config.horizontalSeparation}return{element:p.node(),dimensions:{width:t,height:i+o,up:i,down:o}}}renderChoice(e,n){const r=n.map(g=>this.renderExpression(e,g));let t=0,i=0;for(const g of r)t=Math.max(t,g.dimensions.width),i+=g.dimensions.height;i+=(r.length-1)*this.config.verticalSeparation;const o=this.config.arcRadius,p=o*4,s=t+p,l=e.append("g").attr("class","railroad-choice");let u=0;const a=i/2;for(const g of r){const m=u,h=m+g.dimensions.up,k=o*2+(t-g.dimensions.width)/2;l.node().appendChild(g.element).setAttribute("transform",`translate(${k}, ${m})`);const F=new T,w=h>a;h===a?F.moveTo(0,a).lineTo(k,h):F.moveTo(0,a).arcTo(o,o,0,!1,w,o,a+(w?o:-o)).lineTo(o,h-(w?o:-o)).arcTo(o,o,0,!1,!w,o*2,h).lineTo(k,h),l.append("path").attr("class","railroad-line").attr("d",F.build());const R=new T,W=k+g.dimensions.width,K=s-o*2;h===a?R.moveTo(W,h).lineTo(s,a):R.moveTo(W,h).lineTo(K,h).arcTo(o,o,0,!1,!w,s-o,h+(w?-o:o)).lineTo(s-o,a+(w?o:-o)).arcTo(o,o,0,!1,w,s,a),l.append("path").attr("class","railroad-line").attr("d",R.build()),u+=g.dimensions.height+this.config.verticalSeparation}return{element:l.node(),dimensions:{width:s,height:i,up:a,down:i-a}}}renderOptional(e,n){const r=this.renderExpression(e,n),t=this.config.arcRadius,i=t*2,o=r.dimensions.width+t*4,p=r.dimensions.height+i,s=e.append("g").attr("class","railroad-optional"),l=t*2,u=i;s.node().appendChild(r.element).setAttribute("transform",`translate(${l}, ${u})`);const a=u+r.dimensions.up,g=new T().moveTo(0,a).lineTo(t*2,a);s.append("path").attr("class","railroad-line").attr("d",g.build());const m=new T().moveTo(l+r.dimensions.width,a).lineTo(o,a);s.append("path").attr("class","railroad-line").attr("d",m.build());const h=new T().moveTo(0,a).arcTo(t,t,0,!1,!1,t,a-t).lineTo(t,t).arcTo(t,t,0,!1,!0,t*2,0).lineTo(o-t*2,0).arcTo(t,t,0,!1,!0,o-t,t).lineTo(o-t,a-t).arcTo(t,t,0,!1,!1,o,a);return s.append("path").attr("class","railroad-line").attr("d",h.build()),{element:s.node(),dimensions:{width:o,height:p,up:a,down:p-a}}}renderRepetition(e,n,r){const t=this.renderExpression(e,n),i=this.config.arcRadius,o=i*2,p=t.dimensions.width+i*4,s=r===0,l=t.dimensions.height+o+(s?o:0),u=e.append("g").attr("class","railroad-repetition"),a=i*2,g=s?o:0;u.node().appendChild(t.element).setAttribute("transform",`translate(${a}, ${g})`);const m=g+t.dimensions.up;u.append("path").attr("class","railroad-line").attr("d",new T().moveTo(0,m).lineTo(i*2,m).build()),u.append("path").attr("class","railroad-line").attr("d",new T().moveTo(a+t.dimensions.width,m).lineTo(p,m).build());const h=g+t.dimensions.height+i,k=new T().moveTo(a+t.dimensions.width,m).arcTo(i,i,0,!1,!0,a+t.dimensions.width+i,m+i).lineTo(a+t.dimensions.width+i,h).arcTo(i,i,0,!1,!0,a+t.dimensions.width,h+i).lineTo(i*2,h+i).arcTo(i,i,0,!1,!0,i,h).lineTo(i,m+i).arcTo(i,i,0,!1,!0,i*2,m);if(u.append("path").attr("class","railroad-line").attr("d",k.build()),s){const F=new T().moveTo(0,m).arcTo(i,i,0,!1,!1,i,m-i).lineTo(i,i).arcTo(i,i,0,!1,!0,i*2,0).lineTo(p-i*2,0).arcTo(i,i,0,!1,!0,p-i,i).lineTo(p-i,m-i).arcTo(i,i,0,!1,!1,p,m);u.append("path").attr("class","railroad-line").attr("d",F.build())}return{element:u.node(),dimensions:{width:p,height:l,up:m,down:l-m}}}renderSpecial(e,n){const r=this.measureText("? "+n+" ?"),t=r.width+this.config.padding*2,i=r.height+this.config.padding*2,o=e.append("g").attr("class","railroad-special");return o.append("rect").attr("x",0).attr("y",0).attr("width",t).attr("height",i),o.append("text").attr("x",t/2).attr("y",i/2).text("? "+n+" ?"),{element:o.node(),dimensions:{width:t,height:i,up:i/2,down:i/2}}}renderExpression(e,n){switch(n.type){case"terminal":return this.renderTerminal(e,n.value);case"nonterminal":return this.renderNonTerminal(e,n.name);case"sequence":return this.renderSequence(e,n.elements);case"choice":return this.renderChoice(e,n.alternatives);case"optional":return this.renderOptional(e,n.element);case"repetition":return this.renderRepetition(e,n.element,n.min);case"special":return this.renderSpecial(e,n.text);default:throw new Error(`Unknown node type: ${n.type}`)}}renderRule(e,n){const r=this.svg.append("g").attr("class","railroad-rule").attr("transform",`translate(0, ${n})`),t=e.name+" =",i=this.measureText(t).width+20,o=i+20,p=r.append("g"),s=this.renderExpression(p,e.definition),l=Math.max(20,s.dimensions.up),u=l-s.dimensions.up;return p.attr("transform",`translate(${o}, ${u})`),r.append("g").attr("class","railroad-rule-name-group").append("text").attr("class","railroad-rule-name").attr("x",0).attr("y",l).text(t),r.append("g").attr("class","railroad-start").append("circle").attr("cx",i).attr("cy",l).attr("r",this.config.markerRadius),r.append("g").attr("class","railroad-end").append("circle").attr("cx",o+s.dimensions.width+10).attr("cy",l).attr("r",this.config.markerRadius),r.append("path").attr("class","railroad-line").attr("d",new T().moveTo(i+this.config.markerRadius,l).lineTo(o,l).build()),r.append("path").attr("class","railroad-line").attr("d",new T().moveTo(o+s.dimensions.width,l).lineTo(o+s.dimensions.width+10-this.config.markerRadius,l).build()),{height:Math.max(40,u+s.dimensions.height+this.config.padding*2),width:o+s.dimensions.width+10+this.config.markerRadius}}renderDiagram(e){let n=this.config.padding,r=0;for(const t of e){const i=this.renderRule(t,n);n+=i.height+this.config.verticalSeparation,r=Math.max(r,i.width)}return{width:r+this.config.padding*2,height:n+this.config.padding}}},c(M,"RailroadRenderer"),M),Y=c((e,n,r)=>{ne(e,n.height,n.width,r),e.attr("viewBox",`0 0 ${n.width} ${n.height}`)},"configureRailroadSvgSize"),ce={draw:c((e,n,r)=>{x.debug(`[Railroad] Rendering diagram
`+e);try{const t=le(n);t.attr("class","railroad-diagram");const i=P().railroad?.useMaxWidth??!0,o=X.getRules();if(x.debug(`[Railroad] Rendering ${o.length} rules`),o.length===0){x.warn("[Railroad] No rules to render"),Y(t,{height:100,width:200},i);return}Y(t,new J(t,N()).renderDiagram(o),i),x.debug("[Railroad] Render complete")}catch(t){throw x.error("[Railroad] Render error:",t),t}},"draw")}}));export{ce as i,de as n,fe as r,X as t};
