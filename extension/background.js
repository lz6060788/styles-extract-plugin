import{d as k,m as C}from"./assets/settings-DFJ0MVxK.js";const x=["# Style Identity","# Visual Language","# Layout Grammar","# 3D / Scene Guidance","# Interaction Signature","# Rebuild Constraints","# VIBE_CODING_BRIEF","# References"];chrome.runtime.onInstalled.addListener(async()=>{const{settings:t}=await chrome.storage.local.get("settings");t||await chrome.storage.local.set({settings:k})});chrome.runtime.onMessage.addListener((t,e,n)=>t?.type==="START_ANALYSIS"?(I(t).then(r=>n({ok:!0,result:r})).catch(r=>n({ok:!1,error:r.message})),!0):t?.type==="DOWNLOAD_STYLE_PACK"?(W(t.payload).then(()=>n({ok:!0})).catch(r=>n({ok:!1,error:r.message})),!0):!1);async function I(t){const e=t.requestId||crypto.randomUUID(),[n]=await chrome.tabs.query({active:!0,currentWindow:!0});if(!n?.id)throw new Error("No active tab found.");const r=await L(),s=r.privacy.includeScreenshotByDefault,o=r.privacy.includeDomSnapshotByDefault;let a="";s&&(p(e,"CAPTURE_SCREENSHOT",15,"Capturing screenshot..."),a=await chrome.tabs.captureVisibleTab(n.windowId,{format:"png"}));let i=A(n);if(o){p(e,"EXTRACT_DOM",35,"Extracting DOM snapshot..."),await M(n);const m=await chrome.tabs.sendMessage(n.id,{type:"EXTRACT_DOM_SNAPSHOT",requestId:e,profile:"v1-lite"});if(!m?.ok)throw new Error(m?.error||"DOM extraction failed.");i=m.data}p(e,"CALL_LLM",60,"Generating style report...");const d=await D({snapshot:i,settings:r,requestId:e,page:{title:n.title||"",url:n.url||""}});p(e,"GENERATE_FILES",85,"Building style pack...");const c=Y(d,{title:n.title||"",url:n.url||"",screenshotDataUrl:a,settings:r}),f=z(c);if(!f.valid)throw new Error(`Style pack validation failed: ${f.errors.join("; ")}`);return p(e,"DONE",100,"Completed."),{requestId:e,pack:c,quality:{validation:f,llm:d?.__meta}}}async function L(){const{settings:t}=await chrome.storage.local.get("settings");return C(k,t||{})}async function M(t){if(!t?.id)throw new Error("No active tab found.");if(!N(t.url))throw new Error("当前页面不支持分析，请切换到普通网页后重试。");try{await chrome.tabs.sendMessage(t.id,{type:"PING_CONTENT_SCRIPT"});return}catch(e){if(!$(e))throw e}try{await chrome.scripting.executeScript({target:{tabId:t.id},files:["content-script.js"]})}catch(e){throw U(e)?new Error("当前页面不允许注入脚本，请切换到普通网页后重试。"):e}await chrome.tabs.sendMessage(t.id,{type:"PING_CONTENT_SCRIPT"})}function N(t){return/^https?:\/\//i.test(String(t||""))}function $(t){const e=String(t?.message||"");return e.includes("Could not establish connection")||e.includes("Receiving end does not exist")}function U(t){const e=String(t?.message||"");return e.includes("Cannot access")||e.includes("Cannot inject")||e.includes("The extensions gallery cannot be scripted")}function p(t,e,n,r){chrome.runtime.sendMessage({type:"TASK_PROGRESS",requestId:t,stage:e,progress:n,message:r})}function A(t){return{meta:{url:t.url||"",title:t.title||"",viewport:{width:0,height:0}},colors:{palette:[]},typography:{families:[],sizes:[],weights:[]},layout:{containerMaxWidth:void 0,gridUsageRatio:0,flexUsageRatio:0,sections:[],symmetry:"mixed"},components:{buttonCount:0,cardCount:0,formCount:0,navCount:0},motion:{transitionCount:0,animationCount:0,commonDurationsMs:[]},scene3d:{level:"none",evidence:[]}}}async function D({snapshot:t,settings:e,page:n,requestId:r}){const s=e?.model?.apiKey,o=e?.model?.provider;if(o&&o!=="heuristic"&&s)try{return{...await j(t,e,n,r),__meta:{used:"remote",provider:o,model:e?.model?.model,baseUrl:e?.model?.baseUrl}}}catch(a){return r&&p(r,"CALL_LLM_ERROR",72,String(a?.message||a)),{...g(t,n),__meta:{used:"heuristic",provider:o,model:e?.model?.model,baseUrl:e?.model?.baseUrl,error:String(a?.message||a)}}}return{...g(t,n),__meta:{used:"heuristic",provider:o||"heuristic",model:e?.model?.model,baseUrl:e?.model?.baseUrl,error:o==="heuristic"?"provider=heuristic":"missing apiKey"}}}async function j(t,e,n,r){const s=e?.model?.provider,a=String(e?.model?.baseUrl||"").trim()||(s==="openai"?"https://api.openai.com/v1":"");if(!a)throw new Error("Base URL is not configured.");const i=e?.model?.model||"gpt-5.4-mini",d=`${a.replace(/\/$/,"")}/chat/completions`,c=3e5,m=[{role:"system",content:["You are a UI design analyst for vibe-coding reconstruction.",["Return a Markdown report only. Do not wrap the result in JSON.","Focus on natural language style description (visual identity, layout patterns, interaction/motion, and constraints).","You may use these headings for structure if helpful:",x.join(", ")].join(`
`)].join(" ")},{role:"user",content:[`Page: ${n.url}`,"Analyze the snapshot and produce a concise style report for reconstruction.",JSON.stringify(t).slice(0,12e3)].join(`
`)}];async function T(h){r&&p(r,"CALL_LLM_HTTP",62,`POST ${d}`);const l=new AbortController,y=setTimeout(()=>l.abort(),c);try{const u=await fetch(d,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${e.model.apiKey}`},body:JSON.stringify(h),signal:l.signal}),S=await u.text().catch(()=>"");if(!u.ok){const R=S?`: ${S.slice(0,500)}`:"";throw new Error(`OpenAI request failed: ${u.status}${R}`)}return r&&p(r,"CALL_LLM_PARSE",72,"Response received, parsing..."),{responseText:S}}catch(u){throw u?.name==="AbortError"?new Error("OpenAI-compatible request timed out."):u}finally{clearTimeout(y)}}function _(h){return JSON.parse(String(h||"{}")).choices?.[0]?.message?.content}const O={model:i,temperature:.2,max_tokens:1800,messages:m},{responseText:v}=await T(O),w=_(v);try{const l=String(w||"").trim();if(!(l.startsWith("{")||/^```(?:json)?\s*{/.test(l)))throw new Error("Model returned markdown (not JSON).");const u=P(l);return J(u,t,n)}catch(h){const l=String(w||"").trim();if(!l)throw h;const y=g(t,n);return{reportMarkdown:E(l,y.reportMarkdown),themeTokensJson:y.themeTokensJson,snippetsMarkdown:y.snippetsMarkdown}}}function P(t){if(!t)throw new Error("No model output content.");const e=String(t).trim();if(e.startsWith("{"))return JSON.parse(e);const n=e.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);if(n?.[1])return JSON.parse(n[1]);const r=e.indexOf("{"),s=e.lastIndexOf("}");if(r>=0&&s>r)return JSON.parse(e.slice(r,s+1));throw new Error("Unable to parse model JSON output.")}function J(t,e,n){const r=g(e,n),s=E(t?.reportMarkdown,r.reportMarkdown),o=G(t?.themeTokensJson,r.themeTokensJson),a=B(t?.snippetsMarkdown,r.snippetsMarkdown);return{reportMarkdown:s,themeTokensJson:o,snippetsMarkdown:a}}function E(t,e){const n=String(t||"").trim();return n||e}function B(t,e){const n=String(t||"").trim();if(!n)return e;const r=["## CSS Variables (:root)","## Base Typography & Page","## Core Components (Button / Card / Input)","## Hero/Layout Skeleton"];for(const s of r)if(!n.includes(s))return e;return n}function G(t,e){const n=F(t);return!n||!!!(n.color&&n.typography&&n.spacing)?e:n}function F(t){if(!t)return null;if(b(t))return t;if(typeof t=="string"){const e=t.trim();if(!e)return null;try{const n=JSON.parse(e);return b(n)?n:null}catch{return null}}return null}function b(t){return!!t&&typeof t=="object"&&!Array.isArray(t)}function g(t,e){const n=t,r=n?.colors?.palette?.slice(0,8)||[],s=n?.typography?.families?.[0]?.name||"system-ui",o=n?.layout?.symmetry||"mixed",a=n?.scene3d?.level||"none",i=H(n,r),d=`# Style Identity
- Source: ${e.url}
- Primary vibe: ${i.primary.join(", ")}
- Secondary vibe: ${i.secondary.join(", ")}
- Layout tendency: ${o}

# Visual Language
- Dominant colors: ${r.map(m=>m.hex).join(", ")||"N/A"}
- Heading font candidate: ${s}
- Visual intensity: ${i.intensity}

# Layout Grammar
- Sections: ${(n?.layout?.sections||[]).join(", ")||"N/A"}
- Grid ratio: ${n?.layout?.gridUsageRatio??0}
- Flex ratio: ${n?.layout?.flexUsageRatio??0}

# 3D / Scene Guidance
- Level: ${a}
- Guidance: ${a==="none"?"Use flat layers and depth by shadows only.":"Use subtle perspective and controlled depth for hero scene."}

# Interaction Signature
- Transition count: ${n?.motion?.transitionCount||0}
- Animation count: ${n?.motion?.animationCount||0}

# Rebuild Constraints
## Must Keep
- Preserve main contrast ratio and color hierarchy.
- Keep spacing rhythm from detected section structure.
- Keep layout tendency as ${o}.

## Avoid
- Overriding all colors with a flat palette.
- Ignoring typography hierarchy.

## Can Adjust
- Brand accent hue (while preserving contrast).
- Card corner radius by +/- 2px.

# VIBE_CODING_BRIEF
STYLE_CORE: ${i.primary.join(" + ")}
STYLE_SECONDARY: ${i.secondary.join(" + ")}
LAYOUT_RULES: preserve hierarchy and section rhythm; layout=${o}
THREE_D_RULES: ${a}
TOKENS_REF: ./theme-tokens.json
SNIPPETS_REF: ./style-snippets.md

# References
- ./theme-tokens.json
- ./style-snippets.md
- ./reference-full.png
`,c={version:"1.0",styleTags:i,color:{primary:{500:r[0]?.hex||"#3b82f6"},secondary:{500:r[1]?.hex||"#8b5cf6"},accent:{500:r[2]?.hex||"#22c55e"},neutral:{0:"#ffffff",1e3:"#111827"},semantic:{success:"#16a34a",warning:"#f59e0b",danger:"#dc2626",info:"#2563eb"},text:{primary:"#111827",secondary:"#4b5563",inverse:"#ffffff"},background:{base:"#ffffff",elevated:"#f9fafb",overlay:"#ffffffcc"},border:{default:"#e5e7eb",strong:"#9ca3af"}},typography:{fontFamily:{base:s,heading:s,mono:"ui-monospace, SFMono-Regular, Menlo, monospace"},fontSize:{xs:"12px",sm:"14px",md:"16px",lg:"20px",xl:"28px"},fontWeight:{regular:400,medium:500,semibold:600,bold:700},lineHeight:{tight:1.2,normal:1.5,relaxed:1.7}},radius:{sm:"6px",md:"10px",lg:"16px",xl:"24px"},shadow:{sm:"0 1px 2px rgba(0,0,0,0.08)",md:"0 10px 30px rgba(0,0,0,0.12)",glow:"0 0 24px rgba(59,130,246,0.35)"},spacing:{1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px"},motion:{duration:{fast:"120ms",base:"200ms",slow:"320ms"},easing:{standard:"cubic-bezier(0.2, 0.8, 0.2, 1)"}}},f=`## CSS Variables (:root)

\`\`\`css
:root {
  --color-primary: ${c.color.primary[500]};
  --color-secondary: ${c.color.secondary[500]};
  --color-accent: ${c.color.accent[500]};
  --radius-md: ${c.radius.md};
  --shadow-md: ${c.shadow.md};
}
\`\`\`

## Base Typography & Page

\`\`\`css
body {
  font-family: ${s};
  color: var(--color-text-primary, #111827);
  background: var(--color-bg-base, #fff);
}
\`\`\`

## Core Components (Button / Card / Input)

\`\`\`css
.btn-primary {
  background: var(--color-primary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}
.card {
  border: 1px solid #e5e7eb;
  border-radius: var(--radius-md);
}
\`\`\`

## Hero/Layout Skeleton

\`\`\`css
.hero {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 2rem;
}
\`\`\`
`;return{reportMarkdown:d,themeTokensJson:c,snippetsMarkdown:f}}function H(t,e){const n=e.length>=3?"high":"medium",r=e.filter(d=>K(d.hex)).length,s=t?.scene3d?.level==="strong",o=t?.layout?.symmetry==="asymmetric",a=["modern"],i=[];return r>=3&&n==="high"&&a.push("cyberpunk"),o?i.push("asymmetric-layout"):i.push("symmetric-layout"),s?i.push("3d-heavy"):t?.scene3d?.level==="mild"&&i.push("3d-accent"),{primary:a,secondary:i,intensity:n}}function K(t){const e=String(t).match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);if(!e)return!1;const n=parseInt(e[1],16),r=parseInt(e[2],16),s=parseInt(e[3],16);return .2126*n+.7152*r+.0722*s<96}function Y(t,e){const n=V(e.url),r={spec_version:"1.0",pack_id:n,created_at:new Date().toISOString(),source:{url:e.url,title:e.title},privacy:{contains_screenshot:!!e.screenshotDataUrl,contains_dom_snapshot:e.settings.privacy.includeDomSnapshotByDefault},files:{report:"./style-report.md",tokens:"./theme-tokens.json",snippets:"./style-snippets.md",reference_full:e.screenshotDataUrl?"./reference-full.png":null}},s={"style-report.md":t.reportMarkdown,"theme-tokens.json":JSON.stringify(t.themeTokensJson,null,2),"style-snippets.md":t.snippetsMarkdown,"manifest.json":JSON.stringify(r,null,2)};return e.screenshotDataUrl&&(s["reference-full.png"]=e.screenshotDataUrl),{packId:n,files:s}}function z(t){const e=[],n=t?.files||{},r=["style-report.md","theme-tokens.json","style-snippets.md","manifest.json"];for(const o of r)n[o]||e.push(`missing file: ${o}`);String(n["style-report.md"]||"").trim()||e.push("style-report.md is empty");try{const o=JSON.parse(String(n["theme-tokens.json"]||"{}"));(!o.color||!o.typography||!o.spacing)&&e.push("tokens missing color/typography/spacing")}catch{e.push("theme-tokens.json is not valid JSON")}return{valid:e.length===0,errors:e}}function V(t){const n=new Date().toISOString().replace(/[-:]/g,"").slice(0,15);let r="unknown";try{r=new URL(t).hostname}catch{r="unknown"}return`${r}_${n}`}async function W(t){if(!t?.packId||!t?.files)throw new Error("Invalid pack payload.");const e=Object.entries(t.files);for(const[n,r]of e){const o=n.endsWith(".png")?r:`data:text/plain;charset=utf-8,${encodeURIComponent(String(r))}`;await chrome.downloads.download({url:o,filename:`${t.packId}/${n}`,saveAs:!1,conflictAction:"uniquify"})}}
//# sourceMappingURL=background.js.map
