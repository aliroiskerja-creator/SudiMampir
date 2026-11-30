const state={token:localStorage.getItem('sm_token')||'',user:null,page:'dashboard',navVersion:0};
function refreshIcons(root=document){if(window.lucide&&typeof window.lucide.createIcons==='function')window.lucide.createIcons({root,attrs:{'stroke-width':2}})}
document.addEventListener('DOMContentLoaded',()=>refreshIcons());
window.addEventListener('resize',()=>updateBottomNavAlignment());
window.addEventListener('orientationchange',()=>setTimeout(updateBottomNavAlignment,180));
document.addEventListener('DOMContentLoaded',()=>{const cachedLogo=localStorage.getItem('sm_logo_url');if(cachedLogo)applyAppLogo(cachedLogo);});
const $=id=>document.getElementById(id);
// Cache memori singkat untuk halaman baca yang sering dibuka ulang. Semua aksi tulis
// mengosongkan cache agar angka dan laporan tidak menampilkan data lama.
const apiReadCache=new Map();
const apiReadTtl=25000;
const api=async(action,payload={})=>{
  const cacheable=['dashboard','branches.list','sales.report.list','purchases.list'];
  const isRead=cacheable.includes(action);
  const cacheKey=isRead?action+':'+JSON.stringify(payload):'';
  if(isRead){const hit=apiReadCache.get(cacheKey);if(hit&&Date.now()-hit.time<apiReadTtl)return hit.data;if(hit)apiReadCache.delete(cacheKey);}
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,payload:{...payload,token:state.token}})});
  const json=await res.json();if(!json.ok)throw new Error(json.error||'Terjadi kesalahan');
  if(isRead)apiReadCache.set(cacheKey,{time:Date.now(),data:json.data});else apiReadCache.clear();
  return json.data;
};
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
function money(n){return new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n||0))}
function todayISO(){const d=new Date();const y=d.getFullYear();const m=String(d.getMonth()+1).padStart(2,'0');const day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`}
function qrDisplayUrl(url){const s=String(url||'');const m=s.match(/[?&]id=([a-zA-Z0-9_-]+)/)||s.match(/\/d\/([a-zA-Z0-9_-]+)/);return m?'https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1000':s}
function applyAppLogo(url){if(url)localStorage.setItem('sm_logo_url',url);const src=url?qrDisplayUrl(url):'';[['loginBrandMark','brand-mark'],['sidebarBrandMark','brand-mark small']].forEach(([id,cls])=>{const el=$(id);if(!el)return;el.className=cls;el.innerHTML=src?`<img src="${escapeHtml(src)}" alt="Logo Sudi Mampir">`:'SM'})}
// Login bootstrap dikembalikan seperti versi sebelumnya; tidak memanggil API logo saat halaman dibuka.
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function updateBottomNavAlignment(){
 const nav=document.getElementById('bottomNav'),track=nav?.querySelector('.bottom-nav-track');if(!nav||!track)return;
 requestAnimationFrame(()=>{
  const visible=Array.from(track.children).filter(el=>getComputedStyle(el).display!=='none'&&!el.classList.contains('hidden'));
  const gap=parseFloat(getComputedStyle(track).columnGap)||3;
  const widths=visible.reduce((sum,el)=>sum+el.getBoundingClientRect().width,0);
  const style=getComputedStyle(nav);
  const available=Math.max(0,nav.clientWidth-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0)-12);
  const fits=widths+Math.max(0,visible.length-1)*gap<=available;
  track.classList.toggle('is-centered',fits);
  nav.classList.toggle('nav-can-center',fits);
 });
}
async function syncLoginLogo(){
 try{const data=await api('logo.get');if(data?.logo_url)applyAppLogo(data.logo_url);}catch(e){/* Logo tersimpan lokal tetap digunakan; kegagalan logo tidak mengganggu login. */}
}
function showApp(){ $('loginView').classList.add('hidden');$('appView').classList.remove('hidden');$('userName').textContent=state.user.nama;$('userRole').textContent=state.user.role;$('avatar').textContent=(state.user.nama||'U').slice(0,1).toUpperCase();document.querySelectorAll('[data-owner]').forEach(x=>x.classList.toggle('hidden',state.user.role!=='OWNER'));document.querySelectorAll('[data-purchase-access]').forEach(x=>x.classList.toggle('hidden',state.user.role==='KASIR'));updateBottomNavAlignment();renderMobileHome();syncLoginLogo()}
function showLogin(){ $('appView').classList.add('hidden');$('loginView').classList.remove('hidden')}
const passwordToggle=$('togglePassword');
passwordToggle?.addEventListener('click',()=>{
 const input=$('password');
 const show=input.type==='password';
 input.type=show?'text':'password';
 passwordToggle.setAttribute('aria-pressed',String(show));
 passwordToggle.setAttribute('aria-label',show?'Sembunyikan password':'Tampilkan password');
 passwordToggle.title=show?'Sembunyikan password':'Tampilkan password';
 passwordToggle.innerHTML=show
  ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7"/><path d="M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a15.8 15.8 0 01-3.2 3.9M6.2 6.3C3.5 8.1 2 12 2 12s3.6 7 10 7c1.1 0 2.1-.2 3-.5"/></svg>'
  :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
});
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('loginError').textContent='Memeriksa akun...';try{const d=await api('login',{username:$('username').value,password:$('password').value});state.token=d.token;state.user=d.user;localStorage.setItem('sm_token',state.token);$('password').value='';$('loginError').textContent='';showApp()}catch(err){$('loginError').textContent=err.message}});
async function performLogout(){try{await api('logout')}catch(e){}localStorage.removeItem('sm_token');state.token='';state.user=null;showLogin()}
$('logoutBtn').addEventListener('click',performLogout);
$('mobileLogoutTop')?.addEventListener('click',performLogout);
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
function goHome(){renderMobileHome();window.scrollTo({top:0,behavior:'smooth'})}
$('homeBtn')?.addEventListener('click',goHome);
document.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',goHome));
async function navigate(page){
 const navVersion=++state.navVersion;
 state.page=page;
 $('appView')?.classList.remove('mobile-home-mode');
 document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 const activeNav=document.querySelector(`#bottomNav [data-page="${page}"]:not(.hidden)`);
 if(activeNav&&window.matchMedia('(max-width: 800px)').matches)activeNav.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
 const names={dashboard:'Statistik',branches:'Manajemen Cabang',users:'Manajemen Pengguna',products:'Master Produk',purchases:'Input Belanja',purchaseList:'Daftar Belanja',salesList:'Daftar Penjualan',ingredients:'Master Bahan Baku',menu:'Daftar Menu',paymentSettings:'Pengaturan Pembayaran & Printer',whatsappGateway:'WhatsApp Gateway'};
 if($('pageTitle'))$('pageTitle').textContent=names[page]||page;
 if($('pageLabel'))$('pageLabel').textContent=(names[page]||page).toUpperCase();
 const content=$('content');if(content)content.innerHTML='<div class="panel empty">Memuat data...</div>';
 try{
  if(page==='dashboard')await renderDashboard();
  else if(page==='branches')await renderBranches();
  else if(page==='users')await renderUsers();
  else if(page==='products')await renderProducts();
  else if(page==='menu')await renderMenu();
  else if(page==='purchases')await renderPurchaseForm();
  else if(page==='purchaseList')await renderPurchaseList();
  else if(page==='salesList')await renderSalesList();
  else if(page==='ingredients')await renderIngredients();
  else if(page==='paymentSettings')await renderPaymentSettings();
  else if(page==='whatsappGateway')await renderWhatsAppGateway();
 }catch(e){
  if(navVersion===state.navVersion&&state.page===page&&e?.code!=='STALE_NAVIGATION'){
   const target=$('content');if(target)target.innerHTML=`<div class="panel empty"><b>Halaman belum dapat dimuat.</b><br>${escapeHtml(e.message||'Terjadi kesalahan.') }<br><button class="btn-light" type="button" onclick="navigate('${page}')">Coba lagi</button></div>`;
  }
 }finally{if(navVersion===state.navVersion)refreshIcons(document)}
}
async function renderMobileHome(){
 const app=$('appView');app.classList.add('mobile-home-mode');state.page='mobileHome';
 const menuButtons=[...document.querySelectorAll('#sideNav [data-page]')].filter(b=>!b.classList.contains('hidden')&&b.dataset.page);
 const menuItems=menuButtons.map(b=>({page:b.dataset.page,label:b.querySelector('span')?.textContent?.trim()||b.textContent.trim(),icon:b.querySelector('[data-lucide]')?.getAttribute('data-lucide')||'circle'}));
 $('content').innerHTML=`<section class="mobile-profile-card"><div class="mobile-profile-logo" id="mobileProfileLogo">SM</div><div class="mobile-profile-copy"><span>PROFIL APLIKASI</span><h2>Sudi Mampir</h2><p>Sistem Kasir & Manajemen Usaha</p><small>Selamat datang, ${escapeHtml(state.user?.nama||'Pengguna')}</small></div></section>
 <section class="mobile-home-stats" id="mobileHomeStats"><div class="mobile-mini-stat"><span><i data-lucide="shopping-cart"></i></span><small>Total Penjualan<br>(Hari Ini)</small><b>Memuat…</b></div><div class="mobile-mini-stat"><span><i data-lucide="shopping-bag"></i></span><small>Total Belanja<br>(Hari Ini)</small><b>Memuat…</b></div><div class="mobile-mini-stat"><span><i data-lucide="wallet"></i></span><small>Pendapatan Bersih<br>(Hari Ini)</small><b>Memuat…</b></div></section>
 <section class="mobile-launcher"><div class="mobile-launcher-heading"><div><span>AKSES CEPAT</span><h3>Menu Aplikasi</h3></div><small>${menuItems.length} menu tersedia</small></div><div class="mobile-launcher-grid">${menuItems.map(m=>`<button class="mobile-launcher-item" data-launch-page="${escapeHtml(m.page)}"><span class="launcher-icon"><i data-lucide="${escapeHtml(m.icon)}"></i></span><b>${escapeHtml(m.label)}</b></button>`).join('')}<button class="mobile-launcher-item mobile-launcher-logout" data-home-logout><span class="launcher-icon"><i data-lucide="log-out"></i></span><b>Keluar</b></button></div></section>`;
 const savedLogo=localStorage.getItem('sm_logo_url');if(savedLogo){$('mobileProfileLogo').innerHTML=`<img src="${escapeHtml(qrDisplayUrl(savedLogo))}" alt="Logo Sudi Mampir">`}
 document.querySelectorAll('[data-launch-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.launchPage)));
 document.querySelector('[data-home-logout]')?.addEventListener('click',performLogout);
 refreshIcons(document);
 try{const d=await api('dashboard');if(state.page!=='mobileHome')return;const values=[d.sales_today,d.purchases_today,d.net_today];document.querySelectorAll('#mobileHomeStats .mobile-mini-stat b').forEach((el,i)=>el.textContent=money(values[i]));}
 catch(e){document.querySelectorAll('#mobileHomeStats .mobile-mini-stat b').forEach(el=>el.textContent='—');toast('Ringkasan belum dapat dimuat: '+e.message)}
}


async function renderWhatsAppGateway(){
 const cfg=await api('whatsapp.settings.get');if(state.page!=='whatsappGateway')return;
 $('content').innerHTML=`<div class="wa-hero"><div><h2>WhatsApp Gateway</h2><p>Notifikasi otomatis penjualan dan pembelanjaan ke WhatsApp Owner</p></div><span class="wa-status">${cfg.tokenSaved?'TOKEN API TERSIMPAN':'TOKEN BELUM DIATUR'}</span></div>
 <div class="wa-tabs"><button class="active" data-wa-tab="connect">1. Hubungkan Perangkat</button><button data-wa-tab="template">2. Template Pesan & Uji Coba</button><button data-wa-tab="history">3. Riwayat Pengiriman</button></div><div id="waTabContent"></div>`;
 const pane=$('waTabContent');
 async function tab(name){document.querySelectorAll('[data-wa-tab]').forEach(b=>b.classList.toggle('active',b.dataset.waTab===name));
 if(name==='connect')pane.innerHTML=`<div class="panel wa-panel"><div class="panel-head"><h3>Konfigurasi Fonnte</h3><span class="badge">${cfg.tokenSaved?'Token tersimpan':'Belum terhubung'}</span></div><form id="waSettingsForm" class="form-grid"><label>Token API Fonnte<input name="token" type="password" autocomplete="new-password" placeholder="${cfg.tokenSaved?'Token sudah tersimpan — isi hanya jika ingin mengganti':''}"></label><label>Nomor WhatsApp Owner<input name="ownerNumber" required value="${escapeHtml(cfg.ownerNumber)}" placeholder="62812xxxxxxxx"></label><label class="wa-check"><input name="salesEnabled" type="checkbox" ${cfg.salesEnabled?'checked':''}> Kirim notifikasi penjualan otomatis</label><label class="wa-check"><input name="purchaseEnabled" type="checkbox" ${cfg.purchaseEnabled?'checked':''}> Kirim notifikasi pembelanjaan otomatis</label><div class="form-actions"><button class="btn primary">Simpan Pengaturan</button></div></form><p class="muted">Token disimpan di Script Properties Google Apps Script, tidak ditampilkan kembali di browser.</p><div class="form-actions"><button class="btn-light" id="waCheckToken">Periksa Token Fonnte</button><button class="btn-light" id="waTestConnection">Kirim Pesan Uji Coba</button></div><div id="waTokenCheckResult" class="muted" aria-live="polite"></div></div>`;
 $('waSettingsForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);try{await api('whatsapp.settings.save',{fonnteToken:f.get('token'),ownerNumber:f.get('ownerNumber'),salesEnabled:String(f.has('salesEnabled')),purchaseEnabled:String(f.has('purchaseEnabled'))});toast('Pengaturan WhatsApp tersimpan');renderWhatsAppGateway()}catch(err){toast(err.message)}});
 $('waCheckToken')?.addEventListener('click',async()=>{const out=$('waTokenCheckResult');if(out)out.textContent='Memeriksa token ke Fonnte...';try{const r=await api('whatsapp.token.check');if(out)out.textContent=`Token valid • Perangkat: ${r.name||'-'} • Nomor: ${r.device||'-'} • Status: ${r.device_status||'-'} • Paket: ${r.package||'-'} • Kuota: ${r.quota||'-'} • Token GAS: ****${r.tokenLast4||'----'} (${r.tokenLength||0} karakter) • GAS: ...${r.scriptIdSuffix||'------'}`;toast('Token Fonnte valid')}catch(e){if(out)out.textContent=e.message;toast(e.message)}});
 $('waTestConnection')?.addEventListener('click',async()=>{const out=$('waTokenCheckResult');if(out)out.textContent='Memeriksa token GAS ke Fonnte, lalu mengirim pesan uji coba...';try{const r=await api('whatsapp.test');if(out)out.textContent=`Pesan uji coba berhasil dikirim • Perangkat: ${r.device||'-'} • Token GAS: ****${r.tokenLast4||'----'} (${r.tokenLength||0} karakter) • GAS: ...${r.scriptIdSuffix||'------'}`;toast('Pesan uji coba berhasil dikirim')}catch(e){if(out)out.textContent=e.message;toast(e.message)}});
 if(name==='template'){
 const tc=cfg.templateConfig||{}; const salesFields=tc.salesFields||{name:true,qty:true,unit:true,price:true,subtotal:true}; const purchaseFields=tc.purchaseFields||{name:true,qty:true,unit:true,price:true,subtotal:true};
 const infoFields=tc.infoFields||{branchName:true,actor:true,dateTime:true,transactionId:true,transactionTotal:true,dailySummary:true};
 const fieldChoices=(prefix,obj)=>[['name','Nama produk/barang'],['qty','Jumlah (Qty)'],['unit','Satuan'],['price','Harga satuan'],['subtotal','Subtotal']].map(([k,label])=>`<label class="wa-check"><input type="checkbox" name="${prefix}_${k}" ${obj[k]!==false?'checked':''}> ${label}</label>`).join('');
 const infoChoices=[['branchName','Nama cabang'],['actor','Petugas'],['dateTime','Tanggal/waktu'],['transactionId','Nomor transaksi'],['transactionTotal','Total transaksi'],['dailySummary','Ringkasan keuangan harian (total penjualan, total belanja, pendapatan bersih)']].map(([k,label])=>`<label class="wa-check"><input type="checkbox" name="i_${k}" ${infoFields[k]!==false?'checked':''}> ${label}</label>`).join('');
 pane.innerHTML=`<div class="panel"><h3>Template Pesan & Pengaturan Rincian</h3><p class="muted">Pilih informasi yang ingin ditampilkan. Pengaturan berlaku untuk notifikasi seluruh cabang.</p><form id="waTemplateForm"><div class="wa-template-grid"><article><h4>💰 Notifikasi Penjualan</h4><label>Kalimat pembuka<textarea name="salesIntro" rows="2">${escapeHtml(tc.salesIntro||'💰 NOTIFIKASI PENJUALAN SUDI MAMPIR')}</textarea></label><b>Informasi rincian</b>${fieldChoices('s',salesFields)}<label>Kalimat penutup<textarea name="salesOutro" rows="2">${escapeHtml(tc.salesOutro||'Notifikasi otomatis Sudi Mampir.')}</textarea></label></article><article><h4>🛒 Notifikasi Pembelanjaan</h4><label>Kalimat pembuka<textarea name="purchaseIntro" rows="2">${escapeHtml(tc.purchaseIntro||'🛒 NOTIFIKASI PEMBELANJAAN SUDI MAMPIR')}</textarea></label><b>Informasi rincian</b>${fieldChoices('p',purchaseFields)}<label>Kalimat penutup<textarea name="purchaseOutro" rows="2">${escapeHtml(tc.purchaseOutro||'Notifikasi otomatis Sudi Mampir.')}</textarea></label></article></div><div class="panel"><h4>Informasi transaksi yang ditampilkan</h4><p class="muted">Centang informasi yang ingin disertakan pada pesan WhatsApp. Pengaturan ini berlaku untuk notifikasi penjualan dan pembelanjaan.</p><div class="wa-template-grid">${infoChoices}</div></div><div class="form-actions"><button class="btn primary">Simpan Pengaturan Template</button><button type="button" class="btn-light" id="waTestTemplate">Kirim Pesan Uji Coba ke Owner</button></div></form></div>`;
 $('waTemplateForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target),v={salesIntro:f.get('salesIntro'),salesOutro:f.get('salesOutro'),purchaseIntro:f.get('purchaseIntro'),purchaseOutro:f.get('purchaseOutro'),salesFields:{},purchaseFields:{},infoFields:{}};['name','qty','unit','price','subtotal'].forEach(k=>{v.salesFields[k]=f.has('s_'+k);v.purchaseFields[k]=f.has('p_'+k)});['branchName','actor','dateTime','transactionId','transactionTotal','dailySummary'].forEach(k=>v.infoFields[k]=f.has('i_'+k));try{await api('whatsapp.template.save',{templateConfig:v});toast('Pengaturan template berhasil disimpan');renderWhatsAppGateway();setTimeout(()=>document.querySelector('[data-wa-tab="template"]')?.click(),50)}catch(err){toast(err.message)}});
 $('waTestTemplate')?.addEventListener('click',async()=>{try{const r=await api('whatsapp.test');toast(`Terkirim dari perangkat ${r.device||'SudiMampir'}`)}catch(e){toast(e.message)}});
 }
 if(name==='history'){pane.innerHTML='<div class="panel"><div class="panel-head"><h3>Riwayat Pengiriman WhatsApp</h3><button class="btn-light" id="waRefresh">Segarkan</button></div><div id="waHistoryRows">Memuat riwayat...</div></div>';const load=async()=>{try{const rows=await api('whatsapp.history');const historyBox=$('waHistoryRows');if(!historyBox||!pane.isConnected||state.page!=='whatsappGateway')return;historyBox.innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Cabang</th><th>Jenis</th><th>ID Transaksi</th><th>Nomor Tujuan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHtml(String(r.created_at||'').replace('T',' ').slice(0,19))}</td><td>${escapeHtml(r.nama_cabang)}</td><td>${escapeHtml(r.jenis)}</td><td>${escapeHtml(r.transaction_id)}</td><td>${escapeHtml(r.nomor_tujuan)}</td><td><span class="badge ${r.status==='TERKIRIM'?'':'wa-failed'}">${escapeHtml(r.status)}</span></td><td>${r.status==='GAGAL'?`<button class="btn-light" data-wa-retry="${escapeHtml(r.log_id)}">Kirim Ulang</button>`:'—'}</td></tr>`).join('')}</tbody></table></div>`:'Belum ada riwayat pengiriman.';document.querySelectorAll('[data-wa-retry]').forEach(b=>b.onclick=async()=>{try{await api('whatsapp.retry',{log_id:b.dataset.waRetry});toast('Notifikasi berhasil dikirim ulang');load()}catch(e){toast(e.message)}})}catch(e){$('waHistoryRows').textContent=e.message}};await load();$('waRefresh').onclick=load;}
 }
 document.querySelectorAll('[data-wa-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.waTab));await tab('connect');
}

async function renderDashboard(){
 const d=await api('dashboard');if(state.page!=='dashboard')return;
 const days=d.chart||[];
 $('content').innerHTML=`<div class="stats finance-stats"><div class="stat"><span class="icon"><i data-lucide="shopping-cart"></i></span><span class="label">Total Penjualan (Hari Ini)</span><strong>${money(d.sales_today)}</strong></div><div class="stat"><span class="icon"><i data-lucide="shopping-bag"></i></span><span class="label">Total Belanja (Hari Ini)</span><strong>${money(d.purchases_today)}</strong></div><div class="stat"><span class="icon"><i data-lucide="wallet"></i></span><span class="label">Pendapatan Bersih (Hari Ini)</span><strong>${money(d.net_today)}</strong></div></div>
 <div class="panel chart-panel"><div class="panel-head"><h3><i data-lucide="chart-column" class="inline-icon"></i> Persentase Pendapatan Harian – ${days.length} Hari</h3><span class="badge">Bulan berjalan</span></div><div class="chart-wrap"><canvas id="incomeChart" aria-label="Grafik persentase pendapatan harian"></canvas></div><div class="chart-legend"><span>Persentase pendapatan bersih dibanding penjualan</span><b>${Number(d.today_percent||0).toFixed(1).replace('.',',')}% hari ini</b></div></div>
 <div class="panel"><div class="panel-head"><h3>Cabang yang dapat diakses</h3></div>${d.cabang.length?`<div class="table-wrap"><table><thead><tr><th>Nama Cabang</th><th>Status</th></tr></thead><tbody>${d.cabang.map(b=>`<tr><td>${escapeHtml(b.nama_cabang)}</td><td><span class="badge">Aktif</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Belum ada cabang.</div>'}</div>`;
 drawIncomeChart(days);
}
function drawIncomeChart(rows){
 const canvas=$('incomeChart');if(!canvas)return;const ctx=canvas.getContext('2d');
 const dpr=window.devicePixelRatio||1,w=canvas.clientWidth||900,h=300;canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
 const pad={l:42,r:18,t:18,b:34},cw=w-pad.l-pad.r,ch=h-pad.t-pad.b;
 ctx.clearRect(0,0,w,h);ctx.font='11px DM Sans, sans-serif';ctx.textAlign='right';ctx.textBaseline='middle';
 for(let v=0;v<=100;v+=20){const y=pad.t+ch-(v/100)*ch;ctx.strokeStyle='#e5eee9';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#84968d';ctx.fillText(v+'%',pad.l-8,y)}
 if(!rows.length)return;const x=i=>pad.l+(rows.length===1?cw/2:i*cw/(rows.length-1));const y=v=>pad.t+ch-(Math.max(0,Math.min(100,v))/100)*ch;
 const pts=rows.map((r,i)=>({x:x(i),y:y(Number(r.percent||0)),v:Number(r.percent||0),day:r.day}));
 const area=ctx.createLinearGradient(0,pad.t,0,h-pad.b);area.addColorStop(0,'rgba(22,190,104,.24)');area.addColorStop(1,'rgba(22,190,104,.015)');ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineTo(pts.at(-1).x,pad.t+ch);ctx.lineTo(pts[0].x,pad.t+ch);ctx.closePath();ctx.fillStyle=area;ctx.fill();
 const grad=ctx.createLinearGradient(pad.l,0,w-pad.r,0);grad.addColorStop(0,'#16c56a');grad.addColorStop(.45,'#b7d92b');grad.addColorStop(.7,'#ff9c16');grad.addColorStop(1,'#ef3434');ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=grad;ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
 pts.forEach((p,i)=>{if(i===0||i===pts.length-1||i%Math.ceil(pts.length/10)===0){ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle=grad;ctx.lineWidth=2;ctx.stroke()}if(i===0||i===pts.length-1||i%5===0){ctx.fillStyle='#71877c';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(String(p.day),p.x,h-pad.b+9)}});
 canvas.onmousemove=e=>{const rect=canvas.getBoundingClientRect(),mx=e.clientX-rect.left;let nearest=pts.reduce((a,b)=>Math.abs(b.x-mx)<Math.abs(a.x-mx)?b:a,pts[0]);canvas.title=`Tanggal ${nearest.day}: ${nearest.v.toFixed(1)}%`};
}
async function renderBranches(){
 const rows=await api('branches.list');if(state.page!=='branches')return;
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><h3>Daftar Cabang</h3><button class="btn primary" id="addBranch">+ Tambah Cabang</button></div><div class="branch-grid">${rows.map(r=>`<article class="branch-card"><div class="branch-card-top"><span class="branch-icon">⌂</span><span class="badge ${r.status==='AKTIF'?'success':''}">${escapeHtml(r.status)}</span></div><h3>${escapeHtml(r.nama_cabang)}</h3><div class="branch-meta"><span>Kode Cabang</span><b>${escapeHtml(r.kode_cabang||'-')}</b></div><div class="branch-meta"><span>Telepon</span><b>${escapeHtml(r.telepon||'-')}</b></div><div class="branch-actions"><button class="btn-light" data-toggle="${r.branch_id}">${r.status==='AKTIF'?'Nonaktifkan':'Aktifkan'}</button></div></article>`).join('')}</div>${rows.length?'':'<div class="empty">Belum ada cabang.</div>'}</div><div id="branchForm"></div>`;
 $('addBranch').onclick=()=>{$('branchForm').innerHTML=`<div class="panel"><h3>Tambah Cabang</h3><form id="saveBranchForm" class="form-grid"><label>Kode Cabang<input name="kode_cabang" placeholder="CBG-001"></label><label>Nama Cabang<input name="nama_cabang" required></label><label>Telepon<input name="telepon"></label><label>Alamat<input name="alamat"></label><div class="form-actions"><button class="btn primary">Simpan Cabang</button></div></form></div>`;$('saveBranchForm').onsubmit=async e=>{e.preventDefault();try{await api('branches.save',Object.fromEntries(new FormData(e.target)));toast('Cabang berhasil disimpan');renderBranches()}catch(x){toast(x.message)}}};
 document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{try{await api('branches.toggle',{branch_id:b.dataset.toggle});renderBranches()}catch(e){toast(e.message)}});
}
async function renderUsers(){
 const [rows,branches]=await Promise.all([api('users.list'),api('branches.list')]);if(state.page!=='users')return;
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><h3>Daftar Pengguna</h3><button class="btn primary" id="addUser">+ Tambah Pengguna</button></div><div class="table-wrap"><table><thead><tr><th>No.</th><th>Nama</th><th>Username</th><th>Role</th><th>Cabang</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(r.nama)}</td><td>${escapeHtml(r.username)}</td><td>${r.role}</td><td>${escapeHtml((branches.find(b=>b.branch_id===r.branch_id)||{}).nama_cabang||'Pusat')}</td><td><span class="badge">${r.status}</span></td><td>${r.role==='OWNER'?'-':`<button class="btn-action edit" data-user-edit="${r.user_id}">✎ Edit</button> <button class="btn-action delete" data-user-delete="${r.user_id}">▤ Hapus</button>`}</td></tr>`).join('')}</tbody></table></div></div><div id="userForm"></div>`;
 const form=(u=null)=>{const editing=!!u;$('userForm').innerHTML=`<div class="panel"><div class="panel-head"><h3>${editing?'Edit Pengguna':'Tambah Pengguna'}</h3><button class="btn-light" id="cancelUser">Tutup</button></div><form id="saveUserForm" class="form-grid"><input type="hidden" name="user_id" value="${u?.user_id||''}"><label>Nama Lengkap<input name="nama" required value="${escapeHtml(u?.nama||'')}"></label><label>Username<input name="username" required value="${escapeHtml(u?.username||'')}"></label><label>${editing?'Password baru (kosongkan jika tidak diubah)':'Password awal'}<input name="password" type="password" minlength="10" ${editing?'':'required'}></label><label>Role<select name="role"><option value="ADMIN_CABANG" ${u?.role==='ADMIN_CABANG'?'selected':''}>Admin Cabang</option><option value="KASIR" ${u?.role==='KASIR'?'selected':''}>Kasir</option></select></label><label>Cabang<select name="branch_id" required>${branches.map(b=>`<option value="${b.branch_id}" ${u?.branch_id===b.branch_id?'selected':''}>${escapeHtml(b.nama_cabang)}</option>`).join('')}</select></label><div class="form-actions"><button class="btn primary">${editing?'Simpan Perubahan':'Simpan Pengguna'}</button></div></form></div>`;
 $('cancelUser').onclick=()=>$('userForm').innerHTML='';$('saveUserForm').onsubmit=async e=>{e.preventDefault();try{await api('users.save',Object.fromEntries(new FormData(e.target)));toast(editing?'Perubahan pengguna tersimpan':'Pengguna berhasil dibuat');renderUsers()}catch(x){toast(x.message)}}};
 $('addUser').onclick=()=>form();
 document.querySelectorAll('[data-user-edit]').forEach(b=>b.onclick=()=>form(rows.find(x=>x.user_id===b.dataset.userEdit)));
 document.querySelectorAll('[data-user-delete]').forEach(b=>b.onclick=async()=>{const u=rows.find(x=>x.user_id===b.dataset.userDelete);if(!u||!confirm(`Hapus akses pengguna ${u.nama}? Riwayat transaksi tetap disimpan.`))return;try{await api('users.delete',{user_id:u.user_id});toast('Pengguna dihapus');renderUsers()}catch(e){toast(e.message)}});
}

function paginationControls(idPrefix,total,page,size,onChange){
 const pages=size==='all'?1:Math.max(1,Math.ceil(total/size));
 const current=size==='all'?1:Math.min(page,pages);
 return `<div class="pagination-bar" id="${idPrefix}Pagination"><label class="pagination-size">Tampilkan
 <select id="${idPrefix}PageSize"><option value="10" ${size===10?'selected':''}>10 Data</option><option value="all" ${size==='all'?'selected':''}>Semua Data</option></select></label>
 <span class="pagination-info">Menampilkan ${total?((current-1)*(size==='all'?total:size)+1):0}–${size==='all'?total:Math.min(current*size,total)} dari ${total} data</span>
 <div class="pagination-buttons"><button type="button" class="btn-light" id="${idPrefix}Prev" ${current<=1?'disabled':''}>‹</button><span>Halaman ${current} / ${pages}</span><button type="button" class="btn-light" id="${idPrefix}Next" ${current>=pages?'disabled':''}>›</button></div></div>`;
}
function bindPagination(idPrefix,total,getPage,setPage,getSize,setSize,rerender){
 const sizeEl=$(idPrefix+'PageSize'),prev=$(idPrefix+'Prev'),next=$(idPrefix+'Next');
 if(sizeEl)sizeEl.onchange=()=>{setSize(sizeEl.value==='all'?'all':10);setPage(1);rerender()};
 if(prev)prev.onclick=()=>{setPage(Math.max(1,getPage()-1));rerender()};
 if(next)next.onclick=()=>{const size=getSize();setPage(Math.min(size==='all'?1:Math.ceil(total/size),getPage()+1));rerender()};
}

let productPage=1,productPageSize=10,productRowsCache=[];
async function renderProducts(){
 const rows=await api('products.list');if(state.page!=='products')return;productRowsCache=rows;
 const pageRows=productPageSize==='all'?rows:rows.slice((productPage-1)*productPageSize,productPage*productPageSize);
  const isOwner=state.user.role==='OWNER';
  $('content').innerHTML=`<div id="productForm"></div><div class="panel"><div class="panel-head"><div><h3>Master Produk / Menu Terpusat</h3><small class="muted">${isOwner?'Susun urutan dengan menggeser ikon ⋮⋮. Urutan ini juga dipakai pada Daftar Menu.':'Anda dapat mengelola produk yang dibuat oleh akun Admin Cabang Anda.'}</small></div><button class="btn primary" id="addProduct">+ Tambah Produk</button></div>${paginationControls('product',rows.length,productPage,productPageSize)}<div class="table-wrap"><table><thead><tr><th>Urut</th><th>Foto</th><th>Nama Produk</th><th>Satuan</th><th>Harga Jual</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="productSortRows">${pageRows.map((r,i)=>{const globalIndex=rows.indexOf(r);const creatorRole=String(r.created_role||'OWNER').toUpperCase();const canEdit=isOwner?creatorRole==='OWNER':(creatorRole==='ADMIN_CABANG'&&String(r.created_by||'')===String(state.user.user_id)&&String(r.created_branch_id||'')===String(state.user.branch_id||''));return `<tr ${isOwner?'draggable="true"':''} data-sort-product="${escapeHtml(r.product_id)}" data-global-index="${globalIndex}"><td>${isOwner?'<button type="button" class="product-drag-handle" aria-label="Geser untuk mengurutkan" title="Geser untuk mengurutkan">⋮⋮</button>':''}<span class="product-order-number">${globalIndex+1}</span></td><td>${r.image_url?`<img class="product-thumb" src="${escapeHtml(r.image_url)}" alt="">`:'—'}</td><td>${escapeHtml(r.nama_produk)}</td><td>${escapeHtml(r.satuan)}</td><td>${money(r.harga_jual)}</td><td><span class="badge">${escapeHtml(r.status)}</span></td><td>${canEdit?`<button class="btn-light" data-edit-product="${escapeHtml(r.product_id)}">Edit</button> <button class="btn-light danger" data-delete-product="${escapeHtml(r.product_id)}" title="Hapus produk">Hapus</button>${isOwner?` <button class="btn-light" data-toggle-product="${escapeHtml(r.product_id)}">${r.status==='AKTIF'?'Nonaktif':'Aktifkan'}</button>`:''}`:'<span class="muted">—</span>'}</td></tr>`}).join('')}</tbody></table></div>${rows.length?'':'<div class="empty">Belum ada produk.</div>'}</div>`;
  bindPagination('product',rows.length,()=>productPage,p=>productPage=p,()=>productPageSize,s=>productPageSize=s,renderProducts);
 const form=(r={})=>{$('productForm').innerHTML=`<div class="panel"><h3>${r.product_id?'Edit':'Tambah'} Produk</h3><form id="saveProductForm" class="form-grid"><label>Nama Produk / Menu<input name="nama_produk" required value="${escapeHtml(r.nama_produk||'')}"></label><label>Satuan<input name="satuan" value="${escapeHtml(r.satuan||'Porsi')}"></label><label>Harga Jual (Rp)<input name="harga_jual" type="text" inputmode="numeric" data-rupiah-input placeholder="Harga Jual" value="${escapeHtml(r.harga_jual?formatRupiahInput(r.harga_jual):'')}" required></label><label>URL Foto Produk<input name="image_url" value="${escapeHtml(r.image_url||'')}" placeholder="https://..."></label><input type="hidden" name="product_id" value="${escapeHtml(r.product_id||'')}"><div class="form-actions"><button class="btn primary">Simpan Produk</button><button type="button" class="btn-light" id="cancelProduct">Batal</button></div></form></div>`;$('cancelProduct').onclick=()=>$('productForm').innerHTML='';bindRupiahInput($('saveProductForm').elements.harga_jual);$('saveProductForm').onsubmit=async e=>{e.preventDefault();try{const payload=Object.fromEntries(new FormData(e.target));payload.harga_jual=parseRupiahInput(payload.harga_jual);await api('products.save',payload);toast('Produk berhasil disimpan');renderProducts()}catch(x){toast(x.message)}}};
 $('addProduct').onclick=()=>form();document.querySelectorAll('[data-edit-product]').forEach(b=>b.onclick=()=>form(rows.find(x=>x.product_id===b.dataset.editProduct)));document.querySelectorAll('[data-delete-product]').forEach(b=>b.onclick=async()=>{const product=rows.find(x=>String(x.product_id)===String(b.dataset.deleteProduct));if(!product)return;const ok=confirm(`Hapus produk "${product.nama_produk}"? Jika sudah pernah digunakan dalam transaksi, produk akan dinonaktifkan agar riwayat penjualan tetap utuh. Produk yang belum pernah terjual akan dihapus dari Master Produk dan Harga Cabang.`);if(!ok)return;try{const result=await api('products.delete',{product_id:product.product_id});toast(result.message||'Produk berhasil dihapus');await renderProducts()}catch(e){toast(e.message)}});document.querySelectorAll('[data-toggle-product]').forEach(b=>b.onclick=async()=>{try{await api('products.toggle',{product_id:b.dataset.toggleProduct});toast('Status produk diperbarui');renderProducts()}catch(e){toast(e.message)}});
 const tbody=$('productSortRows');if(!isOwner)return;let dragging=null;tbody?.querySelectorAll('tr[draggable="true"]').forEach(row=>{row.addEventListener('dragstart',e=>{dragging=row;row.classList.add('is-dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',row.dataset.sortProduct)});row.addEventListener('dragend',()=>{row.classList.remove('is-dragging');tbody.querySelectorAll('tr').forEach(x=>x.classList.remove('drop-before','drop-after'));dragging=null});row.addEventListener('dragover',e=>{e.preventDefault();if(!dragging||dragging===row)return;const after=e.clientY>row.getBoundingClientRect().top+row.offsetHeight/2;tbody.insertBefore(dragging,after?row.nextSibling:row);});row.addEventListener('drop',e=>e.preventDefault())});
 if(tbody){let touchRow=null;tbody.querySelectorAll('.product-drag-handle').forEach(handle=>{handle.addEventListener('touchstart',()=>{touchRow=handle.closest('tr');touchRow.classList.add('is-dragging')},{passive:true});handle.addEventListener('touchmove',e=>{if(!touchRow)return;e.preventDefault();const target=document.elementFromPoint(e.touches[0].clientX,e.touches[0].clientY)?.closest('tr[data-sort-product]');if(target&&target!==touchRow){const after=e.touches[0].clientY>target.getBoundingClientRect().top+target.offsetHeight/2;tbody.insertBefore(touchRow,after?target.nextSibling:target)}},{passive:false});handle.addEventListener('touchend',async()=>{if(!touchRow)return;touchRow.classList.remove('is-dragging');touchRow=null;await saveProductOrder()})})}
 async function saveProductOrder(){const visible=[...tbody.querySelectorAll('tr[data-sort-product]')];const start=productPageSize==='all'?0:(productPage-1)*productPageSize;const ordered=visible.map(r=>productRowsCache.find(x=>String(x.product_id)===String(r.dataset.sortProduct)));const reordered=productRowsCache.slice();ordered.forEach((row,i)=>{if(row)reordered[start+i]=row});const ids=reordered.map(r=>r.product_id);try{await api('products.reorder',{product_ids:ids});productRowsCache=reordered;tbody.querySelectorAll('tr').forEach((r,i)=>r.querySelector('.product-order-number').textContent=start+i+1);toast('Urutan produk berhasil disimpan')}catch(e){toast(e.message);renderProducts()}}
 tbody?.addEventListener('dragend',()=>{});let dragSaveTimer;tbody?.addEventListener('drop',()=>{clearTimeout(dragSaveTimer);dragSaveTimer=setTimeout(saveProductOrder,80)});
}


async function renderIngredients(){
 const [rows,units]=await Promise.all([api('ingredients.list'),api('units.list')]);if(state.page!=='ingredients')return;
 const activeUnits=units.filter(x=>String(x.status||'AKTIF').toUpperCase()==='AKTIF');
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><div><h3>Master Bahan Baku</h3><small class="muted">Satuan dasar mengikuti Master Satuan.</small></div><div class="header-actions"><button class="btn-light" id="manageUnits"><i data-lucide="ruler"></i> Kelola Satuan</button><button class="btn primary" id="addIngredient">+ Tambah Bahan</button></div></div><div class="table-wrap"><table><thead><tr><th>No.</th><th>Nama Bahan</th><th>Satuan Dasar</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(r.nama_bahan)}</td><td>${escapeHtml(r.satuan_dasar)}</td><td><span class="badge">${escapeHtml(r.status||'AKTIF')}</span></td><td><button class="btn-light" data-edit-ingredient="${escapeHtml(r.bahan_id)}">Edit</button></td></tr>`).join('')}</tbody></table></div>${rows.length?'':'<div class="empty">Belum ada bahan baku. Klik Tambah Bahan untuk memulai.</div>'}</div><div id="ingredientForm"></div><div id="unitManager"></div>`;
 const form=(r={})=>{const box=$('ingredientForm');if(!box)return;const choices=units.filter(x=>String(x.status||'AKTIF').toUpperCase()==='AKTIF'||String(x.nama_satuan)===String(r.satuan_dasar)).map(x=>`<option value="${escapeHtml(x.nama_satuan)}" ${String(r.satuan_dasar||'')===String(x.nama_satuan)?'selected':''}>${escapeHtml(x.nama_satuan)}${String(x.status).toUpperCase()==='NONAKTIF'?' (Nonaktif - data lama)':''}</option>`).join('');box.innerHTML=`<div class="panel"><div class="panel-head"><h3>${r.bahan_id?'Edit':'Tambah'} Bahan Baku</h3><button type="button" class="btn-light" id="cancelIngredient">Tutup</button></div><form id="saveIngredientForm" class="form-grid"><label>Nama Bahan<input name="nama_bahan" required value="${escapeHtml(r.nama_bahan||'')}" placeholder="Contoh: Beras"></label><label>Satuan Dasar<select name="satuan_dasar" required>${choices||'<option value="">Belum ada satuan aktif</option>'}</select></label><input type="hidden" name="bahan_id" value="${escapeHtml(r.bahan_id||'')}"><div class="form-actions"><button class="btn primary">Simpan Bahan</button></div></form></div>`;
 $('cancelIngredient').onclick=()=>{$('ingredientForm').innerHTML=''};
 $('saveIngredientForm').onsubmit=async e=>{e.preventDefault();try{await api('ingredients.save',Object.fromEntries(new FormData(e.target)));toast('Bahan baku berhasil disimpan');await renderIngredients()}catch(err){toast(err.message)}};
 };
 $('addIngredient').onclick=()=>form();
 document.querySelectorAll('[data-edit-ingredient]').forEach(b=>b.onclick=()=>form(rows.find(x=>x.bahan_id===b.dataset.editIngredient)));
 $('manageUnits').onclick=()=>renderUnitManager(units);
}
async function renderUnitManager(units){
 const box=$('unitManager');if(!box)return;
 const draw=()=>{box.innerHTML=`<div class="panel unit-manager-panel"><div class="panel-head"><div><h3>Master Satuan</h3><small class="muted">Daftar ini menjadi sumber pilihan satuan pada Master Bahan Baku.</small></div><button class="btn primary" id="addUnit">+ Tambah Satuan</button></div><div class="table-wrap"><table><thead><tr><th>No.</th><th>Kode Satuan</th><th>Nama Satuan</th><th>Kelompok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${units.map((u,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(u.kode_satuan)}</td><td>${escapeHtml(u.nama_satuan)}</td><td>${escapeHtml(u.kelompok)}</td><td><span class="badge">${escapeHtml(u.status||'AKTIF')}</span></td><td><button class="btn-light" data-unit-edit="${escapeHtml(u.unit_id)}">Edit</button> <button class="btn-light" data-unit-toggle="${escapeHtml(u.unit_id)}">${String(u.status).toUpperCase()==='AKTIF'?'Nonaktif':'Aktifkan'}</button></td></tr>`).join('')}</tbody></table></div><div id="unitEditForm"></div></div>`;
 $('addUnit').onclick=()=>unitForm();
 box.querySelectorAll('[data-unit-edit]').forEach(b=>b.onclick=()=>unitForm(units.find(x=>x.unit_id===b.dataset.unitEdit)));
 box.querySelectorAll('[data-unit-toggle]').forEach(b=>b.onclick=async()=>{try{await api('units.toggle',{unit_id:b.dataset.unitToggle});toast('Status satuan diperbarui');const fresh=await api('units.list');units.splice(0,units.length,...fresh);draw()}catch(e){toast(e.message)}});
 };
 const unitForm=(u={})=>{const f=$('unitEditForm');if(!f||!box.isConnected||!box.contains(f))return;f.innerHTML=`<form id="unitSaveForm" class="form-grid unit-edit-grid"><h4>${u.unit_id?'Edit':'Tambah'} Satuan</h4><label>Kode Satuan<input name="kode_satuan" required maxlength="20" value="${escapeHtml(u.kode_satuan||'')}" placeholder="Contoh: IKAT"></label><label>Nama Satuan<input name="nama_satuan" required value="${escapeHtml(u.nama_satuan||'')}" placeholder="Contoh: Ikat"></label><label>Kelompok<select name="kelompok"><option ${u.kelompok==='BERAT'?'selected':''}>BERAT</option><option ${u.kelompok==='VOLUME'?'selected':''}>VOLUME</option><option ${u.kelompok==='JUMLAH'?'selected':''}>JUMLAH</option><option ${u.kelompok==='KEMASAN'?'selected':''}>KEMASAN</option><option ${!u.kelompok||u.kelompok==='LAINNYA'?'selected':''}>LAINNYA</option></select></label><input type="hidden" name="unit_id" value="${escapeHtml(u.unit_id||'')}"><div class="form-actions"><button class="btn primary">Simpan Satuan</button><button type="button" class="btn-light" id="cancelUnitEdit">Batal</button></div></form>`;
 const cancelUnit=$('cancelUnitEdit'),saveUnit=$('unitSaveForm');if(!cancelUnit||!saveUnit)return;cancelUnit.onclick=()=>{if(f.isConnected)f.innerHTML=''};
 saveUnit.onsubmit=async e=>{e.preventDefault();try{await api('units.save',Object.fromEntries(new FormData(e.target)));toast('Satuan berhasil disimpan');const fresh=await api('units.list');units.splice(0,units.length,...fresh);draw();await renderIngredients()}catch(err){toast(err.message)}};
 };
 draw();box.scrollIntoView({behavior:'smooth',block:'start'});
}

let orderCart=[];

async function renderPaymentSettings(){
 const branches=await api('branches.list');if(state.page!=='paymentSettings')return;
 if(!branches.length){$('content').innerHTML='<div class="panel empty">Tambahkan cabang terlebih dahulu.</div>';return;}
 const opts=branches.map(b=>`<option value="${b.branch_id}">${escapeHtml(b.nama_cabang)}</option>`).join('');
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><h3>Upload Logo Aplikasi</h3><span class="badge">Berlaku untuk seluruh cabang</span></div><div class="logo-setting"><div id="appLogoPreview" class="logo-preview">Logo belum diunggah</div><label>Pilih Logo (PNG/JPG/WEBP)<input id="appLogoFile" type="file" accept="image/png,image/jpeg,image/webp"></label><small class="muted">Logo baru akan digunakan pada halaman login, sidebar, dan struk.</small></div></div><div class="panel"><div class="panel-head"><h3>Pengaturan Pembayaran & Printer</h3><span class="badge">Pengaturan per cabang</span></div>
 <label>Cabang<select id="payBranch">${opts}</select></label><div id="paymentSettingsForm" class="form-grid" style="margin-top:16px"></div></div>
 <div class="panel"><h3>Pengaturan Printer Kasir</h3><p class="muted">Aplikasi menggunakan dialog cetak browser. Pilih printer POS yang sudah terpasang/terhubung pada perangkat kasir.</p><div class="muted">Ukuran kertas dan nama printer disimpan per cabang pada formulir pengaturan di atas. Untuk printer Bluetooth, sambungkan melalui pengaturan perangkat terlebih dahulu.</div></div>`;
 try{const logo=await api('logo.get');if(state.page!=='paymentSettings'||!$('appLogoPreview'))return;$('appLogoPreview').innerHTML=logo.logo_url?`<img src="${escapeHtml(qrDisplayUrl(logo.logo_url))}" alt="Logo saat ini">`:'Logo belum diunggah';if(logo.logo_url)applyAppLogo(logo.logo_url)}catch(e){}
 $('appLogoFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>1300000){toast('Ukuran logo maksimal 1,3 MB');e.target.value='';return;}const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});try{const r=await api('logo.upload',{data_url:data});$('appLogoPreview').innerHTML=`<img src="${escapeHtml(qrDisplayUrl(r.logo_url))}" alt="Logo baru">`;applyAppLogo(r.logo_url);toast('Logo aplikasi berhasil diperbarui')}catch(err){toast(err.message)}};
 const load=async()=>{const s=await api('payment.settings.get',{branch_id:$('payBranch').value});if(state.page!=='paymentSettings'||!$('paymentSettingsForm'))return;
 $('paymentSettingsForm').innerHTML=`<label>Upload QRIS (PNG/JPG/WEBP)<input id="qrFile" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="form-field">${s.qr_url?`<img src="${escapeHtml(qrDisplayUrl(s.qr_url))}" alt="QRIS" style="max-width:180px;max-height:180px;object-fit:contain;border:1px solid #e4eee8;border-radius:12px;padding:8px">`:'<span class="muted">QRIS belum diunggah.</span>'}</div>
 <label>Nama Bank<input id="bankName" value="${escapeHtml(s.bank_name)}" placeholder="Contoh: BCA / BRI / BSI"></label><label>Nama Pemilik Rekening<input id="accountName" value="${escapeHtml(s.account_name)}"></label><label>Nomor Rekening<input id="accountNumber" value="${escapeHtml(s.account_number)}"></label><label>Nama E-Wallet<input id="ewalletName" value="${escapeHtml(s.ewallet_name)}" placeholder="Contoh: DANA"></label><label>Nomor HP E-Wallet<input id="ewalletNumber" value="${escapeHtml(s.ewallet_number)}"></label><label>Lebar Kertas Struk<select id="receiptWidth"><option value="58" ${s.receipt_width==='58'?'selected':''}>58 mm</option><option value="80" ${s.receipt_width==='80'?'selected':''}>80 mm</option></select></label><label>Nama Printer (opsional)<input id="printerName" value="${escapeHtml(s.printer_name)}" placeholder="Nama printer POS"></label><label>Otomatis buka cetak setelah transaksi<select id="autoPrint"><option value="NO" ${s.auto_print!=='YES'?'selected':''}>Tidak, tampilkan jendela struk</option><option value="YES" ${s.auto_print==='YES'?'selected':''}>Ya, langsung buka dialog cetak</option></select></label><div class="form-actions"><button class="btn primary" id="savePaymentSettings">Simpan Pengaturan</button></div>`;
 $('qrFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>1300000){toast('Ukuran gambar maksimal 1,3 MB');e.target.value='';return;}const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});try{await api('payment.qr.upload',{branch_id:$('payBranch').value,data_url:data});toast('QRIS berhasil diunggah');load()}catch(err){toast(err.message)}};
 $('savePaymentSettings').onclick=async()=>{try{await api('payment.settings.save',{branch_id:$('payBranch').value,bank_name:$('bankName').value,account_name:$('accountName').value,account_number:$('accountNumber').value,ewallet_name:$('ewalletName').value,ewallet_number:$('ewalletNumber').value,receipt_width:$('receiptWidth').value,printer_name:$('printerName').value,auto_print:$('autoPrint').value});toast('Pengaturan berhasil disimpan')}catch(e){toast(e.message)}};
 };
 $('payBranch').onchange=load;await load();
}
function formatRupiahInput(value){const n=String(value??'').replace(/\D/g,'');return n?Number(n).toLocaleString('id-ID'):''}
function parseRupiahInput(value){return Number(String(value??'').replace(/\D/g,''))||0}
function bindRupiahInput(el){if(!el)return;el.inputMode='numeric';el.autocomplete='off';el.addEventListener('input',()=>{const before=el.value;const digitsBefore=before.slice(0,el.selectionStart??before.length).replace(/\D/g,'').length;const formatted=formatRupiahInput(before);el.value=formatted;let pos=0,count=0;while(pos<formatted.length&&count<digitsBefore){if(/\d/.test(formatted[pos]))count++;pos++}try{el.setSelectionRange(pos,pos)}catch(_){}})}
function showReceipt(r){
 const s=r.payment_settings||{},method=r.metode_bayar;
 const payInfo=method==='QRIS'?`<p>Silakan scan QRIS berikut</p>${s.qr_url?`<img class="receipt-qr" src="${escapeHtml(qrDisplayUrl(s.qr_url))}" onerror="this.style.display='none'">`:'<p>QRIS belum diatur.</p>'}`:method==='TRANSFER'?`<p>Transfer ke: <b>${escapeHtml(s.bank_name||'Bank')}</b><br>Atas nama: ${escapeHtml(s.account_name||'-')}<br>No. Rekening: <b>${escapeHtml(s.account_number||'Belum diatur')}</b></p>`:method==='DEBIT'?'<p>Pembayaran menggunakan kartu debit.</p>':'<p>Pembayaran tunai.</p>';
 const wallet=method==='TRANSFER'&&s.ewallet_number?`<p>Atau ${escapeHtml(s.ewallet_name||'E-Wallet')}: <b>${escapeHtml(s.ewallet_number)}</b></p>`:'';
 const width=s.receipt_width==='80'?'80mm':'58mm';
 let old=document.getElementById('receiptOverlay');if(old)old.remove();
 const copy=(label,cls)=>`<section class="receipt-copy ${cls}"><div class="receipt-copy-label">${label}</div><div class="receipt-brand"></div><h2>${escapeHtml(r.nama_cabang)}</h2><div class="center">BUKTI PEMBAYARAN</div><div class="receipt-order-number">NO. PESANAN<br><strong>${escapeHtml(r.nomor_pesanan||'---')}</strong></div><hr><p>Tanggal: ${escapeHtml(r.tanggal)}<br>Kasir: ${escapeHtml(r.kasir||'-')}</p><hr>${r.items.map(x=>`<div class="receipt-line"><span>${escapeHtml(x.nama_produk)}<br><small>${escapeHtml(x.jenis_pesanan||'MAKAN DI TEMPAT')} · ${x.qty} x ${money(x.harga)}</small></span><b>${money(x.subtotal)}</b></div>`).join('')}<hr><div class="receipt-line"><b>TOTAL</b><b>${money(r.total)}</b></div><div class="receipt-line"><span>Metode</span><b>${escapeHtml(method)}</b></div><div class="receipt-line"><span>Diterima</span><b>${money(r.uang_diterima)}</b></div><div class="receipt-line"><span>Kembalian</span><b>${money(r.kembalian)}</b></div><hr>${payInfo}${wallet}<div class="center">Terima kasih telah berbelanja<br>di Sudi Mampir</div></section>`;
 const overlay=document.createElement('div');overlay.id='receiptOverlay';overlay.className='receipt-overlay';
 overlay.innerHTML=`<div class="receipt-modal"><div class="receipt-actions"><button class="btn primary" id="printOneReceipt">Cetak 1 Struk</button><button class="btn primary" id="printTwoReceipt">Cetak 2 Struk</button><button class="btn-light" id="receiptHome">Home</button><button class="btn-light" id="closeReceipt">Tutup</button></div><div id="receiptPaper" class="receipt-paper" style="--receipt-width:${width}">${copy('SALINAN TOKO','copy-store')}${copy('SALINAN PEMBELI','copy-customer')}</div></div>`;
 document.body.appendChild(overlay);
 $('closeReceipt').onclick=()=>overlay.remove();
 $('receiptHome').onclick=()=>{overlay.remove();goHome()};
 const printCopies=(count)=>{document.body.classList.toggle('print-one-receipt',count===1);window.print()};
 $('printOneReceipt').onclick=()=>printCopies(1);
 $('printTwoReceipt').onclick=()=>printCopies(2);
 window.addEventListener('afterprint',()=>document.body.classList.remove('print-one-receipt'),{once:true});
 if(s.auto_print==='YES')setTimeout(()=>printCopies(2),300);
}
async function renderMenu(){
 // Satu request bootstrap menggantikan lima perjalanan API terpisah.
 const bootstrap=await api('menu.bootstrap',{branch_id:state.user.role==='OWNER'?'':state.user.branch_id});if(state.page!=='menu')return;
 const branches=bootstrap.branches||[];
 const branchDefault=state.user.role==='OWNER'?(branches[0]?.branch_id||''):state.user.branch_id;
 const rows=bootstrap.products||[];
 const active=rows.filter(x=>String(x.status||'').toUpperCase()==='AKTIF');
 let paymentSettings=bootstrap.payment_settings||{};
 let menuGroups=Array.isArray(bootstrap.groups?.groups)?bootstrap.groups.groups:[];
 const riceData=bootstrap.rice||{};
 let riceProductId=String(riceData.product_id||'');
 let noRiceEligibleIds=new Set((riceData.eligible_product_ids||[]).map(String));
 const riceProduct=()=>active.find(p=>String(p.product_id)===riceProductId&&/nasi\s*putih/i.test(String(p.nama_produk||'')))||null;
 let selectedGroup='';let searchText='';let searchExpanded=false;let searchTimer=null;
 const activeById=new Map(active.map(p=>[String(p.product_id),p]));
 const groupByProductId=new Map();
 menuGroups.forEach(g=>(g.product_ids||[]).forEach(id=>groupByProductId.set(String(id),g)));
 const membersByGroup=new Map(menuGroups.map(g=>[String(g.group_id),(g.product_ids||[]).map(String).map(id=>activeById.get(id)).filter(Boolean)]));
 orderCart=[];
 $('content').innerHTML=`<div class="panel menu-browser-panel"><div class="panel-head menu-main-head"><div class="menu-title-wrap"><h3>Menu Makan/Minum</h3></div><div class="menu-head-actions">${state.user.role==='OWNER'?'<button type="button" class="menu-icon-trigger" id="manageMenuGroups" aria-label="Pengaturan kelompok" title="Pengaturan kelompok"><i data-lucide="settings"></i></button>':''}<button type="button" class="menu-icon-trigger" id="toggleMenuSearch" aria-label="Cari menu" title="Cari menu"><i data-lucide="search"></i></button><button type="button" class="menu-cart-trigger" id="openCartBtn" aria-label="Buka keranjang" title="Keranjang"><i data-lucide="shopping-cart"></i><span id="cartBadge">0</span></button></div></div><select id="menuBranch" class="menu-branch-hidden" aria-hidden="true" tabindex="-1">${branches.map(b=>`<option value="${b.branch_id}" ${b.branch_id===branchDefault?'selected':''}>${escapeHtml(b.nama_cabang)}</option>`).join('')}</select><label class="menu-search menu-search-collapsible hidden" id="menuSearchWrap"><span><i data-lucide="search"></i></span><input id="menuSearch" type="search" placeholder="Cari nama makanan atau minuman..."></label><div id="menuGroupGrid" class="menu-group-grid"></div><div id="menuVariantPanel" class="menu-variant-panel hidden"></div><div id="menuGroupEditor"></div></div><div class="cart-backdrop hidden" id="cartBackdrop"><section class="cart-drawer" role="dialog" aria-modal="true" aria-label="Keranjang pesanan"><div class="cart-drawer-head"><div><h3>Keranjang Pesanan</h3><small class="muted">Periksa pesanan sebelum disimpan</small></div><button class="btn-light" id="closeCartBtn" aria-label="Tutup keranjang">✕</button></div><div id="cartRows"><div class="empty">Belum ada menu dipilih.</div></div><div class="purchase-total"><span>Total</span><strong id="cartTotal">Rp0</strong></div><div class="form-grid"><label>Uang Diterima<input id="cashReceived" type="text" inputmode="numeric" autocomplete="off" placeholder="Uang Diterima"></label><label>Metode Pembayaran<select id="cashMethod"><option>TUNAI</option><option>QRIS</option><option>TRANSFER</option><option>DEBIT</option></select></label><div id="paymentInfo" class="payment-info muted"></div></div><div class="form-actions"><button class="btn primary" id="checkoutBtn">Simpan Transaksi</button></div></section></div>`;
 function assignedIds(){return new Set(menuGroups.flatMap(g=>g.product_ids||[]).map(String))}
 function groupFor(pr){return groupByProductId.get(String(pr.product_id))}
 function membersFor(g){return g.group_id==='__ungrouped'?(g.product_ids||[]).map(String).map(id=>activeById.get(id)).filter(Boolean):(membersByGroup.get(String(g.group_id))||[])}
 function filteredGroups(){const q=searchText.trim().toLowerCase();return menuGroups.filter(g=>{const members=membersFor(g);if(!members.length)return false;return (!q||String(g.name||'').toLowerCase().includes(q)||members.some(p=>String(p.nama_produk||'').toLowerCase().includes(q)))})}
 function renderBrowser(){
  const q=searchText.trim().toLowerCase();let groups=filteredGroups();
  if(q){const ungrouped=active.filter(p=>!groupFor(p)&&p.nama_produk.toLowerCase().includes(q));if(ungrouped.length)groups.push({group_id:'__ungrouped',name:'Produk lainnya',product_ids:ungrouped.map(p=>p.product_id)})}
  else {const ungrouped=active.filter(p=>!groupFor(p));if(ungrouped.length)groups.push({group_id:'__ungrouped',name:'Produk lainnya',product_ids:ungrouped.map(p=>p.product_id)})}
  $('menuGroupGrid').innerHTML=groups.map(g=>{const members=membersFor(g);const first=members[0]||{};return `<button class="menu-group-card ${selectedGroup===g.group_id?'selected':''}" data-open-menu-group="${escapeHtml(g.group_id)}"><img loading="lazy" decoding="async" src="${escapeHtml(first.image_url||'https://placehold.co/480x320?text=Sudi+Mampir')}" alt="" onerror="this.src='https://placehold.co/480x320?text=Menu'"><span class="menu-group-count">${members.length} Menu</span><span class="menu-group-copy"><b>${escapeHtml(g.name)}</b><small>${members.length} pilihan produk</small></span><span class="menu-group-arrow">›</span></button>`}).join('')||'<div class="empty">Kelompok menu belum tersedia. Owner dapat membuat kelompok melalui tombol Atur Kelompok.</div>';
  if(selectedGroup){const g=groups.find(x=>x.group_id===selectedGroup)||menuGroups.find(x=>x.group_id===selectedGroup);const members=g?membersFor(g):[];const panel=$('menuVariantPanel');if(g&&members.length){panel.classList.remove('hidden');panel.innerHTML=`<div class="menu-variant-head"><div><h3>${escapeHtml(g.name)}</h3><small>${members.length} variasi produk</small></div><button class="btn-light" id="closeMenuVariants" aria-label="Tutup">✕</button></div><div class="menu-variant-list">${members.map(pr=>`<div class="menu-variant-row"><img loading="lazy" decoding="async" src="${escapeHtml(pr.image_url||'https://placehold.co/120x100?text=Menu')}" alt="" onerror="this.src='https://placehold.co/120x100?text=Menu'"><div class="menu-variant-info"><b>${escapeHtml(pr.nama_produk)}</b><strong>${money(pr.harga_jual)}</strong></div><div class="menu-variant-actions"><button class="btn primary" data-add-menu="${escapeHtml(pr.product_id)}">+ Pilih</button>${riceProduct()&&noRiceEligibleIds.has(String(pr.product_id))&&String(pr.product_id)!==riceProductId?`<button class="btn-light rice-remove-btn" data-add-menu-no-rice="${escapeHtml(pr.product_id)}">Tanpa Nasi <small>−${money(riceProduct().harga_jual)}</small></button>`:''}</div></div>`).join('')}</div>`;$('closeMenuVariants').onclick=()=>{selectedGroup='';renderBrowser()}}else{panel.classList.add('hidden');panel.innerHTML=''}}else{$('menuVariantPanel').classList.add('hidden');$('menuVariantPanel').innerHTML=''}
  document.querySelectorAll('[data-open-menu-group]').forEach(b=>b.onclick=()=>{selectedGroup=b.dataset.openMenuGroup;renderBrowser();$('menuVariantPanel').scrollIntoView({behavior:'smooth',block:'nearest'})});
  document.querySelectorAll('[data-add-menu]').forEach(b=>b.onclick=()=>{b.classList.add('pick-flash');const pr=activeById.get(String(b.dataset.addMenu));if(pr)addCartProduct(pr,false)});
  document.querySelectorAll('[data-add-menu-no-rice]').forEach(b=>b.onclick=()=>{const pr=activeById.get(String(b.dataset.addMenuNoRice));if(pr)addCartProduct(pr,true)});
 }
 $('menuSearch').oninput=e=>{const value=e.target.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(state.page!=='menu')return;searchText=value;selectedGroup='';renderBrowser()},140)};
 $('toggleMenuSearch').onclick=()=>{searchExpanded=!searchExpanded;$('menuSearchWrap').classList.toggle('hidden',!searchExpanded);if(searchExpanded){$('menuSearch').focus()}else if(!$('menuSearch').value){searchText='';renderBrowser()}};
 renderBrowser();
 if(state.user.role==='OWNER')$('manageMenuGroups').onclick=renderGroupEditor;
 function renderGroupEditor(editId=''){
  const box=$('menuGroupEditor');
  const editing=menuGroups.find(g=>g.group_id===editId)||null;
  const ownIds=new Set((editing?.product_ids||[]).map(String));
  const assignedElsewhere=new Set(menuGroups.filter(g=>g.group_id!==editId).flatMap(g=>g.product_ids||[]).map(String));
  const available=active.filter(p=>!assignedElsewhere.has(String(p.product_id)));
  box.innerHTML=`<div class="menu-group-editor"><div class="menu-variant-head"><div><h3>Pengaturan Kelompok Menu</h3><small>Produk yang sudah masuk kelompok lain tidak ditampilkan. Untuk memindahkan produk, edit kelompok asal lalu hilangkan centangnya.</small></div><button class="btn-light" id="closeGroupEditor">Tutup</button></div><form id="menuGroupForm"><label>Nama kelompok<input name="name" required maxlength="50" placeholder="Contoh: Ayam Bakar" value="${escapeHtml(editing?.name||'')}"></label><label class="menu-product-filter">Cari produk<input type="search" id="groupProductSearch" placeholder="Ketik nama produk..."></label><div class="menu-product-checks">${available.map(p=>`<label class="menu-product-check"><span class="menu-product-main"><input type="checkbox" name="product_ids" value="${escapeHtml(p.product_id)}" ${ownIds.has(String(p.product_id))?'checked':''}><span>${escapeHtml(p.nama_produk)}</span></span><span class="menu-product-rice"><input type="checkbox" name="no_rice_ids" value="${escapeHtml(p.product_id)}" ${noRiceEligibleIds.has(String(p.product_id))?'checked':''} ${String(p.product_id)===riceProductId?'disabled':''}><small>Izinkan Tanpa Nasi</small></span></label>`).join('')||'<small class="muted">Semua produk aktif sudah masuk ke kelompok lain. Edit kelompok yang ada untuk memindahkan produk.</small>'}</div><div class="rice-product-setting"><b>Produk pengurang harga nasi</b><select id="riceProductSelect"><option value="">-- Pilih produk Nasi Putih --</option>${active.filter(p=>/nasi\s*putih/i.test(p.nama_produk)).map(p=>`<option value="${escapeHtml(p.product_id)}" ${String(p.product_id)===riceProductId?'selected':''}>${escapeHtml(p.nama_produk)} · ${money(p.harga_jual)}</option>`).join('')}</select><small class="muted">Hanya produk bernama Nasi Putih yang dapat dipilih. Nilai pengurangan mengikuti harga efektif cabang transaksi.</small><div id="ricePriceNotice" class="rice-price-notice"></div></div><div class="form-actions"><button class="btn primary">${editing?'Perbarui Kelompok':'Simpan Kelompok'}</button><button type="button" class="btn-light" id="cancelGroupEdit">Bersihkan</button></div></form><div class="menu-existing-groups"><h4>Kelompok tersimpan</h4>${menuGroups.map(g=>`<div class="menu-existing-row"><span><b>${escapeHtml(g.name)}</b><small>${(g.product_ids||[]).length} produk</small></span><button class="btn-light" data-edit-menu-group="${escapeHtml(g.group_id)}">Edit</button><button class="btn-light danger" data-delete-menu-group="${escapeHtml(g.group_id)}">Hapus</button></div>`).join('')||'<small class="muted">Belum ada kelompok.</small>'}</div></div>`;
  const form=$('menuGroupForm');
  if(editing)form.dataset.editId=editing.group_id;
  $('groupProductSearch').oninput=e=>{const q=e.target.value.toLowerCase().trim();form.querySelectorAll('.menu-product-check').forEach(row=>row.classList.toggle('hidden',!row.textContent.toLowerCase().includes(q)))};
  const showRicePrice=()=>{const selected=active.find(p=>String(p.product_id)===$('riceProductSelect').value);$('ricePriceNotice').textContent=selected?'Pengurangan saat Tanpa Nasi: '+money(selected.harga_jual):'Pilih Nasi Putih agar harga pengurangan dapat dihitung.'};
  $('riceProductSelect').onchange=showRicePrice;showRicePrice();
  $('closeGroupEditor').onclick=()=>box.innerHTML='';
  $('cancelGroupEdit').onclick=()=>renderGroupEditor('');
  form.onsubmit=async e=>{e.preventDefault();const fd=new FormData(form);const name=String(fd.get('name')||'').trim();const ids=fd.getAll('product_ids').map(String);const availableIds=new Set(available.map(p=>String(p.product_id)));const activeIds=new Set(active.map(p=>String(p.product_id)));const preservedEligible=[...noRiceEligibleIds].filter(id=>!availableIds.has(String(id))&&activeIds.has(String(id)));const checkedEligible=fd.getAll('no_rice_ids').map(String).filter(id=>ids.includes(id));const eligible=[...new Set([...preservedEligible,...checkedEligible])];if(eligible.length&&!$('riceProductSelect').value){toast('Pilih produk Nasi Putih terlebih dahulu.');return}if(!ids.length){toast('Pilih minimal satu produk');return}const current=menuGroups.find(g=>g.group_id===form.dataset.editId);const group={group_id:current?.group_id||('mg_'+Date.now()),name,product_ids:ids};const next=menuGroups.filter(g=>g.group_id!==group.group_id).map(g=>({...g,product_ids:(g.product_ids||[]).filter(id=>!ids.includes(String(id)))})).filter(g=>g.product_ids.length);next.push(group);try{const saved=await api('menu.groups.save',{groups:next});menuGroups=saved.groups||next;const riceSaved=await api('menu.rice.save',{product_id:$('riceProductSelect').value||'',eligible_product_ids:eligible});riceProductId=String(riceSaved.product_id||'');noRiceEligibleIds=new Set((riceSaved.eligible_product_ids||eligible).map(String));selectedGroup='';renderBrowser();renderGroupEditor();toast('Kelompok dan pilihan Tanpa Nasi berhasil disimpan')}catch(err){toast(err.message)}};
  document.querySelectorAll('[data-edit-menu-group]').forEach(b=>b.onclick=()=>renderGroupEditor(b.dataset.editMenuGroup));
  document.querySelectorAll('[data-delete-menu-group]').forEach(b=>b.onclick=async()=>{if(!confirm('Hapus kelompok ini? Produk tetap ada di Master Produk.'))return;try{const next=menuGroups.filter(g=>g.group_id!==b.dataset.deleteMenuGroup);const saved=await api('menu.groups.save',{groups:next});menuGroups=saved.groups||next;selectedGroup='';renderBrowser();renderGroupEditor();toast('Kelompok dihapus')}catch(e){toast(e.message)}});
 }
 function addCartProduct(pr,withoutRice){const key=String(pr.product_id)+'|'+(withoutRice?'1':'0');const found=orderCart.find(x=>x.key===key);if(found)found.qty++;else{const rice=riceProduct();const ricePrice=rice?Number(rice.harga_jual||0):0;orderCart.push({key,product_id:pr.product_id,nama_produk:pr.nama_produk+(withoutRice?' (Tanpa Nasi)':''),harga:Math.max(0,Number(pr.harga_jual||0)-(withoutRice?ricePrice:0)),qty:1,jenis_pesanan:'MAKAN DI TEMPAT',without_rice:!!withoutRice})}renderCart()}
 const openCart=()=>{$('cartBackdrop').classList.remove('hidden');document.body.classList.add('cart-open')};const closeCart=()=>{$('cartBackdrop').classList.add('hidden');document.body.classList.remove('cart-open')};$('openCartBtn').onclick=openCart;$('closeCartBtn').onclick=closeCart;$('cartBackdrop').onclick=e=>{if(e.target.id==='cartBackdrop')closeCart()};
 const updatePayment=()=>{const method=$('cashMethod').value,total=orderCart.reduce((a,x)=>a+x.harga*x.qty,0);if(['QRIS','TRANSFER','DEBIT'].includes(method))$('cashReceived').value=formatRupiahInput(total);else if(!$('cashReceived').dataset.manual)$('cashReceived').value='';const s=paymentSettings;$('paymentInfo').innerHTML=method==='QRIS'?(s.qr_url?`<img src="${escapeHtml(qrDisplayUrl(s.qr_url))}" style="width:150px;height:150px;object-fit:contain;background:#fff;border-radius:10px;padding:5px" onerror="this.style.display='none';this.insertAdjacentHTML('afterend','QRIS gagal dimuat. Periksa file QR di pengaturan.')"><br>Scan QRIS untuk membayar.`:'QRIS belum diatur. Silakan hubungi Owner.') : method==='TRANSFER'?`Transfer: <b>${escapeHtml(s.bank_name||'Bank belum diatur')}</b> · ${escapeHtml(s.account_number||'-')} · a.n. ${escapeHtml(s.account_name||'-')}<br>${s.ewallet_number?`${escapeHtml(s.ewallet_name)}: ${escapeHtml(s.ewallet_number)}`:''}`:''};
 $('cashReceived').oninput=()=>{const el=$('cashReceived');el.dataset.manual='1';const digits=el.value.replace(/\D/g,'');el.value=digits?Number(digits).toLocaleString('id-ID'):''};$('cashMethod').onchange=()=>{delete $('cashReceived').dataset.manual;updatePayment()};
 if($('menuBranch'))$('menuBranch').onchange=async()=>{paymentSettings=await api('payment.settings.get',{branch_id:$('menuBranch').value});updatePayment()};updatePayment();renderCart();
 let checkoutInProgress=false;
 $('checkoutBtn').onclick=async()=>{if(checkoutInProgress)return;if(!orderCart.length){toast('Pilih menu terlebih dahulu');return}checkoutInProgress=true;const checkoutButton=$('checkoutBtn');checkoutButton.disabled=true;const originalLabel=checkoutButton.textContent;checkoutButton.textContent='Menyimpan...';try{const total=orderCart.reduce((a,x)=>a+x.harga*x.qty,0);const method=$('cashMethod').value;const received=['QRIS','TRANSFER','DEBIT'].includes(method)?total:Number(($('cashReceived').value||'0').replace(/\D/g,''));const result=await api('sales.save',{branch_id:$('menuBranch')?.value||state.user.branch_id,items:orderCart.map(x=>({product_id:x.product_id,qty:x.qty,without_rice:!!x.without_rice,jenis_pesanan:x.jenis_pesanan||'MAKAN DI TEMPAT'})),uang_diterima:received,metode_bayar:method});orderCart=[];renderCart();closeCart();showReceipt(result);api('whatsapp.sendSaleNotification',{transaction_id:result.transaction_id}).catch(err=>console.warn('WhatsApp notification:',err.message))}catch(e){toast(e.message)}finally{checkoutInProgress=false;if(checkoutButton){checkoutButton.disabled=false;checkoutButton.textContent=originalLabel}}};
 function renderCart(){const box=$('cartRows');const count=orderCart.reduce((a,x)=>a+Number(x.qty||0),0);$('cartBadge').textContent=count>99?'99+':String(count);$('cartBadge').classList.toggle('has-items',count>0);if(!orderCart.length){box.innerHTML='<div class="empty">Belum ada menu dipilih.</div>';$('cartTotal').textContent=money(0);updatePayment();return}box.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Menu</th><th>Harga</th><th>Porsi</th><th>Subtotal</th><th>Aksi</th></tr></thead><tbody>${orderCart.map(x=>`<tr><td>${escapeHtml(x.nama_produk)}${x.without_rice?'<br><small class="muted">Harga dikurangi sesuai harga Nasi Putih</small>':''}</td><td>${money(x.harga)}</td><td><div class="cart-item-controls"><input class="cart-qty" data-cart-qty="${x.key||x.product_id}" type="number" min="1" step="1" value="${x.qty}" aria-label="Porsi"><select class="cart-order-type" data-cart-type="${x.key||x.product_id}" aria-label="Jenis pesanan"><option value="MAKAN DI TEMPAT" ${(x.jenis_pesanan||"MAKAN DI TEMPAT")==="MAKAN DI TEMPAT"?"selected":""}>Di tempat</option><option value="DIBUNGKUS" ${x.jenis_pesanan==="DIBUNGKUS"?"selected":""}>Dibungkus</option></select></div></td><td>${money(x.harga*x.qty)}</td><td><button class="btn-light" data-remove-cart="${x.key||x.product_id}">Hapus</button></td></tr>`).join('')}</tbody></table></div>`;$('cartTotal').textContent=money(orderCart.reduce((a,x)=>a+x.harga*x.qty,0));updatePayment();document.querySelectorAll('[data-cart-qty]').forEach(i=>i.onchange=()=>{const x=orderCart.find(z=>(z.key||z.product_id)===i.dataset.cartQty);x.qty=Math.max(1,Math.floor(Number(i.value)||1));renderCart()});document.querySelectorAll('[data-cart-type]').forEach(i=>i.onchange=()=>{const x=orderCart.find(z=>(z.key||z.product_id)===i.dataset.cartType);if(x)x.jenis_pesanan=i.value});document.querySelectorAll('[data-remove-cart]').forEach(b=>b.onclick=()=>{orderCart=orderCart.filter(x=>(x.key||x.product_id)!==b.dataset.removeCart);renderCart()})}
}


async function renderSalesList(){
 const branches=await api('branches.list');if(state.page!=='salesList')return;
 const branchField=state.user.role==='OWNER'?`<label>Cabang<select id="salesBranch"><option value="">Semua Cabang</option>${branches.map(b=>`<option value="${b.branch_id}">${escapeHtml(b.nama_cabang)}</option>`).join('')}</select></label>`:'';
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><h3>Rekap Penjualan</h3><div class="sales-report-actions"><button class="btn-light" id="filterSales">Tampilkan</button><button class="btn-light" id="salesDailyPdf">PDF Harian</button><button class="btn-light" id="salesMonthlyPdf">PDF Bulanan</button></div></div><div class="toolbar sales-report-filters"><label>Dari tanggal<input type="date" id="salesFrom" value="${todayISO().slice(0,8)}01"></label><label>Sampai tanggal<input type="date" id="salesTo" value="${todayISO()}"></label>${branchField}</div><div id="salesSummary"></div><div class="table-wrap" id="salesTable"></div></div>`;
 $('filterSales').onclick=loadSalesRows;$('salesDailyPdf').onclick=()=>exportSalesPdf('daily');$('salesMonthlyPdf').onclick=()=>exportSalesPdf('monthly');await loadSalesRows();
}
let currentSalesRows=[];let salesLoadVersion=0;
async function loadSalesRows(){
 if(state.page!=='salesList'||!$('salesFrom')||!$('salesTo'))return;salesPage=1;
 const requestVersion=++salesLoadVersion;
 const from=$('salesFrom').value,to=$('salesTo').value;
 if(!from||!to||from>to){toast('Rentang tanggal tidak valid');return}
 const rows=await api('sales.report.list',{from,to,branch_id:$('salesBranch')?.value||''});if(requestVersion!==salesLoadVersion||state.page!=='salesList'||!$('salesSummary')||!$('salesTable'))return;currentSalesRows=rows;
 const total=currentSalesRows.reduce((s,x)=>s+Number(x.total||0),0),qty=currentSalesRows.reduce((s,x)=>s+Number(x.qty||0),0);
 $('salesSummary').innerHTML=`<div class="stats sales-kpi-grid"><div class="stat"><span class="label">Total Penjualan</span><strong>${money(total)}</strong></div><div class="stat"><span class="label">Total Porsi Terjual</span><strong>${qty.toLocaleString('id-ID')}</strong></div><div class="stat"><span class="label">Jenis Menu Terjual</span><strong>${currentSalesRows.length}</strong></div></div>`;
 renderSalesPage();
}
let salesPage=1,salesPageSize=10;
function renderSalesPage(){
 if(!$('salesTable'))return;const rows=salesPageSize==='all'?currentSalesRows:currentSalesRows.slice((salesPage-1)*salesPageSize,salesPage*salesPageSize);
 $('salesTable').innerHTML=`${paginationControls('sales',currentSalesRows.length,salesPage,salesPageSize)}<table><thead><tr><th>No.</th><th>Tanggal</th><th>Hari</th><th>Nama Menu Makanan/Minuman</th><th>Qty</th><th>Jumlah Harga Terjual</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${(salesPageSize==='all'?0:(salesPage-1)*salesPageSize)+i+1}</td><td>${escapeHtml(x.tanggal)}</td><td>${dayName(x.tanggal)}</td><td>${escapeHtml(x.nama_menu)}</td><td>${Number(x.qty).toLocaleString('id-ID')}</td><td>${money(x.total)}</td></tr>`).join('')}</tbody></table>${currentSalesRows.length?'':'<div class="empty">Belum ada penjualan pada periode ini.</div>'}`;
 bindPagination('sales',currentSalesRows.length,()=>salesPage,p=>salesPage=p,()=>salesPageSize,s=>salesPageSize=s,renderSalesPage);
}
function exportSalesPdf(kind){
 if(!currentSalesRows.length){toast('Tidak ada data penjualan untuk dicetak');return}
 let rows=currentSalesRows;
 if(kind==='monthly'){
  const grouped={};rows.forEach(x=>{const key=String(x.tanggal).slice(0,7)+'|'+x.nama_menu;if(!grouped[key])grouped[key]={tanggal:String(x.tanggal).slice(0,7),nama_menu:x.nama_menu,qty:0,total:0};grouped[key].qty+=Number(x.qty||0);grouped[key].total+=Number(x.total||0)});
  rows=Object.values(grouped).sort((a,b)=>a.tanggal.localeCompare(b.tanggal)||a.nama_menu.localeCompare(b.nama_menu));
 }
 const body=rows.map((x,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(x.tanggal)}</td><td>${kind==='monthly'?'Rekap Bulanan':dayName(x.tanggal)}</td><td>${escapeHtml(x.nama_menu)}</td><td>${Number(x.qty).toLocaleString('id-ID')}</td><td>${money(x.total)}</td></tr>`).join('');
 const w=window.open('','_blank');if(!w){toast('Izinkan pop-up browser untuk mencetak PDF');return}
 w.document.write(`<!doctype html><html><head><title>Laporan Penjualan ${kind==='monthly'?'Bulanan':'Harian'}</title><style>body{font:12px Arial;padding:22px;color:#172b22}h2{margin:0 0 6px}p{margin:4px 0 16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:8px;text-align:left}th{background:#edf5f0}td:nth-child(1),td:nth-child(5){text-align:center}td:last-child{text-align:right}@media print{body{padding:0}}</style></head><body><h2>Laporan Penjualan Sudi Mampir - ${kind==='monthly'?'Bulanan':'Harian'}</h2><p>Periode ${$('salesFrom').value} s.d. ${$('salesTo').value}</p><table><thead><tr><th>No.</th><th>Tanggal</th><th>Hari</th><th>Nama Menu Makanan/Minuman</th><th>Qty</th><th>Jumlah Harga Terjual</th></tr></thead><tbody>${body}</tbody></table></body></html>`);
 w.document.close();w.focus();setTimeout(()=>w.print(),300);
}

async function renderPurchaseForm(){
 const [branches,ingredients]=await Promise.all([api('branches.list'),api('ingredients.list')]);if(state.page!=='purchases')return;
 if(!ingredients.length){$('content').innerHTML=`<div class="panel"><h3>Mulai dari Master Bahan Baku</h3><p class="muted">Tambahkan bahan baku terlebih dahulu agar barang belanja dapat dipilih.</p><button class="btn primary" id="goIngredient">Buka Master Bahan Baku</button></div>`;$('goIngredient').onclick=()=>navigate('ingredients');return;}
 const branchOptions=branches.map(b=>`<option value="${b.branch_id}">${escapeHtml(b.nama_cabang)}</option>`).join('');
 purchaseItems=[];
 $('content').innerHTML=`<div class="panel purchase-items-panel"><div class="panel-head"><h3>Daftar Barang yang Dibeli</h3><button type="button" class="btn primary" id="addPurchaseItem">+ Tambah Barang</button></div><form id="purchaseHead" class="purchase-head-grid"><label>Tanggal Belanja<input name="tanggal" type="date" value="${todayISO()}" required></label>${state.user.role==='OWNER'?`<label>Cabang<select name="branch_id" required>${branchOptions}</select></label>`:`<label>Cabang<input value="Cabang akun Anda" disabled></label>`}<button type="button" class="btn-light purchase-group-remove" id="clearPurchaseGroup" title="Hapus seluruh kelompok belanja" aria-label="Hapus seluruh kelompok belanja"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg></button></form><div class="purchase-items-divider"></div><div id="purchaseLineRows"></div><div class="purchase-total"><span>Total Belanja</span><strong id="purchaseTotal">Rp0</strong></div></div><div class="panel"><h3>Status Pembayaran</h3><div class="form-grid payment-grid"><label>Nominal Dibayar<input id="purchasePaid" type="text" inputmode="numeric" data-rupiah-input placeholder="Nominal Dibayar" value=""></label><label>Metode Pembayaran<select id="purchaseMethod"><option>TUNAI</option><option>TRANSFER</option><option>QRIS</option><option>DEBIT</option></select></label><label>Catatan Pembayaran<input id="purchasePaymentNote" placeholder="Opsional"></label></div><div class="muted" id="purchaseStatusHint">Belum lunas — belum ada uang keluar.</div><div class="form-actions"><button class="btn primary" id="savePurchase" type="button">Simpan Belanja</button></div></div>`;
 $('clearPurchaseGroup').onclick=()=>{if(!confirm('Hapus seluruh kelompok belanja ini, termasuk tanggal, cabang, semua nota, dan semua barang?'))return;purchaseItems=[];$('purchaseHead').reset();$('purchaseHead').elements.tanggal.value=todayISO();$('purchaseLineRows').innerHTML='';$('purchasePaid').value='';$('purchasePaymentNote').value='';$('purchaseMethod').value='TUNAI';updatePurchaseTotal();};
 $('addPurchaseItem').onclick=()=>addPurchaseLine(ingredients);
 bindRupiahInput($('purchasePaid'));$('purchasePaid').oninput=updatePurchaseTotal;
 addPurchaseLine(ingredients);
 $('savePurchase').onclick=async()=>{const btn=$('savePurchase');if(btn.disabled)return;btn.disabled=true;const oldText=btn.textContent;btn.textContent='Menyimpan...';try{const head=Object.fromEntries(new FormData($('purchaseHead')));const payload={tanggal:head.tanggal,branch_id:head.branch_id||'',items:purchaseItems.map(x=>({bahan_id:x.bahan_id,qty:x.qty,satuan:x.satuan,harga_satuan:x.harga_satuan,nota_url:x.nota_url||''})),dibayar:parseRupiahInput($('purchasePaid').value),metode_bayar:$('purchaseMethod').value,catatan_pembayaran:$('purchasePaymentNote').value};const r=await api('purchases.save',payload);toast(`Belanja tersimpan. ${r.status}`);navigate('purchaseList');if(r.whatsapp_pending)api('whatsapp.sendPurchaseNotification',{purchase_id:r.purchase_id}).catch(err=>console.warn('WhatsApp purchase notification:',err.message));}catch(e){toast(e.message);btn.disabled=false;btn.textContent=oldText}};
}
function addPurchaseLine(ingredients){
 const id='pl_'+Math.random().toString(36).slice(2,9);purchaseItems.push({id,bahan_id:ingredients[0].bahan_id,qty:1,satuan:ingredients[0].satuan_dasar,harga_satuan:0,nota_url:'',nota_name:''});
 const wrap=$('purchaseLineRows');const row=document.createElement('div');row.className='purchase-line';row.id=id;
 row.innerHTML=`<label>Barang<select class="line-material">${ingredients.map(x=>`<option value="${x.bahan_id}" data-unit="${escapeHtml(x.satuan_dasar)}">${escapeHtml(x.nama_bahan)}</option>`).join('')}</select></label><label>Jumlah<input class="line-qty" type="number" min="0.001" step="0.001" value="1"></label><label>Satuan<input class="line-unit" value="${escapeHtml(ingredients[0].satuan_dasar)}" readonly></label><label>Harga<input class="line-price" type="text" inputmode="numeric" data-rupiah-input placeholder="Harga Satuan" value=""></label><div class="line-subtotal"><small>Subtotal</small><b>Rp0</b></div><label class="line-note-label">Nota (Ops)<input class="line-note-file" type="file" accept="image/*,application/pdf" hidden><button type="button" class="btn-light line-note-btn" title="Upload nota untuk barang ini"><span aria-hidden="true">⇧</span><span class="line-note-name">Upload Nota</span></button></label>`;
 wrap.appendChild(row);
 const item=()=>purchaseItems.find(x=>x.id===id);
 const sync=()=>{const x=item();if(!x)return;x.bahan_id=row.querySelector('.line-material').value;x.qty=Number(row.querySelector('.line-qty').value||0);x.satuan=row.querySelector('.line-unit').value;x.harga_satuan=parseRupiahInput(row.querySelector('.line-price').value);row.querySelector('.line-subtotal b').textContent=money(x.qty*x.harga_satuan);updatePurchaseTotal()};
 row.querySelector('.line-material').onchange=e=>{const opt=e.target.selectedOptions[0];row.querySelector('.line-unit').value=opt.dataset.unit;sync()};
 row.querySelectorAll('input:not([type=file])').forEach(el=>el.oninput=sync);bindRupiahInput(row.querySelector('.line-price'));
 const noteBtn=row.querySelector('.line-note-btn'), noteFile=row.querySelector('.line-note-file');
 noteBtn.onclick=()=>noteFile.click();
 noteFile.onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>1800000){toast('Ukuran nota maksimal sekitar 1,3 MB');e.target.value='';return;}if(!(/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)||file.type==='application/pdf')){toast('Nota harus berupa gambar PNG/JPG/WEBP atau PDF');e.target.value='';return;}try{noteBtn.disabled=true;const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});const result=await api('purchase.receipt.upload',{data_url:data,file_name:file.name});const x=item();x.nota_url=result.nota_url;x.nota_name=file.name;const name=row.querySelector('.line-note-name');name.textContent=file.name;name.title=file.name;noteBtn.classList.add('uploaded');toast('Nota barang berhasil diunggah');}catch(err){toast(err.message);e.target.value='';}finally{noteBtn.disabled=false;}};
 sync();
}
function updatePurchaseTotal(){const total=purchaseItems.reduce((s,x)=>s+(Number(x.qty)||0)*(Number(x.harga_satuan)||0),0);$('purchaseTotal').textContent=money(total);const paid=parseRupiahInput($('purchasePaid')?.value||'');const status=paid<=0?'BELUM LUNAS':paid>=total?'LUNAS':'DIBAYAR SEBAGIAN';$('purchaseStatusHint').textContent=`Status: ${status} • Sisa: ${money(Math.max(0,total-paid))}`}
async function renderPurchaseList(){
 const branches=await api('branches.list');if(state.page!=='purchaseList')return;
 $('content').innerHTML=`<div class="panel"><div class="panel-head"><h3>Riwayat Belanja</h3><div class="header-actions"><button class="btn primary" id="newPurchase">+ Input Belanja</button><button class="btn primary" id="openIngredients">▣ Bahan Baku</button></div></div><div class="toolbar purchase-report-filters"><label>Dari tanggal<input type="date" id="purchaseFrom" value="${todayISO().slice(0,8)}01"></label><label>Sampai tanggal<input type="date" id="purchaseTo" value="${todayISO()}"></label>${state.user.role==='OWNER'?`<label>Cabang<select id="purchaseBranch"><option value="">Semua Cabang</option>${branches.map(b=>`<option value="${b.branch_id}">${escapeHtml(b.nama_cabang)}</option>`).join('')}</select></label>`:''}<div class="purchase-report-actions"><button class="btn-light" id="filterPurchases">Tampilkan</button><button class="btn-light" id="exportPurchaseXlsx">Export XLSX</button><button class="btn-light" id="exportPurchasePdf">Export PDF</button></div></div><div id="purchaseReportSummary"></div><div class="table-wrap" id="purchaseReportTable"></div></div>`;
 $('newPurchase').onclick=()=>navigate('purchases');$('openIngredients').onclick=()=>navigate('ingredients');$('filterPurchases').onclick=loadPurchaseRows;await loadPurchaseRows();
 $('exportPurchaseXlsx').onclick=()=>exportPurchases('xlsx');$('exportPurchasePdf').onclick=()=>exportPurchases('pdf');
}
let currentPurchaseRows=[];let currentPurchaseFlatRows=null;let purchaseLoadVersion=0;
async function loadPurchaseRows(){if(state.page!=='purchaseList'||!$('purchaseFrom')||!$('purchaseTo'))return;purchasePage=1;const requestVersion=++purchaseLoadVersion;const payload={from:$('purchaseFrom').value,to:$('purchaseTo').value,branch_id:$('purchaseBranch')?.value||''};const rows=await api('purchases.list',payload);if(requestVersion!==purchaseLoadVersion||state.page!=='purchaseList'||!$('purchaseReportSummary')||!$('purchaseReportTable'))return;currentPurchaseRows=rows;currentPurchaseFlatRows=null;const total=currentPurchaseRows.reduce((a,x)=>a+Number(x.total||0),0),paid=currentPurchaseRows.reduce((a,x)=>a+Number(x.dibayar||0),0);$('purchaseReportSummary').innerHTML=`<div class="stats purchase-kpi-grid"><div class="stat"><span class="label">Total Belanja</span><strong>${money(total)}</strong></div><div class="stat"><span class="label">Uang Dibayarkan</span><strong>${money(paid)}</strong></div><div class="stat"><span class="label">Sisa Utang</span><strong>${money(total-paid)}</strong></div></div>`;
 renderPurchasePage();
}

let purchasePage=1,purchasePageSize=10;
function purchaseDisplayRows(){
 if(!currentPurchaseFlatRows)currentPurchaseFlatRows=currentPurchaseRows.flatMap(h=>h.items.map(it=>({h,it})));
 return currentPurchaseFlatRows;
}
function renderPurchasePage(){
 if(!$('purchaseReportTable'))return;const all=purchaseDisplayRows();
 const rows=purchasePageSize==='all'?all:all.slice((purchasePage-1)*purchasePageSize,purchasePage*purchasePageSize);
 $('purchaseReportTable').innerHTML=`${paginationControls('purchase',all.length,purchasePage,purchasePageSize)}<table><thead><tr><th>No</th><th>Nama Barang</th><th>Banyak</th><th>Tanggal</th><th>Hari</th><th>Nominal</th><th>Status</th><th>Cabang</th></tr></thead><tbody>${rows.map(({h,it},i)=>`<tr><td>${(purchasePageSize==='all'?0:(purchasePage-1)*purchasePageSize)+i+1}</td><td>${escapeHtml(it.nama_snapshot)}</td><td>${Number(it.qty)} ${escapeHtml(it.satuan)}</td><td>${escapeHtml(h.tanggal)}</td><td>${dayName(h.tanggal)}</td><td>${money(it.subtotal)}</td><td><span class="badge">${escapeHtml(h.status)}</span></td><td>${escapeHtml(h.nama_cabang)}</td></tr>`).join('')}</tbody></table>${all.length?'':'<div class="empty">Belum ada transaksi belanja pada periode ini.</div>'}`;
 bindPagination('purchase',all.length,()=>purchasePage,p=>purchasePage=p,()=>purchasePageSize,s=>purchasePageSize=s,renderPurchasePage);
}
function dayName(date){const s=String(date||'').slice(0,10);const m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return '-';const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12,0,0);return ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][d.getDay()]}
function purchaseExportRows(){return currentPurchaseRows.flatMap(h=>h.items.map((it,i)=>({'No':i+1,'Nama Barang':it.nama_snapshot,'Banyak':it.qty,'Satuan':it.satuan,'Tanggal':h.tanggal,'Hari':dayName(h.tanggal),'Harga Satuan':it.harga_satuan,'Nominal':it.subtotal,'Status Pembayaran':h.status,'Cabang':h.nama_cabang,'ID Belanja':h.purchase_id}))) }
function exportPurchases(kind){const rows=purchaseExportRows();if(kind==='xlsx'){if(!window.XLSX){toast('Library XLSX belum termuat. Periksa koneksi internet.');return}const ws=XLSX.utils.json_to_sheet(rows);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Daftar Belanja');XLSX.writeFile(wb,`SudiMampir_Belanja_${$('purchaseFrom').value}_${$('purchaseTo').value}.xlsx`)}else{const w=window.open('','_blank');const all=purchaseDisplayRows();const html=`<table><thead><tr><th>No</th><th>Nama Barang</th><th>Banyak</th><th>Tanggal</th><th>Hari</th><th>Nominal</th><th>Status</th><th>Cabang</th></tr></thead><tbody>${all.map(({h,it},i)=>`<tr><td>${i+1}</td><td>${escapeHtml(it.nama_snapshot)}</td><td>${Number(it.qty)} ${escapeHtml(it.satuan)}</td><td>${escapeHtml(h.tanggal)}</td><td>${dayName(h.tanggal)}</td><td>${money(it.subtotal)}</td><td>${escapeHtml(h.status)}</td><td>${escapeHtml(h.nama_cabang)}</td></tr>`).join('')}</tbody></table>`;w.document.write(`<html><head><title>Laporan Belanja Sudi Mampir</title><style>body{font:12px Arial;padding:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:7px;text-align:left}h2{margin-bottom:4px}</style></head><body><h2>Laporan Belanja Sudi Mampir</h2><p>Periode ${$('purchaseFrom').value} s.d. ${$('purchaseTo').value}</p>${html}</body></html>`);w.document.close();w.focus();w.print()}}


// Pulihkan sesi saat halaman di-refresh. Token diverifikasi ke backend; tidak menyimpan password.
async function restoreSession(){
  if(!state.token){showLogin();return;}
  try{
    const me=await api('me');
    state.user=me;
    showApp();
    installBackGuard();
  }catch(err){
    localStorage.removeItem('sm_token');state.token='';state.user=null;showLogin();
  }
}
const originalShowApp=showApp;
showApp=function(){originalShowApp();installBackGuard()};
let backGuardInstalled=false,allowAppExit=false;
function installBackGuard(){
  if(backGuardInstalled)return;backGuardInstalled=true;
  history.pushState({smAppGuard:true},'',location.href);
  window.addEventListener('popstate',()=>{
    if(allowAppExit)return;
    const leave=window.confirm('Apakah Anda yakin ingin keluar dari aplikasi Sudi Mampir?');
    if(leave){allowAppExit=true;}
    else history.pushState({smAppGuard:true},'',location.href);
  });
}
// Dukungan instalasi PWA (Chrome/Android dan browser yang mendukung beforeinstallprompt).
let deferredInstallPrompt=null;
function showInstallBanner(){
  if(document.getElementById('smInstallBanner')||window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone)return;
  const box=document.createElement('aside');box.id='smInstallBanner';box.className='pwa-install-banner';
  box.innerHTML='<div><b>Pasang Sudi Mampir</b><small>Akses lebih cepat seperti aplikasi di smartphone.</small></div><button type="button" id="smInstallBtn">Install</button><button type="button" class="pwa-dismiss" id="smInstallClose" aria-label="Tutup">×</button>';
  document.body.appendChild(box);
  document.getElementById('smInstallBtn').onclick=async()=>{
    if(deferredInstallPrompt){deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;box.remove();}
    else alert('Untuk memasang: buka menu browser (⋮), lalu pilih “Tambahkan ke layar utama” atau “Install aplikasi”.');
  };
  document.getElementById('smInstallClose').onclick=()=>box.remove();
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;showInstallBanner()});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;document.getElementById('smInstallBanner')?.remove();toast('Sudi Mampir berhasil dipasang.')});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(err=>console.warn('PWA service worker:',err)))}
window.addEventListener('load',()=>{if(!window.matchMedia('(display-mode: standalone)').matches&&!window.navigator.standalone)setTimeout(showInstallBanner,1400);restoreSession()});
