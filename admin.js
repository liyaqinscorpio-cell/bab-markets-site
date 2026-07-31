const configured = window.SUPABASE_URL && !window.SUPABASE_URL.includes('请填写');
const client = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
const loginView = document.querySelector('#login-view');
const boardView = document.querySelector('#board-view');
let leads = [];
const states = ['待添加','已添加','已发送资料','已预约','已完成'];
function html(value) { return String(value || '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c])); }
function sourceOf(item) { return item.source || 'direct'; }
function render() {
  const chosen = document.querySelector('#status-filter').value;
  const chosenSource = document.querySelector('#source-filter').value;
  const shown = leads.filter(item => (chosen === '全部' || item.status === chosen) && (chosenSource === '全部' || sourceOf(item) === chosenSource));
  document.querySelector('#metrics').innerHTML = [['全部登记', leads.length],['待添加', leads.filter(x=>x.status==='待添加').length],['已发送资料', leads.filter(x=>x.status==='已发送资料').length],['已预约', leads.filter(x=>x.status==='已预约').length]].map(([label,count]) => `<div class="metric"><small>${label}</small><strong>${count}</strong></div>`).join('');
  const counts = leads.reduce((all, item) => { const source=sourceOf(item); all[source]=(all[source]||0)+1; return all; }, {});
  document.querySelector('#source-summary').innerHTML = Object.entries(counts).map(([source,count]) => `<span class="source-pill">${html(source)} · ${count}</span>`).join('') || '<span class="source-pill">尚无来源数据</span>';
  document.querySelector('#lead-list').innerHTML = shown.length ? shown.map(item => `<tr><td>${html(new Date(item.created_at).toLocaleString('zh-CN'))}</td><td><b>${html(item.name)}</b><br>${html(item.contact)}</td><td>${html(sourceOf(item))}<br><small>${html(item.campaign || '')}</small></td><td>${html(item.channel)}</td><td>${html(item.topic)}</td><td>${html(item.note)}</td><td><select data-id="${item.id}">${states.map(state => `<option ${state === item.status ? 'selected' : ''}>${state}</option>`).join('')}</select></td></tr>`).join('') : '<tr><td colspan="7">暂无客户登记。</td></tr>';
  document.querySelectorAll('[data-id]').forEach(select => select.addEventListener('change', async () => { await client.from('leads').update({status: select.value}).eq('id', select.dataset.id); await loadLeads(); }));
}
async function loadLeads() {
  const { data } = await client.from('leads').select('*').order('created_at',{ascending:false});
  leads = data || [];
  const sourceSelect = document.querySelector('#source-filter');
  const current = sourceSelect.value;
  sourceSelect.innerHTML = '<option value="全部">全部来源</option>' + [...new Set(leads.map(sourceOf))].map(source => `<option>${html(source)}</option>`).join('');
  sourceSelect.value = [...sourceSelect.options].some(option => option.value === current) ? current : '全部';
  render();
}
async function showBoard() { loginView.hidden = true; boardView.hidden = false; await loadLeads(); }
document.querySelector('#login-form').addEventListener('submit', async event => { event.preventDefault(); const values=Object.fromEntries(new FormData(event.target)); const status=document.querySelector('#login-status'); const {error}=await client.auth.signInWithPassword({email:values.email,password:values.password}); if(error){status.textContent='登录未完成，请检查邮箱和密码。';return;} showBoard(); });
document.querySelector('#sign-out').addEventListener('click', async () => { await client.auth.signOut(); boardView.hidden=true; loginView.hidden=false; });
document.querySelector('#status-filter').addEventListener('change', render);
document.querySelector('#source-filter').addEventListener('change', render);
document.querySelector('#link-form').addEventListener('submit', event => { event.preventDefault(); const values=Object.fromEntries(new FormData(event.target)); const url=new URL('https://babm-612.netlify.app/r'); url.searchParams.set('utm_source',values.source.trim()); url.searchParams.set('utm_medium','content'); url.searchParams.set('utm_campaign',values.campaign.trim()); if(values.content.trim()) url.searchParams.set('utm_content',values.content.trim()); document.querySelector('#tracking-link').textContent=url.toString(); });
document.querySelector('#export-data').addEventListener('click', () => { const csv=['登记时间,称呼,联系方式,来源,活动,服务通道,关注主题,备注,服务进度',...leads.map(x=>[x.created_at,x.name,x.contact,sourceOf(x),x.campaign||'',x.channel,x.topic,x.note,x.status].map(v=>'"'+String(v||'').replaceAll('"','""')+'"').join(','))].join('\n'); const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='客户来源报告.csv';a.click();URL.revokeObjectURL(a.href); });
if (!client) document.querySelector('#login-status').textContent='管理员服务正在配置中。'; else client.auth.getSession().then(({data})=>{if(data.session)showBoard();});
