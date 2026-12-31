import {answer, askedIn, searchAddress} from './search-keys.js'
const q=document.querySelector('#q'), status=document.querySelector('#find-status')
const clear=document.querySelector('#clear'), list=document.querySelector('#results')
const rows=Array.from(list.children, node=>({node,url:node.querySelector('a').pathname||node.querySelector('a').getAttribute('href'),extra:JSON.parse(node.dataset.extra)}))
const cache=new Map()
async function load(url){
  if(!cache.has(url))cache.set(url,fetch(url).then(response=>{
    if(response.status===404 && url.startsWith('/search/idx/'))return null
    if(!response.ok)throw Error('Search file unavailable')
    return response.json()
  }).catch(e=>{cache.delete(url);throw e}))
  return cache.get(url)
}
const fold=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}+/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const subjects=document.querySelector('#subjects'), allSubjects=[...subjects.children]
let run=0,timer
async function search(focus=false){
  clearTimeout(timer)
  const seq=++run, raw=q.value.trim(), text=fold(raw)
  delete status.dataset.ready
  const root=document.documentElement
  root.toggleAttribute("data-asked",!!raw)
  root.removeAttribute("data-answered")
  subjects.removeAttribute("data-matched")
  subjects.hidden=!!raw
  subjects.replaceChildren(...(raw?[]:allSubjects))
  clear.hidden=!raw
  if(!raw){
    list.replaceChildren(...rows.map(({node})=>{node.querySelector('span').textContent='';return node}))
    status.textContent='All '+rows.length+' records'
    return
  }
  status.textContent='Searching…'
  list.replaceChildren()
  try{
    const [index,guides]=await Promise.all([load('/search/index.json'),load('/search/guides.json')])
    if(index.records!==rows.length)throw Error('Mismatched index')
    const found=await answer(raw,index,load,guides)
    if(seq!==run)return
    if(found.guide){
      const [title,links]=found.guide
      const h=document.createElement('h2'),ol=document.createElement('ol')
      h.textContent=title
      for(const [url,label] of links){
        const li=document.createElement('li'),a=document.createElement('a')
        a.href=url
        a.textContent=label
        li.append(a)
        ol.append(li)
      }
      subjects.replaceChildren(h,ol)
      subjects.hidden=false
      subjects.setAttribute("data-matched","")
    }
    const ranked=new Map()
    for(const h of found.hits)ranked.set(h.url,ranked.size+1)
    const matches=[]
    for(const row of rows){
      const extra=text && row.extra.find(x=>fold(x).includes(text))
      if(!ranked.has(row.url)&&!extra)continue
      row.node.querySelector('span').textContent=extra||''
      matches.push({node:row.node,rank:extra&&fold(extra)===text?0:ranked.get(row.url)??999})
    }
    matches.sort((a,b)=>a.rank-b.rank)
    list.replaceChildren(...matches.map(x=>x.node))
    status.textContent=matches.length?matches.length+(matches.length===1?' record':' records'):found.short?'Type a longer name.':'No matches. Try a shorter name or check the number.'
    root.setAttribute('data-answered','')
    status.dataset.ready='true'
    if(focus)(subjects.querySelector('a')||list.querySelector('a')||q).focus()
  }catch{
    if(seq!==run)return
    status.textContent='Search is unavailable. Retry or clear to browse all records.'
    root.setAttribute('data-answered','')
    status.dataset.ready='true'
  }
}
function restore(){q.value=askedIn(location.hash).get('q')||'';search()}
q.addEventListener('input',()=>{++run;delete status.dataset.ready;clearTimeout(timer);timer=setTimeout(()=>search(),130)})
q.form.addEventListener('submit',event=>{
  event.preventDefault()
  const text=q.value.trim()
  history.replaceState(null,'',text?searchAddress(text):'/search/')
  search(true)
})
addEventListener('hashchange',restore)
addEventListener('pageshow',e=>{if(e.persisted)restore()})
restore()
