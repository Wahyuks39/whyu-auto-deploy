const $ = id => document.getElementById(id);
let selectedFile = null, activeDeployment = null, pollTimer = null;
const saved = localStorage.getItem("whyu_vercel_token");
if (saved) { $("token").value = saved; $("remember").checked = true; }

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}
function setStatus(state, copy, progress, kind="") {
  $("state").textContent = state; $("statusCopy").textContent = copy;
  $("progress").style.width = progress + "%";
  $("pulse").className = "pulse " + kind;
}
function addHistory(name, state, url) {
  const list = $("historyList");
  if (list.querySelector(".empty")) list.innerHTML = "";
  const item = document.createElement("div"); item.className = "history-item";
  const left = document.createElement("div"), strong = document.createElement("strong"), small = document.createElement("small");
  strong.textContent = name; small.textContent = `${state} · ${new Date().toLocaleString("id-ID")}`;
  left.append(strong, small); item.append(left);
  if (url) { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel="noopener"; a.textContent="OPEN ↗"; item.append(a); }
  list.prepend(item);
}
$("clearHistory").onclick = () => { $("historyList").innerHTML = '<div class="empty">Belum ada aktivitas deployment.</div>'; };
$("toggleToken").onclick = () => $("token").type = $("token").type === "password" ? "text" : "password";
$("zipFile").onchange = e => {
  selectedFile = e.target.files[0] || null;
  $("fileMeta").textContent = selectedFile ? `${selectedFile.name} · ${(selectedFile.size/1024/1024).toFixed(2)} MB` : "atau tarik file ZIP ke area ini";
};
const drop = $("drop");
drop.ondragover = e => { e.preventDefault(); drop.classList.add("drag"); };
drop.ondragleave = () => drop.classList.remove("drag");
drop.ondrop = e => {
  e.preventDefault(); drop.classList.remove("drag");
  const f = e.dataTransfer.files[0];
  if (f && f.name.toLowerCase().endsWith(".zip")) { selectedFile=f; $("zipFile").files=e.dataTransfer.files; $("fileMeta").textContent=`${f.name} · ${(f.size/1024/1024).toFixed(2)} MB`; }
  else toast("Pilih file ZIP ya.");
};
function toBase64(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject; reader.readAsDataURL(file);
  });
}
async function pollStatus(id, token, projectName) {
  let attempts=0;
  clearInterval(pollTimer);
  pollTimer=setInterval(async()=>{
    attempts++;
    try {
      const r=await fetch(`/api/status?id=${encodeURIComponent(id)}`,{headers:{"x-vercel-token":token}});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Gagal membaca status.");
      if(d.state==="READY") {
        clearInterval(pollTimer); setStatus("READY","Website berhasil dipublikasikan.",100,"ok");
        $("siteLink").href=d.url||"#"; $("siteLink").hidden=!d.url; addHistory(projectName,"READY",d.url); $("deployBtn").disabled=false; $("deployBtn").innerHTML="<span>↗</span> DEPLOY NOW";
      } else if(["ERROR","CANCELED"].includes(d.state)) {
        clearInterval(pollTimer); setStatus(d.state,d.error||"Deployment tidak berhasil.",100,"bad"); addHistory(projectName,d.state,null); $("deployBtn").disabled=false; $("deployBtn").innerHTML="<span>↗</span> DEPLOY NOW";
      } else {
        setStatus(d.state||"BUILDING","Vercel sedang memproses deployment…",Math.min(90,25+attempts*5),"busy");
      }
    } catch(err) {
      clearInterval(pollTimer); setStatus("CHECK FAILED",err.message,0,"bad"); $("deployBtn").disabled=false; $("deployBtn").innerHTML="<span>↗</span> DEPLOY NOW";
    }
    if(attempts>=24){clearInterval(pollTimer);setStatus("PROCESSING","Deployment masih berjalan. Periksa Vercel Dashboard untuk status terbaru.",90,"busy");$("deployBtn").disabled=false;$("deployBtn").innerHTML="<span>↗</span> DEPLOY NOW";}
  },4000);
}
$("deployBtn").onclick = async () => {
  const token=$("token").value.trim(), name=$("projectName").value.trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(name)) return toast("Nama project belum valid.");
  if(!selectedFile) return toast("Pilih file ZIP website terlebih dahulu.");
  if(!token) return toast("Masukkan Vercel API Token.");
  if(selectedFile.size>4*1024*1024) return toast("ZIP maksimal 4 MB untuk versi ini.");
  $("deployBtn").disabled=true; $("deployBtn").innerHTML="UPLOADING…";
  $("siteLink").hidden=true; setStatus("PREPARING","Membaca file ZIP…",10,"busy");
  try {
    const zipBase64=await toBase64(selectedFile);
    setStatus("DEPLOYING","Mengirim file ke Vercel…",35,"busy");
    const response=await fetch("/api/deploy",{method:"POST",headers:{"Content-Type":"application/json","x-vercel-token":token},body:JSON.stringify({projectName:name,zipBase64,target:"production"})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"Deployment gagal.");
    activeDeployment=data.id;
    if($("remember").checked) localStorage.setItem("whyu_vercel_token",token); else localStorage.removeItem("whyu_vercel_token");
    setStatus(data.state||"BUILDING","Deployment sudah dibuat. Menunggu hasil build…",55,"busy");
    $("deployBtn").innerHTML="DEPLOYMENT RUNNING…";
    if(data.url) {$("siteLink").href=data.url;$("siteLink").hidden=false;}
    pollStatus(data.id,token,name);
  } catch(err) {
    setStatus("FAILED",err.message,0,"bad"); toast(err.message);
    $("deployBtn").disabled=false; $("deployBtn").innerHTML="<span>↗</span> DEPLOY NOW";
  }
};
