// Compiled only by --preview. No production network or real invitation targets.
window.TreeService=(()=>{
  const params=new URLSearchParams(location.search);
  let visiting=params.has('tree')||location.hash==='#friend';
  const example=[
    {id:'a',gift:'bell',sender:'星星',mail:'snow',message:'降温了，出门记得戴围巾。'},
    {id:'b',gift:'ipbox',sender:'小满',mail:'orbit',message:'明年也一起散步吧！'}
  ];
  let tree={theme:params.get('theme')||'nira',treeName:visiting?'小满的圣诞树':'',now:2,unlockAt:1,gifts:visiting?example:[]};
  let mine=false;
  let saved=visiting?{...tree,gifts:[],treeName:''}:tree;
  let guest=visiting?tree:null;
  return {
    preview:true, get visiting(){return visiting},
    previewRole(isGuest){
      if(visiting)guest=tree;else saved=tree;
      visiting=isGuest;
      tree=isGuest?{...saved,treeName:saved.treeName||'小满的圣诞树',gifts:guest?.gifts||example}:saved;
    },
    snapshot:()=>tree,
    home:location.pathname,token:()=>String(Math.random()),
    read:async()=>tree,restore:async()=>{mine=true;return tree={...tree,gifts:example}},
    publish:async(theme,treeName)=>{mine=true;return tree={...tree,theme,treeName}},
    send:async g=>{await new Promise(r=>setTimeout(r,400));return tree={...tree,gifts:[...tree.gifts,g]}},
    get owned(){return mine},invitation:()=>'https://example.invalid/nira-demo',
    code:()=>'DEMO26',leaderboard:async()=>({entries:['冬日来信','雪落有声','奶油星星'].map((name,i)=>({rank:i+1,count:15-i*3,name}))})
  };
})();
