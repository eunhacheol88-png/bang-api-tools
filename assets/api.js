// 공용: 서버 함수 부르기. 화면에는 Supabase 공개용 키만 있고 API 키는 서버에만 있습니다.
const API_BASE = "https://pnmzoeypzvmxhknpxyad.supabase.co/functions/v1/";
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBubXpvZXlwenZteGhrbnB4eWFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4OTUzMzMsImV4cCI6MjExMjQ3MTMzM30.wnvjAzA79NNj2kZuDwzyxefyuEz04jzKovtw1rq-V38";
async function callApi(name, body){
  let r;
  try{
    r = await fetch(API_BASE + name, {method:"POST", headers:{"Content-Type":"application/json", Authorization:"Bearer "+ANON, apikey:ANON}, body:JSON.stringify(body)});
  }catch(e){ throw new Error("서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요."); }
  const d = await r.json().catch(()=>({ok:false, message:"서버 응답을 읽지 못했습니다 ("+r.status+")"}));
  if(!r.ok || d.ok === false) throw new Error(d.message || ("오류 "+r.status));
  return d;
}
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = s => document.querySelector(s);
const store = {get(k,d){try{return JSON.parse(localStorage.getItem(k)) ?? d}catch(e){return d}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function saveXlsx(name, rows){
  if(!window.XLSX){alert("엑셀 도구를 불러오지 못했습니다.");return}
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "결과");
  XLSX.writeFile(wb, name);
}
// 공용: 데이터베이스(REST) 부르기
const REST = "https://pnmzoeypzvmxhknpxyad.supabase.co/rest/v1/";
async function db(path, opt={}){
  let r;
  try{ r = await fetch(REST + path, {...opt, headers:{"Content-Type":"application/json", Authorization:"Bearer "+ANON, apikey:ANON, ...(opt.headers||{})}}); }
  catch(e){ throw new Error("서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요."); }
  const t = await r.text(); let d; try{ d = t ? JSON.parse(t) : null }catch(e){ d = t }
  if(!r.ok) throw new Error((d && (d.message || d.hint)) || ("오류 "+r.status));
  return d;
}
const fmtWon = n => Math.round(n).toLocaleString("ko-KR") + "원";
