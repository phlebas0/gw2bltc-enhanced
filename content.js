(() => {
'use strict';
if(window.top!==window || !/\/tp\/search\/?$/.test(location.pathname))return;
const C=GW2EnhancerCore, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const columns={buy:'Buy price',sell:'Sell price',profit:'Profit / unit',roi:'ROI (%)',sold:'Sold (site)',bought:'Bought (site)',supply:'Supply',demand:'Demand',offers:'Offers',bids:'Bids',cost:'Total cost',total:'Total profit'};
const money=new Set(['buy','sell','profit','cost','total']);
const aliases={name:'name',sell:'sell',buy:'buy',profit:'profit',roi:'roi',supply:'supply',demand:'demand',sold:'sold',offers:'offers',bought:'bought',bids:'bids'};
let table,head,rows=[],selected=null,activeFrame=null,token='',timer,chartData=[],sort=null,settings={qty:250,quantities:'1, 10, 50, 100, 250',filters:{},query:'',presets:{},width:520,collapsed:false}, saveTimer;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function btn(text,fn){const b=el('button','gwe-btn',text);b.type='button';b.addEventListener('click',fn);return b;}
function store(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>chrome.storage.local.set({'gwe-settings':settings}).catch(console.warn),120);}
function cellCoin(cell){if(!cell)return null;
  const marked=[];for(const e of $$('span, i, img',cell)){const label=[e.className?.baseVal??e.className,e.getAttribute('alt'),e.getAttribute('title'),e.getAttribute('src')].join(' ');const m=label.match(/(?:^|[^a-z])(gold|silver|copper)(?:[^a-z]|$)/i);if(!m)continue;const own=e.textContent.trim(), prev=e.previousSibling?.textContent?.trim()??'';const v=(own.match(/\d[\d,]*/)||prev.match(/\d[\d,]*$/))?.[0];if(v)marked.push([m[1].toLowerCase(),Number(v.replace(/,/g,''))]);}
  const text=cell.innerText??cell.textContent; if(marked.length&&new Set(marked.map(m=>m[0])).size===marked.length){return (/^\s*[-−]/.test(text)?-1:1)*marked.reduce((a,[u,v])=>a+v*({gold:10000,silver:100,copper:1}[u]),0);}
  const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);const chunks=[];while(walker.nextNode()){const t=walker.currentNode.textContent.trim();if(t)chunks.push(t);}const grouped=C.coin(chunks.join(' '));return chunks.length>1&&grouped!=null?grouped:C.coin(text)??grouped;
}
function findTable(){return $$('table').find(t=>{const h=$$('thead th',t).length?$$('thead th',t):$$( 'tr:first-child th',t);const txt=h.map(x=>x.textContent.trim().toLowerCase());return txt.includes('buy')&&txt.includes('sell')&&txt.includes('name');});}
function parse(){table=findTable();if(!table)return false;head=$('thead tr',table)??$$('tr',table).find(r=>r.querySelector('th'));if(!head)return false;
  const map={};[...head.cells].forEach((c,i)=>{const k=aliases[c.textContent.trim().toLowerCase()];if(k)map[k]=i;});
  for(const h of $$('.gwe-extra',head))h.remove();
  for(const [k,label] of [['cost','Cost ×'],['total','Profit ×']]){const th=el('th','gwe-extra');th.dataset.gweKey=k;th.append(btn(label,()=>{sort={key:k,desc:sort?.key===k?!sort.desc:true};apply();}));head.append(th);}
  rows=[];for(const r of $$('tr',table)){if(r===head)continue;const a=r.cells[map.name]?.querySelector('a[href*="/item/"]')??$('a[href*="/item/"]',r);if(!a||new URL(a.href).origin!==location.origin)continue;$$('.gwe-extra',r).forEach(x=>x.remove());const cells=[...r.cells];const name=(cells[map.name]?.querySelector('a[href*="/item/"]')??a).textContent.trim()||a.getAttribute('title')||'Item';const obj={r,a,name,url:a.href,id:a.href.match(/\/item\/(\d+)/)?.[1]};for(const k of Object.keys(aliases)){if(k==='name')continue;const cell=cells[map[k]];obj[k]=money.has(k)?cellCoin(cell):C.num(cell?.textContent);}
    const p=C.calc(obj.buy,obj.sell);obj.profit=p?.profit??null;obj.roi=p?.roi??null;
    obj.costEl=el('td','gwe-extra');obj.totalEl=el('td','gwe-extra');r.append(obj.costEl,obj.totalEl);r.classList.add('gwe-row');rows.push(obj);
    if(!r.dataset.gweBound){r.dataset.gweBound='1';r.addEventListener('click',e=>{if(!workspaceActive||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.target.closest('button,input,select,textarea'))return;const link=e.target.closest('a');if(link&&!link.href.includes('/item/'))return;const current=rows.find(x=>x.r===r);if(!current)return;e.preventDefault();e.stopPropagation();select(current);},true);}
  }return true;
}
const side=el('aside','gwe-side'), toolbar=el('section','gwe-toolbar');
const workspace=el('div','gwe-workspace'), market=el('main','gwe-market'), site=el('div','gwe-native'), topbar=el('header','gwe-topbar');
let originalNodes=[],hiddenChrome=[],workspaceActive=false;
function installWorkspace(){

  const protectedNodes=[table,...$$('form').filter(f=>f.contains(table)||f.querySelector('input,select')&&(!f.getAttribute('action')||/\/tp\/search/.test(f.action)||f.querySelector('input[placeholder*="Item Name" i]'))),...$$('a[href*="/tp/search"]').filter(a=>/[?&](page|ipg|sort)=/.test(a.href))];
  const protects=n=>protectedNodes.some(p=>n===p||n.contains(p));
  originalNodes=[...document.body.childNodes].filter(n=>!(n.nodeType===1&&/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(n.tagName)));
  for(const n of originalNodes)site.append(n);
  for(const n of $$('header, nav, footer, aside, [role="banner"], [role="navigation"], [role="contentinfo"], #header, #footer, #navbar, .navbar, .site-header, .site-footer, .site-nav, .advertisement, .ad-container, .adsbygoogle',site)){
    if(protects(n)||n.closest('td, th, form'))continue;
    n.classList.add('gwe-site-chrome');hiddenChrome.push(n);
  }

  for(const n of protectedNodes){for(let a=n.parentElement;a&&a!==site;a=a.parentElement)a.classList.add('gwe-native-path');}
  table.classList.add('gwe-native-table');
  const title=el('div','gwe-brand','GW2 Trading Post');
  const actions=el('div','gwe-topactions');actions.append(el('span','gwe-source','GW2BLTC · live results'),btn('Analysis',()=>{settings.collapsed=!settings.collapsed;updateWidth();store();}),btn('Original layout',()=>toggleWorkspace(false)));
  topbar.append(title,actions);market.append(toolbar,site);workspace.append(topbar,market,side);document.body.append(workspace);workspaceActive=true;document.body.classList.add('gwe-enhanced');installColumnResizing();
}
function toggleWorkspace(active){
  if(active===workspaceActive)return;
  workspaceActive=active;document.body.classList.toggle('gwe-enhanced',active);workspace.classList.toggle('gwe-original-mode',!active);
  if(!active){setExpandedChart(false);setColumnLayout(false);for(const n of originalNodes)document.body.insertBefore(n,workspace);for(const n of hiddenChrome)n.classList.remove('gwe-site-chrome');document.body.classList.remove('gwe-closed');for(const r of rows){r.r.classList.remove('gwe-filtered');r.r.parentNode.append(r.r);}}
  else{for(const n of originalNodes)site.append(n);for(const n of hiddenChrome)n.classList.add('gwe-site-chrome');setColumnLayout(true);updateWidth();apply();}
  restoreButton.hidden=active;
}


let resizeGroup=null, nativeGroups=[], widthKeys=[], baselineWidths=[], activeWidths=[];
function setColumnLayout(enabled){
  if(!resizeGroup)return;
  if(enabled){for(const [group] of nativeGroups)group.remove();table.insertBefore(resizeGroup,table.querySelector('thead,tbody,tr,tfoot'));table.classList.add('gwe-resizable');applyColumnWidths();}
  else{resizeGroup.remove();for(const [group,next] of [...nativeGroups].reverse())table.insertBefore(group,next?.parentNode===table?next:table.querySelector('thead,tbody,tr,tfoot'));table.classList.remove('gwe-resizable');}
}
function applyColumnWidths(){
  if(!resizeGroup)return;
  for(let i=0;i<activeWidths.length;i++)resizeGroup.children[i].style.width=activeWidths[i]+'px';
  table.style.setProperty('--gwe-table-width',activeWidths.reduce((a,b)=>a+b,0)+'px');
}
function installColumnResizing(){
  const cells=[...head.cells];if(!cells.length||cells.some(c=>c.colSpan!==1||c.rowSpan!==1))return;
  nativeGroups=[...table.children].filter(n=>n.tagName==='COLGROUP').map(n=>[n,n.nextSibling]);
  const minWidth=c=>c.dataset.gweKey?76:46;
  widthKeys=cells.map((c,i)=>c.dataset.gweKey||c.textContent.trim().toLowerCase()||'column-'+i);
  baselineWidths=cells.map(c=>Math.max(minWidth(c),Math.round(c.getBoundingClientRect().width)));
  const saved=settings.columnWidths||{};
  activeWidths=cells.map((c,i)=>Number.isFinite(saved[widthKeys[i]])?Math.max(minWidth(c),Math.min(2000,saved[widthKeys[i]])):baselineWidths[i]);
  resizeGroup=el('colgroup');resizeGroup.className='gwe-column-widths';
  const persist=()=>{settings.columnWidths=Object.fromEntries(widthKeys.map((k,i)=>[k,activeWidths[i]]));store();};
  cells.forEach((c,i)=>{
    resizeGroup.append(el('col'));c.classList.add('gwe-resize-head');
    const handle=el('span','gwe-col-grip');handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-label','Resize '+widthKeys[i]);handle.title='Drag to resize; double-click to reset';c.append(handle);
    let drag=null;
    handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();drag={x:e.clientX,w:activeWidths[i]};handle.setPointerCapture(e.pointerId);handle.classList.add('gwe-dragging');});
    handle.addEventListener('pointermove',e=>{if(!drag||!handle.hasPointerCapture(e.pointerId))return;activeWidths[i]=Math.max(minWidth(c),Math.min(2000,Math.round(drag.w+e.clientX-drag.x)));applyColumnWidths();});
    const finish=()=>{if(!drag)return;drag=null;handle.classList.remove('gwe-dragging');persist();};
    handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('lostpointercapture',finish);
    handle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
    handle.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();activeWidths[i]=baselineWidths[i];applyColumnWidths();persist();});
    handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();e.stopPropagation();activeWidths[i]=e.key==='Home'?baselineWidths[i]:Math.max(minWidth(c),Math.min(2000,activeWidths[i]+(e.key==='ArrowRight'?10:-10)));applyColumnWidths();persist();});
  });setColumnLayout(true);
}

const restoreButton=btn('Trading workspace',()=>toggleWorkspace(true));restoreButton.classList.add('gwe-restore');restoreButton.hidden=true;
let inputs={}, query, qty, presetSelect,count, itemTitle,stats,profitBody,frameHost,frameLabel,chartHost,chartStatus,chartMode,range,quantityInput, link, chartCanvas, hover=null, resolution, expandButton, expandedChart=false;
function build(){installWorkspace();document.body.append(restoreButton);side.setAttribute('aria-label','Item analysis');
  const bar=el('div','gwe-line');bar.append(el('strong','','ITEM ANALYSIS'),btn('Hide',()=>{settings.collapsed=true;updateWidth();store();}));side.append(bar);
  const grip=el('div','gwe-grip');side.append(grip);grip.addEventListener('pointerdown',e=>{grip.setPointerCapture(e.pointerId);e.preventDefault();});grip.addEventListener('pointermove',e=>{if(!grip.hasPointerCapture(e.pointerId))return;settings.width=Math.max(300,Math.min(innerWidth*.65,innerWidth-e.clientX));updateWidth();});grip.addEventListener('pointerup',()=>store());
  itemTitle=el('h2','','Select an item');side.append(itemTitle);stats=el('div','gwe-stats');side.append(stats);link=el('a','gwe-link','Open original item in new tab');link.target='_blank';link.rel='noopener';link.hidden=true;side.append(link);
  const chartBar=el('div','gwe-line');chartBar.append(el('strong','','PRICE HISTORY'));chartMode=el('select');for(const k of ['ROI','Profit','Margin'])chartMode.add(new Option(k,k));chartMode.onchange=()=>{updateChartLegend();draw();};range=el('select');for(const k of ['All loaded','24h','7d','14d','30d','90d'])range.add(new Option(k,k));range.value='14d';range.onchange=()=>{hover=null;draw();};resolution=el('select');resolution.setAttribute('aria-label','Chart resolution');resolution.add(new Option('Average','average'));resolution.add(new Option('Raw','raw'));resolution.title='Average quotes by time interval or show original observations';resolution.onchange=()=>{hover=null;draw();};expandButton=btn('Expand',()=>setExpandedChart(!expandedChart));expandButton.disabled=true;chartBar.classList.add('gwe-chartcontrols','gwe-wrap');chartBar.append(chartMode,range,resolution,btn('Retry chart',()=>{if(activeFrame)requestChart();}),expandButton);side.append(chartBar);chartStatus=el('div','gwe-muted');chartStatus.hidden=true;side.append(chartStatus);chartHost=el('div','gwe-chart');chartCanvas=el('canvas');chartCanvas.setAttribute('aria-label','Historical buy, sell and profitability chart');chartHost.append(chartCanvas,el('div','gwe-chartlegend'));updateChartLegend();chartHost.hidden=true;side.append(chartHost);new ResizeObserver(()=>draw()).observe(chartHost);chartCanvas.addEventListener('pointermove',e=>{hover=e.clientX-chartCanvas.getBoundingClientRect().left;draw();});chartCanvas.addEventListener('pointerleave',()=>{hover=null;draw();});
  frameLabel=el('details','gwe-framebox');frameLabel.hidden=true;frameLabel.open=true;frameLabel.append(el('summary','','Original GW2BLTC chart / item page'));frameHost=el('div','gwe-framehost');frameLabel.append(frameHost);side.append(frameLabel);
  const pbar=el('div','gwe-line');pbar.append(el('strong','','PROFIT'));quantityInput=el('input');quantityInput.type='text';quantityInput.value=settings.quantities;quantityInput.title='Comma-separated quantities';quantityInput.setAttribute('aria-label','Custom profit quantities');quantityInput.addEventListener('change',()=>{const qs=C.quantities(quantityInput.value);if(!qs.length){quantityInput.value=settings.quantities;return;}settings.quantities=qs.join(', ');quantityInput.value=settings.quantities;store();renderProfit();});pbar.append(quantityInput);side.append(pbar);
  const pt=el('table','gwe-profit');const tr=el('tr');for(const h of ['Qty','Cost','Fees (est.)','Net profit'])tr.append(el('th','',h));const thd=el('thead');thd.append(tr);profitBody=el('tbody');pt.append(thd,profitBody);side.append(pt);
  const top=el('div','gwe-line');top.append(el('strong','','gw2-bltc-enhanced'));count=el('span','gwe-muted');top.append(count,btn('Analysis panel',()=>{settings.collapsed=!settings.collapsed;updateWidth();store();}));toolbar.append(top);
  const line=el('div','gwe-line gwe-wrap');query=el('input');query.placeholder='Filter loaded items';query.value=settings.query;query.oninput=()=>{settings.query=query.value;apply();store();};qty=el('input');qty.type='number';qty.min='1';qty.max='1000000';qty.value=settings.qty;qty.title='Global trade quantity';qty.setAttribute('aria-label','Global trade quantity');qty.onchange=()=>{settings.qty=Math.max(1,Math.min(1000000,Math.floor(Number(qty.value)||1)));qty.value=settings.qty;apply();store();};presetSelect=el('select');presetSelect.setAttribute('aria-label','Saved presets');presetSelect.onchange=loadPreset;line.append(query,el('span','','Qty'),qty,presetSelect,btn('Save preset',savePreset),btn('Delete',deletePreset),btn('Reset',()=>{settings.filters={};settings.query='';sort=null;sync();apply();store();}));toolbar.append(line);
  const det=el('details');det.open=false;det.append(el('summary','','Filters'));const grid=el('div','gwe-filtergrid');for(const [k,label] of Object.entries(columns)){const group=el('div','gwe-field');group.append(el('label','',label));for(const bound of ['min','max']){const input=el('input');input.placeholder=bound;input.setAttribute('aria-label',label+' '+bound);input.value=settings.filters[k+bound]??'';input.oninput=()=>{settings.filters[k+bound]=input.value;apply();store();};inputs[k+bound]=input;group.append(input);}grid.append(group);}det.append(grid);toolbar.append(det);
  refreshPresets();updateWidth();apply();
}
function updateWidth(){if(!workspaceActive)return;if(settings.collapsed&&expandedChart)setExpandedChart(false);document.body.classList.toggle('gwe-closed',!!settings.collapsed);workspace.style.setProperty('--gwe-width',Math.min(settings.width,Math.max(300,innerWidth*.65))+'px');side.hidden=!!settings.collapsed;}
window.addEventListener('resize',updateWidth);
function sync(){query.value=settings.query;qty.value=settings.qty;for(const [k,i] of Object.entries(inputs))i.value=settings.filters[k]??'';}
function refreshPresets(){presetSelect.replaceChildren(new Option('Saved presets…',''));for(const n of Object.keys(settings.presets))presetSelect.add(new Option(n,n));}
function savePreset(){const n=prompt('Preset name');if(!n?.trim())return;const key=n.trim().slice(0,80);if(Object.hasOwn(settings.presets,key)&&!confirm('Replace preset?'))return;settings.presets={...settings.presets,[key]:{filters:{...settings.filters},query:settings.query,qty:settings.qty,sort,url:location.pathname+location.search}};refreshPresets();presetSelect.value=key;store();}
function loadPreset(){const p=settings.presets[presetSelect.value];if(!p)return;settings.filters={...p.filters};settings.query=p.query??'';settings.qty=p.qty??250;sort=p.sort??null;settings.sort=sort;sync();apply();const url=new URL(p.url,location.origin);if(url.origin===location.origin&&/\/tp\/search\/?$/.test(url.pathname)&&url.href!==location.href){clearTimeout(saveTimer);chrome.storage.local.set({'gwe-settings':settings}).then(()=>location.assign(url.href));}else store();}
function deletePreset(){const key=presetSelect.value;if(!key||!confirm('Delete '+key+'?'))return;delete settings.presets[key];refreshPresets();store();}
function apply(){let shown=0;for(const r of rows){const p=C.calc(r.buy,r.sell,settings.qty);r.cost=p?.cost??null;r.total=p?.profit??null;r.costEl.textContent=C.fmt(r.cost);r.totalEl.textContent=C.fmt(r.total);r.totalEl.classList.toggle('gwe-positive',r.total>0);r.totalEl.classList.toggle('gwe-negative',r.total<0);let visible=r.name.toLowerCase().includes(settings.query.toLowerCase());for(const k of Object.keys(columns)){for(const bound of ['min','max']){const raw=settings.filters[k+bound]??'';const v=raw===''?null:(money.has(k)?C.coin(raw):C.num(raw));inputs[k+bound]?.classList.toggle('gwe-invalid',raw!==''&&v==null);if(v!=null&&(r[k]==null||(bound==='min'?r[k]<v:r[k]>v)))visible=false;}}r.r.classList.toggle('gwe-filtered',!visible);if(visible)shown++;}
  for(const th of $$('.gwe-extra',head)){const k=th.dataset.gweKey;const b=$('button',th);b.textContent=(k==='cost'?'Cost ×':'Profit ×')+settings.qty+(sort?.key===k?(sort.desc?' ↓':' ↑'):'');}
  if(sort){const sorted=[...rows].sort((a,b)=>{const av=a[sort.key],bv=b[sort.key];return av==null?bv==null?0:1:bv==null?-1:(sort.desc?bv-av:av-bv);});for(const r of sorted)r.r.parentNode.append(r.r);}settings.sort=sort;renderProfit();}
function select(r){if(selected===r&&activeFrame){settings.collapsed=false;updateWidth();return;}selected=r;for(const x of rows)x.r.classList.toggle('gwe-selected',x===r);settings.collapsed=false;updateWidth();store();itemTitle.textContent=r.name;stats.textContent=`Buy ${C.fmt(r.buy)}  ·  Sell ${C.fmt(r.sell)}  ·  ROI ${r.roi==null?'—':r.roi.toFixed(2)+'%'}`;link.href=r.url;link.hidden=false;renderProfit();chartData=[];chartHost.hidden=true;expandButton.disabled=true;setExpandedChart(false);hover=null;chartStatus.textContent='Waiting for the item page’s chart data…';clearInterval(timer);token=crypto.randomUUID();activeFrame=el('iframe');activeFrame.title=r.name+' — original GW2BLTC';activeFrame.src=r.url;activeFrame.referrerPolicy='same-origin';frameHost.replaceChildren(activeFrame);frameLabel.hidden=false;frameLabel.open=false;activeFrame.addEventListener('load',()=>requestChart());let attempts=0;timer=setInterval(()=>{requestChart();if(++attempts>=15){clearInterval(timer);if(!chartData.length){chartStatus.textContent='Custom chart unavailable. The original item page is shown below if embedding is supported.';frameLabel.open=true;}}},1200);}
function requestChart(){if(activeFrame?.contentWindow)activeFrame.contentWindow.postMessage({type:'gw2enh:read-chart',token},location.origin);}
function renderProfit(){if(!profitBody)return;profitBody.replaceChildren();if(!selected)return;for(const q of [...new Set([...C.quantities(settings.quantities),settings.qty])].sort((a,b)=>a-b)){const p=C.calc(selected.buy,selected.sell,q);const tr=el('tr');for(const [i,v] of [q.toLocaleString(),C.fmt(p?.cost),C.fmt(p?.fees),C.fmt(p?.profit)].entries())tr.append(el('td',i===3&&p?(p.profit>=0?'gwe-positive':'gwe-negative'):'',v));profitBody.append(tr);}}
function classify(n){n=n.toLowerCase();if(/volume|quantity|demand|supply|listed|delisted|sold|count|orders|bids|offers|minimum|maximum|\bmin\b|\bmax\b|std/.test(n))return '';if(/\bbuy(?:s|ing)?\b|\bbid price\b/.test(n))return 'buy';if(/\bsell(?:s|ing)?\b|\bask price\b/.test(n))return 'sell';return '';}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==activeFrame?.contentWindow||e.data?.type!=='gw2enh:chart'||e.data.token!==token||!Array.isArray(e.data.series))return;const series=e.data.series.filter(s=>typeof s?.name==='string'&&Array.isArray(s.points));const b=series.find(s=>classify(s.name)==='buy'),s=series.find(s=>classify(s.name)==='sell');if(!b||!s||b.unit&&s.unit&&b.unit!==s.unit)return;const valid=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[1]>0;const m=new Map(b.points.filter(valid));const joined=s.points.filter(valid).filter(p=>m.has(p[0])).map(([t,s])=>({t,b:m.get(t),s})).sort((a,b)=>a.t-b.t);if(joined.length<2)return;chartData=joined;chartData.unit=b.unit||s.unit||'source units';clearInterval(timer);chartStatus.textContent=`${b.name} / ${s.name} · ${joined.length.toLocaleString()} aligned points. Change range on original chart if needed.`;chartHost.hidden=false;expandButton.disabled=false;frameLabel.open=false;draw();});
function setExpandedChart(value){
  expandedChart=!!value;side.classList.toggle('gwe-chart-expanded',expandedChart);if(expandButton){expandButton.textContent=expandedChart?'Close expanded':'Expand';expandButton.setAttribute('aria-expanded',String(expandedChart));}hover=null;requestAnimationFrame(draw);
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&expandedChart){e.preventDefault();setExpandedChart(false);}});
function updateChartLegend(){const legend=$('.gwe-chartlegend',chartHost);if(!legend)return;legend.replaceChildren();for(const [label,cls] of [['Buy','buy'],['Sell','sell'],[chartMode.value,'metric'],['Break-even','zero']])legend.append(el('span','gwe-legend-'+cls,label));}
const day=864e5;
function aggregate(points,step){
  if(!step)return points;
  const buckets=new Map();for(const p of points){const k=Math.floor(p.t/step)*step;let v=buckets.get(k);if(!v){v={t:0,b:0,s:0,n:0};buckets.set(k,v);}v.t+=p.t;v.b+=p.b;v.s+=p.s;v.n++;}
  return [...buckets.values()].map(v=>({t:v.t/v.n,b:v.b/v.n,s:v.s/v.n,n:v.n}));
}
function tickStep(span,n){const raw=span/n,p=10**Math.floor(Math.log10(raw||1));return ([1,2,2.5,5,10].find(v=>v*p>=raw)||10)*p;}
function ticks(lo,hi,n){const step=tickStep(hi-lo,n);return Array.from({length:Math.min(30,Math.max(0,Math.floor((hi-Math.ceil(lo/step)*step)/step+1e-9)+1))},(_,i)=>(Math.ceil(lo/step)+i)*step);}
function draw(){
  if(!chartData.length||chartHost.hidden)return;
  const w=chartCanvas.clientWidth,h=chartCanvas.clientHeight||320,dpr=devicePixelRatio||1;if(w<100)return;chartCanvas.width=Math.round(w*dpr);chartCanvas.height=Math.round(h*dpr);const g=chartCanvas.getContext('2d');g.scale(dpr,dpr);
  const days={'24h':1,'7d':7,'14d':14,'30d':30,'90d':90}[range.value],end=chartData.at(-1).t,requestedStart=days?end-days*day:chartData[0].t,start=Math.max(requestedStart,chartData[0].t);
  const raw=chartData.filter(p=>p.t>=start),span=end-start,requestedSpan=end-requestedStart;
  let step=resolution.value==='raw'?0:requestedSpan<=day?15*60e3:requestedSpan<=14*day?3600e3:requestedSpan<=30*day?4*3600e3:day;
  let a=aggregate(raw,step);if(a.length<2&&raw.length>=2){step=0;a=raw;}
  if(a.length<2){g.fillStyle='#b6c3cf';g.font='12px system-ui';g.fillText('Not enough loaded points in this range.',12,30);return;}
  const partial=days&&chartData[0].t>requestedStart+Math.max(step,requestedSpan*.015);
  const gaps=a.slice(1).map((p,i)=>p.t-a[i].t).sort((a,b)=>a-b),typicalGap=gaps[Math.floor(gaps.length/2)]||step||1,gapLimit=Math.max(step,typicalGap)*3;
  const sampleText=step?`${step/3600e3>=1?step/3600e3+'h':step/60e3+'m'} averages`:'Raw quotes';
  chartStatus.textContent=`${sampleText} · ${a.length.toLocaleString()} points${partial?' · Only '+((end-chartData[0].t)/day).toFixed(1)+' days loaded':''}.`;
  const mode=chartMode.value,metric=p=>mode==='ROI'?100*(p.s*.85-p.b)/p.b:mode==='Margin'?100*(p.s*.85-p.b)/p.s:p.s*.85-p.b;
  const unit=String(chartData.unit||'source units'),isCopper=/^(?:c|copper|coppers)$/i.test(unit.trim());
  const price=v=>isCopper?C.fmt(v):Number(v.toPrecision(5)).toLocaleString(undefined,{maximumFractionDigits:3});
  const metricLabel=v=>mode==='Profit'?price(v):Number(v.toFixed(2))+'%';
  let pl=Infinity,ph=-Infinity,ml=0,mh=0;for(const p of a){pl=Math.min(pl,p.b,p.s);ph=Math.max(ph,p.b,p.s);const m=metric(p);ml=Math.min(ml,m);mh=Math.max(mh,m);}
  const pad=(ph-pl||Math.abs(ph)*.1||1)*.1;pl-=pad;ph+=pad;const mp=(mh-ml||1)*.12;ml-=mp;mh+=mp;
  g.font='12px system-ui';const pt=ticks(pl,ph,4),mt=ticks(ml,mh,4);const l=Math.max(46,...pt.map(v=>g.measureText(price(v)).width+10)),r=w-Math.max(48,...mt.map(v=>g.measureText(metricLabel(v)).width+10)),t=32,b=h-34;if(r-l<65)return;
  const X=p=>l+(p.t-start)/(span||1)*(r-l),Y=v=>b-(v-pl)/(ph-pl)*(b-t),M=v=>b-(v-ml)/(mh-ml)*(b-t);
  g.textAlign='left';g.fillStyle='#c7d3df';g.fillText(isCopper?'Price (coins)':`Price (${unit.slice(0,18)})`,l,15);g.textAlign='right';g.fillStyle='#a6e6b8';g.fillText(mode==='Profit'?'Net profit':mode+' (%)',r,15);
  g.strokeStyle='#303b46';g.lineWidth=1;
  for(const v of pt){const y=Y(v);g.beginPath();g.moveTo(l,y);g.lineTo(r,y);g.stroke();g.fillStyle='#c1cbd6';g.textAlign='right';g.fillText(price(v),l-5,y+4);}
  for(const v of mt){const y=M(v);g.fillStyle='#a6e6b8';g.textAlign='left';g.fillText(metricLabel(v),r+5,y+4);}
  const zero=M(0);g.strokeStyle='#a0b0ba';g.setLineDash([3,4]);g.beginPath();g.moveTo(l,zero);g.lineTo(r,zero);g.stroke();g.setLineDash([]);

  g.save();g.beginPath();g.rect(l,t,r-l,b-t);g.clip();g.lineJoin='round';g.lineCap='round';
  for(const [fn,col,dash] of [[p=>Y(p.b),'#75c1ff',[]],[p=>Y(p.s),'#ffd080',[]],[p=>M(metric(p)),'#83e3a7',[5,3]]]){g.strokeStyle=col;g.lineWidth=2;g.setLineDash(dash);g.beginPath();a.forEach((p,i)=>!i||p.t-a[i-1].t>gapLimit?g.moveTo(X(p),fn(p)):g.lineTo(X(p),fn(p)));g.stroke();if(a.length<30){g.setLineDash([]);g.fillStyle=col;for(const p of a){g.beginPath();g.arc(X(p),fn(p),2.5,0,Math.PI*2);g.fill();}}}g.restore();g.setLineDash([]);
  const dateLabel=ts=>span<=day?new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const count=Math.max(2,Math.min(6,Math.floor((r-l)/65)));g.fillStyle='#bdc9d5';for(let i=0;i<=count;i++){const ts=start+span*i/count,xx=l+(r-l)*i/count;g.textAlign=i===0?'left':i===count?'right':'center';g.fillText(dateLabel(ts),xx,h-12);}
  if(hover!=null&&hover>=l&&hover<=r){
    const target=start+(hover-l)/(r-l)*span;let lo=0,hi=a.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(a[mid].t<target)lo=mid+1;else hi=mid;}const p=lo>0&&Math.abs(a[lo-1].t-target)<Math.abs(a[lo].t-target)?a[lo-1]:a[lo];
    if(Math.abs(p.t-target)>Math.max(step*2,span*.06))return;
    g.strokeStyle='#a6b4c4';g.lineWidth=1;g.beginPath();g.moveTo(X(p),t);g.lineTo(X(p),b);g.stroke();
    const lines=[new Date(p.t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),`Buy   ${price(p.b)}`,`Sell   ${price(p.s)}`,`${mode}   ${metricLabel(metric(p))}`];
    const tw=Math.max(...lines.map(v=>g.measureText(v).width))+20,th=lines.length*17+10,tx=Math.max(2,Math.min(w-tw-2,X(p)+(X(p)>w/2?-tw-10:10)));g.fillStyle='#101820f5';g.fillRect(tx,t+5,tw,th);g.strokeStyle='#526477';g.strokeRect(tx,t+5,tw,th);g.textAlign='left';lines.forEach((v,i)=>{g.fillStyle=['#e2e9f0','#75c1ff','#ffd080','#83e3a7'][i];g.fillText(v,tx+10,t+22+i*17);});
  }
}
async function init(){try{const x=await chrome.storage.local.get('gwe-settings');settings={...settings,...x['gwe-settings']};sort=settings.sort??null;}catch{}if(!parse())return;build();}
init();
})();
