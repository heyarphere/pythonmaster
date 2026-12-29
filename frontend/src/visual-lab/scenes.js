// Only authored illustrations and fixed choices enter this SVG.
function scene(key,i,ok,result){
 const at=(x,y,body,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
 const txt=(x,y,v,c='#f6fafc',size=23)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle">${v}</text>`;
 const lime='#c0eb75',blue='#92caff',pink='#ff9d94',gold='#ffca80';
 const rect=(x,y,w,h,c,r=15)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
 const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const path=(d,c,w=4,cls='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" class="${cls}"/>`;
 const arrow=(d,c=lime)=>`<g marker-end="url(#tip)">${path(d,c,4,'flow')}</g>`;
 const human=(x,y,c,s=1)=>at(x,y,`<ellipse cy="82" rx="58" ry="10" fill="#0005"/><path d="M-48 76Q-48 23 0 23T48 76Z" fill="${c}"/>`+rect(-12,8,24,32,'#cc815b')+dot(0,-5,34,'#f4b38b')+'<path d="M-33 4Q-49-46-5-46Q37-50 36-6Q13-9 1-25Q-10-7-33 4" fill="#442c3a"/>'+dot(-11,-1,3,'#302032')+dot(13,-1,3,'#302032')+path('M-6 12Q1 19 9 11','#743e39',3),s);
 const shown=(n,body)=>i>=n?'<g class="appear">'+body+'</g>':'';
 const browser=rect(55,22,530,282,'#323e50',22)+rect(65,65,510,228,'#131c28')+[pink,gold,lime].map((c,j)=>dot(85+j*21,44,6,c)).join('');
 let a='';
 if(key==='python'){
 a=human(85,128,blue)+txt(85,246,'Mira',blue)+txt(240,51,'NAMES',blue,20)+txt(494,51,'STRINGS',lime,20)+txt(238,115,'player')+rect(420,78,150,54,'#284538',27)+txt(495,113,'"Mira"',lime);
 a+=arrow(i<2?'M288 106H406':'M288 106C355 106 337 218 406 218');
 a+=shown(1,txt(236,226,'original')+arrow('M292 218C355 218 346 125 406 125',blue));
 a+=shown(2,rect(420,191,150,54,'#284538',27)+txt(495,226,'"Nova"',lime));
 a+=shown(3,txt(319,289,'print → '+result,gold,28));
 }else if(key==='sql'){
 a=txt(134,52,'orders',gold)+txt(497,52,'customers',blue)+rect(24,73,224,120,'#303947')+rect(391,73,220,120,'#303947')+txt(136,110,'id    customer_id',blue,21)+txt(502,110,'id      name',blue,21)+txt(439,144,'7')+txt(534,144,'Mira')+txt(439,180,'42')+txt(534,180,'Dev');
 a+=shown(1,txt(61,152,'42',gold)+txt(173,152,'7',lime));
 a+=shown(2,arrow(ok?'M184 159Q294 110 418 137':'M61 167Q272 230 416 174',ok?lime:pink));
 a+=shown(3,human(499,241,ok?lime:pink,.65)+rect(72,226,355,59,'#ede4cc',4)+txt(248,264,'ORDER '+result,'#252330',26));
 }else if(key==='backend'){
 a=human(78,149,blue,.9)+rect(111,106,64,115,'#63788b')+rect(117,114,52,93,'#14202f',9)+txt(143,168,'↗',lime,32)+txt(121,264,'Phone')+txt(319,264,'Server')+txt(518,264,'Access');
 for(let j=0;j<3;j++)a+=rect(255,94+j*43,130,39,'#405065',7)+dot(274,114+j*43,5,i>=1?lime:blue)+path('M300 '+(113+j*43)+'h64','#18252e',8);
 a+=arrow('M183 152H241',blue)+txt(230,62,'POST /login',blue);
 a+=shown(1,txt(316,296,'Account found',blue,19));
 a+=path(i===3&&ok?'M491 143V104Q490 58 530 71Q548 76 554 88':'M491 143V104Q491 65 518 65T545 104V143',i===3&&ok?lime:gold,12)+rect(465,129,106,88,i===3?(ok?lime:pink):gold)+dot(518,165,10,'#182531')+path('M518 165v23','#182531',8);
 a+=shown(2,arrow('M393 155H449',ok?lime:pink)+txt(490,42,ok?'Match':'Mismatch',ok?lime:pink));
 a+=shown(3,txt(510,296,result,ok?lime:pink,19));
 }else if(key==='html'){
 a=browser+rect(107,91,426,173,'#eee8d5',8)+path('M418 96V260','#968575',2,'ticket')+txt(474,184,'✦','#473459',54);
 a+=shown(1,txt(257,147,'Night show','#30243f',34));
 a+=shown(2,rect(164,172,187,57,'#453260',28)+txt(257,209,'Book'));
 a+=shown(3,txt(360,54,result,ok?lime:pink)+path('M321 213l27 37 4-17 19-2Z','#152436',5));
 }else if(key==='javascript'){
 a=browser+human(146,161,blue)+dot(323,170,70,'#303b49')+txt(323,197,i===3&&ok?'★':'☆',gold,84);
 a+=shown(1,txt(478,114,'light()',blue));
 a+=shown(2,txt(479,227,ok?'click':'keydown',lime)+arrow('M478 198V136'));
 a+=shown(3,arrow('M188 182H243',gold)+txt(322,278,result,ok?lime:pink,26));
 }else{
 a=dot(486,75,47,gold)+path('M0 154L130 63 214 130 320 44 449 144 580 83 640 133','#4d6882',20)+rect(0,149,640,144,'#234255',0);
 for(let j=0;j<5;j++)a+=path('M'+(35+j*120)+' 177h76','#518299',3);
 a+=rect(20,96,600,181,'#101921ac',16)+path('M20 272H620','#8aacc3',3);
 a+=shown(1,arrow('M49 45H588')+txt(320,31,'Main axis',lime,20));
 const positions=i<2?[88,224,360]:ok?[88,320,552]:[184,320,456];
 positions.forEach((x,j)=>{
 const c=[lime,gold,blue][j];
 a+=at(x,i===3?200:162,'<g class="bike">'+[-39,39].map(v=>`<circle cx="${v}" r="23" fill="#121a21" stroke="#d1dce1" stroke-width="4"/>`).join('')+path('M-39 0L-12-36 0 0H-39M0 0L27-36H-12M39 0L24-50H36M-19-40H-7',c,5)+dot(0,0,6,c)+'</g>');
 });
 a+=shown(3,txt(320,311,result,lime));
 }
 return '<svg viewBox="0 0 640 326" role="img" aria-label="'+key+' scene '+(i+1)+'"><defs><marker id="tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="context-stroke"/></marker></defs>'+a+'</svg>';
}