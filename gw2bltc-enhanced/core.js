
(function(root) {
  'use strict';
  const num = s => { const t=String(s??'').trim().replace(/[,\s]/g,'').replace(/−/g,'-').replace(/%$/,''); return /^[-+]?\d+(?:\.\d+)?$/.test(t)?Number(t):null; };
  function coin(s) {
    const t=String(s??'').trim().replace(/−/g,'-');
    if (!t || /^[—–-]$/.test(t)) return null;
    const sign=t.startsWith('-')?-1:1;
    const clean=t.replace(/^[+-]\s*/,'');
    if (/\d\s*[gsc]\b/i.test(clean)) {
      let sum=0, found=false;
      const rest=clean.replace(/(\d[\d,]*)\s*([gsc])\b/gi,(_,n,u)=>{sum+=Number(n.replace(/,/g,''))*({g:10000,s:100,c:1}[u.toLowerCase()]);found=true;return '';});
      return found && !rest.trim()?sign*sum:null;
    }
    const parts=clean.split(/\s+/).map(x=>x.replace(/,/g,''));
    if(parts.length>3 || !parts.every(x=>/^\d+$/.test(x)))return null;
    const vals=parts.map(Number);
    if(vals.slice(1).some(x=>x>99))return null;
    return sign*vals.reduce((a,b)=>100*a+b,0);
  }
  function fmt(v) { if(v==null||!Number.isFinite(v))return '—'; const n=Math.round(Math.abs(v));return (v<0&&n? '−':'')+(n>=10000?Math.floor(n/10000)+'g ':'')+(n>=100?Math.floor(n/100)%100+'s ':'')+n%100+'c'; }
  function calc(b,s,q=1){ if(!Number.isFinite(b)||!Number.isFinite(s)||b<=0||s<=0||!Number.isSafeInteger(q)||q<1)return null;const cost=b*q,gross=s*q,fees=gross*.15,profit=gross-cost-fees;return {cost,gross,fees,profit,roi:100*profit/cost,margin:100*profit/gross}; }
  function quantities(s) {return [...new Set(String(s).split(/[\s,;]+/).filter(Boolean).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0&&n<=1000000))].sort((a,b)=>a-b).slice(0,30);}
  function validBounds(a,min,max){return (min===''||min==null||a!=null&&a>=Number(min))&&(max===''||max==null||a!=null&&a<=Number(max));}
  const api={num,coin,fmt,calc,quantities,validBounds}; if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GW2EnhancerCore=api;
})(globalThis);
