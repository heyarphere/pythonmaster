// Only public catalog labels and stable item IDs. Never read the current URL or user input.
const reviews=/*reviews*/{}, root=/*origin*/"";
export function report(anchor,kind,id,title,path){
 const key=kind+':'+id;
 const container=anchor.parentElement;
 let box=container.querySelector(':scope > .item-report');
 if(!box){
   box=document.createElement('div');
   box.className='report-note item-report';
   anchor.after(box);
 }
 const body=title+' ['+key+']\n'+new URL(path,root).href+'\n\nWhat seems wrong?\n\nWhat did you expect?';
 const link=document.createElement('a');
 link.href='https://github.com/heyarphere/pythonmaster/issues/new?'+new URLSearchParams({title:'Content report: '+title,body});
 link.target='_blank';link.rel='noopener noreferrer';link.className='inline';
 link.textContent='Report a mistake ↗';
 const details=document.createElement('details'), summary=document.createElement('summary'), text=document.createElement('pre');
 summary.textContent='Copy report text';text.textContent=body;
 details.append(summary,text);
 box.replaceChildren(reviews[key]?'Last reviewed '+reviews[key]+' · ':'',link,' · Public GitHub issue. Omit personal information and private code.',details);
}
