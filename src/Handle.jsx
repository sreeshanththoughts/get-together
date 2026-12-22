import React from 'react'
export function Handle({label,onDrop,zone,children,onClick,selected,disabled,mouseOnly=false,className=''}){
 function begin(e){
  if(!e.isPrimary||e.button!==0||disabled||(mouseOnly&&e.pointerType!=='mouse'))return
  const el=e.currentTarget
  const x=e.clientX,y=e.clientY
  let target,ghost,scroll
  el.setPointerCapture(e.pointerId)
  function move(ev){
   if(!ghost&&Math.hypot(ev.clientX-x,ev.clientY-y)<6)return
   if(!ghost){
    ghost=document.createElement('div')
    ghost.className='drag-chip'
    ghost.textContent=label
    document.body.append(ghost)
   }
   ghost.style.left=ev.clientX+'px'
   ghost.style.top=ev.clientY+'px'
   target?.classList.remove('over')
   target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-zone="'+zone+'"]')
   target?.classList.add('over')
   clearInterval(scroll)
   const dy=ev.clientY<65?-14:ev.clientY>window.innerHeight-65?14:0
   if(dy)scroll=setInterval(()=>window.scrollBy(0,dy),24)
  }
  function done(ev){
   clearInterval(scroll)
   el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null
   target?.classList.remove('over')
   if(!ghost)return
   ghost.remove()
   const stop=e=>e.stopPropagation()
   el.addEventListener('click',stop,{once:true})
   setTimeout(()=>el.removeEventListener('click',stop),400)
   if(ev.type==='pointerup'){
    const box=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-zone="'+zone+'"]')
    if(box)onDrop(Number(box.dataset.dest))
   }
  }
  el.onpointermove=move
  el.onpointercancel=el.onpointerup=el.onlostpointercapture=done
 }
 return <button type="button" disabled={disabled} className={('drag-handle '+className).trim()} aria-label={label} aria-pressed={selected} onClick={onClick} onPointerDown={begin}>{children}</button>
}
