// 공용: 각자 넣는 Google AI 스튜디오(Gemini) 키로 브라우저에서 바로 부르기
// 키는 이 브라우저(localStorage)에만 저장하고 우리 서버로는 보내지 않습니다.
const GKEY = "gemini_key_v1";
const GMODELS = ["gemini-flash-latest", "gemini-3.8-flash", "gemini-3.5-flash-lite"];
const gkey = () => { try { return localStorage.getItem(GKEY) || ""; } catch (e) { return ""; } };

function keyBox(el, onChange) {
  const draw = () => {
    const k = gkey();
    el.innerHTML = k
      ? `<div class="kb ok"><span class="kb-dot"></span><b>Gemini 키 연결됨</b><code>${k.slice(0, 6)}...${k.slice(-4)}</code><span class="kb-sp"></span><button class="btn" type="button" data-kb="del">키 지우기</button></div>`
      : `<div class="kb"><div class="kb-t"><b>Google AI 스튜디오 키를 넣어 주세요</b><span>키는 이 브라우저에만 저장되고 우리 서버로 보내지 않아요. 사진.녹음은 이 키로 Google에만 보내요.</span></div>
         <div class="kb-row"><input class="in" type="password" autocomplete="off" placeholder="AIza로 시작하는 키" data-kb="in"><button class="btn main" type="button" data-kb="save">저장</button></div>
         <details class="kb-how"><summary>키 받는 법 (무료)</summary><ol><li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>를 열고 구글 계정으로 로그인해요.</li><li>[API 키 만들기]를 눌러요. 프로젝트를 고르라고 하면 아무거나 골라요.</li><li>만들어진 키 옆 복사 단추를 눌러 위 칸에 붙여 넣고 [저장]을 눌러요.</li><li>무료 등급은 하루 쓸 수 있는 횟수가 정해져 있어요. 무료 등급에서는 Google이 보낸 내용을 서비스 개선에 쓸 수 있으니 민감한 자료는 조심하세요.</li></ol></details></div>`;
    el.querySelectorAll("[data-kb]").forEach(b => {
      if (b.dataset.kb === "save") b.onclick = () => { const v = el.querySelector("[data-kb=in]").value.trim(); if (!/^[\w-]{20,}$/.test(v)) { alert("키 모양이 맞지 않아요. AIza로 시작하는 긴 글자를 그대로 붙여 넣어 주세요."); return; } try { localStorage.setItem(GKEY, v); } catch (e) {} draw(); onChange && onChange(true); };
      if (b.dataset.kb === "del") b.onclick = () => { if (!confirm("이 브라우저에 저장한 Gemini 키를 지울까요?")) return; try { localStorage.removeItem(GKEY); } catch (e) {} draw(); onChange && onChange(false); };
      if (b.dataset.kb === "in") b.onkeydown = e => { if (e.key === "Enter") el.querySelector("[data-kb=save]").click(); };
    });
  };
  draw();
}

function readFile(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = () => no(new Error("파일을 읽지 못했어요")); r.readAsDataURL(f); }); }
// 큰 사진은 줄여서 보냄 (긴 변 2000px)
async function filePart(f) {
  if (/^image\//.test(f.type) && !/gif|svg/.test(f.type)) {
    try {
      const bmp = await createImageBitmap(f); const s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      if (s < 1 || f.size > 1.5e6) { const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); return { inline_data: { mime_type: "image/jpeg", data: c.toDataURL("image/jpeg", .88).split(",")[1] } }; }
    } catch (e) { /* 그대로 보냄 */ }
  }
  if (f.size > 18e6) throw new Error(`"${f.name}" 파일이 너무 커요 (18MB까지)`);
  let type = f.type || ""; if (!type && /\.pdf$/i.test(f.name)) type = "application/pdf";
  if (!type && /\.(m4a|mp3|wav|ogg|webm|aac)$/i.test(f.name)) type = "audio/" + f.name.split(".").pop().toLowerCase().replace("m4a", "mp4");
  return { inline_data: { mime_type: type || "application/octet-stream", data: await readFile(f) } };
}
async function blobPart(b, type) { return { inline_data: { mime_type: type || b.type, data: await readFile(b) } }; }

async function gemini(parts, schema, opt = {}) {
  const key = gkey(); if (!key) throw new Error("먼저 위에 Gemini 키를 넣어 주세요.");
  const body = { contents: [{ role: "user", parts }], generationConfig: { temperature: opt.temperature ?? 0.2, responseMimeType: "application/json", ...(schema ? { responseSchema: schema } : {}) } };
  let last;
  for (const m of GMODELS) {
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error("Google에 연결하지 못했어요. 인터넷 연결을 확인해 주세요."); }
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      const t = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
      if (!t) throw new Error(d.promptFeedback?.blockReason ? "Google이 이 내용은 처리하지 않았어요 (" + d.promptFeedback.blockReason + ")" : "결과가 비어 있어요. 다시 해 주세요.");
      try { return JSON.parse(t); } catch (e) { const m2 = t.match(/\{[\s\S]*\}/); if (m2) return JSON.parse(m2[0]); throw new Error("결과를 읽지 못했어요. 다시 해 주세요."); }
    }
    const msg = d.error?.message || ""; last = { s: r.status, msg };
    if (r.status === 404 || /not found|not supported|unknown model/i.test(msg)) continue; // 다음 모델로
    break;
  }
  const s = last?.s, msg = last?.msg || "";
  if (s === 400 && /API key|API_KEY/i.test(msg)) throw new Error("키가 맞지 않아요. 키를 지우고 다시 넣어 주세요.");
  if (s === 403) throw new Error("이 키로는 쓸 수 없어요. AI 스튜디오에서 키가 사용 중인지 확인해 주세요.");
  if (s === 429) throw new Error("오늘(또는 1분) 쓸 수 있는 횟수를 넘었어요. 잠시 뒤 다시 해 주세요.");
  if (s === 413) throw new Error("파일이 너무 커요. 더 짧거나 작은 파일로 해 주세요.");
  throw new Error("Gemini 오류 (" + (s || "?") + ") " + msg.slice(0, 120));
}
