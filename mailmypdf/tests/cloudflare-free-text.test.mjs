import assert from "node:assert/strict";
import test from "node:test";
import {MODEL,utf8Length,estimateReservation,buildFreeRequest,parseFreeResponse,runFreeText} from "../src/lib/secure-core/cloudflare-free-text.mjs";
async function runChecks(assert){
  const rejects=async(fn,code)=>{let err;try{await fn()}catch(e){err=e}assert(err?.message===code,`Expected ${code}, got ${err?.message}`)};
  let n=0;const check=async(fn)=>{await fn();n++};
  const valid={choices:[{finish_reason:"stop",message:{content:"Synthetic result"}}]};
  let calls=0;
  const base={workersFreeVerified:true,binding:{run:async(model,body)=>{calls++;assert(model===MODEL,"model");assert(body.store===false&&body.stream===false&&body.tool_choice==="none","safe request");return valid}},reserve:async()=>true,system:"Analyze provided facts.",instruction:"Synthetic test notice",maxCompletionTokens:1000};
  await check(()=>assert(utf8Length("aé😀")===7,"UTF-8 size"));
  await check(()=>assert(estimateReservation(4000,1000)===69,"estimate"));
  await check(()=>rejects(()=>estimateReservation(32001,1000),"FREE_AI_INPUT_LIMIT"));
  await check(()=>rejects(()=>estimateReservation(100,2049),"FREE_AI_INPUT_LIMIT"));
  await check(()=>rejects(()=>buildFreeRequest({system:"",instruction:"test"}),"FREE_AI_INVALID_TEXT"));
  await check(async()=>{const result=await runFreeText(base);assert(result.text==="Synthetic result"&&result.model===MODEL,"response")});
  await check(()=>rejects(()=>runFreeText({...base,workersFreeVerified:false}),"FREE_AI_NOT_CONFIGURED"));
  await check(()=>rejects(()=>runFreeText({...base,reserve:async()=>false}),"FREE_AI_DAILY_LIMIT"));
  await check(()=>assert(calls===1,"denied calls must not reach provider"));
  await check(()=>rejects(()=>runFreeText({...base,binding:{run:async()=>{throw Error("sensitive upstream error")}}}),"FREE_AI_UNAVAILABLE"));
  await check(()=>rejects(()=>parseFreeResponse({choices:[{finish_reason:"length",message:{content:"incomplete"}}]}),"FREE_AI_UNUSABLE_RESPONSE"));
  await check(()=>rejects(()=>parseFreeResponse({choices:[{finish_reason:"stop",message:{content:"",tool_calls:[{}]}}]}),"FREE_AI_UNUSABLE_RESPONSE"));
  await check(()=>rejects(()=>parseFreeResponse({response:"unexpected shape"}),"FREE_AI_UNUSABLE_RESPONSE"));
  return n;
}
test("free text adapter checks",async()=>{assert.equal(await runChecks(assert.ok),13);});
