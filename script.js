// O site inicia mesmo se a biblioteca do Supabase estiver indisponível.
const SUPABASE_URL = "https://zpxbsebstqlvryilmuab.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2oNHWquNqa5Fe_7FIP74pA_7Sn4ttVw";
let supabase = null;
const supabaseReady = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
  .then(({ createClient }) => {
    supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return supabase;
  })
  .catch((error) => {
    console.error("Supabase não carregou; funções locais continuam disponíveis.", error);
    return null;
  });

async function requireSupabase() {
  const client = await supabaseReady;
  if (!client) {
    throw new Error("Não foi possível carregar o serviço de contas. Verifique sua conexão e tente novamente.");
  }
  return client;
}

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const seedPosts = [
  {id:1,name:"Luna Vesper",handle:"@lunavesper",initial:"L",time:"há 12 min",text:"Às vezes, os lugares mais bonitos são aqueles que parecem existir fora do tempo. Encontrei uma fotografia de um corredor vazio e fiquei imaginando quantas histórias passaram por ali. ✧",tags:["dreamcore","liminal"],likes:18,liked:false,saved:false},
  {id:2,name:"Noah",handle:"@noah.afterlight",initial:"N",time:"há 38 min",text:"Se você pudesse visitar qualquer planeta, real ou inventado, qual seria? Eu escolheria um mundo com oceanos violetas e duas luas.",tags:["cosmos","imaginação"],likes:12,liked:false,saved:false},
  {id:3,name:"Mira Sol",handle:"@mirasol",initial:"M",time:"há 1 h",text:"Pequeno lembrete: você não precisa ter todas as respostas hoje. Às vezes, só continuar explorando já é bastante. 🌙",tags:["pensamentos","comunidade"],likes:9,liked:false,saved:false}
];
let posts = JSON.parse(localStorage.getItem("bw_posts") || "null") || seedPosts;
let currentView = "inicio";
let currentTag = null;
let toastTimer;

function savePosts(){ localStorage.setItem("bw_posts", JSON.stringify(posts)); }
function notify(message){
  const toast=$("#toast"); toast.textContent=message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove("show"),2600);
}
function renderPosts(){
  const feed=$("#feed");
  let list=[...posts];
  if(currentView==="salvos") list=list.filter(p=>p.saved);
  if(currentTag) list=list.filter(p=>p.tags.some(t=>t.toLowerCase().includes(currentTag)));
  if($("#feedFilter").value==="populares") list.sort((a,b)=>b.likes-a.likes);
  if(!list.length){
    feed.innerHTML=`<div class="empty-state"><div style="font-size:25px">✧</div><b>Nenhuma transmissão por aqui</b><span>Quando houver algo novo, você encontrará neste espaço.</span></div>`;
    return;
  }
  feed.innerHTML=list.map(p=>`
    <article class="post-card" data-id="${p.id}">
      <div class="post-head"><div class="avatar">${escapeHTML(p.initial)}</div><div class="post-author"><b>${escapeHTML(p.name)}</b><small>${escapeHTML(p.handle)} · ${escapeHTML(p.time)}</small></div><span class="post-menu">•••</span></div>
      <p class="post-content">${escapeHTML(p.text)}</p>
      <div class="post-tags">${p.tags.map(t=>`<span class="post-tag">#${escapeHTML(t)}</span>`).join("")}</div>
      <div class="post-actions">
        <button class="post-action like-btn ${p.liked?"liked":""}" data-action="like">${p.liked?"♥":"♡"} ${p.likes}</button>
        <button class="post-action" data-action="comment">◯ Comentar</button>
        <button class="post-action save-btn ${p.saved?"liked":""}" data-action="save">${p.saved?"◆":"◇"} Salvar</button>
        <span class="post-time">TRANSMISSÃO PÚBLICA</span>
      </div>
    </article>`).join("");
  $("#postCount").textContent=posts.filter(p=>p.handle==="@viajante").length;
}
function escapeHTML(value){
  return String(value).replace(/[&<>"']/g, char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function openComposer(){
  $("#composerModal").classList.add("open"); $("#composerModal").setAttribute("aria-hidden","false");
  setTimeout(()=>$("#postText").focus(),80);
}
function closeComposer(){
  $("#composerModal").classList.remove("open"); $("#composerModal").setAttribute("aria-hidden","true");
}
function publish(){
  const text=$("#postText").value.trim();
  if(!text){notify("Escreva alguma coisa antes de publicar.");return;}
  const tags=[...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(m=>m[1].toLowerCase()).slice(0,4);
  posts.unshift({id:Date.now(),name:localStorage.getItem("bw_name")||"Visitante",handle:"@viajante",initial:(localStorage.getItem("bw_name")||"V").charAt(0).toUpperCase(),time:"agora",text,tags:tags.length?tags:["pensamentos"],likes:0,liked:false,saved:false});
  savePosts(); $("#postText").value=""; updateCounter(); closeComposer(); currentView="inicio";currentTag=null;setActive("inicio");renderPosts();notify("Sua publicação foi transmitida.");
}
function updateCounter(){ $("#charCount").textContent=`${$("#postText").value.length} / 500`; }
function setActive(view){
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  const names={inicio:"INÍCIO",explorar:"EXPLORAR",mensagens:"MENSAGENS",notificacoes:"NOTIFICAÇÕES",musica:"MÚSICA",criadores:"CRIADORES",estatisticas:"ESTATÍSTICAS",salvos:"SALVOS",diario:"DIÁRIO",comunidades:"COMUNIDADES",perfil:"PERFIL",conta:"MINHA CONTA",ganhos:"GANHAR DINHEIRO",configuracoes:"CONFIGURAÇÕES"};
  $("#pageCrumb").textContent=names[view]||"INÍCIO";
  const titles={inicio:"Feed da comunidade",explorar:"Descubra novas ideias",mensagens:"Suas mensagens",notificacoes:"Notificações",musica:"Música e playlists",criadores:"Painel de criadores",estatisticas:"Estatísticas",salvos:"Publicações salvas",diario:"Diário dos sonhos",comunidades:"Comunidades",perfil:"Seu perfil",conta:"Minha conta",ganhos:"Ganhar dinheiro",configuracoes:"Configurações"};
  $("#sectionTitle").textContent=titles[view]||"Feed da comunidade";
}
const socialPeople = [
  {id:"luna",name:"Luna Vesper",handle:"@lunavesper",initial:"L",bio:"Fotografia, sonhos e lugares liminares.",status:"Online"},
  {id:"noah",name:"Noah",handle:"@noah.afterlight",initial:"N",bio:"Explorando o cosmos, uma ideia por vez.",status:"Visto recentemente"},
  {id:"mira",name:"Mira Sol",handle:"@mirasol",initial:"M",bio:"Arte, natureza e pequenos universos.",status:"Offline"}
];
const botProfiles = [
  {id:"aura",name:"AURA",type:"ASSISTENTE",initial:"✧",bio:"Ajuda com ideias, organização e perguntas do dia a dia."},
  {id:"oneiro",name:"ONEIRO",type:"PERSONAGEM",initial:"☾",bio:"Um guia fictício de uma biblioteca que aparece nos sonhos."},
  {id:"atlas",name:"ATLAS-7",type:"ASSISTENTE",initial:"⌘",bio:"Companheiro virtual para explorar ciência e espaço."},
  {id:"moth",name:"MOTH",type:"PERSONAGEM",initial:"✦",bio:"Uma criatura imaginária que coleciona histórias de lugares esquecidos."}
];
let activeSocialTab="chats";
let activeChat=null;
let activeRealChat=null;
let messageRefreshTimer=null;
const demoChats = {
  luna:[{text:"Oi! Que bom encontrar você por aqui.",mine:false},{text:"Você viu aquele lugar que postei?",mine:false}],
  noah:[{text:"Vamos explorar o cosmos?",mine:false}],
  aura:[{text:"Olá! Sou AURA, uma assistente virtual demonstrativa. Como posso ajudar?",mine:false}],
  oneiro:[{text:"A biblioteca está aberta. Qual história vamos imaginar hoje?",mine:false}]
};
function socialAvatar(initial){return `<div class="avatar">${escapeHTML(initial)}</div>`;}
function renderSocial(tab=activeSocialTab){
  if(tab!=="chats"&&messageRefreshTimer){clearInterval(messageRefreshTimer);messageRefreshTimer=null;activeRealChat=null;}
  activeSocialTab=tab;
  $$(".social-tab").forEach(b=>b.classList.toggle("active",b.dataset.socialTab===tab));
  const panel=$("#socialPanel");
  if(!panel)return;
  if(tab==="chats"){
    if(messageRefreshTimer){clearInterval(messageRefreshTimer);messageRefreshTimer=null;}
    if(activeRealChat){renderRealChat(activeRealChat);return;}
    if(activeChat){
      const person=[...socialPeople,...botProfiles].find(p=>p.id===activeChat);
      const messages=demoChats[activeChat]||[];
      panel.innerHTML=`<div class="chat-window">
        <div class="chat-top"><button class="social-btn muted" id="backChats">←</button>${socialAvatar(person.initial)}<div><b>${escapeHTML(person.name)}</b><small>${person.type?"Personagem/assistente virtual":"Perfil demonstrativo"}</small></div></div>
        <div class="chat-messages" id="chatMessages">${messages.map(m=>`<div class="chat-bubble ${m.mine?"mine":""}">${escapeHTML(m.text)}</div>`).join("")}</div>
        <form class="chat-compose" id="chatForm"><input id="chatInput" maxlength="300" placeholder="Escreva uma mensagem..." autocomplete="off"><button type="submit">Enviar</button></form>
      </div><p class="safety-note">Conversa demonstrativa com personagem/assistente virtual. Não é uma mensagem enviada a uma pessoa real.</p>`;
      $("#backChats").onclick=()=>{activeChat=null;renderSocial("chats");};
      $("#chatForm").onsubmit=e=>{e.preventDefault();const input=$("#chatInput");const value=input.value.trim();if(!value)return;demoChats[activeChat]=demoChats[activeChat]||[];demoChats[activeChat].push({text:value,mine:true});renderSocial("chats");const box=$("#chatMessages");box.scrollTop=box.scrollHeight;};
      return;
    }
    panel.innerHTML=`<p class="social-intro">Suas conversas privadas com amigos aparecem aqui. Personagens virtuais ficam separados.</p><div class="social-list" id="conversationList"><div class="empty-state">Carregando conversas...</div></div><div class="social-divider"></div><p class="social-intro">Personagens e assistentes virtuais</p><div class="social-list">${botProfiles.slice(0,2).map(p=>`<div class="social-person">${socialAvatar(p.initial)}<div class="social-person-info"><b>${escapeHTML(p.name)} <span class="bot-label">${p.type}</span></b><small>${escapeHTML(p.bio)}</small></div><button class="social-btn" data-chat="${p.id}">Abrir</button></div>`).join("")}</div>`;
    $$('[data-chat]').forEach(b=>b.onclick=()=>{activeChat=b.dataset.chat;renderSocial("chats");});
    loadConversations();
  }else if(tab==="requests"){
    panel.innerHTML=`<p class="social-intro">Solicitações recebidas na sua conta. Você escolhe quem pode entrar na sua lista.</p><div class="social-list" id="requestList"><div class="empty-state">Carregando solicitações...</div></div>`;
    loadFriendRequests();
  }else if(tab==="friends"){
    panel.innerHTML=`<p class="social-intro">Pessoas que aceitaram sua solicitação — e que você aceitou também.</p><div class="social-list" id="friendsList"><div class="empty-state">Carregando amizades...</div></div>`;
    loadFriends();
  }else if(tab==="discover"){
    panel.innerHTML=`<p class="social-intro">Encontre pessoas pelo nome de exibição. Nenhum e-mail ou localização é mostrado.</p><form id="peopleSearchForm" class="chat-compose"><input id="peopleSearch" maxlength="24" placeholder="Pesquisar pessoas..." autocomplete="off"><button type="submit">Buscar</button></form><div class="social-list" id="peopleResults"><div class="empty-state">Digite um nome para começar.</div></div>`;
    $("#peopleSearchForm").onsubmit=async e=>{e.preventDefault();await searchPeople();};
  }else if(tab==="bots"){
    panel.innerHTML=`<p class="social-intro">Conheça assistentes virtuais e personagens fictícios. Bots são identificados claramente como IA.</p><div class="social-list">${botProfiles.map(p=>`<div class="social-person">${socialAvatar(p.initial)}<div class="social-person-info"><b>${p.name} <span class="bot-label">${p.type}</span></b><small>${p.bio}</small></div><button class="social-btn" data-chat="${p.id}">Conversar</button></div>`).join("")}</div><p class="safety-note">Os diálogos atuais são exemplos pré-configurados. Para respostas reais de IA, será necessário integrar um serviço apropriado e aplicar limites de segurança.</p>`;
    $$("[data-chat]").forEach(b=>b.onclick=()=>{activeChat=b.dataset.chat;demoChats[activeChat]=demoChats[activeChat]||[];renderSocial("chats");});
  }else{
    panel.innerHTML=`<p class="social-intro">Descubra pessoas da comunidade globalmente. A localização exata não é exibida.</p><div class="social-list">${socialPeople.map(p=>`<div class="social-person">${socialAvatar(p.initial)}<div class="social-person-info"><b>${p.name}</b><small>${p.handle} · ${p.bio}</small><div class="status-line">● ${p.status}</div></div><button class="social-btn" data-add="${p.id}">Adicionar</button></div>`).join("")}</div><p class="safety-note">Perfis exibidos são fictícios. A busca global real será ativada com contas e banco de dados, sem expor localização precisa.</p>`;
    $$("[data-add]").forEach(b=>b.onclick=()=>{b.textContent="Solicitado";b.disabled=true;b.classList.add("muted");notify("Solicitação demonstrativa enviada.");});
  }
}
async function loadConversations(){
  const list=$("#conversationList");if(!list)return;
  try{
    const {client,user}=await signedInUser();
    const {data:friends,error}=await client.from("friend_requests").select("requester_id,addressee_id").eq("status","accepted").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    if(error)throw error;
    const ids=(friends||[]).map(r=>r.requester_id===user.id?r.addressee_id:r.requester_id);
    if(!ids.length){list.innerHTML='<div class="empty-state"><b>Você ainda não tem conversas</b><span>Adicione pessoas e espere a amizade ser aceita para conversar.</span></div>';return;}
    const [{data:profiles,error:profileError},{data:messages,error:messageError}]=await Promise.all([
      client.from("profiles").select("id,display_name").in("id",ids),
      client.from("messages").select("sender_id,receiver_id,body,created_at").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).order("created_at",{ascending:false}).limit(200)
    ]);
    if(profileError)throw profileError;if(messageError)throw messageError;
    const names=Object.fromEntries((profiles||[]).map(p=>[p.id,p.display_name||"Viajante"]));
    const latest={};for(const m of messages||[]){const other=m.sender_id===user.id?m.receiver_id:m.sender_id;if(ids.includes(other)&&!latest[other])latest[other]=m;}
    list.innerHTML=ids.map(id=>{const name=names[id]||"Viajante";const last=latest[id];const preview=last?`${last.sender_id===user.id?"Você: ":""}${last.body}`:"Amizade confirmada · comece uma conversa";return `<div class="social-person">${socialAvatar(name.slice(0,1))}<div class="social-person-info"><b>${escapeHTML(name)}</b><small>${escapeHTML(preview)}</small></div><button class="social-btn primary" data-open-real-chat="${id}">Conversar</button></div>`;}).join("");
    list.querySelectorAll("[data-open-real-chat]").forEach(btn=>btn.onclick=()=>{activeRealChat=btn.dataset.openRealChat;renderSocial("chats");});
  }catch(e){list.innerHTML=`<div class="empty-state"><b>Não foi possível carregar as conversas</b><span>${escapeHTML(e.message||"Verifique sua conexão e a configuração do Supabase.")}</span></div>`;}
}
async function renderRealChat(friendId){
  const panel=$("#socialPanel");if(!panel)return;
  try{
    const {client}=await signedInUser();
    const {data:profile,error:profileError}=await client.from("profiles").select("display_name").eq("id",friendId).single();
    if(profileError)throw profileError;
    const name=profile?.display_name||"Amigo";
    panel.innerHTML=`<div class="chat-window"><div class="chat-top"><button class="social-btn muted" id="backRealChats">←</button>${socialAvatar(name.slice(0,1))}<div><b>${escapeHTML(name)}</b><small>Conversa privada entre amigos</small></div><button class="social-btn muted" id="refreshRealChat">Atualizar</button></div><div class="chat-messages" id="realChatMessages"><div class="empty-state">Carregando mensagens...</div></div><form class="chat-compose" id="realChatForm"><input id="realChatInput" maxlength="1000" placeholder="Escreva uma mensagem..." autocomplete="off" required><button type="submit">Enviar</button></form></div><p class="safety-note">Somente você e este amigo podem consultar esta conversa. Não compartilhe senhas, endereço ou dados pessoais no chat.</p>`;
    $("#backRealChats").onclick=()=>{activeRealChat=null;renderSocial("chats");};
    $("#refreshRealChat").onclick=()=>loadRealMessages(friendId,false);
    $("#realChatForm").onsubmit=async e=>{e.preventDefault();const input=$("#realChatInput"),body=input.value.trim();if(!body)return;const send=e.submitter;send.disabled=true;try{const {client,user}=await signedInUser();const {error}=await client.from("messages").insert({sender_id:user.id,receiver_id:friendId,body});if(error)throw error;input.value="";await loadRealMessages(friendId,true);}catch(err){notify(err.message||"Não foi possível enviar a mensagem.");}finally{send.disabled=false;input.focus();}};
    await loadRealMessages(friendId,true);
    messageRefreshTimer=setInterval(()=>{if(activeRealChat===friendId)loadRealMessages(friendId,false);},5000);
  }catch(e){panel.innerHTML=`<div class="empty-state"><b>Não foi possível abrir a conversa</b><span>${escapeHTML(e.message||"Verifique se a amizade está aceita.")}</span><button class="social-btn" id="retryConversations">Voltar</button></div>`;$("#retryConversations").onclick=()=>{activeRealChat=null;renderSocial("chats");};}
}
async function loadRealMessages(friendId,scrollToEnd=false){
  const box=$("#realChatMessages");if(!box)return;
  try{
    const {client,user}=await signedInUser();
    const query=`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`;
    const {data:rows,error}=await client.from("messages").select("id,sender_id,body,created_at").or(query).order("created_at",{ascending:true}).limit(200);
    if(error)throw error;
    const wasNearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<60;
    box.innerHTML=rows?.length?rows.map(m=>`<div class="chat-bubble ${m.sender_id===user.id?"mine":""}">${escapeHTML(m.body)}</div>`).join(""):'<div class="empty-state"><b>Esta conversa começa agora</b><span>Envie uma mensagem para iniciar.</span></div>';
    if(scrollToEnd||wasNearBottom)box.scrollTop=box.scrollHeight;
  }catch(e){box.innerHTML=`<div class="empty-state">${escapeHTML(e.message||"Não foi possível atualizar as mensagens.")}</div>`;}
}

async function signedInUser(){
  const client=await requireSupabase();
  const {data:{user},error}=await client.auth.getUser();
  if(error) throw error;
  if(!user) throw new Error("Entre na sua conta para usar amizades reais.");
  return {client,user};
}
async function loadFriendRequests(){
  const list=$("#requestList"); if(!list)return;
  try{
    const {client,user}=await signedInUser();
    const {data:rows,error}=await client.from("friend_requests").select("id,requester_id,created_at").eq("addressee_id",user.id).eq("status","pending").order("created_at",{ascending:false});
    if(error)throw error;
    const ids=(rows||[]).map(r=>r.requester_id);
    const profiles=ids.length?(await client.from("profiles").select("id,display_name").in("id",ids)).data||[]:[];
    const byId=Object.fromEntries(profiles.map(p=>[p.id,p]));
    const count=$("#requestCount");if(count){count.textContent=String(rows.length);count.hidden=!rows.length;}
    list.innerHTML=rows.length?rows.map(r=>{const name=byId[r.requester_id]?.display_name||"Viajante";return `<div class="social-person">${socialAvatar(name.slice(0,1))}<div class="social-person-info"><b>${escapeHTML(name)}</b><small>Quer fazer amizade com você</small></div><button class="social-btn primary" data-respond="${r.id}" data-accept="true">Aceitar</button><button class="social-btn muted" data-respond="${r.id}" data-accept="false">Recusar</button></div>`;}).join(""):`<div class="empty-state"><b>Nenhuma solicitação nova</b><span>Quando alguém quiser fazer amizade, aparecerá aqui.</span></div>`;
    list.querySelectorAll("[data-respond]").forEach(btn=>btn.onclick=async()=>{try{const {client}=await signedInUser();const {error}=await client.rpc("respond_friend_request",{request_id:btn.dataset.respond,accept_request:btn.dataset.accept==="true"});if(error)throw error;notify(btn.dataset.accept==="true"?"Amizade aceita!":"Solicitação recusada.");loadFriendRequests();}catch(e){notify(e.message||"Não foi possível responder.");}});
  }catch(e){list.innerHTML=`<div class="empty-state"><b>Não foi possível carregar</b><span>${escapeHTML(e.message||"Verifique sua conexão.")}</span></div>`;}
}
async function loadFriends(){
  const list=$("#friendsList");if(!list)return;
  try{
    const {client,user}=await signedInUser();
    const {data:rows,error}=await client.from("friend_requests").select("id,requester_id,addressee_id").eq("status","accepted").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    if(error)throw error;
    const ids=(rows||[]).map(r=>r.requester_id===user.id?r.addressee_id:r.requester_id);
    const profiles=ids.length?(await client.from("profiles").select("id,display_name").in("id",ids)).data||[]:[];
    const byId=Object.fromEntries(profiles.map(p=>[p.id,p]));
    list.innerHTML=rows.length?rows.map(r=>{const id=r.requester_id===user.id?r.addressee_id:r.requester_id;const name=byId[id]?.display_name||"Viajante";return `<div class="social-person">${socialAvatar(name.slice(0,1))}<div class="social-person-info"><b>${escapeHTML(name)}</b><small>Amizade confirmada</small></div><button class="social-btn muted" data-remove-friend="${id}">Remover</button></div>`;}).join(""):`<div class="empty-state"><b>Seu universo ainda está vazio</b><span>Use “Descobrir pessoas” para encontrar amizades.</span></div>`;
    list.querySelectorAll("[data-remove-friend]").forEach(btn=>btn.onclick=async()=>{if(!confirm("Remover esta amizade?"))return;try{const {client}=await signedInUser();const {error}=await client.rpc("remove_friend",{friend_user:btn.dataset.removeFriend});if(error)throw error;notify("Amizade removida.");loadFriends();}catch(e){notify(e.message||"Não foi possível remover.");}});
  }catch(e){list.innerHTML=`<div class="empty-state"><b>Não foi possível carregar</b><span>${escapeHTML(e.message||"Verifique sua conexão.")}</span></div>`;}
}
async function searchPeople(){
  const results=$("#peopleResults"), term=$("#peopleSearch").value.trim();if(!term){results.innerHTML='<div class="empty-state">Digite um nome para pesquisar.</div>';return;}
  results.innerHTML='<div class="empty-state">Procurando no universo...</div>';
  try{
    const {client,user}=await signedInUser();
    const {data:people,error}=await client.from("profiles").select("id,display_name").ilike("display_name",`%${term}%`).neq("id",user.id).limit(20);
    if(error)throw error;
    if(!people.length){results.innerHTML='<div class="empty-state">Nenhum perfil encontrado com esse nome.</div>';return;}
    const {data:relations,error:relError}=await client.from("friend_requests").select("requester_id,addressee_id,status").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    if(relError)throw relError;
    results.innerHTML=people.map(p=>{const rel=(relations||[]).find(r=>(r.requester_id===user.id&&r.addressee_id===p.id)||(r.requester_id===p.id&&r.addressee_id===user.id));let label="Adicionar",disabled="";if(rel?.status==="accepted"){label="Amigos";disabled="disabled";}else if(rel?.status==="pending"){label=rel.requester_id===user.id?"Solicitado":"Responda às solicitações";disabled="disabled";}return `<div class="social-person">${socialAvatar((p.display_name||"V").slice(0,1))}<div class="social-person-info"><b>${escapeHTML(p.display_name)}</b><small>Perfil da comunidade</small></div><button class="social-btn ${disabled?"muted":"primary"}" data-add-real="${p.id}" ${disabled}>${label}</button></div>`;}).join("");
    results.querySelectorAll("[data-add-real]").forEach(btn=>btn.onclick=async()=>{btn.disabled=true;try{const {client}=await signedInUser();const {data,error}=await client.rpc("send_friend_request",{target_user:btn.dataset.addReal});if(error)throw error;btn.textContent=data==="already_friends"?"Amigos":data==="already_pending"?"Solicitado":"Solicitação enviada";btn.classList.add("muted");notify(data==="accepted_reverse_request"?"Vocês aceitaram a solicitação um do outro. Agora são amigos!":"Solicitação enviada.");}catch(e){btn.disabled=false;notify(e.message||"Não foi possível enviar.");}});
  }catch(e){results.innerHTML=`<div class="empty-state"><b>Não foi possível pesquisar</b><span>${escapeHTML(e.message||"Verifique sua conexão.")}</span></div>`;}
}

async function navigate(view){
  if(view!=="mensagens"&&messageRefreshTimer){clearInterval(messageRefreshTimer);messageRefreshTimer=null;activeRealChat=null;}
  currentView=view;currentTag=null;setActive(view);
  const social=view==="mensagens";
  $("#socialHub").hidden=!social;
  $("#feed").hidden=social;
  if(social){activeChat=null;activeRealChat=null;renderSocial("chats");return;}
  const simpleViews={
    explorar:["✧","Explore novas perspectivas","Em breve, este espaço reunirá publicações e pessoas para você descobrir."],
    notificacoes:["♧","Tudo tranquilo por enquanto","Quando houver novidades na comunidade, elas aparecerão aqui."],
    diario:["▤","Um espaço só seu","Guarde ideias, lembranças e fragmentos dos seus sonhos. O diário será privado neste navegador."],
    comunidades:["◎","Encontre seu grupo","Comunidades sobre dreamcore, espaço, arte, fotografia e muito mais chegarão nesta área."],
    perfil:["◉","Seu perfil","Este é seu espaço. Suas publicações aparecem no feed."],
    configuracoes:["⚙","Configurações","As opções de conta, privacidade e acessibilidade serão adicionadas nesta seção."]
  };
  if(view==="inicio"||view==="salvos"){renderPosts();return;}
  if(view==="conta"){
    const client = await requireSupabase();
    const { data: { user } } = await client.auth.getUser();
    const account = user ? {
      name: user.user_metadata?.display_name || user.email?.split("@")[0] || "Membro",
      email: user.email || ""
    } : null;
    $("#feed").innerHTML=`<section class="account-panel">
      <span class="eyebrow muted">IDENTIDADE ENTRE MUNDOS</span>
      <h3>${account?`Olá, ${escapeHTML(account.name)}.`:"Sua identidade começa aqui."}</h3>
      <p>${account?`Conta autenticada: ${escapeHTML(account.email)}.`:"Crie sua conta ou entre para acessar seu perfil em diferentes dispositivos."}</p>
      <div class="account-stat-grid"><div class="account-stat"><b>${account?"Conectada":"Desconectado"}</b><small>ESTADO DA CONTA</small></div><div class="account-stat"><b>Privacidade</b><small>PERFIL RESTRITO POR PADRÃO</small></div></div>
      <div class="account-actions"><button class="primary-btn" id="accountManage">${account?"Atualizar senha":"Entrar / Criar conta"} <span>↗</span></button>${account?'<button class="social-btn muted" id="accountLogout">Sair da conta</button>':""}</div>
      <p class="safety-note">Use um e-mail ao qual você tenha acesso. Nunca compartilhe sua senha ou dados pessoais no perfil. Antes de abrir a comunidade ao público, configure moderação, denúncias, bloqueios e as regras de privacidade com um responsável.</p>
    </section>`;
    $("#accountManage").onclick=()=>openAccountModal(account?"newPassword":"login");
    const logout=$("#accountLogout");
    if(logout) logout.onclick=async()=>{
      const client = await requireSupabase();
      const {error}=await client.auth.signOut();
      if(error){notify("Não foi possível sair: "+error.message);return;}
      updateIdentity();navigate("conta");notify("Você saiu da conta.");
    };
    return;
  }
  if(view==="ganhos"){
    $("#feed").innerHTML=`<section class="earnings-panel">
      <div class="earnings-hero"><div><span class="eyebrow">ECONOMIA CRIATIVA · EM PREPARAÇÃO</span><h3>Seu universo pode crescer.</h3><p>Uma área futura para acompanhar oportunidades e recompensas da comunidade.</p></div><div><div class="earnings-value">0 BW</div><small style="font-size:9px;color:#c8b2d8">PONTOS DE DEMONSTRAÇÃO</small></div></div>
      <div class="earnings-grid"><div class="earnings-tile"><b>0</b><small>CONTRIBUIÇÕES CONTABILIZADAS</small></div><div class="earnings-tile"><b>Em breve</b><small>REGRAS DE PARTICIPAÇÃO</small></div></div>
      <div class="earnings-disclaimer"><b>Importante:</b> esta tela é apenas uma prévia visual. Não há dinheiro real, saldo sacável, pagamentos ou promessa de ganhos. Qualquer monetização futura precisará de regras claras, proteção contra fraudes e análise das exigências legais; como a plataforma é pensada para adolescentes, não haverá pagamentos ou contratos financeiros nesta etapa.</div>
    </section>`;
    return;
  }
  if(view==="notificacoes"){await renderNotifications();return;}
  if(view==="musica"){await renderMusic();return;}
  if(view==="criadores"){await renderCreatorPanel();return;}
  if(view==="estatisticas"){renderStatistics();return;}
  if(view==="perfil"){
    $("#feed").innerHTML=`<div class="empty-state"><div style="font-size:25px">◉</div><b>${escapeHTML(localStorage.getItem("bw_name")||"Visitante")}</b><span>Este é seu espaço. Suas publicações aparecem no feed.</span><br><br><button class="primary-btn" id="editName">Editar nome</button></div>`;
    $("#editName").onclick=editName;return;
  }
  const [icon,title,desc]=simpleViews[view]||simpleViews.explorar;
  $("#feed").innerHTML=`<div class="empty-state"><div style="font-size:27px">${icon}</div><b>${title}</b><span>${desc}</span></div>`;
}
async function renderNotifications(){
  const feed=$("#feed");
  try{
    const {client}=await signedInUser();
    const {data:rows,error}=await client.from("notifications").select("id,kind,title,body,is_read,created_at").order("created_at",{ascending:false}).limit(50);
    if(error)throw error;
    feed.innerHTML=`<div class="feature-stack"><div class="feature-heading"><div><span class="eyebrow muted">CENTRAL DE AVISOS</span><h3>O que aconteceu no seu universo?</h3></div><button class="social-btn" id="readAllNotices">Marcar tudo como lido</button></div>${rows?.length?rows.map(n=>`<article class="feature-card notice-card ${n.is_read?'':'unread'}"><span class="feature-symbol">${n.kind==='message'?'✉':n.kind==='friend_request'?'♧':'✧'}</span><div><b>${escapeHTML(n.title)}</b><p>${escapeHTML(n.body)}</p><small>${new Date(n.created_at).toLocaleString('pt-BR')}</small></div><span class="notice-state">${n.is_read?'LIDA':'NOVA'}</span></article>`).join(''):'<div class="empty-state"><b>Nenhuma notificação ainda</b><span>Solicitações de amizade e novas mensagens aparecerão aqui.</span></div>'}</div>`;
    $("#readAllNotices").onclick=async()=>{const {error}=await client.from("notifications").update({is_read:true}).eq("is_read",false);if(error){notify(error.message);return;}renderNotifications();};
  }catch(e){feed.innerHTML=`<div class="empty-state"><b>Entre para ver suas notificações</b><span>${escapeHTML(e.message)}</span></div>`;}
}
async function renderMusic(){
  const feed=$("#feed");
  feed.innerHTML=`<div class="feature-stack"><div class="feature-heading"><div><span class="eyebrow muted">RÁDIO ENTRE MUNDOS</span><h3>Trilha sonora do seu universo</h3><p>Adicione links HTTPS de áudios que você tenha direito de usar.</p></div></div><section class="feature-card"><form id="playlistForm" class="feature-form"><label>Nome da playlist<input id="playlistName" maxlength="60" placeholder="Ex.: Noites violetas" required></label><button class="primary-btn">Criar playlist</button></form></section><div id="playlistArea"><div class="empty-state"><b>Carregando suas playlists...</b></div></div><p class="feature-footnote">Use apenas músicas próprias, licenciadas ou de bibliotecas que autorizem reprodução. O site não fornece músicas comerciais protegidas.</p></div>`;
  try{
    const {client}=await signedInUser();
    const {data:lists,error}=await client.from("playlists").select("id,name,created_at").order("created_at",{ascending:false});if(error)throw error;
    const area=$("#playlistArea");
    async function load(){
      const {data:all,error}=await client.from("playlists").select("id,name").order("created_at",{ascending:false});if(error)throw error;
      if(!all?.length){area.innerHTML='<div class="empty-state"><b>Você ainda não criou playlists</b><span>Crie uma acima para começar.</span></div>';return;}
      area.innerHTML=all.map(l=>`<section class="feature-card playlist-card" data-playlist="${l.id}"><div class="feature-heading"><b>♫ ${escapeHTML(l.name)}</b><button class="social-btn add-track">Adicionar faixa</button></div><div class="track-list" data-tracks></div></section>`).join('');
      for(const l of all){const card=area.querySelector(`[data-playlist="${l.id}"]`);const {data:tracks}=await client.from("playlist_tracks").select("id,title,artist,audio_url").eq("playlist_id",l.id).order("created_at");const target=card.querySelector('[data-tracks]');target.innerHTML=tracks?.length?tracks.map(t=>`<div class="track-row"><div><b>${escapeHTML(t.title)}</b><small>${escapeHTML(t.artist)}</small></div><audio controls preload="none" src="${escapeHTML(t.audio_url)}"></audio></div>`).join(''):'<p class="feature-footnote">Nenhuma faixa adicionada.</p>';
        card.querySelector('.add-track').onclick=async()=>{const title=prompt('Nome da faixa:');if(!title)return;const artist=prompt('Artista (opcional):')||'Artista independente';const url=prompt('Link HTTPS direto para o áudio autorizado:');if(!url)return;try{const parsed=new URL(url);if(parsed.protocol!=='https:')throw new Error('Use um endereço HTTPS.');const {error}=await client.from('playlist_tracks').insert({playlist_id:l.id,title:title.trim().slice(0,100),artist:artist.slice(0,100),audio_url:parsed.href});if(error)throw error;notify('Faixa adicionada.');load();}catch(e){notify(e.message||'Link inválido.');}};
      }
    }
    await load();
    $("#playlistForm").onsubmit=async e=>{e.preventDefault();const name=$("#playlistName").value.trim();if(!name)return;const {error}=await client.from('playlists').insert({name});if(error){notify(error.message);return;}$("#playlistName").value='';notify('Playlist criada!');await load();};
  }catch(e){$("#playlistArea").innerHTML=`<div class="empty-state"><b>Entre para criar suas playlists</b><span>${escapeHTML(e.message)}</span></div>`;}
}
async function renderCreatorPanel(){
  const feed=$("#feed");
  try{
    const {client,user}=await signedInUser();
    const {data:creator,error}=await client.from('creator_profiles').select('creator_name,bio').eq('user_id',user.id).maybeSingle();if(error)throw error;
    const name=creator?.creator_name||user.user_metadata?.display_name||'Criador';
    feed.innerHTML=`<div class="feature-stack"><div class="feature-heading"><div><span class="eyebrow muted">ESTÚDIO DE CRIAÇÃO</span><h3>Seu espaço como criador</h3><p>Organize sua identidade e acompanhe o crescimento do seu conteúdo.</p></div><span class="status-pill">EM PREPARAÇÃO</span></div><section class="feature-card"><form id="creatorForm" class="feature-form"><label>Nome público<input id="creatorName" maxlength="60" value="${escapeHTML(name)}" required></label><label>Apresentação<textarea id="creatorBio" maxlength="240" rows="3">${escapeHTML(creator?.bio||'')}</textarea></label><button class="primary-btn">Salvar perfil de criador</button></form></section><div class="feature-grid"><div class="feature-card"><small>PUBLICAÇÕES LOCAIS</small><b>${posts.length}</b></div><div class="feature-card"><small>CURTIDAS NO NAVEGADOR</small><b>${posts.reduce((n,p)=>n+(Number(p.likes)||0),0)}</b></div><div class="feature-card"><small>STATUS</small><b>Preparando</b></div></div><p class="feature-footnote">O perfil de criador é salvo no Supabase. As métricas atuais são apenas do conteúdo local deste navegador, não representam alcance global.</p></div>`;
    $("#creatorForm").onsubmit=async e=>{e.preventDefault();const payload={user_id:user.id,creator_name:$("#creatorName").value.trim(),bio:$("#creatorBio").value.trim(),updated_at:new Date().toISOString()};const {error}=await client.from('creator_profiles').upsert(payload,{onConflict:'user_id'});if(error){notify(error.message);return;}notify('Perfil de criador salvo!');};
  }catch(e){feed.innerHTML=`<div class="empty-state"><b>Entre para acessar o painel</b><span>${escapeHTML(e.message)}</span></div>`;}
}
function renderStatistics(){
  const feed=$("#feed");const mine=posts.filter(p=>p.handle==='@viajante');const likes=mine.reduce((n,p)=>n+(Number(p.likes)||0),0);const saved=mine.filter(p=>p.saved).length;
  feed.innerHTML=`<div class="feature-stack"><div class="feature-heading"><div><span class="eyebrow muted">OBSERVATÓRIO</span><h3>Estatísticas do seu conteúdo</h3><p>Indicadores locais disponíveis nesta versão.</p></div></div><div class="feature-grid"><div class="feature-card"><small>SUAS PUBLICAÇÕES</small><b>${mine.length}</b></div><div class="feature-card"><small>CURTIDAS REGISTRADAS</small><b>${likes}</b></div><div class="feature-card"><small>PUBLICAÇÕES SALVAS</small><b>${saved}</b></div></div><section class="feature-card"><b>Próximas métricas</b><p>Visualizações únicas, alcance, retenção e desempenho por publicação serão conectados quando o feed passar a registrar eventos no banco de dados.</p></section><p class="feature-footnote">Esses números vêm do armazenamento deste navegador. Eles não são estatísticas globais nem comprovantes de engajamento real.</p></div>`;
}

function editName(){
  const current=localStorage.getItem("bw_name")||"Visitante";
  const value=prompt("Como você quer aparecer no BETWEEN WORLDS?",current);
  if(value===null)return;
  const name=value.trim().slice(0,24);
  if(!name){notify("O nome não pode ficar vazio.");return;}
  localStorage.setItem("bw_name",name);updateIdentity();navigate("perfil");notify("Nome atualizado neste navegador.");
}
function createStars(){
  const holder=$("#stars");
  for(let i=0;i<65;i++){
    const star=document.createElement("i");star.className="star-dot";
    star.style.left=Math.random()*100+"%";star.style.top=Math.random()*100+"%";
    star.style.animationDelay=(Math.random()*4)+"s";star.style.opacity=(.15+Math.random()*.5);
    holder.appendChild(star);
  }
}
$("#openComposer").onclick=openComposer;$("#composerPlaceholder").onclick=openComposer;$("#composerPlus").onclick=openComposer;$("#closeComposer").onclick=closeComposer;
$("#composerModal").addEventListener("click",e=>{if(e.target===$("#composerModal"))closeComposer();});
$("#publishBtn").onclick=publish;$("#postText").addEventListener("input",updateCounter);
$("#feedFilter").onchange=renderPosts;
$("#feed").addEventListener("click",e=>{
  const btn=e.target.closest("[data-action]");if(!btn)return;
  const post=posts.find(p=>p.id===Number(btn.closest(".post-card").dataset.id));if(!post)return;
  if(btn.dataset.action==="like"){post.liked=!post.liked;post.likes+=post.liked?1:-1;savePosts();renderPosts();}
  if(btn.dataset.action==="save"){post.saved=!post.saved;savePosts();renderPosts();notify(post.saved?"Publicação salva.":"Publicação removida dos salvos.");}
  if(btn.dataset.action==="comment")notify("Comentários serão habilitados na próxima etapa.");
});
$$(".nav-item").forEach(btn=>btn.onclick=()=>{navigate(btn.dataset.view);$(".sidebar").classList.remove("open");});
$("#socialHub").addEventListener("click",e=>{const tab=e.target.closest("[data-social-tab]");if(tab)renderSocial(tab.dataset.socialTab);});
$$("[data-go]").forEach(btn=>btn.onclick=()=>navigate(btn.dataset.go));
$$(".trend").forEach(btn=>btn.onclick=()=>{currentTag=btn.dataset.tag;currentView="inicio";setActive("inicio");$("#sectionTitle").textContent="Explorando #"+currentTag;renderPosts();});
$("#bannerExplore").onclick=()=>navigate("explorar");
$("#profileShortcut").onclick=()=>navigate("perfil");$("#topProfile").onclick=()=>navigate("perfil");
$("#mobileMenu").onclick=()=>$(".sidebar").classList.toggle("open");
$("#themeHint").onclick=()=>notify("A atmosfera noturna faz parte do universo.");
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeComposer();closeAccountModal();}if((e.ctrlKey||e.metaKey)&&e.key==="Enter"&&$("#composerModal").classList.contains("open"))publish();});

let activeAuthTab="login";
let isPasswordRecovery=false;

function openAccountModal(tab="login"){
  $("#accountModal").classList.add("open");
  $("#accountModal").setAttribute("aria-hidden","false");
  renderAuth(tab);
}
function closeAccountModal(){
  $("#accountModal").classList.remove("open");
  $("#accountModal").setAttribute("aria-hidden","true");
}
function renderAuth(tab){
  activeAuthTab=tab;
  $$(".auth-tab").forEach(b=>b.classList.toggle("active",b.dataset.authTab===tab));
  const fields=$("#authFields");
  const configs={
    login:{title:"Entrar na sua conta",button:"Entrar",html:`<div class="auth-field"><label for="authEmail">E-mail</label><input id="authEmail" type="email" autocomplete="email" required placeholder="voce@exemplo.com"></div><div class="auth-field"><label for="authPassword">Senha</label><input id="authPassword" type="password" autocomplete="current-password" required placeholder="Sua senha"></div>`},
    register:{title:"Criar sua conta",button:"Criar conta",html:`<div class="auth-field"><label for="authName">Nome de exibição</label><input id="authName" maxlength="24" required placeholder="Como quer aparecer?"></div><div class="auth-field"><label for="authEmail">E-mail</label><input id="authEmail" type="email" autocomplete="email" required placeholder="voce@exemplo.com"></div><div class="auth-field"><label for="authPassword">Criar senha</label><input id="authPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo de 8 caracteres"></div><label class="auth-consent"><input id="authResponsible" type="checkbox" required> Tenho autorização de um responsável para criar esta conta.</label>`},
    recover:{title:"Recuperar acesso",button:"Enviar link de recuperação",html:`<div class="auth-field"><label for="authEmail">E-mail da conta</label><input id="authEmail" type="email" autocomplete="email" required placeholder="voce@exemplo.com"></div>`},
    newPassword:{title:"Criar uma nova senha",button:"Salvar nova senha",html:`<div class="auth-field"><label for="authPassword">Nova senha</label><input id="authPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo de 8 caracteres"></div>`}
  };
  const cfg=configs[tab];
  $("#accountTitle").textContent=cfg.title;
  fields.innerHTML=cfg.html;
  $("#authSubmit").innerHTML=cfg.button+' <span>↗</span>';
  $("#authNotice").textContent={
    login:"Entre com seu e-mail e senha cadastrados.",
    register:"A confirmação do e-mail pode ser exigida pelo Supabase. Não use senha de outra conta.",
    recover:"Enviaremos um link para o e-mail cadastrado, se o serviço de e-mail do projeto estiver configurado.",
    newPassword:"Escolha uma senha nova e exclusiva para esta conta."
  }[tab];
  $("#authSubmit").disabled=false;
}
$$("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>renderAuth(b.dataset.authTab)));
$("#openAccount").onclick=()=>openAccountModal("login");
$("#closeAccount").onclick=closeAccountModal;
$("#accountModal").addEventListener("click",e=>{if(e.target===$("#accountModal"))closeAccountModal();});

$("#accountForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const submit=$("#authSubmit");
  submit.disabled=true;
  submit.textContent="Aguarde...";
  const email=$("#authEmail")?.value.trim()||"";
  try{
    const client = await requireSupabase();
    if(activeAuthTab==="recover"){
      const {error}=await client.auth.resetPasswordForEmail(email,{
        redirectTo:window.location.origin+window.location.pathname
      });
      if(error) throw error;
      $("#authNotice").textContent="Se o e-mail estiver cadastrado e o envio estiver configurado, você receberá um link para redefinir a senha. Confira também o spam.";
      notify("Solicitação de recuperação enviada.");
      return;
    }
    if(activeAuthTab==="newPassword"){
      const password=$("#authPassword").value;
      const {error}=await client.auth.updateUser({password});
      if(error) throw error;
      isPasswordRecovery=false;
      notify("Senha atualizada com sucesso.");
      closeAccountModal();
      navigate("conta");
      return;
    }
    if(activeAuthTab==="login"){
      const password=$("#authPassword").value;
      const {error}=await client.auth.signInWithPassword({email,password});
      if(error) throw error;
      closeAccountModal();
      updateIdentity();
      navigate("conta");
      notify("Login realizado.");
      return;
    }
    const name=$("#authName").value.trim();
    if(!name) throw new Error("Informe um nome de exibição.");
    if(!$("#authResponsible").checked) throw new Error("Peça autorização de um responsável antes de criar a conta.");
    const password=$("#authPassword").value;
    const {data,error}=await client.auth.signUp({
      email,password,
      options:{
        data:{display_name:name},
        emailRedirectTo:window.location.origin+window.location.pathname
      }
    });
    if(error) throw error;
    if(data.session){
      closeAccountModal();
      updateIdentity();
      navigate("conta");
      notify("Conta criada. Bem-vindo ao BETWEEN WORLDS!");
    }else{
      $("#authNotice").textContent="Cadastro recebido. Abra o e-mail de confirmação enviado pelo Supabase e depois entre na sua conta.";
      notify("Confira seu e-mail para confirmar o cadastro.");
    }
  }catch(error){
    $("#authNotice").textContent=error.message||"Ocorreu um erro. Tente novamente.";
    notify(error.message||"Não foi possível concluir.");
  }finally{
    submit.disabled=false;
    if(activeAuthTab==="recover") submit.innerHTML='Enviar link de recuperação <span>↗</span>';
    else if(activeAuthTab==="newPassword") submit.innerHTML='Salvar nova senha <span>↗</span>';
    else if(activeAuthTab==="login") submit.innerHTML='Entrar <span>↗</span>';
    else submit.innerHTML='Criar conta <span>↗</span>';
  }
});

supabaseReady.then((client) => {
  if (!client) return;
  client.auth.onAuthStateChange((event) => {
    if(event==="PASSWORD_RECOVERY"){
      isPasswordRecovery=true;
      openAccountModal("newPassword");
    }
    if(event==="SIGNED_IN"||event==="SIGNED_OUT"){
      updateIdentity();
      if(currentView==="conta") navigate("conta");
    }
  });
});

async function updateIdentity(){
  const client = await supabaseReady;
  let user = null;
  if (client) {
    const { data: { user: authenticatedUser }, error } = await client.auth.getUser();
    if (!error) user = authenticatedUser;
  }
  const name=user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Visitante";
  $("#sidebarName").textContent=name;
  $("#rightName").textContent=name;
  $("#topProfile").textContent=name.charAt(0).toUpperCase();
  $$(".avatar-you").forEach(el=>el.textContent=name.charAt(0).toUpperCase());
  const openAccountButton=$("#openAccount");
  if(openAccountButton) openAccountButton.textContent=user?"Minha conta":"Entrar / Criar conta";
}

createStars();updateIdentity();renderPosts();

// If the user arrives through a password-recovery link, Supabase emits PASSWORD_RECOVERY.
