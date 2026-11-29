import{h as Qe,m as Pt,y as pt}from"./src-CBNlZdZv.js";import{n as f,r as Ke}from"./chunk-Y2CYZVJY-DYPKwUd4.js";import{$ as ti,Bt as ot,Ht as ei,It as ii,Mt as si,Nt as ni,Ot as ri,Rt as ai,Y as ie,Z as se,_t as oi,at as ci,dt as ne,et as li,ht as re,it as ui,jt as wt,lt as ae,nt as di,pt as oe,q as fi,rt as hi,st as ce,t as mi,tt as ki,zt as yi}from"./src-L7UDyvLE.js";import{U as gi,W as pi,a as Ti,c as vi,j as xi,q as bi,s as _i,v as wi,w as Di,x as kt,y as Si}from"./chunk-DU6HZSFF-5-YdOHap.js";import{t as Ci}from"./dist-C_GXZBMy.js";import{_ as Mi,d as Ei}from"./chunk-75Z2AOVW-DKvjVe_t.js";var Yi=Pt(((t,s,a)=>{(function(i,e){typeof t=="object"&&typeof s<"u"?s.exports=e():typeof define=="function"&&define.amd?define(e):(i=typeof globalThis<"u"?globalThis:i||self).dayjs_plugin_isoWeek=e()})(a,(function(){"use strict";var i="day";return function(e,y,x){var L=function(A){return A.add(4-A.isoWeekday(),i)},w=y.prototype;w.isoWeekYear=function(){return L(this).year()},w.isoWeek=function(A){if(!this.$utils().u(A))return this.add(7*(A-this.isoWeek()),i);var Y,O,P,z,N=L(this),S=(Y=this.isoWeekYear(),O=this.$u,P=(O?x.utc:x)().year(Y).startOf("year"),z=4-P.isoWeekday(),P.isoWeekday()>4&&(z+=7),P.add(z,i));return N.diff(S,"week")+1},w.isoWeekday=function(A){return this.$utils().u(A)?this.day()||7:this.day(this.day()%7?A:A-7)};var W=w.startOf;w.startOf=function(A,Y){var O=this.$utils(),P=!!O.u(Y)||Y;return O.p(A)==="isoweek"?P?this.date(this.date()-(this.isoWeekday()-1)).startOf("day"):this.date(this.date()-1-(this.isoWeekday()-1)+7).endOf("day"):W.bind(this)(A,Y)}}}))})),Ii=Pt(((t,s,a)=>{(function(i,e){typeof t=="object"&&typeof s<"u"?s.exports=e():typeof define=="function"&&define.amd?define(e):(i=typeof globalThis<"u"?globalThis:i||self).dayjs_plugin_customParseFormat=e()})(a,(function(){"use strict";var i={LTS:"h:mm:ss A",LT:"h:mm A",L:"MM/DD/YYYY",LL:"MMMM D, YYYY",LLL:"MMMM D, YYYY h:mm A",LLLL:"dddd, MMMM D, YYYY h:mm A"},e=/(\[[^[]*\])|([-_:/.,()\s]+)|(A|a|Q|YYYY|YY?|ww?|MM?M?M?|Do|DD?|hh?|HH?|mm?|ss?|S{1,3}|z|ZZ?)/g,y=/\d/,x=/\d\d/,L=/\d\d?/,w=/\d*[^-_:/,()\s\d]+/,W={},A=function(_){return(_=+_)+(_>68?1900:2e3)},Y=function(_){return function(C){this[_]=+C}},O=[/[+-]\d\d:?(\d\d)?|Z/,function(_){(this.zone||(this.zone={})).offset=(function(C){if(!C||C==="Z")return 0;var V=C.match(/([+-]|\d\d)/g),F=60*V[1]+(+V[2]||0);return F===0?0:V[0]==="+"?-F:F})(_)}],P=function(_){var C=W[_];return C&&(C.indexOf?C:C.s.concat(C.f))},z=function(_,C){var V,F=W.meridiem;if(F){for(var H=1;H<=24;H+=1)if(_.indexOf(F(H,0,C))>-1){V=H>12;break}}else V=_===(C?"pm":"PM");return V},N={A:[w,function(_){this.afternoon=z(_,!1)}],a:[w,function(_){this.afternoon=z(_,!0)}],Q:[y,function(_){this.month=3*(_-1)+1}],S:[y,function(_){this.milliseconds=100*+_}],SS:[x,function(_){this.milliseconds=10*+_}],SSS:[/\d{3}/,function(_){this.milliseconds=+_}],s:[L,Y("seconds")],ss:[L,Y("seconds")],m:[L,Y("minutes")],mm:[L,Y("minutes")],H:[L,Y("hours")],h:[L,Y("hours")],HH:[L,Y("hours")],hh:[L,Y("hours")],D:[L,Y("day")],DD:[x,Y("day")],Do:[w,function(_){var C=W.ordinal,V=_.match(/\d+/);if(this.day=V[0],C)for(var F=1;F<=31;F+=1)C(F).replace(/\[|\]/g,"")===_&&(this.day=F)}],w:[L,Y("week")],ww:[x,Y("week")],M:[L,Y("month")],MM:[x,Y("month")],MMM:[w,function(_){var C=P("months"),V=(P("monthsShort")||C.map((function(F){return F.slice(0,3)}))).indexOf(_)+1;if(V<1)throw new Error;this.month=V%12||V}],MMMM:[w,function(_){var C=P("months").indexOf(_)+1;if(C<1)throw new Error;this.month=C%12||C}],Y:[/[+-]?\d+/,Y("year")],YY:[x,function(_){this.year=A(_)}],YYYY:[/\d{4}/,Y("year")],Z:O,ZZ:O};function S(_){for(var C=_,V=W&&W.formats,F=(_=C.replace(/(\[[^\]]+])|(LTS?|l{1,4}|L{1,4})/g,(function(g,n,c){var u=c&&c.toUpperCase();return n||V[c]||i[c]||V[u].replace(/(\[[^\]]+])|(MMMM|MM|DD|dddd)/g,(function(h,d,v){return d||v.slice(1)}))}))).match(e),H=F.length,j=0;j<H;j+=1){var I=F[j],p=N[I],k=p&&p[0],m=p&&p[1];F[j]=m?{regex:k,parser:m}:I.replace(/^\[|\]$/g,"")}return function(g){for(var n={},c=0,u=0;c<H;c+=1){var h=F[c];if(typeof h=="string")u+=h.length;else{var d=h.regex,v=h.parser,r=g.slice(u),b=d.exec(r)[0];v.call(n,b),g=g.replace(b,"")}}return(function(o){var l=o.afternoon;if(l!==void 0){var T=o.hours;l?T<12&&(o.hours+=12):T===12&&(o.hours=0),delete o.afternoon}})(n),n}}return function(_,C,V){V.p.customParseFormat=!0,_&&_.parseTwoDigitYear&&(A=_.parseTwoDigitYear);var F=C.prototype,H=F.parse;F.parse=function(j){var I=j.date,p=j.utc,k=j.args;this.$u=p;var m=k[1];if(typeof m=="string"){var g=k[2]===!0,n=k[3]===!0,c=g||n,u=k[2];n&&(u=k[2]),W=this.$locale(),!g&&u&&(W=V.Ls[u]),this.$d=(function(r,b,o,l){try{if(["x","X"].indexOf(b)>-1)return new Date((b==="X"?1e3:1)*r);var T=S(b)(r),M=T.year,E=T.month,$=T.day,G=T.hours,D=T.minutes,J=T.seconds,rt=T.milliseconds,ht=T.zone,bt=T.week,gt=new Date,mt=$||(M||E?1:gt.getDate()),B=M||gt.getFullYear(),it=0;M&&!E||(it=E>0?E-1:gt.getMonth());var U,X=G||0,at=D||0,K=J||0,st=rt||0;return ht?new Date(Date.UTC(B,it,mt,X,at,K,st+60*ht.offset*1e3)):o?new Date(Date.UTC(B,it,mt,X,at,K,st)):(U=new Date(B,it,mt,X,at,K,st),bt&&(U=l(U).week(bt).toDate()),U)}catch{return new Date("")}})(I,m,p,V),this.init(),u&&u!==!0&&(this.$L=this.locale(u).$L),c&&I!=this.format(m)&&(this.$d=new Date("")),W={}}else if(m instanceof Array)for(var h=m.length,d=1;d<=h;d+=1){k[1]=m[d-1];var v=V.apply(this,k);if(v.isValid()){this.$d=v.$d,this.$L=v.$L,this.init();break}d===h&&(this.$d=new Date(""))}else H.call(this,j)}}}))})),$i=Pt(((t,s,a)=>{(function(i,e){typeof t=="object"&&typeof s<"u"?s.exports=e():typeof define=="function"&&define.amd?define(e):(i=typeof globalThis<"u"?globalThis:i||self).dayjs_plugin_advancedFormat=e()})(a,(function(){"use strict";return function(i,e){var y=e.prototype,x=y.format;y.format=function(L){var w=this,W=this.$locale();if(!this.isValid())return x.bind(this)(L);var A=this.$utils(),Y=(L||"YYYY-MM-DDTHH:mm:ssZ").replace(/\[([^\]]+)]|Q|wo|ww|w|WW|W|zzz|z|gggg|GGGG|Do|X|x|k{1,2}|S/g,(function(O){switch(O){case"Q":return Math.ceil((w.$M+1)/3);case"Do":return W.ordinal(w.$D);case"gggg":return w.weekYear();case"GGGG":return w.isoWeekYear();case"wo":return W.ordinal(w.week(),"W");case"w":case"ww":return A.s(w.week(),O==="w"?1:2,"0");case"W":case"WW":return A.s(w.isoWeek(),O==="W"?1:2,"0");case"k":case"kk":return A.s(String(w.$H===0?24:w.$H),O==="k"?1:2,"0");case"X":return Math.floor(w.$d.getTime()/1e3);case"x":return w.$d.getTime();case"z":return"["+w.offsetName()+"]";case"zzz":return"["+w.offsetName("long")+"]";default:return O}}));return x.bind(this)(Y)}}}))})),Li=Pt(((t,s,a)=>{(function(i,e){typeof t=="object"&&typeof s<"u"?s.exports=e():typeof define=="function"&&define.amd?define(e):(i=typeof globalThis<"u"?globalThis:i||self).dayjs_plugin_duration=e()})(a,(function(){"use strict";var i,e,y=1e3,x=6e4,L=36e5,w=864e5,W=31536e6,A=2628e6,Y=/^(-|\+)?P(?:([-+]?[0-9,.]*)Y)?(?:([-+]?[0-9,.]*)M)?(?:([-+]?[0-9,.]*)W)?(?:([-+]?[0-9,.]*)D)?(?:T(?:([-+]?[0-9,.]*)H)?(?:([-+]?[0-9,.]*)M)?(?:([-+]?[0-9,.]*)S)?)?$/,O=/\[([^\]]+)]|YYYY|YY|Y|M{1,2}|D{1,2}|H{1,2}|m{1,2}|s{1,2}|SSS/g,P={years:W,months:A,days:w,hours:L,minutes:x,seconds:y,milliseconds:1,weeks:6048e5},z=function(I){return I instanceof H},N=function(I,p,k){return new H(I,k,p.$l)},S=function(I){return e.p(I)+"s"},_=function(I){return I<0},C=function(I){return _(I)?Math.ceil(I):Math.floor(I)},V=function(I){return Math.abs(I)},F=function(I,p){return I?_(I)?{negative:!0,format:""+V(I)+p}:{negative:!1,format:""+I+p}:{negative:!1,format:""}},H=(function(){function I(k,m,g){var n=this;if(this.$d={},this.$l=g,k===void 0&&(this.$ms=0,this.parseFromMilliseconds()),m)return N(k*P[S(m)],this);if(typeof k=="number")return this.$ms=k,this.parseFromMilliseconds(),this;if(typeof k=="object")return Object.keys(k).forEach((function(h){n.$d[S(h)]=k[h]})),this.calMilliseconds(),this;if(typeof k=="string"){var c=k.match(Y);if(c){var u=c.slice(2).map((function(h){return h!=null?Number(h):0}));return this.$d.years=u[0],this.$d.months=u[1],this.$d.weeks=u[2],this.$d.days=u[3],this.$d.hours=u[4],this.$d.minutes=u[5],this.$d.seconds=u[6],this.calMilliseconds(),this}}return this}var p=I.prototype;return p.calMilliseconds=function(){var k=this;this.$ms=Object.keys(this.$d).reduce((function(m,g){return m+(k.$d[g]||0)*P[g]}),0)},p.parseFromMilliseconds=function(){var k=this.$ms;this.$d.years=C(k/W),k%=W,this.$d.months=C(k/A),k%=A,this.$d.days=C(k/w),k%=w,this.$d.hours=C(k/L),k%=L,this.$d.minutes=C(k/x),k%=x,this.$d.seconds=C(k/y),k%=y,this.$d.milliseconds=k},p.toISOString=function(){var k=F(this.$d.years,"Y"),m=F(this.$d.months,"M"),g=+this.$d.days||0;this.$d.weeks&&(g+=7*this.$d.weeks);var n=F(g,"D"),c=F(this.$d.hours,"H"),u=F(this.$d.minutes,"M"),h=this.$d.seconds||0;this.$d.milliseconds&&(h+=this.$d.milliseconds/1e3,h=Math.round(1e3*h)/1e3);var d=F(h,"S"),v=k.negative||m.negative||n.negative||c.negative||u.negative||d.negative,r=c.format||u.format||d.format?"T":"",b=(v?"-":"")+"P"+k.format+m.format+n.format+r+c.format+u.format+d.format;return b==="P"||b==="-P"?"P0D":b},p.toJSON=function(){return this.toISOString()},p.format=function(k){var m=k||"YYYY-MM-DDTHH:mm:ss",g={Y:this.$d.years,YY:e.s(this.$d.years,2,"0"),YYYY:e.s(this.$d.years,4,"0"),M:this.$d.months,MM:e.s(this.$d.months,2,"0"),D:this.$d.days,DD:e.s(this.$d.days,2,"0"),H:this.$d.hours,HH:e.s(this.$d.hours,2,"0"),m:this.$d.minutes,mm:e.s(this.$d.minutes,2,"0"),s:this.$d.seconds,ss:e.s(this.$d.seconds,2,"0"),SSS:e.s(this.$d.milliseconds,3,"0")};return m.replace(O,(function(n,c){return c||String(g[n])}))},p.as=function(k){return this.$ms/P[S(k)]},p.get=function(k){var m=this.$ms,g=S(k);return g==="milliseconds"?m%=1e3:m=g==="weeks"?C(m/P[g]):this.$d[g],m||0},p.add=function(k,m,g){var n=m?k*P[S(m)]:z(k)?k.$ms:N(k,this).$ms;return N(this.$ms+n*(g?-1:1),this)},p.subtract=function(k,m){return this.add(k,m,!0)},p.locale=function(k){var m=this.clone();return m.$l=k,m},p.clone=function(){return N(this.$ms,this)},p.humanize=function(k){return i().add(this.$ms,"ms").locale(this.$l).fromNow(!k)},p.valueOf=function(){return this.asMilliseconds()},p.milliseconds=function(){return this.get("milliseconds")},p.asMilliseconds=function(){return this.as("milliseconds")},p.seconds=function(){return this.get("seconds")},p.asSeconds=function(){return this.as("seconds")},p.minutes=function(){return this.get("minutes")},p.asMinutes=function(){return this.as("minutes")},p.hours=function(){return this.get("hours")},p.asHours=function(){return this.as("hours")},p.days=function(){return this.get("days")},p.asDays=function(){return this.as("days")},p.weeks=function(){return this.get("weeks")},p.asWeeks=function(){return this.as("weeks")},p.months=function(){return this.get("months")},p.asMonths=function(){return this.as("months")},p.years=function(){return this.get("years")},p.asYears=function(){return this.as("years")},I})(),j=function(I,p,k){return I.add(p.years()*k,"y").add(p.months()*k,"M").add(p.days()*k,"d").add(p.hours()*k,"h").add(p.minutes()*k,"m").add(p.seconds()*k,"s").add(p.milliseconds()*k,"ms")};return function(I,p,k){i=k,e=k().$utils(),k.duration=function(n,c){return N(n,{$l:k.locale()},c)},k.isDuration=z;var m=p.prototype.add,g=p.prototype.subtract;p.prototype.add=function(n,c){return z(n)?j(this,n,1):m.bind(this)(n,c)},p.prototype.subtract=function(n,c){return z(n)?j(this,n,-1):g.bind(this)(n,c)}}}))}));function zt(t,s,a){let i=!0;for(;i;)i=!1,a.forEach(function(e){const y="^\\s*"+e+"\\s*$",x=new RegExp(y);t[0].match(x)&&(s[e]=!0,t.shift(1),i=!0)})}var le,q,ue,de,fe,he,Dt,me,Rt,Q,St,Ct,Mt,ct,lt,Et,Yt,Tt,ut,It,Ht,$t,dt,yt,Lt,At,vt,Ft,ke,ye,ge,pe,Te,ve,xe,be,_e,we,De,Se,Ce,Me,Ee,Ye,Bt,Ie,$e,Le,Ae,Fe,Oe,We,Ve,jt,Pe,Ne,ze,qt,Re,Ot,Gt,Xt,xt,ft,He,Be,Ut,Wt,R,Zt,je,nt,qe,Jt,Ge,Qt,Xe,Kt,Ue,Ze,te,Je,et,Vt,Ai,Fi=Qe((()=>{Ei(),xi(),yi(),Ke(),le=Ci(),q=pt(ei(),1),ue=pt(Yi(),1),de=pt(Ii(),1),fe=pt($i(),1),he=pt(Li(),1),mi(),Dt=(function(){var t=f(function(n,c,u,h){for(u=u||{},h=n.length;h--;u[n[h]]=c);return u},"o"),s=[6,8,10,12,13,14,15,16,17,18,20,21,22,23,24,25,26,27,28,29,30,31,33,35,36,38,40],a=[1,26],i=[1,27],e=[1,28],y=[1,29],x=[1,30],L=[1,31],w=[1,32],W=[1,33],A=[1,34],Y=[1,9],O=[1,10],P=[1,11],z=[1,12],N=[1,13],S=[1,14],_=[1,15],C=[1,16],V=[1,19],F=[1,20],H=[1,21],j=[1,22],I=[1,23],p=[1,25],k=[1,35],m={trace:f(function(){},"trace"),yy:{},symbols_:{error:2,start:3,gantt:4,document:5,EOF:6,line:7,SPACE:8,statement:9,NL:10,weekday:11,weekday_monday:12,weekday_tuesday:13,weekday_wednesday:14,weekday_thursday:15,weekday_friday:16,weekday_saturday:17,weekday_sunday:18,weekend:19,weekend_friday:20,weekend_saturday:21,dateFormat:22,inclusiveEndDates:23,topAxis:24,axisFormat:25,tickInterval:26,excludes:27,includes:28,todayMarker:29,title:30,acc_title:31,acc_title_value:32,acc_descr:33,acc_descr_value:34,acc_descr_multiline_value:35,section:36,clickStatement:37,taskTxt:38,taskData:39,click:40,callbackname:41,callbackargs:42,href:43,clickStatementDebug:44,$accept:0,$end:1},terminals_:{2:"error",4:"gantt",6:"EOF",8:"SPACE",10:"NL",12:"weekday_monday",13:"weekday_tuesday",14:"weekday_wednesday",15:"weekday_thursday",16:"weekday_friday",17:"weekday_saturday",18:"weekday_sunday",20:"weekend_friday",21:"weekend_saturday",22:"dateFormat",23:"inclusiveEndDates",24:"topAxis",25:"axisFormat",26:"tickInterval",27:"excludes",28:"includes",29:"todayMarker",30:"title",31:"acc_title",32:"acc_title_value",33:"acc_descr",34:"acc_descr_value",35:"acc_descr_multiline_value",36:"section",38:"taskTxt",39:"taskData",40:"click",41:"callbackname",42:"callbackargs",43:"href"},productions_:[0,[3,3],[5,0],[5,2],[7,2],[7,1],[7,1],[7,1],[11,1],[11,1],[11,1],[11,1],[11,1],[11,1],[11,1],[19,1],[19,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[9,2],[9,2],[9,1],[9,1],[9,1],[9,2],[37,2],[37,3],[37,3],[37,4],[37,3],[37,4],[37,2],[44,2],[44,3],[44,3],[44,4],[44,3],[44,4],[44,2]],performAction:f(function(c,u,h,d,v,r,b){var o=r.length-1;switch(v){case 1:return r[o-1];case 2:this.$=[];break;case 3:r[o-1].push(r[o]),this.$=r[o-1];break;case 4:case 5:this.$=r[o];break;case 6:case 7:this.$=[];break;case 8:d.setWeekday("monday");break;case 9:d.setWeekday("tuesday");break;case 10:d.setWeekday("wednesday");break;case 11:d.setWeekday("thursday");break;case 12:d.setWeekday("friday");break;case 13:d.setWeekday("saturday");break;case 14:d.setWeekday("sunday");break;case 15:d.setWeekend("friday");break;case 16:d.setWeekend("saturday");break;case 17:d.setDateFormat(r[o].substr(11)),this.$=r[o].substr(11);break;case 18:d.enableInclusiveEndDates(),this.$=r[o].substr(18);break;case 19:d.TopAxis(),this.$=r[o].substr(8);break;case 20:d.setAxisFormat(r[o].substr(11)),this.$=r[o].substr(11);break;case 21:d.setTickInterval(r[o].substr(13)),this.$=r[o].substr(13);break;case 22:d.setExcludes(r[o].substr(9)),this.$=r[o].substr(9);break;case 23:d.setIncludes(r[o].substr(9)),this.$=r[o].substr(9);break;case 24:d.setTodayMarker(r[o].substr(12)),this.$=r[o].substr(12);break;case 27:d.setDiagramTitle(r[o].substr(6)),this.$=r[o].substr(6);break;case 28:this.$=r[o].trim(),d.setAccTitle(this.$);break;case 29:case 30:this.$=r[o].trim(),d.setAccDescription(this.$);break;case 31:d.addSection(r[o].substr(8)),this.$=r[o].substr(8);break;case 33:d.addTask(r[o-1],r[o]),this.$="task";break;case 34:this.$=r[o-1],d.setClickEvent(r[o-1],r[o],null);break;case 35:this.$=r[o-2],d.setClickEvent(r[o-2],r[o-1],r[o]);break;case 36:this.$=r[o-2],d.setClickEvent(r[o-2],r[o-1],null),d.setLink(r[o-2],r[o]);break;case 37:this.$=r[o-3],d.setClickEvent(r[o-3],r[o-2],r[o-1]),d.setLink(r[o-3],r[o]);break;case 38:this.$=r[o-2],d.setClickEvent(r[o-2],r[o],null),d.setLink(r[o-2],r[o-1]);break;case 39:this.$=r[o-3],d.setClickEvent(r[o-3],r[o-1],r[o]),d.setLink(r[o-3],r[o-2]);break;case 40:this.$=r[o-1],d.setLink(r[o-1],r[o]);break;case 41:case 47:this.$=r[o-1]+" "+r[o];break;case 42:case 43:case 45:this.$=r[o-2]+" "+r[o-1]+" "+r[o];break;case 44:case 46:this.$=r[o-3]+" "+r[o-2]+" "+r[o-1]+" "+r[o]}},"anonymous"),table:[{3:1,4:[1,2]},{1:[3]},t(s,[2,2],{5:3}),{6:[1,4],7:5,8:[1,6],9:7,10:[1,8],11:17,12:a,13:i,14:e,15:y,16:x,17:L,18:w,19:18,20:W,21:A,22:Y,23:O,24:P,25:z,26:N,27:S,28:_,29:C,30:V,31:F,33:H,35:j,36:I,37:24,38:p,40:k},t(s,[2,7],{1:[2,1]}),t(s,[2,3]),{9:36,11:17,12:a,13:i,14:e,15:y,16:x,17:L,18:w,19:18,20:W,21:A,22:Y,23:O,24:P,25:z,26:N,27:S,28:_,29:C,30:V,31:F,33:H,35:j,36:I,37:24,38:p,40:k},t(s,[2,5]),t(s,[2,6]),t(s,[2,17]),t(s,[2,18]),t(s,[2,19]),t(s,[2,20]),t(s,[2,21]),t(s,[2,22]),t(s,[2,23]),t(s,[2,24]),t(s,[2,25]),t(s,[2,26]),t(s,[2,27]),{32:[1,37]},{34:[1,38]},t(s,[2,30]),t(s,[2,31]),t(s,[2,32]),{39:[1,39]},t(s,[2,8]),t(s,[2,9]),t(s,[2,10]),t(s,[2,11]),t(s,[2,12]),t(s,[2,13]),t(s,[2,14]),t(s,[2,15]),t(s,[2,16]),{41:[1,40],43:[1,41]},t(s,[2,4]),t(s,[2,28]),t(s,[2,29]),t(s,[2,33]),t(s,[2,34],{42:[1,42],43:[1,43]}),t(s,[2,40],{41:[1,44]}),t(s,[2,35],{43:[1,45]}),t(s,[2,36]),t(s,[2,38],{42:[1,46]}),t(s,[2,37]),t(s,[2,39])],defaultActions:{},parseError:f(function(c,u){if(u.recoverable)this.trace(c);else{var h=new Error(c);throw h.hash=u,h}},"parseError"),parse:f(function(c){var u=this,h=[0],d=[],v=[null],r=[],b=this.table,o="",l=0,T=0,M=0,E=2,$=1,G=r.slice.call(arguments,1),D=Object.create(this.lexer),J={yy:{}};for(var rt in this.yy)Object.prototype.hasOwnProperty.call(this.yy,rt)&&(J.yy[rt]=this.yy[rt]);D.setInput(c,J.yy),J.yy.lexer=D,J.yy.parser=this,typeof D.yylloc>"u"&&(D.yylloc={});var ht=D.yylloc;r.push(ht);var bt=D.options&&D.options.ranges;typeof J.yy.parseError=="function"?this.parseError=J.yy.parseError:this.parseError=Object.getPrototypeOf(this).parseError;function gt(Z){h.length=h.length-2*Z,v.length=v.length-Z,r.length=r.length-Z}f(gt,"popStack");function mt(){var Z=d.pop()||D.lex()||$;return typeof Z!="number"&&(Z instanceof Array&&(d=Z,Z=d.pop()),Z=u.symbols_[Z]||Z),Z}f(mt,"lex");for(var B,it,U,X,at,K={},st,tt,ee,_t;;){if(U=h[h.length-1],this.defaultActions[U]?X=this.defaultActions[U]:((B===null||typeof B>"u")&&(B=mt()),X=b[U]&&b[U][B]),typeof X>"u"||!X.length||!X[0]){var Nt="";_t=[];for(st in b[U])this.terminals_[st]&&st>E&&_t.push("'"+this.terminals_[st]+"'");D.showPosition?Nt="Parse error on line "+(l+1)+`:
`+D.showPosition()+`
Expecting `+_t.join(", ")+", got '"+(this.terminals_[B]||B)+"'":Nt="Parse error on line "+(l+1)+": Unexpected "+(B==$?"end of input":"'"+(this.terminals_[B]||B)+"'"),this.parseError(Nt,{text:D.match,token:this.terminals_[B]||B,line:D.yylineno,loc:ht,expected:_t})}if(X[0]instanceof Array&&X.length>1)throw new Error("Parse Error: multiple actions possible at state: "+U+", token: "+B);switch(X[0]){case 1:h.push(B),v.push(D.yytext),r.push(D.yylloc),h.push(X[1]),B=null,it?(B=it,it=null):(T=D.yyleng,o=D.yytext,l=D.yylineno,ht=D.yylloc,M>0&&M--);break;case 2:if(tt=this.productions_[X[1]][1],K.$=v[v.length-tt],K._$={first_line:r[r.length-(tt||1)].first_line,last_line:r[r.length-1].last_line,first_column:r[r.length-(tt||1)].first_column,last_column:r[r.length-1].last_column},bt&&(K._$.range=[r[r.length-(tt||1)].range[0],r[r.length-1].range[1]]),at=this.performAction.apply(K,[o,T,l,J.yy,X[1],v,r].concat(G)),typeof at<"u")return at;tt&&(h=h.slice(0,-1*tt*2),v=v.slice(0,-1*tt),r=r.slice(0,-1*tt)),h.push(this.productions_[X[1]][0]),v.push(K.$),r.push(K._$),ee=b[h[h.length-2]][h[h.length-1]],h.push(ee);break;case 3:return!0}}return!0},"parse")};m.lexer=(function(){return{EOF:1,parseError:f(function(c,u){if(this.yy.parser)this.yy.parser.parseError(c,u);else throw new Error(c)},"parseError"),setInput:f(function(n,c){return this.yy=c||this.yy||{},this._input=n,this._more=this._backtrack=this.done=!1,this.yylineno=this.yyleng=0,this.yytext=this.matched=this.match="",this.conditionStack=["INITIAL"],this.yylloc={first_line:1,first_column:0,last_line:1,last_column:0},this.options.ranges&&(this.yylloc.range=[0,0]),this.offset=0,this},"setInput"),input:f(function(){var n=this._input[0];return this.yytext+=n,this.yyleng++,this.offset++,this.match+=n,this.matched+=n,n.match(/(?:\r\n?|\n).*/g)?(this.yylineno++,this.yylloc.last_line++):this.yylloc.last_column++,this.options.ranges&&this.yylloc.range[1]++,this._input=this._input.slice(1),n},"input"),unput:f(function(n){var c=n.length,u=n.split(/(?:\r\n?|\n)/g);this._input=n+this._input,this.yytext=this.yytext.substr(0,this.yytext.length-c),this.offset-=c;var h=this.match.split(/(?:\r\n?|\n)/g);this.match=this.match.substr(0,this.match.length-1),this.matched=this.matched.substr(0,this.matched.length-1),u.length-1&&(this.yylineno-=u.length-1);var d=this.yylloc.range;return this.yylloc={first_line:this.yylloc.first_line,last_line:this.yylineno+1,first_column:this.yylloc.first_column,last_column:u?(u.length===h.length?this.yylloc.first_column:0)+h[h.length-u.length].length-u[0].length:this.yylloc.first_column-c},this.options.ranges&&(this.yylloc.range=[d[0],d[0]+this.yyleng-c]),this.yyleng=this.yytext.length,this},"unput"),more:f(function(){return this._more=!0,this},"more"),reject:f(function(){if(this.options.backtrack_lexer)this._backtrack=!0;else return this.parseError("Lexical error on line "+(this.yylineno+1)+`. You can only invoke reject() in the lexer when the lexer is of the backtracking persuasion (options.backtrack_lexer = true).
`+this.showPosition(),{text:"",token:null,line:this.yylineno});return this},"reject"),less:f(function(n){this.unput(this.match.slice(n))},"less"),pastInput:f(function(){var n=this.matched.substr(0,this.matched.length-this.match.length);return(n.length>20?"...":"")+n.substr(-20).replace(/\n/g,"")},"pastInput"),upcomingInput:f(function(){var n=this.match;return n.length<20&&(n+=this._input.substr(0,20-n.length)),(n.substr(0,20)+(n.length>20?"...":"")).replace(/\n/g,"")},"upcomingInput"),showPosition:f(function(){var n=this.pastInput(),c=new Array(n.length+1).join("-");return n+this.upcomingInput()+`
`+c+"^"},"showPosition"),test_match:f(function(n,c){var u,h,d;if(this.options.backtrack_lexer&&(d={yylineno:this.yylineno,yylloc:{first_line:this.yylloc.first_line,last_line:this.last_line,first_column:this.yylloc.first_column,last_column:this.yylloc.last_column},yytext:this.yytext,match:this.match,matches:this.matches,matched:this.matched,yyleng:this.yyleng,offset:this.offset,_more:this._more,_input:this._input,yy:this.yy,conditionStack:this.conditionStack.slice(0),done:this.done},this.options.ranges&&(d.yylloc.range=this.yylloc.range.slice(0))),h=n[0].match(/(?:\r\n?|\n).*/g),h&&(this.yylineno+=h.length),this.yylloc={first_line:this.yylloc.last_line,last_line:this.yylineno+1,first_column:this.yylloc.last_column,last_column:h?h[h.length-1].length-h[h.length-1].match(/\r?\n?/)[0].length:this.yylloc.last_column+n[0].length},this.yytext+=n[0],this.match+=n[0],this.matches=n,this.yyleng=this.yytext.length,this.options.ranges&&(this.yylloc.range=[this.offset,this.offset+=this.yyleng]),this._more=!1,this._backtrack=!1,this._input=this._input.slice(n[0].length),this.matched+=n[0],u=this.performAction.call(this,this.yy,this,c,this.conditionStack[this.conditionStack.length-1]),this.done&&this._input&&(this.done=!1),u)return u;if(this._backtrack){for(var v in d)this[v]=d[v];return!1}return!1},"test_match"),next:f(function(){if(this.done)return this.EOF;this._input||(this.done=!0);var n,c,u,h;this._more||(this.yytext="",this.match="");for(var d=this._currentRules(),v=0;v<d.length;v++)if(u=this._input.match(this.rules[d[v]]),u&&(!c||u[0].length>c[0].length)){if(c=u,h=v,this.options.backtrack_lexer){if(n=this.test_match(u,d[v]),n!==!1)return n;if(this._backtrack){c=!1;continue}else return!1}else if(!this.options.flex)break}return c?(n=this.test_match(c,d[h]),n!==!1?n:!1):this._input===""?this.EOF:this.parseError("Lexical error on line "+(this.yylineno+1)+`. Unrecognized text.
`+this.showPosition(),{text:"",token:null,line:this.yylineno})},"next"),lex:f(function(){var c=this.next();return c||this.lex()},"lex"),begin:f(function(c){this.conditionStack.push(c)},"begin"),popState:f(function(){return this.conditionStack.length-1>0?this.conditionStack.pop():this.conditionStack[0]},"popState"),_currentRules:f(function(){return this.conditionStack.length&&this.conditionStack[this.conditionStack.length-1]?this.conditions[this.conditionStack[this.conditionStack.length-1]].rules:this.conditions.INITIAL.rules},"_currentRules"),topState:f(function(c){return c=this.conditionStack.length-1-Math.abs(c||0),c>=0?this.conditionStack[c]:"INITIAL"},"topState"),pushState:f(function(c){this.begin(c)},"pushState"),stateStackSize:f(function(){return this.conditionStack.length},"stateStackSize"),options:{"case-insensitive":!0},performAction:f(function(c,u,h,d){switch(h){case 0:return this.begin("open_directive"),"open_directive";case 1:return this.begin("acc_title"),31;case 2:return this.popState(),"acc_title_value";case 3:return this.begin("acc_descr"),33;case 4:return this.popState(),"acc_descr_value";case 5:this.begin("acc_descr_multiline");break;case 6:this.popState();break;case 7:return"acc_descr_multiline_value";case 8:break;case 9:break;case 10:break;case 11:return 10;case 12:break;case 13:break;case 14:this.begin("href");break;case 15:this.popState();break;case 16:return 43;case 17:this.begin("callbackname");break;case 18:this.popState();break;case 19:this.popState(),this.begin("callbackargs");break;case 20:return 41;case 21:this.popState();break;case 22:return 42;case 23:this.begin("click");break;case 24:this.popState();break;case 25:return 40;case 26:return 4;case 27:return 22;case 28:return 23;case 29:return 24;case 30:return 25;case 31:return 26;case 32:return 28;case 33:return 27;case 34:return 29;case 35:return 12;case 36:return 13;case 37:return 14;case 38:return 15;case 39:return 16;case 40:return 17;case 41:return 18;case 42:return 20;case 43:return 21;case 44:return"date";case 45:return 30;case 46:return"accDescription";case 47:return 36;case 48:return 38;case 49:return 39;case 50:return":";case 51:return 6;case 52:return"INVALID"}},"anonymous"),rules:[/^(?:%%\{)/i,/^(?:accTitle\s*:\s*)/i,/^(?:(?!\n||)*[^\n]*)/i,/^(?:accDescr\s*:\s*)/i,/^(?:(?!\n||)*[^\n]*)/i,/^(?:accDescr\s*\{\s*)/i,/^(?:[\}])/i,/^(?:[^\}]*)/i,/^(?:%%(?!\{)*[^\n]*)/i,/^(?:[^\}]%%*[^\n]*)/i,/^(?:%%*[^\n]*[\n]*)/i,/^(?:[\n]+)/i,/^(?:\s+)/i,/^(?:%[^\n]*)/i,/^(?:href[\s]+["])/i,/^(?:["])/i,/^(?:[^"]*)/i,/^(?:call[\s]+)/i,/^(?:\([\s]*\))/i,/^(?:\()/i,/^(?:[^(]*)/i,/^(?:\))/i,/^(?:[^)]*)/i,/^(?:click[\s]+)/i,/^(?:[\s\n])/i,/^(?:[^\s\n]*)/i,/^(?:gantt\b)/i,/^(?:dateFormat\s[^#\n;]+)/i,/^(?:inclusiveEndDates\b)/i,/^(?:topAxis\b)/i,/^(?:axisFormat\s[^#\n;]+)/i,/^(?:tickInterval\s[^#\n;]+)/i,/^(?:includes\s[^#\n;]+)/i,/^(?:excludes\s[^#\n;]+)/i,/^(?:todayMarker\s[^\n;]+)/i,/^(?:weekday\s+monday\b)/i,/^(?:weekday\s+tuesday\b)/i,/^(?:weekday\s+wednesday\b)/i,/^(?:weekday\s+thursday\b)/i,/^(?:weekday\s+friday\b)/i,/^(?:weekday\s+saturday\b)/i,/^(?:weekday\s+sunday\b)/i,/^(?:weekend\s+friday\b)/i,/^(?:weekend\s+saturday\b)/i,/^(?:\d\d\d\d-\d\d-\d\d\b)/i,/^(?:title\s[^\n]+)/i,/^(?:accDescription\s[^#\n;]+)/i,/^(?:section\s[^\n]+)/i,/^(?:[^:\n]+)/i,/^(?::[^#\n;]+)/i,/^(?::)/i,/^(?:$)/i,/^(?:.)/i],conditions:{acc_descr_multiline:{rules:[6,7],inclusive:!1},acc_descr:{rules:[4],inclusive:!1},acc_title:{rules:[2],inclusive:!1},callbackargs:{rules:[21,22],inclusive:!1},callbackname:{rules:[18,19,20],inclusive:!1},href:{rules:[15,16],inclusive:!1},click:{rules:[24,25],inclusive:!1},INITIAL:{rules:[0,1,3,5,8,9,10,11,12,13,14,17,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52],inclusive:!0}}}})();function g(){this.yy={}}return f(g,"Parser"),g.prototype=m,m.Parser=g,new g})(),Dt.parser=Dt,me=Dt,q.default.extend(ue.default),q.default.extend(de.default),q.default.extend(fe.default),Rt={friday:5,saturday:6},Q="",St="",Ct=void 0,Mt="",ct=[],lt=[],Et=new Map,Yt=[],Tt=[],ut="",It="",Ht=["active","done","crit","milestone","vert"],$t=[],dt="",yt=!1,Lt=!1,At="sunday",vt="saturday",Ft=0,ke=f(function(){Yt=[],Tt=[],ut="",$t=[],xt=0,Ut=void 0,Wt=void 0,R=[],Q="",St="",It="",Ct=void 0,Mt="",ct=[],lt=[],yt=!1,Lt=!1,Ft=0,Et=new Map,dt="",Ti(),At="sunday",vt="saturday"},"clear"),ye=f(function(t){dt=t},"setDiagramId"),ge=f(function(t){St=t},"setAxisFormat"),pe=f(function(){return St},"getAxisFormat"),Te=f(function(t){Ct=t},"setTickInterval"),ve=f(function(){return Ct},"getTickInterval"),xe=f(function(t){Mt=t},"setTodayMarker"),be=f(function(){return Mt},"getTodayMarker"),_e=f(function(t){Q=t},"setDateFormat"),we=f(function(){yt=!0},"enableInclusiveEndDates"),De=f(function(){return yt},"endDatesAreInclusive"),Se=f(function(){Lt=!0},"enableTopAxis"),Ce=f(function(){return Lt},"topAxisEnabled"),Me=f(function(t){It=t},"setDisplayMode"),Ee=f(function(){return It},"getDisplayMode"),Ye=f(function(){return Q},"getDateFormat"),Bt=f((t,s)=>{const a=s.toLowerCase().split(/[\s,]+/).filter(i=>i!=="");return[...new Set([...t,...a])]},"mergeTokens"),Ie=f(function(t){ct=Bt(ct,t)},"setIncludes"),$e=f(function(){return ct},"getIncludes"),Le=f(function(t){lt=Bt(lt,t)},"setExcludes"),Ae=f(function(){return lt},"getExcludes"),Fe=f(function(){return Et},"getLinks"),Oe=f(function(t){ut=t,Yt.push(t)},"addSection"),We=f(function(){return Yt},"getSections"),Ve=f(function(){let t=Jt();const s=10;let a=0;for(;!t&&a<s;)t=Jt(),a++;return Tt=R,Tt},"getTasks"),jt=f(function(t,s,a,i){const e=t.format(s.trim()),y=t.format("YYYY-MM-DD");return i.includes(e)||i.includes(y)?!1:a.includes("weekends")&&(t.isoWeekday()===Rt[vt]||t.isoWeekday()===Rt[vt]+1)||a.includes(t.format("dddd").toLowerCase())?!0:a.includes(e)||a.includes(y)},"isInvalidDate"),Pe=f(function(t){At=t},"setWeekday"),Ne=f(function(){return At},"getWeekday"),ze=f(function(t){vt=t},"setWeekend"),qt=f(function(t,s,a,i){if(!a.length||t.manualEndTime)return;let e;t.startTime instanceof Date?e=(0,q.default)(t.startTime):e=(0,q.default)(t.startTime,s,!0),e=e.add(1,"d");let y;t.endTime instanceof Date?y=(0,q.default)(t.endTime):y=(0,q.default)(t.endTime,s,!0);const[x,L]=Re(e,y,s,a,i);t.endTime=x.toDate(),t.renderEndTime=L},"checkTaskDates"),Re=f(function(t,s,a,i,e){let y=!1,x=null;const L=s.add(1e4,"d");for(;t<=s;){if(y||(x=s.toDate()),y=jt(t,a,i,e),y&&(s=s.add(1,"d"),s>L))throw new Error("Failed to find a valid date that was not excluded by `excludes` after 10,000 iterations.");t=t.add(1,"d")}return[s,x]},"fixTaskDates"),Ot=f(function(t,s,a){if(a=a.trim(),f(y=>{const x=y.trim();return x==="x"||x==="X"},"isTimestampFormat")(s)&&/^\d+$/.test(a))return new Date(Number(a));const i=/^after\s+(?<ids>[\d\w- ]+)/.exec(a);if(i!==null){let y=null;for(const L of i.groups.ids.split(" ")){let w=nt(L);w!==void 0&&(!y||w.endTime>y.endTime)&&(y=w)}if(y)return y.endTime;const x=new Date;return x.setHours(0,0,0,0),x}let e=(0,q.default)(a,s.trim(),!0);if(e.isValid())return e.toDate();{ot.debug("Invalid date:"+a),ot.debug("With date format:"+s.trim());const y=new Date(a);if(y===void 0||isNaN(y.getTime())||y.getFullYear()<-1e4||y.getFullYear()>1e4)throw new Error("Invalid date:"+a);return y}},"getStartDate"),Gt=f(function(t){const s=/^(\d+(?:\.\d+)?)([Mdhmswy]|ms)$/.exec(t.trim());return s!==null?[Number.parseFloat(s[1]),s[2]]:[NaN,"ms"]},"parseDuration"),Xt=f(function(t,s,a,i=!1){a=a.trim();const e=/^until\s+(?<ids>[\d\w- ]+)/.exec(a);if(e!==null){let W=null;for(const Y of e.groups.ids.split(" ")){let O=nt(Y);O!==void 0&&(!W||O.startTime<W.startTime)&&(W=O)}if(W)return W.startTime;const A=new Date;return A.setHours(0,0,0,0),A}let y=(0,q.default)(a,s.trim(),!0);if(y.isValid())return i&&(y=y.add(1,"d")),y.toDate();let x=(0,q.default)(t);const[L,w]=Gt(a);if(!Number.isNaN(L)){const W=x.add(L,w);W.isValid()&&(x=W)}return x.toDate()},"getEndDate"),xt=0,ft=f(function(t){return t===void 0?(xt=xt+1,"task"+xt):t},"parseId"),He=f(function(t,s){let a;s.substr(0,1)===":"?a=s.substr(1,s.length):a=s;const i=a.split(","),e={};zt(i,e,Ht);for(let x=0;x<i.length;x++)i[x]=i[x].trim();let y="";switch(i.length){case 1:e.id=ft(),e.startTime=t.endTime,y=i[0];break;case 2:e.id=ft(),e.startTime=Ot(void 0,Q,i[0]),y=i[1];break;case 3:e.id=ft(i[0]),e.startTime=Ot(void 0,Q,i[1]),y=i[2]}return y&&(e.endTime=Xt(e.startTime,Q,y,yt),e.manualEndTime=(0,q.default)(y,"YYYY-MM-DD",!0).isValid(),qt(e,Q,lt,ct)),e},"compileData"),Be=f(function(t,s){let a;s.substr(0,1)===":"?a=s.substr(1,s.length):a=s;const i=a.split(","),e={};zt(i,e,Ht);for(let y=0;y<i.length;y++)i[y]=i[y].trim();switch(i.length){case 1:e.id=ft(),e.startTime={type:"prevTaskEnd",id:t},e.endTime={data:i[0]};break;case 2:e.id=ft(),e.startTime={type:"getStartDate",startData:i[0]},e.endTime={data:i[1]};break;case 3:e.id=ft(i[0]),e.startTime={type:"getStartDate",startData:i[1]},e.endTime={data:i[2]}}return e},"parseData"),R=[],Zt={},je=f(function(t,s){const a={section:ut,type:ut,processed:!1,manualEndTime:!1,renderEndTime:null,raw:{data:s},task:t,classes:[]},i=Be(Wt,s);a.raw.startTime=i.startTime,a.raw.endTime=i.endTime,a.id=i.id,a.prevTaskId=Wt,a.active=i.active,a.done=i.done,a.crit=i.crit,a.milestone=i.milestone,a.vert=i.vert,a.vert?a.order=-1:(a.order=Ft,Ft++);const e=R.push(a);Wt=a.id,Zt[a.id]=e-1},"addTask"),nt=f(function(t){const s=Zt[t];return R[s]},"findTaskById"),qe=f(function(t,s){const a={section:ut,type:ut,description:t,task:t,classes:[]},i=He(Ut,s);a.startTime=i.startTime,a.endTime=i.endTime,a.id=i.id,a.active=i.active,a.done=i.done,a.crit=i.crit,a.milestone=i.milestone,a.vert=i.vert,Ut=a,Tt.push(a)},"addTaskOrg"),Jt=f(function(){const t=f(function(a){const i=R[a];let e="";switch(R[a].raw.startTime.type){case"prevTaskEnd":i.startTime=nt(i.prevTaskId).endTime;break;case"getStartDate":e=Ot(void 0,Q,R[a].raw.startTime.startData),e&&(R[a].startTime=e)}return R[a].startTime&&(R[a].endTime=Xt(R[a].startTime,Q,R[a].raw.endTime.data,yt),R[a].endTime&&(R[a].processed=!0,R[a].manualEndTime=(0,q.default)(R[a].raw.endTime.data,"YYYY-MM-DD",!0).isValid(),qt(R[a],Q,lt,ct))),R[a].processed},"compileTask");let s=!0;for(const[a,i]of R.entries())t(a),s=s&&i.processed;return s},"compileTasks"),Ge=f(function(t,s){let a=s;kt().securityLevel!=="loose"&&(a=(0,le.sanitizeUrl)(s)),t.split(",").forEach(function(i){nt(i)!==void 0&&(Kt(i,()=>{window.open(a,"_self")}),Et.set(i,a))}),Qt(t,"clickable")},"setLink"),Qt=f(function(t,s){t.split(",").forEach(function(a){let i=nt(a);i!==void 0&&i.classes.push(s)})},"setClass"),Xe=f(function(t,s,a){if(kt().securityLevel!=="loose"||s===void 0)return;let i=[];if(typeof a=="string"){i=a.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);for(let e=0;e<i.length;e++){let y=i[e].trim();y.startsWith('"')&&y.endsWith('"')&&(y=y.substr(1,y.length-2)),i[e]=y}}i.length===0&&i.push(t),nt(t)!==void 0&&Kt(t,()=>{Mi.runFunc(s,...i)})},"setClickFun"),Kt=f(function(t,s){$t.push(function(){const a=dt?`${dt}-${t}`:t,i=document.querySelector(`[id="${a}"]`);i!==null&&i.addEventListener("click",function(){s()})},function(){const a=dt?`${dt}-${t}`:t,i=document.querySelector(`[id="${a}-text"]`);i!==null&&i.addEventListener("click",function(){s()})})},"pushFun"),Ue={getConfig:f(()=>kt().gantt,"getConfig"),clear:ke,setDateFormat:_e,getDateFormat:Ye,enableInclusiveEndDates:we,endDatesAreInclusive:De,enableTopAxis:Se,topAxisEnabled:Ce,setAxisFormat:ge,getAxisFormat:pe,setTickInterval:Te,getTickInterval:ve,setTodayMarker:xe,getTodayMarker:be,setAccTitle:pi,getAccTitle:Si,setDiagramTitle:bi,getDiagramTitle:Di,setDiagramId:ye,setDisplayMode:Me,getDisplayMode:Ee,setAccDescription:gi,getAccDescription:wi,addSection:Oe,getSections:We,getTasks:Ve,addTask:je,findTaskById:nt,addTaskOrg:qe,setIncludes:Ie,getIncludes:$e,setExcludes:Le,getExcludes:Ae,setClickEvent:f(function(t,s,a){t.split(",").forEach(function(i){Xe(i,s,a)}),Qt(t,"clickable")},"setClickEvent"),setLink:Ge,getLinks:Fe,bindFunctions:f(function(t){$t.forEach(function(s){s(t)})},"bindFunctions"),parseDuration:Gt,isInvalidDate:jt,setWeekday:Pe,getWeekday:Ne,setWeekend:ze},f(zt,"getTaskTags"),q.default.extend(he.default),Ze=f(function(){ot.debug("Something is calling, setConf, remove the call")},"setConf"),te={monday:li,tuesday:ui,wednesday:ci,thursday:hi,friday:ti,saturday:ki,sunday:di},Je=f((t,s)=>{let a=[...t].map(()=>-1/0),i=[...t].sort((y,x)=>y.startTime-x.startTime||y.order-x.order),e=0;for(const y of i)for(let x=0;x<a.length;x++)if(y.startTime>=a[x]){a[x]=y.endTime,y.order=x+s,x>e&&(e=x);break}return e},"getMaxIntersections"),Vt=1e4,Ai={parser:me,db:Ue,renderer:{setConf:Ze,draw:f(function(t,s,a,i){const e=kt().gantt;i.db.setDiagramId(s);const y=kt().securityLevel;let x;y==="sandbox"&&(x=wt("#i"+s));const L=y==="sandbox"?wt(x.nodes()[0].contentDocument.body):wt("body"),w=y==="sandbox"?x.nodes()[0].contentDocument:document,W=w.getElementById(s);et=W.parentElement.offsetWidth,et===void 0&&(et=1200),e.useWidth!==void 0&&(et=e.useWidth);const A=i.db.getTasks(),Y=A.filter(m=>!m.vert);let O=[];for(const m of Y)O.push(m.type);O=k(O);const P={};let z=2*e.topPadding;if(i.db.getDisplayMode()==="compact"||e.displayMode==="compact"){const m={};for(const n of Y)m[n.section]===void 0?m[n.section]=[n]:m[n.section].push(n);let g=0;for(const n of Object.keys(m)){const c=Je(m[n],g)+1;g+=c,z+=c*(e.barHeight+e.barGap),P[n]=c}}else{z+=Y.length*(e.barHeight+e.barGap);for(const m of O)P[m]=Y.filter(g=>g.type===m).length}W.setAttribute("viewBox","0 0 "+et+" "+z);const N=L.select(`[id="${s}"]`),S=fi().domain([ii(A,function(m){return m.startTime}),ai(A,function(m){return m.endTime})]).rangeRound([0,et-e.leftPadding-e.rightPadding]);function _(m,g){const n=m.startTime,c=g.startTime;let u=0;return n>c?u=1:n<c&&(u=-1),u}f(_,"taskCompare"),A.sort(_),C(A,et,z),vi(N,z,et,e.useMaxWidth),N.append("text").text(i.db.getDiagramTitle()).attr("x",et/2).attr("y",e.titleTopMargin).attr("class","titleText");function C(m,g,n){const c=e.barHeight,u=c+e.barGap,h=e.topPadding,d=e.leftPadding,v=oi().domain([0,O.length]).range(["#00B9FA","#F95002"]).interpolate(ri);F(u,h,d,g,n,m,i.db.getExcludes(),i.db.getIncludes()),j(d,h,g,n),V(m,u,h,d,c,v,g,n),I(u,h,d,c,v),p(d,h,g,n)}f(C,"makeGantt");function V(m,g,n,c,u,h,d){m.sort((l,T)=>l.vert===T.vert?0:l.vert?1:-1);const v=m.filter(l=>!l.vert),r=[...new Set(v.map(l=>l.order))].map(l=>v.find(T=>T.order===l));N.append("g").selectAll("rect").data(r).enter().append("rect").attr("x",0).attr("y",function(l,T){return T=l.order,T*g+n-2}).attr("width",function(){return d-e.rightPadding/2}).attr("height",g).attr("class",function(l){for(const[T,M]of O.entries())if(l.type===M)return"section section"+T%e.numberSectionStyles;return"section section0"}).enter();const b=N.append("g").selectAll("rect").data(m).enter(),o=i.db.getLinks();if(b.append("rect").attr("id",function(l){return s+"-"+l.id}).attr("rx",3).attr("ry",3).attr("x",function(l){return l.milestone?S(l.startTime)+c+.5*(S(l.endTime)-S(l.startTime))-.5*u:S(l.startTime)+c}).attr("y",function(l,T){return T=l.order,l.vert?e.gridLineStartPadding:T*g+n}).attr("width",function(l){return l.milestone?u:l.vert?.08*u:S(l.renderEndTime||l.endTime)-S(l.startTime)}).attr("height",function(l){return l.vert?v.length*(e.barHeight+e.barGap)+e.barHeight*2:u}).attr("transform-origin",function(l,T){return T=l.order,(S(l.startTime)+c+.5*(S(l.endTime)-S(l.startTime))).toString()+"px "+(T*g+n+.5*u).toString()+"px"}).attr("class",function(l){const T="task";let M="";l.classes.length>0&&(M=l.classes.join(" "));let E=0;for(const[G,D]of O.entries())l.type===D&&(E=G%e.numberSectionStyles);let $="";return l.active?l.crit?$+=" activeCrit":$=" active":l.done?l.crit?$=" doneCrit":$=" done":l.crit&&($+=" crit"),$.length===0&&($=" task"),l.milestone&&($=" milestone "+$),l.vert&&($=" vert "+$),$+=E,$+=" "+M,T+$}),b.append("text").attr("id",function(l){return s+"-"+l.id+"-text"}).text(function(l){return l.task}).attr("font-size",e.fontSize).attr("x",function(l){let T=S(l.startTime),M=S(l.renderEndTime||l.endTime);if(l.milestone&&(T+=.5*(S(l.endTime)-S(l.startTime))-.5*u,M=T+u),l.vert)return S(l.startTime)+c;const E=this.getBBox().width;return E>M-T?M+E+1.5*e.leftPadding>d?T+c-5:M+c+5:(M-T)/2+T+c}).attr("y",function(l,T){return l.vert?e.gridLineStartPadding+v.length*(e.barHeight+e.barGap)+60:(T=l.order,T*g+e.barHeight/2+(e.fontSize/2-2)+n)}).attr("text-height",u).attr("class",function(l){const T=S(l.startTime);let M=S(l.endTime);l.milestone&&(M=T+u);const E=this.getBBox().width;let $="";l.classes.length>0&&($=l.classes.join(" "));let G=0;for(const[J,rt]of O.entries())l.type===rt&&(G=J%e.numberSectionStyles);let D="";return l.active&&(l.crit?D="activeCritText"+G:D="activeText"+G),l.done?l.crit?D=D+" doneCritText"+G:D=D+" doneText"+G:l.crit&&(D=D+" critText"+G),l.milestone&&(D+=" milestoneText"),l.vert&&(D+=" vertText"),E>M-T?M+E+1.5*e.leftPadding>d?$+" taskTextOutsideLeft taskTextOutside"+G+" "+D:$+" taskTextOutsideRight taskTextOutside"+G+" "+D+" width-"+E:$+" taskText taskText"+G+" "+D+" width-"+E}),kt().securityLevel==="sandbox"){let l;l=wt("#i"+s);const T=l.nodes()[0].contentDocument;b.filter(function(M){return o.has(M.id)}).each(function(M){var E=T.querySelector("#"+CSS.escape(s+"-"+M.id)),$=T.querySelector("#"+CSS.escape(s+"-"+M.id+"-text"));const G=E.parentNode;var D=T.createElement("a");D.setAttribute("xlink:href",o.get(M.id)),D.setAttribute("target","_top"),G.appendChild(D),D.appendChild(E),D.appendChild($)})}}f(V,"drawRects");function F(m,g,n,c,u,h,d,v){if(d.length===0&&v.length===0)return;let r,b;for(const{startTime:E,endTime:$}of h)(r===void 0||E<r)&&(r=E),(b===void 0||$>b)&&(b=$);if(!r||!b)return;if((0,q.default)(b).diff((0,q.default)(r),"year")>5){ot.warn("The difference between the min and max time is more than 5 years. This will cause performance issues. Skipping drawing exclude days.");return}const o=i.db.getDateFormat(),l=[];let T=null,M=(0,q.default)(r);for(;M.valueOf()<=b;)i.db.isInvalidDate(M,o,d,v)?T?T.end=M:T={start:M,end:M}:T&&(l.push(T),T=null),M=M.add(1,"d");N.append("g").selectAll("rect").data(l).enter().append("rect").attr("id",E=>s+"-exclude-"+E.start.format("YYYY-MM-DD")).attr("x",E=>S(E.start.startOf("day"))+n).attr("y",e.gridLineStartPadding).attr("width",E=>S(E.end.endOf("day"))-S(E.start.startOf("day"))).attr("height",u-g-e.gridLineStartPadding).attr("transform-origin",function(E,$){return(S(E.start)+n+.5*(S(E.end)-S(E.start))).toString()+"px "+($*m+.5*u).toString()+"px"}).attr("class","exclude-range")}f(F,"drawExcludeDays");function H(m,g,n,c){if(n<=0||m>g)return 1/0;const u=g-m,h=q.default.duration({[c??"day"]:n}).asMilliseconds();return h<=0?1/0:Math.ceil(u/h)}f(H,"getEstimatedTickCount");function j(m,g,n,c){const u=i.db.getDateFormat(),h=i.db.getAxisFormat();let d;h?d=h:u==="D"?d="%d":d=e.axisFormat??"%Y-%m-%d";let v=si(S).tickSize(-c+g+e.gridLineStartPadding).tickFormat(ie(d));const r=/^([1-9]\d*)(millisecond|second|minute|hour|day|week|month)$/.exec(i.db.getTickInterval()||e.tickInterval);if(r!==null){const b=parseInt(r[1],10);if(isNaN(b)||b<=0)ot.warn(`Invalid tick interval value: "${r[1]}". Skipping custom tick interval.`);else{const o=r[2],l=i.db.getWeekday()||e.weekday,T=S.domain(),M=T[0],E=T[1],$=H(M,E,b,o);if($>Vt)ot.warn(`The tick interval "${b}${o}" would generate ${$} ticks, which exceeds the maximum allowed (${Vt}). This may indicate an invalid date or time range. Skipping custom tick interval.`);else switch(o){case"millisecond":v.ticks(re.every(b));break;case"second":v.ticks(oe.every(b));break;case"minute":v.ticks(ne.every(b));break;case"hour":v.ticks(ae.every(b));break;case"day":v.ticks(ce.every(b));break;case"week":v.ticks(te[l].every(b));break;case"month":v.ticks(se.every(b))}}}if(N.append("g").attr("class","grid").attr("transform","translate("+m+", "+(c-50)+")").call(v).selectAll("text").style("text-anchor","middle").attr("fill","#000").attr("stroke","none").attr("font-size",10).attr("dy","1em"),i.db.topAxisEnabled()||e.topAxis){let b=ni(S).tickSize(-c+g+e.gridLineStartPadding).tickFormat(ie(d));if(r!==null){const o=parseInt(r[1],10);if(isNaN(o)||o<=0)ot.warn(`Invalid tick interval value: "${r[1]}". Skipping custom tick interval.`);else{const l=r[2],T=i.db.getWeekday()||e.weekday,M=S.domain(),E=M[0],$=M[1];if(H(E,$,o,l)<=Vt)switch(l){case"millisecond":b.ticks(re.every(o));break;case"second":b.ticks(oe.every(o));break;case"minute":b.ticks(ne.every(o));break;case"hour":b.ticks(ae.every(o));break;case"day":b.ticks(ce.every(o));break;case"week":b.ticks(te[T].every(o));break;case"month":b.ticks(se.every(o))}}}N.append("g").attr("class","grid").attr("transform","translate("+m+", "+g+")").call(b).selectAll("text").style("text-anchor","middle").attr("fill","#000").attr("stroke","none").attr("font-size",10)}}f(j,"makeGrid");function I(m,g){let n=0;const c=Object.keys(P).map(u=>[u,P[u]]);N.append("g").selectAll("text").data(c).enter().append(function(u){const h=u[0].split(_i.lineBreakRegex),d=-(h.length-1)/2,v=w.createElementNS("http://www.w3.org/2000/svg","text");v.setAttribute("dy",d+"em");for(const[r,b]of h.entries()){const o=w.createElementNS("http://www.w3.org/2000/svg","tspan");o.setAttribute("alignment-baseline","central"),o.setAttribute("x","10"),r>0&&o.setAttribute("dy","1em"),o.textContent=b,v.appendChild(o)}return v}).attr("x",10).attr("y",function(u,h){if(h>0)for(let d=0;d<h;d++)return n+=c[h-1][1],u[1]*m/2+n*m+g;else return u[1]*m/2+g}).attr("font-size",e.sectionFontSize).attr("class",function(u){for(const[h,d]of O.entries())if(u[0]===d)return"sectionTitle sectionTitle"+h%e.numberSectionStyles;return"sectionTitle"})}f(I,"vertLabels");function p(m,g,n,c){const u=i.db.getTodayMarker();if(u==="off")return;const h=N.append("g").attr("class","today"),d=new Date,v=h.append("line");v.attr("x1",S(d)+m).attr("x2",S(d)+m).attr("y1",e.titleTopMargin).attr("y2",c-e.titleTopMargin).attr("class","today"),u!==""&&v.attr("style",u.replace(/,/g,";"))}f(p,"drawToday");function k(m){const g={},n=[];for(let c=0,u=m.length;c<u;++c)Object.prototype.hasOwnProperty.call(g,m[c])||(g[m[c]]=!0,n.push(m[c]));return n}f(k,"checkUnique")},"draw")},styles:f(t=>`
  .mermaid-main-font {
        font-family: ${t.fontFamily};
  }

  .exclude-range {
    fill: ${t.excludeBkgColor};
  }

  .section {
    stroke: none;
    opacity: 0.2;
  }

  .section0 {
    fill: ${t.sectionBkgColor};
  }

  .section2 {
    fill: ${t.sectionBkgColor2};
  }

  .section1,
  .section3 {
    fill: ${t.altSectionBkgColor};
    opacity: 0.2;
  }

  .sectionTitle0 {
    fill: ${t.titleColor};
  }

  .sectionTitle1 {
    fill: ${t.titleColor};
  }

  .sectionTitle2 {
    fill: ${t.titleColor};
  }

  .sectionTitle3 {
    fill: ${t.titleColor};
  }

  .sectionTitle {
    text-anchor: start;
    font-family: ${t.fontFamily};
  }


  /* Grid and axis */

  .grid .tick {
    stroke: ${t.gridColor};
    opacity: 0.8;
    shape-rendering: crispEdges;
  }

  .grid .tick text {
    font-family: ${t.fontFamily};
    fill: ${t.textColor};
  }

  .grid path {
    stroke-width: 0;
  }


  /* Today line */

  .today {
    fill: none;
    stroke: ${t.todayLineColor};
    stroke-width: 2px;
  }


  /* Task styling */

  /* Default task */

  .task {
    stroke-width: 2;
  }

  .taskText {
    text-anchor: middle;
    font-family: ${t.fontFamily};
  }

  .taskTextOutsideRight {
    fill: ${t.taskTextDarkColor};
    text-anchor: start;
    font-family: ${t.fontFamily};
  }

  .taskTextOutsideLeft {
    fill: ${t.taskTextDarkColor};
    text-anchor: end;
  }


  /* Special case clickable */

  .task.clickable {
    cursor: pointer;
  }

  .taskText.clickable {
    cursor: pointer;
    fill: ${t.taskTextClickableColor} !important;
    font-weight: bold;
  }

  .taskTextOutsideLeft.clickable {
    cursor: pointer;
    fill: ${t.taskTextClickableColor} !important;
    font-weight: bold;
  }

  .taskTextOutsideRight.clickable {
    cursor: pointer;
    fill: ${t.taskTextClickableColor} !important;
    font-weight: bold;
  }


  /* Specific task settings for the sections*/

  .taskText0,
  .taskText1,
  .taskText2,
  .taskText3 {
    fill: ${t.taskTextColor};
  }

  .task0,
  .task1,
  .task2,
  .task3 {
    fill: ${t.taskBkgColor};
    stroke: ${t.taskBorderColor};
  }

  .taskTextOutside0,
  .taskTextOutside2
  {
    fill: ${t.taskTextOutsideColor};
  }

  .taskTextOutside1,
  .taskTextOutside3 {
    fill: ${t.taskTextOutsideColor};
  }


  /* Active task */

  .active0,
  .active1,
  .active2,
  .active3 {
    fill: ${t.activeTaskBkgColor};
    stroke: ${t.activeTaskBorderColor};
  }

  .activeText0,
  .activeText1,
  .activeText2,
  .activeText3 {
    fill: ${t.taskTextDarkColor} !important;
  }


  /* Completed task */

  .done0,
  .done1,
  .done2,
  .done3 {
    stroke: ${t.doneTaskBorderColor};
    fill: ${t.doneTaskBkgColor};
    stroke-width: 2;
  }

  .doneText0,
  .doneText1,
  .doneText2,
  .doneText3 {
    fill: ${t.taskTextDarkColor} !important;
  }

  /* Done task text displayed outside the bar sits against the diagram background,
     not against the done-task bar, so it must use the outside/contrast color. */
  .doneText0.taskTextOutsideLeft,
  .doneText0.taskTextOutsideRight,
  .doneText1.taskTextOutsideLeft,
  .doneText1.taskTextOutsideRight,
  .doneText2.taskTextOutsideLeft,
  .doneText2.taskTextOutsideRight,
  .doneText3.taskTextOutsideLeft,
  .doneText3.taskTextOutsideRight {
    fill: ${t.taskTextOutsideColor} !important;
  }


  /* Tasks on the critical line */

  .crit0,
  .crit1,
  .crit2,
  .crit3 {
    stroke: ${t.critBorderColor};
    fill: ${t.critBkgColor};
    stroke-width: 2;
  }

  .activeCrit0,
  .activeCrit1,
  .activeCrit2,
  .activeCrit3 {
    stroke: ${t.critBorderColor};
    fill: ${t.activeTaskBkgColor};
    stroke-width: 2;
  }

  .doneCrit0,
  .doneCrit1,
  .doneCrit2,
  .doneCrit3 {
    stroke: ${t.critBorderColor};
    fill: ${t.doneTaskBkgColor};
    stroke-width: 2;
    cursor: pointer;
    shape-rendering: crispEdges;
  }

  .milestone {
    transform: rotate(45deg) scale(0.8,0.8);
  }

  .milestoneText {
    font-style: italic;
  }
  .doneCritText0,
  .doneCritText1,
  .doneCritText2,
  .doneCritText3 {
    fill: ${t.taskTextDarkColor} !important;
  }

  /* Done-crit task text outside the bar — same reasoning as doneText above. */
  .doneCritText0.taskTextOutsideLeft,
  .doneCritText0.taskTextOutsideRight,
  .doneCritText1.taskTextOutsideLeft,
  .doneCritText1.taskTextOutsideRight,
  .doneCritText2.taskTextOutsideLeft,
  .doneCritText2.taskTextOutsideRight,
  .doneCritText3.taskTextOutsideLeft,
  .doneCritText3.taskTextOutsideRight {
    fill: ${t.taskTextOutsideColor} !important;
  }

  .vert {
    stroke: ${t.vertLineColor};
  }

  .vertText {
    font-size: 15px;
    text-anchor: middle;
    fill: ${t.vertLineColor} !important;
  }

  .activeCritText0,
  .activeCritText1,
  .activeCritText2,
  .activeCritText3 {
    fill: ${t.taskTextDarkColor} !important;
  }

  .titleText {
    text-anchor: middle;
    font-size: 18px;
    fill: ${t.titleColor||t.textColor};
    font-family: ${t.fontFamily};
  }
`,"getStyles")}}));Fi();export{Ai as diagram};
