// A cloud request is only made after an explicit Cloud AI click.
export async function askCloud(input, signal) {
  const {getClient}=await import('./supabase-client.js');
  const client=await getClient();
  const {data,error}=await client.auth.getSession();
  if (error || !data?.session) return {status:401};
  const response=await fetch(new URL('./api/tutor',import.meta.url),{
    method:'POST', credentials:'omit', cache:'no-store', redirect:'error', signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},
    body:JSON.stringify(input)
  });
  if (!response.ok) {
    const details=await response.json().catch(()=>null);
    return {status:response.status,reason:details?.reason};
  }
  const {answer,provider}=await response.json();
  if (typeof answer!=='string'||!answer.trim()) return {status:502};
  return {status:200,answer,provider:provider==='Gemini'?'Gemini':'Cloudflare'};
}
