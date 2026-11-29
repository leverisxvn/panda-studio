import{h as k}from"./src-CBNlZdZv.js";import{J as z,Nt as K,S as b,k as Q,t as V,v as S}from"./vue.runtime.esm-bundler-CbrVR71E.js";import{n as W,t as ee}from"./_plugin-vue_export-helper-Dcu3xwkV.js";function te(l,t){const r=_(l),i=t.length;return Array.from({length:G},(s,a)=>({color:F(r+a,t,i),translateX:f(r*(a+1),c/10,1),translateY:f(r*(a+1),c/10,2),scale:1.2+f(r*(a+1),c/20)/10,rotate:f(r*(a+1),360,1)}))}function re(l,t){const r=_(l),i=t.length;return Array.from({length:I},(s,a)=>F(r%(a+1),t,i))}function ae(l,t){const r=_(l),i=t.length,s=Array.from({length:P},(e,n)=>F(r+n,t,i)),a=[];return a[0]=s[0],a[1]=s[1],a[2]=s[1],a[3]=s[2],a[4]=s[2],a[5]=s[3],a[6]=s[3],a[7]=s[0],a[8]=s[4],a}function le(l,t){const r=_(l),i=t.length,s=F(r,t,i),a=f(r,10,1),e=a<5?a+$/9:a,n=f(r,10,2),h=n<5?n+$/9:n;return{wrapperColor:s,faceColor:L(s),backgroundColor:F(r+13,t,i),wrapperTranslateX:e,wrapperTranslateY:h,wrapperRotate:f(r,360),wrapperScale:1+f(r,$/12)/10,isMouthOpen:y(r,2),isCircle:y(r,1),eyeSpread:f(r,5),mouthSpread:f(r,3),faceRotate:f(r,10,3),faceTranslateX:e>$/6?e/2:f(r,8,1),faceTranslateY:h>$/6?h/2:f(r,7,2)}}function ie(l,t){const r=_(l),i=t.length;return Array.from({length:R},(s,a)=>({color:F(r+a,t,i),translateX:f(r*(a+1),o/2-(a+17),1),translateY:f(r*(a+1),o/2-(a+17),2),rotate:f(r*(a+1),360),isSquare:y(r,2)}))}function se(l,t){const r=_(l),i=t.length;return Array.from({length:D},(s,a)=>F(r+a,t,i))}function ne(l={}){const{name:t="Clara Barton",colors:r=j,title:i=!1,square:s=!1,size:a="40px",variant:e="marble"}=l;return(E[e]||C)({name:t,colors:r,title:i,square:s,size:a})}var _,M,y,f,F,L,A,v,G,c,C,I,d,O,m,P,X,$,U,R,o,B,D,p,Y,j,E,oe=k((()=>{_=l=>{let t=0;for(let r=0;r<l.length;r++){const i=l.charCodeAt(r);t=(t<<5)-t+i,t=t&t}return Math.abs(t)},M=(l,t)=>Math.floor(l/Math.pow(10,t)%10),y=(l,t)=>!(M(l,t)%2),f=(l,t,r)=>{const i=l%t;return r&&M(l,r)%2===0?-i:i},F=(l,t,r)=>t[l%r],L=l=>{l.slice(0,1)==="#"&&(l=l.slice(1));const t=parseInt(l.substr(0,2),16),r=parseInt(l.substr(2,2),16),i=parseInt(l.substr(4,2),16);return(t*299+r*587+i*114)/1e3>=128?"#000000":"#FFFFFF"},A=0,v=()=>`boring-avatar-${++A}-${Date.now().toString(36)}`,G=3,c=80,C=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=te(t,r),n=v(),h=typeof a=="number"?`${a}px`:a,g=s?`<rect width="${c}" height="${c}" fill="#FFFFFF" />`:`<rect width="${c}" height="${c}" rx="160" fill="#FFFFFF" />`;return`<svg
  viewBox="0 0 ${c} ${c}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${h}"
  height="${h}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${c}" height="${c}">
    ${g}
  </mask>
  <g mask="url(#${n})">
    <rect width="${c}" height="${c}" fill="${e[0].color}" />
    <path
      filter="url(#filter_${n})"
      d="M32.414 59.35L50.376 70.5H72.5v-71H33.728L26.5 13.381l19.057 27.08L32.414 59.35z"
      fill="${e[1].color}"
      transform="translate(${e[1].translateX} ${e[1].translateY}) rotate(${e[1].rotate} ${c/2} ${c/2}) scale(${e[2].scale})"
    />
    <path
      filter="url(#filter_${n})"
      style="mix-blend-mode: overlay"
      d="M22.216 24L0 46.75l14.108 38.129L78 86l-3.081-59.276-22.378 4.005 12.972 20.186-23.35 27.395L22.215 24z"
      fill="${e[2].color}"
      transform="translate(${e[2].translateX} ${e[2].translateY}) rotate(${e[2].rotate} ${c/2} ${c/2}) scale(${e[2].scale})"
    />
  </g>
  <defs>
    <filter id="filter_${n}" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feFlood floodOpacity="0" result="BackgroundImageFix" />
      <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
      <feGaussianBlur stdDeviation="7" result="effect1_foregroundBlur" />
    </filter>
  </defs>
</svg>`},I=64,d=80,O=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=re(t,r),n=v(),h=typeof a=="number"?`${a}px`:a,g=s?`<rect width="${d}" height="${d}" fill="#FFFFFF" />`:`<rect width="${d}" height="${d}" rx="160" fill="#FFFFFF" />`,u=[],w=[[0,0],[20,0],[40,0],[60,0],[10,0],[30,0],[50,0],[70,0],[0,10],[0,20],[0,30],[0,40],[0,50],[0,60],[0,70],[20,10],[20,20],[20,30],[20,40],[20,50],[20,60],[20,70],[40,10],[40,20],[40,30],[40,40],[40,50],[40,60],[40,70],[60,10],[60,20],[60,30],[60,40],[60,50],[60,60],[60,70],[10,10],[10,20],[10,30],[10,40],[10,50],[10,60],[10,70],[30,10],[30,20],[30,30],[30,40],[30,50],[30,60],[30,70],[50,10],[50,20],[50,30],[50,40],[50,50],[50,60],[50,70],[70,10],[70,20],[70,30],[70,40],[70,50],[70,60],[70,70]];for(let x=0;x<w.length;x++){const[J,Z]=w[x];u.push(`    <rect x="${J}" y="${Z}" width="10" height="10" fill="${e[x]}" />`)}return`<svg
  viewBox="0 0 ${d} ${d}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${h}"
  height="${h}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${n}" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${d}" height="${d}">
    ${g}
  </mask>
  <g mask="url(#${n})">
${u.join(`
`)}
  </g>
</svg>`},m=90,P=5,X=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=ae(t,r),n=v(),h=typeof a=="number"?`${a}px`:a,g=s?`<rect width="${m}" height="${m}" fill="#FFFFFF" />`:`<rect width="${m}" height="${m}" rx="180" fill="#FFFFFF" />`;return`<svg
  viewBox="0 0 ${m} ${m}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${h}"
  height="${h}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${m}" height="${m}">
    ${g}
  </mask>
  <g mask="url(#${n})">
    <path d="M0 0h90v45H0z" fill="${e[0]}" />
    <path d="M0 45h90v45H0z" fill="${e[1]}" />
    <path d="M83 45a38 38 0 00-76 0h76z" fill="${e[2]}" />
    <path d="M83 45a38 38 0 01-76 0h76z" fill="${e[3]}" />
    <path d="M77 45a32 32 0 10-64 0h64z" fill="${e[4]}" />
    <path d="M77 45a32 32 0 11-64 0h64z" fill="${e[5]}" />
    <path d="M71 45a26 26 0 00-52 0h52z" fill="${e[6]}" />
    <path d="M71 45a26 26 0 01-52 0h52z" fill="${e[7]}" />
    <circle cx="45" cy="45" r="23" fill="${e[8]}" />
  </g>
</svg>`},$=36,U=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=le(t,r),n=v(),h=typeof a=="number"?`${a}px`:a,g=s?`<rect width="${$}" height="${$}" fill="#FFFFFF" />`:`<rect width="${$}" height="${$}" rx="72" fill="#FFFFFF" />`,u=e.isMouthOpen?`<path d="M15 ${19+e.mouthSpread}c2 1 4 1 6 0" stroke="${e.faceColor}" fill="none" stroke-linecap="round" />`:`<path d="M13,${19+e.mouthSpread} a1,0.75 0 0,0 10,0" fill="${e.faceColor}" />`,w=e.isCircle?$:$/6;return`<svg
  viewBox="0 0 ${$} ${$}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${h}"
  height="${h}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${$}" height="${$}">
    ${g}
  </mask>
  <g mask="url(#${n})">
    <rect width="${$}" height="${$}" fill="${e.backgroundColor}" />
    <rect
      x="0"
      y="0"
      width="${$}"
      height="${$}"
      transform="translate(${e.wrapperTranslateX} ${e.wrapperTranslateY}) rotate(${e.wrapperRotate} ${$/2} ${$/2}) scale(${e.wrapperScale})"
      fill="${e.wrapperColor}"
      rx="${w}"
    />
    <g transform="translate(${e.faceTranslateX} ${e.faceTranslateY}) rotate(${e.faceRotate} ${$/2} ${$/2})">
      ${u}
      <rect x="${14-e.eyeSpread}" y="14" width="1.5" height="2" rx="1" stroke="none" fill="${e.faceColor}" />
      <rect x="${20+e.eyeSpread}" y="14" width="1.5" height="2" rx="1" stroke="none" fill="${e.faceColor}" />
    </g>
  </g>
</svg>`},R=4,o=80,B=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=ie(t,r),n=v(),h=typeof a=="number"?`${a}px`:a,g=s?`<rect width="${o}" height="${o}" fill="#FFFFFF" />`:`<rect width="${o}" height="${o}" rx="160" fill="#FFFFFF" />`,u=e[1].isSquare?o:o/8;return`<svg
  viewBox="0 0 ${o} ${o}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${h}"
  height="${h}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${o}" height="${o}">
    ${g}
  </mask>
  <g mask="url(#${n})">
    <rect width="${o}" height="${o}" fill="${e[0].color}" />
    <rect
      x="10"
      y="30"
      width="${o}"
      height="${u}"
      fill="${e[1].color}"
      transform="translate(${e[1].translateX} ${e[1].translateY}) rotate(${e[1].rotate} ${o/2} ${o/2})"
    />
    <circle
      cx="${o/2}"
      cy="${o/2}"
      fill="${e[2].color}"
      r="${o/5}"
      transform="translate(${e[2].translateX} ${e[2].translateY})"
    />
    <line
      x1="0"
      y1="${o/2}"
      x2="${o}"
      y2="${o/2}"
      stroke-width="2"
      stroke="${e[3].color}"
      transform="translate(${e[3].translateX} ${e[3].translateY}) rotate(${e[3].rotate} ${o/2} ${o/2})"
    />
  </g>
</svg>`},D=4,p=80,Y=l=>{const{name:t,colors:r,title:i,square:s,size:a="40px"}=l,e=se(t,r),n=t.replace(/\s/g,""),h=v(),g=`gradient_paint0_linear_${n}_${h}`,u=`gradient_paint1_linear_${n}_${h}`,w=typeof a=="number"?`${a}px`:a,x=s?`<rect width="${p}" height="${p}" fill="#FFFFFF" />`:`<rect width="${p}" height="${p}" rx="160" fill="#FFFFFF" />`;return`<svg
  viewBox="0 0 ${p} ${p}"
  fill="none"
  role="img"
  xmlns="http://www.w3.org/2000/svg"
  width="${w}"
  height="${w}"
>
  ${i?`<title>${t}</title>`:""}
  <mask id="${h}" maskUnits="userSpaceOnUse" x="0" y="0" width="${p}" height="${p}">
    ${x}
  </mask>
  <g mask="url(#${h})">
    <path fill="url(#${g})" d="M0 0h80v40H0z" />
    <path fill="url(#${u})" d="M0 40h80v40H0z" />
  </g>
  <defs>
    <linearGradient id="${g}" x1="${p/2}" y1="0" x2="${p/2}" y2="${p/2}" gradientUnits="userSpaceOnUse">
      <stop stop-color="${e[0]}" />
      <stop offset="1" stop-color="${e[1]}" />
    </linearGradient>
    <linearGradient id="${u}" x1="${p/2}" y1="${p/2}" x2="${p/2}" y2="${p}" gradientUnits="userSpaceOnUse">
      <stop stop-color="${e[2]}" />
      <stop offset="1" stop-color="${e[3]}" />
    </linearGradient>
  </defs>
</svg>`},j=["#92A1C6","#146A7C","#F0AB3D","#C271B4","#C20D90"],E={marble:C,pixel:O,ring:X,beam:U,bauhaus:B,sunset:Y,geometric:U,abstract:B}})),q,T,N,H=k((()=>{V(),oe(),q=["src"],T=["innerHTML"],N=Q({__name:"ProfileAvatar",props:{name:{},avatar:{},size:{default:24}},setup(l){const t=l,r=S(()=>t.name||"default"),i=S(()=>ne({name:t.avatar?.seed||r.value,variant:"beam",size:t.size})),s=S(()=>({width:`${t.size}px`,height:`${t.size}px`,flexBasis:`${t.size}px`}));return(a,e)=>(z(),b("span",{class:"profile-avatar-view",style:K(s.value)},[l.avatar?.type==="image"&&l.avatar.dataUrl?(z(),b("img",{key:0,class:"profile-avatar-image",src:l.avatar.dataUrl,alt:"",draggable:"false"},null,8,q)):(z(),b("span",{key:1,class:"profile-avatar-svg",innerHTML:i.value},null,8,T))],4))}})})),$e=k((()=>{})),he,de=k((()=>{H(),H(),$e(),W(),he=ee(N,[["__scopeId","data-v-33033984"]])}));export{ne as i,de as n,oe as r,he as t};
