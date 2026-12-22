import React from 'react'
export default function Village(){
 return <svg className="village" viewBox="0 0 360 206" aria-hidden="true">
 <rect width="360" height="206" fill="#ffedca"/>
 <circle cx="240" cy="87" r="51" fill="#ffb138"/>
 <path fill="#a6c8ad" d="M0 102 Q51 61 168 129 T360 96V206H0"/>
 <path fill="#508975" d="M0 163Q85 121 180 146T360 106V206H0"/>
 {[40,72,300,327].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2?30:6)+')'}>
 <ellipse cy="97" rx="19" ry="43" fill={i%2?'#2f765d':'#194d44'}/><path stroke="#804735" strokeWidth="5" d="M0 113v46"/></g>)}
 <path fill="#fff6dd" d="M104 116L154 70L205 116V172H104Z"/>
 <path fill="#efb26e" d="M205 116h60v56h-60Z"/>
 <path fill="#b84a2e" d="M154 69h74l48 51h-71Z"/>
 <path fill="none" stroke="#913823" strokeWidth="9" d="M95 122l59-53 58 53"/>
 <path fill="#154b42" d="M138 172v-30a16 16 0 0 1 32 0v30M222 133h23v20h-23Z"/>
 <circle cx="154" cy="104" r="8" fill="#ffab31"/>
 <path fill="#90b868" d="M0 162Q172 176 360 156V206H0"/>
 <path fill="#ffda97" d="M139 170h31l38 36H90Z"/>
 <path fill="none" stroke="#23483e" strokeWidth="2" d="M0 7Q180 89 360 7"/>
 {Array.from({length:13},(_,i)=><path key={i} transform={'translate('+(12+28*i)+' '+(48-0.00127*(168-28*i)**2)+') rotate('+(24-i*4)+')'} fill={['#cb4f37','#12604d','#ffb138'][i%3]} d="M-9 0H9L0 18Z"/>)}
 </svg>
}
