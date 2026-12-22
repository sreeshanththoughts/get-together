import fs from 'node:fs'
const read=path=>fs.readFileSync('dist/'+path,'utf8')
const page=read('index.html')
 .replace(/<link rel="stylesheet" crossorigin href="\/([^"]+)">/,(_,path)=>'<style>'+read(path)+'</style>')
 .replace(/<script type="module" crossorigin src="\/([^"]+)"><\/script>/,(_,path)=>'<script type="module">'+read(path).replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync('2026-Get-Together.html',page)
