const API = import.meta.env.VITE_API || 'http://localhost:3001';

export async function register(email,password){
  const res = await fetch(`${API}/api/auth/register`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({email,password})});
  return res.json();
}
export async function login(email,password){
  const res = await fetch(`${API}/api/auth/login`, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({email,password})});
  return res.json();
}

export async function createLink(target, slug, token){
  const res = await fetch(`${API}/api/links`, { method:'POST', headers:{'content-type':'application/json','authorization': token?`Bearer ${token}`:''}, body: JSON.stringify({target, slug}) });
  return res.json();
}

export async function listLinks(token){
  const res = await fetch(`${API}/api/links`, { headers: { 'authorization': token?`Bearer ${token}` : '' }});
  return res.json();
}

export async function listPublicLinks(){
  const res = await fetch(`${API}/api/public-links`);
  return res.json();
}

export function getShortUrl(slug){
  const origin = window.location.origin;
  return `${origin}/s/${slug}`;
}

export function meFromToken(token){
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload;
  } catch(e){ return null; }
}