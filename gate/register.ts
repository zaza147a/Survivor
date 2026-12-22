// Public entry point. An active invitation is required before any Admin API call.
// The ticket and the Supabase service key never leave this function for the browser.
Deno.serve(async (req: Request) => {
  const fail = () => new Response(null, {status:400});
  if (req.method !== "POST" || Number(req.headers.get("content-length") || 0)>2048) return fail();
  const {email, password, proof} = await req.json().catch(()=>null) || {};
  if(typeof email!=="string" || !/^[a-z0-9_]{4,24}@players\.survivor\.invalid$/.test(email) ||
     typeof password!=="string" || password.length<8 || new TextEncoder().encode(password).length>72 ||
     typeof proof!=="string" || !/^[a-f0-9]{64}$/.test(proof))return fail();
  const url=Deno.env.get("SUPABASE_URL")!;
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const post=(path:string,body:unknown)=>fetch(url+path,{
    method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},
    body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(10000)
  });
  const check=await post("/rest/v1/rpc/survivor_registration_ticket",{proof});
  if(!check.ok)return fail();
  const ticket=await check.json();
  if(typeof ticket!=="string"||!ticket)return fail();
  const result=await post("/auth/v1/admin/users",{email,password,email_confirm:true,
    user_metadata:{invite_proof:proof,invite_ticket:ticket}});
  return result.ok?new Response(null,{status:204}):fail();
});
