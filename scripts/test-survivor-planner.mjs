import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

export async function testPlanner(browser,base,serve=null){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:"zh-TW"});
  if(serve)await page.route("**/*",serve);
  const errors=[];
  page.on("requestfailed",request=>{
    if(request.resourceType()==="image")console.warn("PLANNER_IMAGE_REQUEST",request.url(),request.failure()?.errorText);
  });
  page.on("pageerror",error=>errors.push(error.message));
  page.on("response",response=>{if(response.status()>=400)errors.push(response.url())});
  const {jobs}=JSON.parse(readFileSync(new URL("survivor-ro-skill-tree.json",import.meta.url)));
  try{
    await page.goto(new URL("talents.html#knight",base).href);
    const selector=page.locator("#job");
    await page.locator("article").first().waitFor();
    assert.equal(await selector.inputValue(),"knight");
    const row=key=>page.locator('article[data-key="'+key+'"]');
    const plus=key=>row(key).getByRole("button").last();
    await plus("KN_TWOHANDQUICKEN").tap();
    assert.equal(await row("SM_TWOHAND").locator("output").textContent(),"1 / 10");
    await page.setViewportSize({width:844,height:390});
    assert.equal(await row("SM_SWORD").locator("output").textContent(),"1 / 10");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));

    await page.setViewportSize({width:390,height:844});
    assert.ok(await row("SM_TWOHAND").getByRole("button").first().isDisabled());
    assert.deepEqual(await page.locator("header output").allTextContents(),["剩餘 47 點","剩餘 48 點"]);
    await page.locator("#filter").fill("狂擊");
    assert.equal(await page.locator("article").count(),1);
    await page.locator("#filter").fill("");
    await page.locator("#reset").tap();
    assert.equal(await row("SM_SWORD").locator("output").textContent(),"0 / 10");
    await plus("SM_MAGNUM").tap();
    assert.equal(await row("SM_BASH").locator("output").textContent(),"5 / 10");
    assert.deepEqual(await page.locator("header output").allTextContents(),["剩餘 43 點","剩餘 49 點"]);
    const actual=await selector.evaluate(async select=>{
      const result={};
      for(const option of select.options){
        if(location.hash.slice(1)!==option.value){
          const changed=new Promise(resolve=>window.addEventListener("hashchange",resolve,{once:true}));
          location.hash=option.value;
          await changed;
        }
        if(["ninja","gunslinger"].includes(option.value)&&document.querySelector("header output").textContent!=="剩餘 69 點")throw new Error("Extended job point budget "+option.value);
        const cards=[...document.querySelectorAll("article")];
        await Promise.all(cards.map(async card=>{
          const image=card.querySelector("img");
          if(!image)return;
          if(!image.complete)await new Promise(resolve=>{
            image.addEventListener("load",resolve,{once:true});
            image.addEventListener("error",resolve,{once:true});
          });
          try{
            await image.decode();
            if(!image.naturalWidth||!image.naturalHeight)throw Error("Empty image");
          }catch(error){
            throw Error([option.value,card.dataset.key,image.src,error.message].join(" "));
          }
        }));
        result[option.value]={
          overflow:document.documentElement.scrollWidth>innerWidth,
          keys:cards.map(c=>c.dataset.key),
          bad:cards.filter(c=>!/[一-龥]/.test(c.querySelector("strong").textContent)||c.textContent.includes("undefined")).map(c=>c.dataset.key)
        };
      }
      return result;
    });
    assert.deepEqual(Object.keys(actual),Object.keys(jobs));
    for(const [id,job] of Object.entries(jobs)){
      assert.deepEqual(actual[id],{overflow:false,keys:[...job.inherits,id].flatMap(owner=>jobs[owner].skills.map(skill=>skill.key)),bad:[]},id);
    }
    assert.deepEqual(errors,[]);
    console.log("PLANNER_OK",Object.keys(actual).length,"jobs");
  }finally{await page.close()}
}
