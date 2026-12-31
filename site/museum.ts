import {hasPage} from '#engine/site/lib/floor.ts'
import {agesOfPlace} from '#engine/site/kit/parts.ts'
import {peopleToStartWith} from '#engine/site/lib/guides.ts'
import {guides} from '#engine/site/lib/guides.ts'
import {Notes,prose} from '#engine/site/lib/prose.ts'
import {h, type Raw} from '#engine/site/lib/html.ts'
import type {Museum} from '#engine/site/kit/museum.ts'
import {head,type HeadOpts} from '#engine/site/kit/head.ts'
import {recordView} from '#engine/site/kit/views.ts'
import {apiFileOf} from '#engine/site/lib/api-address.ts'
import {footLinks} from '#engine/site/lib/foot-links.ts'
import {raw} from '#engine/site/lib/html.ts'
import {verifyHead} from './verify-head.ts'

function localShell(ctx:Ctx,passages:Ctx["store"]["texts"]) {
 const byUrl=new Map([...ctx.store.byId.values()].map(r=>[r.url,r] as const))
 const footer=h`<footer class="site-foot"><img class="museum-emblem" src="/emblem.svg" width="32" height="32" alt="">Research in review
 <nav id="navigation" aria-label="More from the museum"><div class="help-links">${helpItems}</div>
 <ul class="help-links api-links">${raw(footLinks())}</ul></nav></footer>`
 return (url:string,title:string,body:Raw)=>{
   const r=byUrl.get(url)
   if(r?.cls==='place'&&r.names?.length){
    const name=r.names[0]
    const direction=name.lang==='ar'||name.lang==='fa'?'rtl':'ltr'
    const note=h`<p class="source-script"><bdi lang="${name.lang}" dir="${direction}">${name.t}</bdi></p>`
    body=raw(body.s.replace('</h1>',()=>'</h1>'+note.s))
   }
   if(r&&["source/lb-hill-oxford", "source/lb-hill-cambridge", "event/hadiqat-al-akhbar-first-issue"].includes(r.id)){
    const subject=ctx.store.byId.get('person/khalil-al-khuri')!
    body=h`${body}<p class="start-return"><a href="${subject.url}">Person · ${subject.label}</a></p>`
   }
   const v=r?recordView({...ctx.store,texts:passages},r):undefined
   // This study prints a single summary paragraph when the country template includes one.
   // Keep record metadata separate from passage search. Never index a paragraph absent from the page.
   const passage=passages.find(p=>p.url===url)
   if(passage&&v?.frame&&v.quiet){
     const account=v.frame
     const notice=v.quiet
     body=h`<article class="quiet-reading">
       <h1>${r!.label}</h1>
       <h2>${account.core.title}</h2>${account.core.text}
       <h2>${account.accounts.title}</h2><p>${notice.order}</p>
       ${account.accounts.list.map(a=>h`<h3>${a.label}</h3>${a.text}`)}
       ${account.after??''}${account.written}
       <h2>Sources</h2><ol>${v.sources.map(s=>h`<li id="src-${s.n}"><a href="${s.url}">${s.label}</a> · ${s.loc}</li>`)}</ol>
       <p>${notice.verdict}</p><p>${notice.wayOut.text} <a href="${notice.wayOut.href}">${notice.wayOut.label}</a></p>
     </article>`
     ctx.store.texts.push(passage)
   }else if(passage&&r?.id==='period/republic'){
     if(!v?.account||!body.s.includes(v.account.s))throw Error('The chapter is missing its account')
     ctx.store.texts.push(passage)
   }else if(passage){
     if(passage.parts.length!==1||passage.parts[0]?.id!=='h-account'||typeof r?.x?.summary!=='string')
       throw Error('Review new account structure at '+url)
     const shown=h`<p>${r.x.summary}</p>`.s
     if(body.s.includes(shown)){
       const anchored=h`<p id="h-account">${r.x.summary}</p>`
       body=raw(body.s.replace(shown,()=>anchored.s))
       ctx.store.texts.push({...passage,parts:[{id:'h-account',heading:'',html:shown}]})
     }
   }
   // The record's own terms and those of its sources are distinct.
   if(r && ["place/beirut", "place/tripoli"].includes(r.id)){
     if(!r.src.some(s=>s.id==='source/hot-lebanon'))throw Error('Review the city attribution for '+r.id)
     body=h`${body}<p>Settlement names and classifications © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via HOT and HDX. <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>`
   }
   if(url==='/about/licences/'){
     body=h`${body}<h2>Using the records</h2><p>The museum’s own texts use CC BY-SA 4.0. Its own structured data uses CC0 1.0. Check each record’s JSON for attribution and other terms under <code>license</code>. The books, articles, images and other materials cited have their own terms.</p>`
   }
   if(r?.cls==='holder'){
     body=h`${body}<p>These collection links document where the objects are held. The catalogue credits apply to the data. Check the terms of each image separately.</p>`
   }
   if(r?.id==='event/beirut-dispatch-1943'&&!body.s.includes('href="/guestbook/republic/"'))body=h`${body}<p><a href="/guestbook/republic/">Read the chapter</a></p>`
   if(r?.id==='source/wikidata')body=raw(body.s.replace('These entries give the coordinates','The P625 statements give the coordinates'))
   const data=apiFileOf(url)
   const opts:HeadOpts={early:['/assets/theme.js'],url,title:v?.fullTitle??title,...(v?{desc:v.description,jsonLd:v.jsonLd,...(v.card?{card:v.card}:{})}:{})}
   const draft=head(ctx.museum,{...opts,index:false})
   verifyHead(ctx,opts,draft,r?.id)
   const pageHead=url==='/404.html'?draft:head(ctx.museum,opts)
   return h`<!doctype html><html lang="en" dir="ltr"><head>${pageHead}</head><body>
   <a class="skip" href="#main">Skip to content</a>
   <header class="site-head"><a href="/"><img class="museum-emblem" src="/emblem.svg" width="32" height="32" alt="">The Open Hall</a> · Lebanon<a class="short-menu" href="#navigation">Menu</a>${linksToHelp}<button type="button" id="tone">Change theme</button></header>
   <main id="main" tabindex="-1">${url==="/" ? h`<div class="country-mast"><span class="country-name">The Open Hall</span><span class="country-caption">Enter the hall</span></div>` : h``}${body}${data?h`<p><a class="record-json" type="application/json" href="${data}">Record data (JSON)</a></p>`:''}</main>
   ${footer}<script type="module" src="/assets/hall-theme.js"></script></body></html>`.s
 }
}
import {apiPage} from '#engine/site/kit/api-page.ts'
import {num} from '#engine/site/lib/html.ts'
import type {Ctx} from '#engine/site/kit/museum.ts'
const help = {"about": "The Open Hall brings together objects associated with Byblos and Tyre. Read about Phoenician writing at Byblos and Sidon, or read about a Beirut newspaper in 1858.\n\nAI agents built this museum of Lebanon, and no human historian has reviewed the texts. Write to lebanon@islam.museum with questions, comments or concerns, to discuss outreach or to volunteer.", "volunteer": "This study includes {{objects}} objects associated with Byblos or Tyre. The gold dinar is attributed to Tyre. Where it was found remains unknown.\n\nCan you check the coin against a published catalogue in Arabic or French? Send the entry number and a page reference to lebanon@islam.museum. Tell us whether the entry describes a mint, a findspot or both. Volunteering here is unpaid.", "giving": [["PayPal", "https://www.paypal.com/donate/?business=KHXBWQAVZK3VE&no_recurring=0&item_name=Support+islam.museum%21+An+ad-free%2C+open-source+archive+mapping+14+centuries+of+Islamic+history%2C+figures%2C+and+heritage.&currency_code=CAD"], ["GoFundMe", "https://www.gofundme.com/f/help-keep-islammuseum-free-for-everyone"], ["LaunchGood", "https://www.launchgood.com/v4/campaign/build_the_worlds_first_open_digital_museum_of_islam_islammuseum"], ["Buy Me a Coffee", "https://buymeacoffee.com/islammuseum"], ["Patreon (monthly membership)", "https://www.patreon.com/14118699/join"], ["GitHub Sponsors (monthly or once)", "https://github.com/sponsors/amado2k5"], ["Raisely (monthly or once)", "https://build-islam-museum.raiselysite.com/"]], "donate": "Support a hall with room for every visitor.", "email": "lebanon@islam.museum"}
const helpItems=h`
<a href="/guestbook/">Guest book</a><a href="/room/">Rooms</a><a href="/map/">Map</a><a href="/corridor/">Two records</a><a href="/doorplates/object/">By name</a><a href="/search/">Search</a><a href="/about/">About</a><a href="/about/volunteer/">Volunteer</a>
<a href="https://shop.islam.museum/">Shop</a><a href="/about/donate/">Donate</a>
<a href="/about/privacy/">Privacy</a><a href="/about/licences/">Licences</a>`
const linksToHelp=h`<nav class="help-links" aria-label="Museum information">${helpItems}<a href="/about/api/">API and MCP</a></nav>`
function helpPages(ctx:Ctx, render:(url:string,title:string,body:Raw)=>string){
 const values={
   objects:['records:object',ctx.records('object').length],
   subjects:['records', [...ctx.store.byId.values()].filter(r=>r.cls!=='media').length],
   references:['records:source',ctx.records('source').length]
 } as const
 const text=(s:string)=>s.split(/\n\n/).map(p=>h`<p>${p.split(/(\{\{\w+\}\}|[a-z-]+@islam\.museum)/).map(part=>{
   if(part===help.email)return h`<a href="mailto:${help.email}">${part}</a>`
   const key=part.slice(2,-2) as keyof typeof values
   if(!part.startsWith('{{'))return part
   const [claim,total]=values[key]
   return h`<span data-claim="${claim}">${num(total)}</span>`
 })}</p>`)

 const page=(url:string,title:string,body:Raw)=>ctx.page(url,render(url,title,h`${["/about/","/about/volunteer/","/about/donate/"].includes(url)?h`<img class="large-emblem" src="/emblem.svg" width="128" height="128" alt="">`:h``}<h1>${title}</h1>${body}`),{family:'about'})

 page('/about/','About',h`${text(help.about)}`)
 ctx.page('/about/method/',render('/about/method/','How the museum is made',h`<h1>How the museum is made</h1>
  <p>AI agents built this museum. No human historian has reviewed its texts. The name and date below an account identify its writer and the version you are reading.</p>
  <h2>Reading a source</h2>
  <p>A numbered note leads to the catalogue, document or study behind a statement. The record for the source gives its location and terms. A date from a diplomatic report can describe the report itself. The chapter on the republic distinguishes those dates from later acts of recognition.</p>
  <h2>Places and names</h2>
  <p>The directory uses the settlement inventory for names. Where the map uses a separate source for coordinates, the city record identifies both sources. We keep disputed boundaries open for review.</p>
  <p><a href="/about/licences/">Sources and licences</a></p>`),{family:'method'})
 page('/about/volunteer/','Volunteer',h`${text(help.volunteer)}
 <p>See <a href="https://islam.museum/en/volunteer/">how the museum family works with volunteers</a>.</p>`)
 page('/about/donate/','Donate',h`<p>${help.donate}</p>
 <p>The founder pays the costs. Gifts to islam.museum support the entire family of museums. Every page is free. A gift gives no say over what appears here.</p>
 <p>Each payment service handles your gift. The museum never sees your card details.</p>
 <ul>${help.giving.map(([name,url])=>h`<li><a href="${url}">${name}</a></li>`)}</ul>
 <p><a href="https://islam.museum/en/support/">See the family’s costs</a></p>`)
 page('/about/privacy/','Privacy',h`<p>The host adds the script <code>/.webmcp/bridge.js</code> to each page.</p><p>Writing to ${help.email} sends your address and message to the museum. Your email service handles delivery.</p>
 <p>The shop and payment links take you to other sites. The payment service handles your card details.</p>`)
 page('/about/licences/','Licences',h`<p>Check the source and the rights attached to each record. A reference link gives the location of a source. Reuse of a linked image or text depends on its own terms.</p>
 <p>The settlement points come from OpenStreetMap contributors via HOT and HDX, under <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>
 <p><a href="/about/api/">Read about the API and its data files</a>.</p>`)
 const api=apiPage(ctx.store)
 page('/about/api/',api.title,api.body)
}

export default {
 standsFor:{period:r=>'/guestbook/'+r.slug+'/'},
 styles:{sheet:['study.css','fonts.css']},firstFonts:["Piazzolla", "Nunito Sans"],engineScripts:['search-keys.js','theme.js'],themeColour:{dark:'#04282F',light:'#D3ECEE'},
 pages(ctx){
  const passages:Ctx["store"]["texts"]=[]
  const layout=localShell(ctx,passages)
  const points = [{"id": "place/tripoli", "lat": 34.4373616, "lon": 35.8348551, "label": "Tripoli", "url": "/place/tripoli/", "x": 62.5275, "y": 27.0}, {"id": "place/beirut", "lat": 33.8959203, "lon": 35.47843, "label": "Beirut", "url": "/place/beirut/", "x": 37.4725, "y": 73.0}]
  // The map and the corridor link to these cities even in a sample build.
  const places=ctx.records('place')
  for (const point of points) {
    const record=ctx.store.byId.get(point.id)
    if(!record||record.cls!=='place'||record.url!==point.url||!hasPage(ctx.store,record))throw Error('City record missing')
    if(ctx.partial&&!places.some(r=>r.id===point.id))places.push(record)
  }
  const governors=places.filter(r=>r.kind==='governorate').sort((a,b)=>a.label.localeCompare(b.label,'en'))
  const unitList=h`<h2>Governorates</h2><p>These nine entries use the 2017 boundary layer. The administrative groupings are under review.</p>
   <ul>${governors.map(r=>h`<li><a href="${r.url}">${r.label}</a></li>`)}</ul>`
  const map=h`<section class="city-map">
   <h1>Two cities</h1>
   <p>North is up. The two markers show city labels from the settlement inventory.</p>
   <div class="city-field" aria-label="City positions">
    ${points.map((point,i)=>h`<a class="city-pin city-pin-${i+1}" href="${point.url}" aria-label="${i+1}. ${point.label}">${i+1}</a>`)}
   </div>
   <p>Tripoli lies north and east of Beirut.</p>
   <ol>${points.map(point=>h`<li><a href="${point.url}">${point.label}</a> · ${point.lat}° N, ${point.lon}° E</li>`)}</ol>
   <p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via HOT and HDX. <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>
   <p>The plot is a local comparison of two points. Use the record links for the source and date.</p>
  </section>`
  ctx.page('/map/',layout('/map/','Two cities',map),{family:'map'})

  helpPages(ctx,layout)
  const pieces=ctx.records('object')
  const stories=["state", "topic"].flatMap(cls=>ctx.records(cls))
  const list=[...ctx.records('period'),...ctx.records('person'),...ctx.records('story'),...pieces,...ctx.records('work'),...stories,...ctx.records('source'),...ctx.records('holder'),...ctx.records('event'),...ctx.records('group'),...ctx.records('monument'),...places]
  const rooms=ctx.records('group').slice().sort((a,b)=>a.label.localeCompare(b.label,'en'))
  const doors=h`<nav class="community-doors" aria-label="Community rooms">${rooms.map(r=>h`<a href="${r.url}">${r.label}</a>`)}</nav>`
  const namesOnRegister=['Alawite','Armenian Catholic','Armenian Orthodox','Assyrian','Chaldean','Coptic','Druze','Evangelical Protestant','Greek Catholic','Greek Orthodox','Ismaili','Jewish','Maronite','Roman Catholic','Shia','Sunni','Syriac Catholic','Syriac Orthodox']
  const directoryNote=h`<details><summary>Communities on the 2023 list</summary><p>These names describe legal recognition in the 2023 report. The hall also includes communities outside that list.</p>
    <ul>${namesOnRegister.map(name=>h`<li>${name}</li>`)}</ul>
    <p><a href="/source/lb-communities/">Source and date of the list</a></p></details>`
  const referencesFor=(r:typeof list[number])=>h`<h2>Sources</h2><ul>${r.src.map(src=>h`<li><a href="${ctx.store.byId.get(src.id)!.url}">${src.label}</a> · ${src.loc}</li>`)}</ul>`
  const links=(rr:typeof list)=>h`<ul>${rr.map(r=>h`<li><a href="${r.url}"><bdi>${r.label}</bdi></a></li>`)}</ul>`
  // One evidenced connection, available as ordinary HTML with no graph binding.
  const pair={"first": "event/hadiqat-al-akhbar-first-issue", "predicate": "occurred_at", "second": "place/beirut", "source": "source/lb-hill-cambridge", "index": 1, "address": "/corridor/", "heading": "Where the first issue appeared", "relation": "Published in", "sentence": "Khalīl al-Khūrī published the first issue of Ḥadīqat al-Akhbār in Beirut on 1 January 1858.", "caution": "Peter Hill gives the date and place. The original issue has yet to be inspected directly.", "locator": "Introduction, page 1", "url": "https://assets.cambridge.org/97811084/91662/excerpt/9781108491662_excerpt.pdf#page=1"}
  const left=list.find(r=>r.id===pair.first), right=list.find(r=>r.id===pair.second)
  const pairSource=list.find(r=>r.id===pair.source)
  const edge=left?.rel?.find(r=>r[0]===pair.predicate && r[1]===pair.second)
  if(!left||!right||!pairSource||!edge||left.src[pair.index]?.id!==pairSource.id||pairSource.page!==pair.url)throw Error('Check the source of the paired records')
  const pairBack=(id:string)=>id===left.id||id===right.id?h`<p><a class="pair-return" href="${pair.address}">Connection · ${pair.heading}</a></p>`:''
  ctx.page(pair.address,layout(pair.address,pair.heading,h`<p>Lebanon · Two records</p>
   <h1>${pair.heading}</h1>
   <p id="pair-sentence">${pair.sentence}</p>
   <nav class="pair-path" aria-label="Connected records" aria-describedby="pair-sentence">
    <a href="${left.url}"><bdi>${left.label}</bdi></a>
    <span>${pair.relation} <i class="pair-arrow" aria-hidden="true"></i></span>
    <a href="${right.url}"><bdi>${right.label}</bdi></a>
   </nav>
   <p>${pair.caution}</p>
   <h2>Evidence</h2>
   <p class="pair-cite"><a href="${pairSource.url}"><bdi>${pairSource.label}</bdi></a> · ${pair.locator}</p>
   <p><a href="/">Return to the entrance</a></p>`),{family:'pair'})
  const directory=(cls:string)=>'/doorplates/'+cls+'/'
  const className=(cls:string)=>{
   const plural=ctx.store.schema.classes[cls]?.plural
   if(!plural)throw Error('A class label is missing for '+cls)
   return plural[0]!.toUpperCase()+plural.slice(1)
  }
  const order=new Intl.Collator('en',{sensitivity:'base',numeric:true,ignorePunctuation:true})
  const classes=[...new Set(list.map(r=>r.cls))].sort((a,b)=>order.compare(className(a),className(b)))
  if(!classes.includes('object')||new Set(list.map(r=>r.url)).size!==list.length)throw Error('Check the by-name entrance and record URLs')
  const grouped=classes.map(cls=>({cls,rows:list.filter(r=>r.cls===cls).sort((a,b)=>order.compare(a.label,b.label)||a.url.localeCompare(b.url,'en'))}))
  for(const {cls,rows} of grouped){
   const title=className(cls)+' by name'
   const menu=h`<nav class="name-types" aria-label="Record types">${grouped.map(g=>h`<a href="${directory(g.cls)}" aria-current="${cls===g.cls?'page':'false'}">${className(g.cls)} <span>${g.rows.length}</span></a>`)}</nav>`
   const credit=cls==='place'?h`<p>City labels © OpenStreetMap contributors via HOT and HDX, ODbL 1.0. <a href="/source/hot-lebanon/">Source and licence</a></p>`:''
   ctx.page(directory(cls),layout(directory(cls),title,h`<p>By name · All <span data-claim="records">${list.length}</span> records in this study</p><h1>${title}</h1>${menu}
    <ol class="name-list">${rows.map(r=>h`<li><a href="${r.url}"><bdi>${r.label}</bdi>${r.cls==='place'&&r.names?.length?h` <bdi lang="ar" dir="rtl">${r.names[0].t}</bdi>`:''}</a></li>`)}</ol>
    ${credit}<p><a href="/search/">Search all records</a> · <a href="/">Return to the entrance</a></p>`),{family:'by-name'})
  }
  const toList=(cls:string)=>h`<p class="name-return"><a href="${directory(cls)}">${className(cls)} by name</a></p>`
  const originalNames:Record<string,{value:string,lang:string,dir:string}>={}
  for(const record of list){
   const name=record.names?.find(n=>n.lang==='ar')
   if(record.cls==='place'&&name)originalNames[record.id]={value:name.t,lang:name.lang,dir:'rtl'}
  }
  const subjects=guides(ctx.store)
  const starters=peopleToStartWith(ctx.store)
  if(starters.length!==1||starters[0]?.id!=='person/khalil-al-khuri'||starters[0]?.cls!=='person'||!starters[0]?.src?.some(x=>x.id==='source/lb-hill-oxford'))throw Error('Check starter person and source')
  const starter=starters[0]!
  const names=list.slice().sort((a,b)=>a.label.localeCompare(b.label,'en'))
  ctx.page('/search/',layout('/search/','Search',h`<section class="lb-find" aria-labelledby="search-title">
  <p>Lebanon · The Open Hall</p><h1 id="search-title">Search the collection</h1>
  <form action="/search/" role="search">
   <label for="q">Name, title or accession number</label>
   <div><input id="q" type="search" autocomplete="off" spellcheck="false" dir="auto" enterkeyhint="search"><button>Search</button></div>
  </form>
  <p>Try <a href="/search/#q=Byblos">Byblos</a> or <a href="/search/#q=23.10.4">23.10.4</a>.</p>
  <nav aria-label="Subject guides" id="subjects">${subjects.map(g=>h`<h2>${g.title}</h2><ol>${g.links.map(l=>h`<li><a href="${l.url}">${l.label}</a></li>`)}</ol>`)}</nav>
  <aside class="start-person" aria-labelledby="starter-heading">
   <h2 id="starter-heading">A Beirut newspaper</h2>
   <p>On 1 January 1858, Khalīl al-Khūrī published the first issue of Ḥadīqat al-Akhbār.</p>
   <p><a href="${starter.url}">Read about ${starter.label}</a></p>
  </aside>
  <noscript>Use the alphabetical list below to browse without JavaScript.</noscript>
  <div class="lb-status"><h2 id="find-status" data-fills="search" role="status" aria-atomic="true">All <span data-claim="records">${names.length}</span> records</h2><a id="clear" hidden href="/search/">Clear</a></div>
  <ul id="results">${names.map(r=>{
   const native=originalNames[r.id]
   const fields=native?[native.value]:r.cls==='object'?[...(r.facts??[]).filter(f=>['catalogue title','accession number'].includes(f.k.toLowerCase())).map(f=>f.v),...(r.src??[]).map(s=>s.label),r.desc].filter(Boolean):[]
   return h`<li data-extra="${JSON.stringify(fields)}"><small>${r.cls}</small><a href="${r.url}"><bdi>${r.label}</bdi></a><span lang="${native?.lang??'en'}" dir="${native?.dir??'auto'}"></span></li>`
  })}</ul>
  <p>City labels © OpenStreetMap contributors via HOT and HDX, ODbL 1.0. <a href="/source/hot-lebanon/">Source and licence</a></p>
  </section><script type="module" src="/assets/lebanon-search.js"></script>`),{family:'search'})
  // Local navigation fixture from wave1-age-study. No graph or period schema changes.
  const study={"age": "Ottomans and the emirs of the Mountain", "land": "Beirut", "date": "Beirut · 1 January 1858", "limit": "Both accounts are by Peter Hill. The original issue awaits inspection. The date predates the later press period. The date alone establishes no political jurisdiction.", "label": "First issue of Hadiqat al-Akhbar", "id": "event/hadiqat-al-akhbar-first-issue", "description": "", "source": "source/lb-hill-cambridge", "status": "Proposed links", "credit": "Peter Hill · Introduction, page 1", "ref": "/source/lb-hill-cambridge/", "one": "/guestbook/emirs-of-the-mountain/", "place": "/room/beirut/", "region": "/room/", "intersection": "/guestbook/emirs-of-the-mountain/beirut/", "record": "/event/hadiqat-al-akhbar-first-issue/", "ages": "/guestbook/"}
  const example=list.find(r=>r.id===study.id)
  if(study.source){
   if(!example || example.url!==study.record || example.label!==study.label || !example.src.some(x=>x.id===study.source) || !list.some(r=>r.url===study.ref))throw Error('Recheck the age and land evidence')
  }else if(example)throw Error('Replace the evidence page with the record link')
  const byAge=h`<a href="${study.one}">${study.age}</a>`
  const byLand=h`<a href="${study.place}">${study.land}</a>`
  const joint=h`<a href="${study.intersection}">${study.date}</a>`
  const subject=h`<a href="${study.record}">${study.label}</a>`
  const note=h`<p class="scope-note">${study.status}</p><p>${study.limit}</p>`
  const evidence=h`<p><a href="${study.ref}">${study.credit}</a></p>`
  const trail=h`<nav aria-label="Age and land" class="study-trail">${note}<p>${joint}</p><p>${byAge} · ${byLand}</p>${evidence}</nav>`
  function browse(url:string,heading:string,family:string,contents:Raw){
   ctx.page(url,layout(url,heading,h`<p>One example · Age and land</p><h1>${heading}</h1>
    <section class="study-trail">${contents}</section>${note}${evidence}<p><a href="/">Return to the entrance</a></p>`),{family})
  }
  browse(study.ages,'Guest book','age-index',h`<ul class="guest-lines"><li><a href="/monument/nahr-el-kalb-1/">The cuneiform inscription near the mouth of the Nahr el-Kalb</a></li><li><a href="/monument/qozhaya-press/">The printing press at Qozhaya</a></li></ul><h2>Choose an age</h2><p><a href="/guestbook/republic/">Dated example · The republic</a></p><p>${byAge}</p><p><a href="${study.region}">Browse by land</a></p>`)
  browse(study.one,study.age,'age',h`<h2>${study.date}</h2><p><a href="${study.intersection}">${study.land}</a></p><p>${subject}</p><p><a href="${study.ages}">All ages</a></p>`)
  browse(study.region,'Rooms','land-index',h`<h2>Community rooms</h2>${doors}${directoryNote}${unitList}<h2>Choose a land</h2><p>${byLand}</p><p><a href="${study.ages}">Browse by age</a></p>`)
  browse(study.place,study.land+' room','land',h`<h2>${study.date}</h2><p><a href="${study.intersection}">${study.age}</a></p><p>${subject}</p><p><a href="${study.region}">All lands</a></p>`)
  browse(study.intersection,study.age+' · '+study.land,'age-land',h`<h2>${study.date}</h2><p>${subject}</p><p>Age · ${byAge}</p><p>Land · ${byLand}</p>`)
  ctx.page('/',layout('/',"The Open Hall",h`<p>Lebanon</p><h1>The Open Hall</h1><h2>Community rooms</h2>${doors}<h2>Guest book</h2>
  <ul class="guest-lines"><li><a href="/place/osm-4746570478/">Byblos</a></li><li><a href="/monument/nahr-el-kalb-1/">The cuneiform inscription near the mouth of the Nahr el-Kalb</a></li><li><a href="/monument/qozhaya-press/">The printing press at Qozhaya</a></li></ul>
  <p><a href="/search/#subjects">Subject guides</a> · <a href="/doorplates/place/">Places by name</a></p><p><a href="${study.ages}">Browse by age</a> · <a href="${study.region}">Browse by land</a></p><p>Byblos, the inscriptions at Nahr el-Kalb and the printing press at Qozhaya.</p><h2>Objects</h2>${links(pieces)}<h2>Newspaper and publication event</h2>${links([...ctx.records('work'),...ctx.records('event').filter(r=>r.kind==='publication')])}<h2>Historical connections</h2>${links(stories)}<h2>Sources</h2>${links(ctx.records('source'))}<h2>Places and collections</h2>${links(list.filter(a=>a.cls==='holder'||a.cls==='place'||a.cls==='monument'))}`),{family:'home'})
  ctx.notFound(layout('/404.html','Page unavailable',h`<h1>Page unavailable</h1><a href="/">Back to the study</a>`))
  const account=ctx.store.byId.get('story/byblos-dates')
  if(!account||account.low)throw Error('Check catalogue story')
  const objectsForStory=[["322523", "23.10.4"], ["322525", "23.10.6"], ["322528", "23.10.9"]].map(([id,num])=>{
   const r=ctx.store.byId.get('object/met-'+id), src=ctx.store.byId.get('source/met-'+id)
   if(!r||!src||src.lic!=='cc0'||!r.src.some(c=>c.id===src.id&&c.loc===num&&c.url===src.page)||!account.rel?.some(e=>e[1]===r.id)||!r.facts?.some(f=>f.k==='From'&&f.v==='Byblos'))throw Error('Check catalogue '+num)
   return {r,src,num}
  })
  const returnToStory=(id:string)=>objectsForStory.some(g=>[g.r.id,g.src.id].includes(id))?h`<p><a href="${account.url}">${account.label}</a></p>`:''
  const chapter=ctx.store.byId.get('period/republic')!
  const datedExample=ctx.store.byId.get('event/beirut-dispatch-1943')!
  if(!chapter?.start||!datedExample?.start||datedExample.chapter!==chapter.id)throw Error('Check the chapter and event')
  const datedRecords=ctx.records('event').filter(r=>r.chapter===chapter.id)
  const related=[chapter,...datedRecords]
  const chapterView=recordView({...ctx.store,texts:[]},chapter)
  if(!chapterView.account)throw Error('The chapter needs its account')
  const references=(r:typeof chapter)=>h`<h2>Sources</h2><ol>${r.src.map(a=>{
   const doc=ctx.store.byId.get(a.id)!
   if(!doc||doc.page!==a.url)throw Error('Check the source for '+r.id)
   return h`<li><a href="${doc.url}">${doc.label}</a> · ${a.loc}</li>`
  })}</ol>`
  const yearRange=chapter.end?'From '+chapter.start.y+' to the transition in '+chapter.end.y:'From '+chapter.start.y
  ctx.page(chapter.url,layout(chapter.url,chapter.label,h`<p>Provisional chapter · ${yearRange}</p><h1>${chapter.label}</h1>
   ${chapterView.account}
   <h2>Dates in this chapter</h2><ol>${datedRecords.map(r=>h`<li><a href="${r.url}">${r.label}</a> · ${r.start?.y}</li>`)}</ol>
   <h2>Sources</h2><ol>${chapterView.sources.map(r=>h`<li id="src-${r.n}"><a href="${r.url}">${r.label}</a> · ${r.loc}</li>`)}</ol><p><a href="${study.ages}">Browse by age</a></p>`),{family:'record'})
  if(true){
   const ties=(datedExample.rel??[]).filter(e=>e[0]!=='in_period').map(e=>ctx.store.byId.get(e[1])!)
   ctx.page(datedExample.url,layout(datedExample.url,datedExample.label,h`<p>${datedExample.facts?.[0]?.v??datedExample.start.y}</p>
    <h1>${datedExample.label}</h1><p>${datedExample.desc}</p><p>${datedExample.x?.summary}</p>
    ${ties.map(a=>h`<p><a href="${a.url}">${a.label}</a></p>`)}
    ${references(datedExample)}<p><a href="${study.ages}">Browse by age</a></p>`),{family:'record'})
  }
  const standaloneIds:string[]=[...["source/lb-frus-1943","source/lb-us-relations"],...(true?[datedExample.id]:[])]
  for(const id of ["source/lb-frus-1943","source/lb-us-relations"]){
   const ref=ctx.store.byId.get(id)!
   const used=related.filter(r=>r.src.some(a=>a.id===ref.id))
   ctx.page(ref.url,layout(ref.url,ref.label,h`<h1>${ref.label}</h1>
    ${(ref.facts??[]).map(f=>h`<p>${f.k} · ${f.v}</p>`)}
    <p><a rel="external" href="${ref.page}">Original source</a> · ${ref.src[0].loc}</p>
    <p>${ref.x?.terms}</p>${ref.x?.licence_url?h`<p><a rel="external" href="${ref.x.licence_url}">Licence</a></p>`:h``}
    <h2>Cited by</h2>${used.map(a=>h`<p><a href="${a.url}">${a.label}</a></p>`)}`),{family:'record'})
  }

  for(const r of list.filter(a=>a.id!==chapter.id&&!standaloneIds.includes(a.id))){
   if(r.cls==='group'||r.cls==='monument'){
    const body=h`<article class="hall-reading"><h1>${r.label}</h1><p>${r.desc}</p>
     ${r.cls==='group'?h`<p>Recognition is a legal category. The rooms have equal space.</p>`:h`<p>${r.x?.summary}</p>`}
     ${referencesFor(r)}<p><a href="/">Back to the hall</a></p></article>`
    ctx.page(r.url,layout(r.url,r.label,body),{family:'record'})
    continue
   }
   if(r.id===starter.id){
    const context=r.rel?.find(e=>e[0]==='related_to')
    const entry=context?ctx.store.byId.get(context[1]):undefined
    const citations=r.src.map(x=>ctx.store.byId.get(x.id)!)
    const bio=h`<p>Person</p><h1>${r.label}</h1><p>${r.desc}</p><h2>Local connection</h2><p>${r.tie}</p>
    <p>${r.x?.summary}</p>${entry?h`<p><a href="${entry.url}">${entry.label}</a></p>`:''}
    <h2>Sources</h2><ul>${citations.map(s=>h`<li><a href="${s.url}">${s.label}</a></li>`)}</ul>
    ${toList(r.cls)}<p><a href="/search/">Search the collection</a></p>`
    ctx.page(r.url,layout(r.url,r.label,bio),{family:'record'})
    continue
   }

   if(r.id===account.id){
    const story=ctx.store.stories.get(r.slug)!
    const notes=new Notes()
    const opening=prose(story.intro,notes)
    const parts=story.parts.map(p=>h`<h2 id="s-${p.n}">${p.title}</h2>${prose(p.text,notes)}`)
    if(objectsForStory.some(g=>!notes.list.some(n=>n.id===g.src.id)))throw Error('Missing citation')
    const refs=notes.list.map((n,i)=>{
     const g=objectsForStory.find(v=>v.src.id===n.id)
     if(!g||!n.loc?.startsWith(g.num+','))throw Error('Check citation locator')
     return h`<li id="src-${i+1}"><a href="${g.src.url}">${n.loc}</a></li>`
    })
    const body=h`<p>Story · Byblos</p><h1>${r.label}</h1>${opening}${parts}
    <h2>Compare the objects</h2>${links(objectsForStory.map(g=>g.r))}
    <h2>Catalogue references</h2><p>The Metropolitan Museum of Art · Catalogue metadata · CC0 1.0</p><ol>${refs}</ol>
    <p><a href="/search/#subjects">Subject guides</a> · <a href="/doorplates/place/">Places by name</a></p>${toList(r.cls)}<p><a href="/">Return to the entrance</a></p>`
    ctx.page(r.url,layout(r.url,r.label,body),{family:'record'})
    continue
   }
   if(r.cls==='work'){
    const ref=ctx.store.byId.get('event/hadiqat-al-akhbar-first-issue')
    if(!ref||!r.rel?.some(e=>e[1]===ref.id)||r.src.length!==2)throw Error('Check work and sources')
    const body=h`<p>Newspaper · Beirut</p><h1>${r.label}</h1><p>${r.desc}</p>${r.tie?h`<p>${r.tie}</p>`:''}<p>${r.x?.summary}</p>
    <h2>Publication event</h2><p><a href="${ref.url}">${ref.label}</a></p>
    <h2>What remains open</h2><p>Both references are by Peter Hill. The original issue remains unexamined here. The full publication run and claims of precedence remain open.</p>
    <h2>Sources</h2><ol>${r.src.map(s=>h`<li><a href="${ctx.store.byId.get(s.id)!.url}">${s.label}</a> · ${s.loc}</li>`)}</ol>
    <p>Citation only. No reproduction rights are assumed.</p>
    ${toList(r.cls)}<p><a href="/">Return to the study</a></p>`
    ctx.page(r.url,layout(r.url,r.label,body),{family:'record'})
    continue
   }
   const curator=r.rel?.find(e=>e[0]==='held_by')
   const holder=curator?ctx.store.byId.get(curator[1]):undefined
   const ownerLink=holder?h`<p>Held by <a href="${holder.url}">${holder.label}</a></p>`:''

   if(r.id==='source/wikidata'){
    const cities=list.filter(a=>a.cls==='place'&&a.src.some(s=>s.id===r.id))
    ctx.page(r.url,layout(r.url,r.label,h`<h1>${r.label}</h1><p><a href="https://www.wikidata.org/">Wikidata</a> contributors · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. These entries give the coordinates for the two cities listed below.</p><ul>${cities.map(a=>h`<li><a href="${a.url}">${a.label}</a> · <a href="${a.src.find(s=>s.id===r.id)!.url}" rel="external">Wikidata entry</a></li>`)}</ul>${toList(r.cls)}`),{family:'record'})
    continue
   }
   if(r.cls==='place'&&r.kind==='governorate'){
    const unitView=recordView({...ctx.store,texts:[]},r)
    const body=h`<h1>${r.label}</h1><p>${r.desc}</p>
     <p>${r.geop==='centroid'?'Calculated centre of the boundary polygon':'Approximate point inside the boundary polygon'} · ${r.geo?.[0]}° N, ${r.geo?.[1]}° E</p>
     <h2>Guest book</h2>${agesOfPlace(ctx.store,unitView.lines)}
     <h2>Sources</h2><ol>${unitView.sources.map(n=>h`<li id="src-${n.n}"><a href="${n.url}">${n.label}</a> · ${n.loc}</li>`)}</ol>
<p><a href="${study.region}">Browse the rooms</a></p>`
    ctx.page(r.url,layout(r.url,r.label,body),{family:'record'})
    continue
   }
   const mapSource=r.id.startsWith('source/hot-')
   if(mapSource||r.cls==='monument'||r.cls==='event'||r.cls==='holder'||(r.cls==='place'&&!['place/acacus','place/dhahran'].includes(r.id))){
    const related=list.filter(a=>a.id!==r.id && (a.rel?.some(e=>e[1]===r.id)||a.src?.some(s=>s.id===r.id)))
    const citations=r.cls==='holder'?related.flatMap(a=>a.src):r.src
    const sources=[...new Set(citations.map(s=>ctx.store.byId.get(s.id)!))].filter(a=>a.id!==r.id)
    const links=(rows:typeof list)=>h`<ul>${rows.map(a=>h`<li><a href="${a.url}">${a.label}</a></li>`)}</ul>`
    const siteLink=r.id==='event/hadiqat-al-akhbar-first-issue'?h`<p><a href="/place/beirut/">Beirut</a></p>`:''
    const body=h`<h1>${r.label}</h1>${r.id==="place/osm-4746570478"?h`<p>At Byblos, the remains of a fishing settlement, Bronze Age temples and a Roman road trace changes in the town over centuries.</p><p><a href="/source/lb-byblos/">Byblos · UNESCO</a></p>`:""}${r.desc?h`<p>${r.desc}</p>`:''}${r.x?.summary?h`<p>${r.x.summary}</p>`:''}
     ${r.id.startsWith("place/osm-")?h`<p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via HOT and HDX. <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>`:h``}
     ${mapSource?h`<p><a href="${r.page}">Settlement dataset</a> · OpenStreetMap contributors via HOT and HDX. <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>`:''}
     ${sources.length?h`<h2>Sources</h2>${links(sources)}`:''}
     ${related.length?h`<h2>Related records</h2>${links(related)}`:''}
     <p><a href="/">Return to the study</a></p>`
    ctx.page(r.url,layout(r.url,r.label,h`${body}${ownerLink}${siteLink}${r.id===study.id?trail:''}${pairBack(r.id)}${returnToStory(r.id)}${toList(r.cls)}`),{family:'record'})
    continue
   }
   const source=r.cls==='source'
   const citing=list.filter(a=>a.cls!=='source' && (a.src.some(s=>s.id===r.id) || (r.id==='source/lb-byblos' && a.id==='place/osm-4746570478')))
   const refs=r.src.map(s=>ctx.store.byId.get(s.id)!)
   ctx.page(r.url,layout(r.url,r.label,h`${ownerLink}<p>${source?'Research reference':r.cls==='object'?'Catalogue object':'Historical connection'}</p><h1 dir="auto">${r.label}</h1>
   ${r.desc?h`<p>${r.desc}</p>`:''}
   ${r.tie?h`<h2>Local connection</h2><p>${r.tie}</p>`:''}
   ${r.facts?.map(f=>h`<p><strong>${f.k}</strong> · <bdi>${f.v}</bdi></p>`)}
   ${source?h`<p>${r.src[0].loc}</p><p>${r.x?.terms}</p>${r.page?h`<a href="${r.page}" rel="external noreferrer">Open reference</a>`:''}${citing.length?h`<h2>Cited by</h2>${links(citing)}`:""}`:h`<h2>Sources</h2>${links(refs)}`}
   <p><a href="/">Back to the hall</a></p>${r.id===study.id?trail:''}${pairBack(r.id)}${returnToStory(r.id)}${toList(r.cls)}`),{family:'record'})
  }
 }
} satisfies Museum
