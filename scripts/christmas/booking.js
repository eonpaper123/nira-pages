function setupBooking(){
  const original=window.Reservation;
  window.Reservation=Object.freeze({...original,url(value){
    const url=new URL('https://nira.social/p/christmas-reserve');
    const code=original.code(value);
    if(code) url.searchParams.set('invite_code',code);
    return url.href;
  }});
  if (window.parent===window) {
    const booking=new URL('https://nira.social/shenzhen-colorrun#reserve');
    const code=new URLSearchParams(location.search).get('invite_code');
    if (/^(?:[a-zA-Z0-9]{6}|[a-fA-F0-9]{32})$/.test(code||'')) booking.searchParams.set('invite_code',code);
    for (const id of ['openBooking','goSite','sentReserve']) {
      document.getElementById(id).onclick=event=>{
        event.preventDefault();
        location.assign(booking.href);
      };
    }
  }
}
setupBooking();
