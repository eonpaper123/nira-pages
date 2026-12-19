// The same glyph is used in the picker, on the tree and on the exported invitation.
const plum='#64569d',cream='#fff3d7',sea='#27b494',honey='#cb6b30';
const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const pathArt=(d,c)=>`<path fill="${c}" d="${d}"/>`;
const line=(d,c,w=5)=>`<path fill="none" stroke-linecap="round" stroke-linejoin="round" d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const face=ball(-7,-1,2.2,'#19171c')+ball(7,-1,2.2,'#19171c')+line('M-3 4q3 4 6 0','#19171c',2);
const bread=pathArt('M-23 -8Q0 -30 23 -8L29 15Q0 2 -29 15Z',gold);
Object.assign(special,{

  ipdream:rect(-24,-22,48,48,7,plum)+rect(-19,-19,40,38,5,cream)+at(0,0,heart,.55),
  tape:rect(-28,-20,56,40,7,rose)+rect(-21,-12,42,19,6,cream)+ball(-10,-3,6,plum)+ball(10,-3,6,plum)+line('M-10 13h20',plum,3),
  mitten:pathArt('M-11 20Q-31 7 -27 -2Q-23 -10 -15 -4V-14A16 16 0 0 1 17 -14V20Z',red)+rect(-15,14,36,13,6,white)+twinkle(2,-5,9,cream),
  bottle:rect(-10,-25,20,15,4,honey)+rect(-19,-14,38,41,11,'#87ccff')+at(0,6,topper,.45),
  ginger:line('M-19 -3H19M-12 22L0 2L12 22',honey,15)+ball(0,-15,15,honey)+at(0,-15,face,.74)+ball(0,-1,3,cream)+ball(0,8,3,cream),
  wreath:Array.from({length:12},(_,i)=>ball(Math.sin(i*.524)*20,Math.cos(i*.524)*20,9,i%2?sea:'#12785d')).join('')+at(0,19,bow,.54)+ball(-17,-11,4,red)+ball(13,-16,4,red),
  reindeer:line('M-12 -5L-22 -26M-17 -16L-29 -20M12 -5L22 -26M17 -16L29 -20',honey,6)+ball(0,5,22,'#d9925b')+face+ball(0,11,7,red),
  cabin:rect(-21,-6,42,32,6,honey)+pathArt('M-32 -3L0 -29L32 -3Z',red)+line('M-27 -6L0 -28L27 -6',white,6)+rect(-7,4,14,22,4,gold),
  camera:rect(-11,-23,22,23,6,plum)+rect(-28,-16,56,39,8,'#8e85e6')+ball(0,4,15,white)+ball(0,4,11,'#34285a')+ball(-4,1,4,'#b3dafa')+ball(19,-8,3,gold),
  headphones:line('M-23 9V-1A23 23 0 1 1 23 -1V9',plum,7)+rect(-29,-3,17,28,8,rose)+rect(12,-3,17,28,8,rose),
  console:rect(-32,-18,64,36,13,red)+rect(-20,-18,40,36,2,plum)+rect(-16,-14,32,28,2,'#b9f8ff')+ball(26,-3,3,cream)+ball(-26,3,3,cream),
  record:ball(0,0,27,'#272338')+line('M-21 -1Q-19 -16 -6 -20M21 1Q19 16 6 20','#777089',3)+ball(0,0,12,red)+ball(0,0,4,cream),
  skate:line('M-26 23H22L28 19M-14 21V11M12 21V11',plum,4)+pathArt('M-21 -21H3Q1 -2 20 1Q30 4 24 13H-21Z',white)+line('M-22 -18H3M-3 -10H3M-2 -3H5',red,5),
  ticket:rect(-30,-18,60,36,5,gold)+line('M16 -14V14',cream,3)+at(-6,0,heart,.48),
  cocoa:line('M14 -7Q42 -9 21 12H12',red,6)+rect(-24,-9,42,34,11,red)+line('M-13 -16L-16 -24M0 -16L-3 -25','#ba977d',4)+at(-3,7,heart,.46),
  pretzel:line('M15 15C-37 0 -16 -36 0 -7C20 -36 36 0 -15 15C-39 2 -20 -10 0 -6C19 -10 42 0 15 15Q0 25 -15 15',honey,8),
  cake:rect(-24,-8,48,32,6,gold)+rect(-24,4,48,7,2,red)+rect(-26,-13,52,13,5,white)+ball(0,-18,9,red),
  dumpling:pathArt('M-30 13Q-23 -25 0 -21Q23 -25 30 13Q0 30 -30 13',cream)+line('M-11 -16L-6 -9M0 -18V-9M11 -16L6 -9','#ddad6e',3)+at(0,6,face,.8),
  orange:ball(0,3,24,gold)+pathArt('M0 -21Q6 -35 24 -27Q13 -16 0 -21',sea)+face,
  croissant:bread+line('M-14 -12L-8 7M14 -12L8 7',honey,3),
  planet:ball(0,0,21,'#9680fe')+line('M-20 -5Q-48 19 3 10Q46 1 21 -13',gold,6),
  crane:pathArt('M-32 -21L-2 -3L30 -24L12 10L-4 24Z',white)+pathArt('M-4 24L-2 -3L30 -24Z','#859edf')+pathArt('M-32 -21L-2 -3L-16 4Z','#b5dafa'),
  key:ball(0,-12,17,gold)+ball(0,-12,8,cream)+line('M0 1V25H11M0 14H9','#ffbc14',8),
  whale:pathArt('M-24 -7Q-7 -25 8 -9Q16 2 19 -6L29 -17L30 2Q27 25 -7 21Q-36 18 -24 -7','#6797fa')+ball(-13,0,3,plum)+line('M-7 -19L-11 -27M0 -19L6 -26','#83c8ff',4)
});
