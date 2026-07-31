const form = document.querySelector('#lead-form');
const status = document.querySelector('#form-status');
const configured = window.SUPABASE_URL && !window.SUPABASE_URL.includes('请填写');
const client = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
const params = new URLSearchParams(window.location.search);
const referrerHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : 'direct';
const attribution = { source: (params.get('utm_source') || referrerHost).slice(0, 80), medium: (params.get('utm_medium') || 'organic').slice(0, 80), campaign: (params.get('utm_campaign') || 'website').slice(0, 100), content: (params.get('utm_content') || '').slice(0, 100), landing_page: window.location.pathname };

if (window.location.pathname === '/r') {
  window.addEventListener('load', () => document.querySelector('#register').scrollIntoView());
}

document.querySelectorAll('[data-topic]').forEach(button => button.addEventListener('click', () => { form.topic.value = button.dataset.topic; document.querySelector('#register').scrollIntoView(); form.name.focus(); }));

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!client) { status.textContent = '服务正在配置中，请稍后再试。'; return; }
  const values = Object.fromEntries(new FormData(form));
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; status.textContent = '正在提交预约…';
  const lead = { name: values.name.trim(), contact: values.contact.trim(), channel: values.channel, topic: values.topic, note: values.note.trim(), consent: true, ...attribution };
  let { error } = await client.from('leads').insert(lead);
  if (error) ({ error } = await client.from('leads').insert({ name: lead.name, contact: lead.contact, channel: lead.channel, topic: lead.topic, note: lead.note, consent: true }));
  submit.disabled = false;
  if (error) { status.textContent = '提交未完成，请稍后重试或通过官方服务通道联系我们。'; return; }
  form.reset(); status.textContent = '已收到您的预约。工作人员将按您同意的方式提供预约指引与相关资料。';
});
