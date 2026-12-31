exports.handler = async (event) => {
 const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
 if(event.httpMethod!=='POST')return reply(405,{error:'POST required'});
 if(!process.env.OPENAI_API_KEY)return reply(503,{error:'AI key not configured on Netlify'});
 try {
 const {q,lang,history}=JSON.parse(event.body||'{}');
 if(typeof q!=='string'||!q.trim()||q.length>4000)return reply(400,{error:'Invalid question'});
 const messages=[{role:'system',content:'You are a helpful conversational tutor. Answer any topic, clearly and concisely, using plain text suitable for speech. '+(lang==='ne-NP'?'Respond in natural Nepali using Devanagari and English technical terms.':'Respond in English.')}];
 if(Array.isArray(history))for(const m of history.slice(-8))if(m&&['user','assistant'].includes(m.role)&&typeof m.content==='string')messages.push({role:m.role,content:m.content.slice(0,4000)});
 messages.push({role:'user',content:q});
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-5-nano',messages,reasoning_effort:'minimal',max_completion_tokens:1200,store:false}),signal:AbortSignal.timeout(25000)});
 if(!r.ok)return reply(502,{error:'AI service unavailable ('+r.status+'). Check API billing and model access.'});
 const d=await r.json();const answer=d.choices?.[0]?.message?.content;if(!answer)return reply(502,{error:'No answer returned'});return reply(200,{answer});
 }catch(e){return reply(502,{error:'AI request failed. Try again.'})}
};