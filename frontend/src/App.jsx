import React, {useEffect, useState} from "react";
import { createLink, listLinks, listPublicLinks, login, register, getShortUrl, meFromToken } from "./utils/api";

function AuthForm({ onAuth }) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [mode,setMode]=useState('login'); // or register

  async function submit(e){
    e.preventDefault();
    try {
      if (mode==='login') {
        const r = await login(email,password);
        if (r?.token) onAuth(r.token);
        else alert(r?.error || 'login failed');
      } else {
        const r = await register(email,password);
        if (r?.token) onAuth(r.token);
        else alert(r?.error || 'register failed');
      }
    } catch (err) { console.error(err); alert('error'); }
  }

  return (
    <div style={{border:'1px solid #ddd', padding:12, marginBottom:12}}>
      <h3>{mode==='login' ? 'Login' : 'Register'}</h3>
      <form onSubmit={submit} style={{display:'grid', gap:8}}>
        <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <div>
          <button type="submit">{mode==='login' ? 'Login' : 'Register'}</button>
          <button type="button" onClick={()=>setMode(mode==='login'?'register':'login')} style={{marginLeft:8}}>
            {mode==='login' ? 'Switch to register' : 'Switch to login'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function App(){
  const [token, setToken] = useState(localStorage.getItem('token')||'');
  const [target, setTarget] = useState("");
  const [slug, setSlug] = useState("");
  const [links, setLinks] = useState([]);
  const [publicLinks, setPublicLinks] = useState([]);

  useEffect(()=>{ refresh(); refreshPublic(); }, [token]);

  async function refresh(){
    if (!token) { setLinks([]); return; }
    const l = await listLinks(token);
    setLinks(Array.isArray(l) ? l : []);
  }
  async function refreshPublic(){
    const l = await listPublicLinks();
    setPublicLinks(Array.isArray(l) ? l : []);
  }

  async function submit(e){
    e.preventDefault();
    const data = await createLink(target, slug || undefined, token);
    if (data?.error) { alert(data.error); return; }
    setTarget(''); setSlug(''); refresh();
  }

  function handleAuth(newToken){
    localStorage.setItem('token', newToken);
    setToken(newToken);
  }
  function logout(){
    localStorage.removeItem('token'); setToken('');
  }

  return (
    <div style={{fontFamily:'Arial, sans-serif', maxWidth:900, margin:'24px auto', padding:16}}>
      <h1>Bitly Clone — Shorten URLs (with Auth)</h1>

      {!token ? <AuthForm onAuth={handleAuth}/> : (
        <div style={{marginBottom:12}}>
          <div>Signed in as <strong>{meFromToken(token)?.email || 'user'}</strong></div>
          <button onClick={logout} style={{marginTop:8}}>Logout</button>
        </div>
      )}

      <form onSubmit={submit} style={{display:'grid', gap:8, marginBottom:16}}>
        <input placeholder="https://example.com" value={target} onChange={e=>setTarget(e.target.value)} style={{padding:8, fontSize:16}} />
        <input placeholder="optional custom slug" value={slug} onChange={e=>setSlug(e.target.value)} style={{padding:8}} />
        <div>
          <button style={{padding:'8px 12px', marginRight:8}} disabled={!token}>Shorten (auth required)</button>
          <button type="button" onClick={refreshPublic} style={{padding:'8px 12px'}}>Refresh public list</button>
        </div>
      </form>

      <h2>Your Links</h2>
      <div>
        {links.map(l => (
          <div key={l.id} style={{border:'1px solid #ddd', padding:12, marginBottom:8, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <div>
              <div style={{fontWeight:600}}>{getShortUrl(l.slug)}</div>
              <div style={{color:'#666'}}>{l.target}</div>
            </div>
            <div style={{textAlign:'right'}}>
              <div style={{fontSize:14}}>{l.clicks ?? 0} clicks</div>
              <div style={{marginTop:6}}>
                <a href={getShortUrl(l.slug)} target="_blank" rel="noreferrer">Open</a>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{marginTop:20}}>Recent Public Links</h2>
      <div>
        {publicLinks.map(l => (
          <div key={l.id} style={{border:'1px solid #eee', padding:8, marginBottom:6}}>
            <div style={{fontWeight:600}}>{getShortUrl(l.slug)}</div>
            <div style={{color:'#666'}}>{l.target} — {l.clicks ?? 0} clicks</div>
          </div>
        ))}
      </div>
    </div>
  );
}