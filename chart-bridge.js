
(() => {
  'use strict';
  if(window.parent===window || !/\/item\/\d+/.test(location.pathname))return;
  function points(data,labels=[]){
    if(!Array.isArray(data)&&!ArrayBuffer.isView(data))return [];
    return Array.from(data).slice(-10000).map((p,i)=>{
      let x,y;if(Array.isArray(p)){[x,y]=p;}else if(p&&typeof p==='object'){x=p.x??p.date??p.timestamp??p.category??labels[i];y=p.y??p.value;}else{x=labels[i];y=p;}
      if(x instanceof Date)x=x.getTime(); else if(typeof x==='string'){const t=Date.parse(x);x=/^\d{10,13}$/.test(x)?Number(x):t;}
      if(typeof x==='number'&&x>1e9&&x<1e11)x*=1000;
      return [x,y];
    }).filter(([x,y])=>Number.isFinite(x)&&x>946684800000&&x<4102444800000&&typeof y==='number'&&Number.isFinite(y));
  }
  function collect(){const out=[];const add=(name,data,labels,unit='')=>{const p=points(data,labels);if(p.length>1)out.push({name:String(name??'').slice(0,100),unit:String(unit??'').slice(0,100),points:p});};
    try{for(const c of window.Highcharts?.charts??[]){if(!c)continue;for(const s of c.series??[]){let data=s.options?.data; if(!data?.length || typeof data[0]==='number') {try{const xs=s.getColumn?.('x'),ys=s.getColumn?.('y');if(xs?.length&&ys?.length)data=Array.from(xs,(x,i)=>[x,ys[i]]);}catch{} } if(!data?.length)data=s.data;add(s.name,data,[],s.yAxis?.axisTitle?.textStr??s.yAxis?.options?.title?.text);}}}catch{}
    try{const Chart=window.Chart;for(const el of document.querySelectorAll('canvas')){const c=Chart?.getChart?.(el)??Object.values(Chart?.instances??{}).find(x=>x.canvas===el);for(const d of c?.data?.datasets??[])add(d.label,d.data,c.data.labels,c.options?.scales?.[d.yAxisID??'y']?.title?.text);}}catch{}
    try{for(const c of document.querySelectorAll('.js-plotly-plot'))for(const d of c.data??[])add(d.name,Array.from(d.x??[],(x,i)=>[x,d.y?.[i]]),[],c.layout?.[d.yaxis==='y2'?'yaxis2':'yaxis']?.title?.text);}catch{}
    try{for(const el of document.querySelectorAll('[_echarts_instance_]')){const opt=window.echarts?.getInstanceByDom(el)?.getOption();for(const s of opt?.series??[])add(s.name,s.data,opt.xAxis?.[s.xAxisIndex??0]?.data,opt.yAxis?.[s.yAxisIndex??0]?.name);}}catch{}
    try{for(const c of window.am4core?.registry?.baseSprites??[])for(const s of c.series?.values??[]){const f=s.dataFields??{};add(s.name,(s.data?.length?s.data:c.data??[]).map(p=>[p[f.dateX??f.categoryX],p[f.valueY]]),[],s.yAxis?.title?.text);}}catch{}
    try{const $=window.jQuery;if($)for(const el of document.querySelectorAll('.flot-base')){const plot=$(el.parentElement).data('plot');for(const s of plot?.getData?.()??[])add(s.label,s.data,[],s.yaxis?.options?.axisLabel);}}catch{}
    return out.slice(0,40);
  }
  window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='gw2enh:read-chart'||typeof e.data.token!=='string')return;window.parent.postMessage({type:'gw2enh:chart',token:e.data.token,series:collect()},location.origin);});
})();
