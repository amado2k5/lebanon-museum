import {head,type HeadOpts} from '#engine/site/kit/head.ts'
import type {Ctx} from '#engine/site/kit/museum.ts'
import type {Raw} from '#engine/site/lib/html.ts'
import {headProblems,kitOrder} from '#engine/tools/check/head.ts'
import {origin} from '#engine/site/lib/meta.ts'
import {recordFile} from '#engine/site/lib/api-address.ts'

// Read both forms. Never return markup or write an indexable file.
export function verifyHead(ctx:Ctx, opts:HeadOpts, draft:Raw, id?:string):void{
 const order=kitOrder(ctx.museum)
 const check=(value:string,expected:string)=>{if(!value.includes(expected))throw Error(opts.url+' missing '+expected)}
 const inspect=(value:string)=>{
   const errors=headProblems('<html lang="en" dir="ltr"><head>'+value+'</head>',order)
   if(errors.length)throw Error(opts.url+' '+errors.join(', '))
   check(value,'name="mcp-server" content="'+origin()+'/v1/graph/mcp"')
   check(value,'property="og:image" content="'+origin()+'/')
   if(id)check(value,'type="application/ld+json"')
 }
 inspect(draft.s)
 check(draft.s,'<meta name="robots" content="noindex">')
 if(/rel="canonical"|property="og:url"|rel="alternate"/.test(draft.s))throw Error('Unexpected indexed fields in draft')
 if(opts.url==='/404.html')return
 const indexed=head(ctx.museum,opts).s
 inspect(indexed)
 check(indexed,'rel="canonical" href="'+origin()+opts.url+'"')
 check(indexed,'property="og:url" content="'+origin()+opts.url+'"')
 if(id)check(indexed,'rel="alternate" type="application/json" href="'+recordFile(id)+'"')
 console.log('Head contract passed',id?'record':'page',opts.url)
}
