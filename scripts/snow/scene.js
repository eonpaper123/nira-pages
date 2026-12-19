// Scene geometry uses one 360 × 400 coordinate system for touch, artwork and posters.
const palettes = {
  nira: ['薄荷绿','#5ee3c3','#c7faf1','#8aefd7','#55dfbf','#3bd4b9','#edfff9'],
  pink: ['樱花粉','#ff98ba','#fff1ee','#ffc1d6','#ff96b2','#fc85a8','#fff4f7'],
  blue: ['冰川蓝','#8abaff','#e1f8ff','#b2ddff','#87baff','#72aaff','#f2faff'],
  classic: ['松针绿','#239c78','#aaeeca','#5dc89e','#30b38b','#209877','#effbf5']
};
const sparkle = 'M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10';
const star = 'M0 -31C8 -31 8 -16 14 -14S33 -14 33 -6S21 4 20 10S27 29 19 31S5 23 0 23S-14 34 -20 30S-19 16 -20 10S-34 1 -33 -6S-19 -12 -13 -14S-8 -31 0 -31';
const gradient=(id,colors,x='34%',y='17%',r='83%')=>
  `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</radialGradient>`;
const ball=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const at=(x,y,art,scale=1,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${art}</g>`;
const twinkle=(x,y,r,c)=>at(x,y,`<path d="${sparkle}" fill="${c}"/>`,r/10);
const gold='#ffce37',red='#ff454f',white='#fff',rose='#ff94b9';
const topper=`<path fill="${gold}" d="${star}"/>`;
const bow=`<path d="M-3 0Q-12 14 -12 26L-20 20L-28 22Q-15 2 -7 -4M2 0Q12 14 12 26L20 20L28 22Q15 2 7 -4" fill="#eb2445"/><path d="M0 0C-18 -27 -32 -21 -29 1S-9 8 0 0C18 -27 32 -21 29 1S9 8 0 0" fill="${red}"/><path d="M0 0Q-25 -6 -21 3T0 0Q25 -6 21 3T0 0" fill="#c31c40"/>${ball(0,0,8,red)}`;
const box=`<rect x="-23" y="-8" width="46" height="34" rx="8" fill="${red}"/><rect x="-26" y="-14" width="52" height="13" rx="5" fill="#ff6270"/><path d="M-5 -14H5V26H-5Z" fill="#fff2ce"/><path d="M0 -14C-14 -39 -34 -15 0 -14C14 -39 34 -15 0 -14" fill="none" stroke="#ffce45" stroke-width="6"/>`;
const bell=`<circle cy="-19" r="6" stroke="#eb9009" stroke-width="4" fill="none"/>${ball(0,18,8,'#ed8925')}<path d="M0 -19C-22 -19 -14 1 -23 10Q-30 19 -17 19H17Q30 19 23 10C14 1 22 -19 0 -19" fill="${gold}"/><path d="M-11 0Q-10 -9 -5 -10" stroke="white" opacity=".8" stroke-width="4" stroke-linecap="round" fill="none"/>`;
const cane=`<g stroke-linecap="round" fill="none"><path d="M-13 22V-10a13 13 0 1 1 26 0" stroke="white" stroke-width="14"/><path d="M-13 22V-10a13 13 0 1 1 26 0" stroke="#ff4454" stroke-width="14" stroke-linecap="butt" stroke-dasharray="9 10"/></g>`;
const heart=`<path fill="${red}" d="M0 24C-52 -5 -17 -36 0 -15C17 -36 52 -5 0 24"/>`;
const sock=`<path d="M-5 -16H20V8Q20 24 -6 25H-17Q-34 19 -22 6L-5 0Z" fill="${red}"/><rect x="-9" y="-23" width="33" height="13" rx="6" fill="${white}"/>${twinkle(7,2,7,'#ffe78d')}`;
const snowman=`${ball(0,10,18,white)}${ball(0,-11,15,white)}${ball(-5,-12,2,'black')}${ball(5,-12,2,'black')}<path d="M0 -9l11 2L0 -5" fill="#ff9021"/><path d="M-13 0Q0 5 13 0M6 3L10 14" stroke="#ff4654" stroke-width="7" stroke-linecap="round" fill="none"/>`;
const special={ipcat:bow,ipstar:topper,ipbox:box,ipstocking:sock,ipdream:heart,mooncat:`<path d="M5 -26A26 26 0 1 0 26 8Q-6 17 5 -26" fill="${gold}"/>${twinkle(14,-10,11,'#ffbb29')}`,bell,box,stocking:sock,cane,snowman,wing:heart};
// Every collectible has its own loop. On the tree it hangs from a fixed pin.
function charm(key,hung=false){
  const tie=({crane:4,cocoa:-3,whale:-7,reindeer:-10,pretzel:0,headphones:-20,skate:-14,mooncat:-8})[key]??-11;
  const loop=`<path d="M0 -18C-16 -35 16 -35 0 -18V${tie}" stroke="#c98938" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;
  const wire=hung?`<path d="M0 -39V-29" stroke="#655639" stroke-width="3" stroke-linecap="round"/>${ball(0,-38,4.3,'#fffbdc')}`:'';
  const glyph=special[key]||box;
  return loop+wire+at(0,3,glyph,.98,-6);
}
function ornament(key,hung=false){
  return `<svg viewBox="-38 -38 76 76" aria-hidden="true">${charm(key,hung)}</svg>`;
}
const idle=/* STUDIO_IDLE */;
function scene(step=2){
  const point=i=>idle[i]+' '+idle[i+1];
  let path='M'+point(0);
  for(let i=0;i<480;i+=step){
    const j=(i+step)%480;
    path+='Q'+point(i)+' '+((idle[i]+idle[j])/2).toFixed(1)+' '+((idle[i+1]+idle[j+1])/2).toFixed(1);
  }
  const eyes=[480,484].map(i=>at(idle[i]+idle[i+2]/2,idle[i+1]+idle[i+3]/2+(i===480?4:-5),
    `<g class="blink"><ellipse rx="28.5" ry="35" fill="white"/><ellipse class="pupil" cy="-6" rx="14" ry="16" fill="#121212"/></g>`)).join('');
  special.ipcat=at(1,1,at(-170,-150,'<path d="'+path+'Z" fill="url(#mint)"/>'+eyes.replaceAll('class="pupil"','cx="8"') )+at(0,111,bell,1.2),.22);
  // The invitation and the no-script frame share the Studio silhouette.
  const hero=`<g id="spirit"><ellipse cx="171" cy="269.5" rx="104" ry="15" fill="url(#contact)"/><path d="${path}Z" fill="url(#mint)" stroke="white" stroke-width="11" paint-order="stroke"/>${eyes.replaceAll('class="pupil"','cx="13"')}</g>`;
  const silhouette='M201 55 C219 54 234 93 265 118 C292 141 278 155 253 157 C248 158 248 161 255 166 C283 185 316 204 309 223 C305 235 286 237 273 236 Q263 236 273 243 C302 262 343 282 338 305 C331 335 252 344 202 344 C124 344 55 330 58 303 C60 282 97 258 124 241 Q133 235 123 235 C72 235 71 212 105 189 L147 159 Q152 155 144 154 C114 151 110 137 133 117 C169 87 181 56 201 55Z';
  // Two pools of diffuse light, as in the mint material on the character.
  const snow=[[163,135,3],[227,113,3.8],[200,187,4],[129,213,3.5],[245,222,2.8],[300,296,4],[220,315,3],[176,255,3.2],[248,270,4]];
  const sparkles=[[94,95,12],[296,81,7],[60,209,7],[321,171,12],[308,351,9],[142,54,5]];
  const crest='<path d="M-5 -32Q0 -47 6 -30C12 -12 14 -11 31 -5Q47 1 30 6C12 11 11 14 5 32Q0 47 -6 30C-12 12 -14 11 -31 5Q-47 0 -30 -6C-13 -11 -11 -14 -5 -32Z" fill="#ffcf36"/>';
  return `<svg id="land" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 400" aria-hidden="true">
    <defs>
    <radialGradient id="contact"><stop stop-color="#133833" stop-opacity=".24"/><stop offset="1" stop-color="#133833" stop-opacity="0"/></radialGradient>
    ${gradient('mint',['#cbfaed','#83e9ce','#5ee3c3'],'55%','74%','65%')}
    ${gradient('lower',palettes.nira.slice(2,6),'40%','88%','61%')}
    ${gradient('top',palettes.nira.slice(2,6),'54%','32%','58%')}
    <radialGradient id="bloom" cx=".54" cy=".32" r=".46"><stop stop-color="white" stop-opacity=".8" offset=".23"/><stop stop-color="white" stop-opacity="0" offset="1"/></radialGradient>
    <mask id="fade"><rect x="58" y="54" width="280" height="290" fill="url(#bloom)"/></mask>
    </defs>
    ${[[53,141],[301,117],[115,69],[35,236],[277,358],[84,175],[295,251],[248,64]].map(([x,y],i)=>at(x,y,'<g class="flake" style="animation-delay:-'+(i*.73)+'s">'+ball(0,0,2+i%2,'#abeddc')+'</g>')).join('')}
    <g id="pine">
      <path class="needles" d="${silhouette}" fill="url(#lower)"/>
      <path class="needles" d="${silhouette}" fill="url(#top)" mask="url(#fade)"/>
      <path d="M145 151Q214 180 266 129M94 214Q187 269 294 196" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      <g id="baubles">
        ${snow.map(([x,y,r])=>ball(x,y,r,'white')).join('')}
        ${twinkle(175,102,9,'white')}${twinkle(171,217,10,'white')}${twinkle(266,313,10,'white')}
      </g>
      ${at(201,53,'<g id="crown">'+crest+'</g>',1.14,12)}
      <g id="decor"></g>
    </g>
    ${sparkles.map(([x,y,r],i)=>`<g class="glint" style="animation-delay:-${i*.39}s">${twinkle(x,y,r,i%3?'#ffcf36':'#171717')}</g>`).join('')}
    ${at(3,239,hero,.5)}
    </svg>`;
}
