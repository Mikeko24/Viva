/* global localStorage, window */
/* eslint-disable @typescript-eslint/no-unused-expressions */
async page => {
  await page.setViewportSize({width: 1440, height: 960});
  await page.addInitScript(() => {
    localStorage.setItem('onboardingComplete','true');
    localStorage.setItem('profileName','Alex');
    localStorage.setItem('reducedMotion','true');
    const now = Date.now();
    const passage = 'This study surveyed forty undergraduate students about their study habits. Results showed a clear preference for quiet study spaces. The sample came from one campus and cannot represent every student.';
    const paper = {id:'demo-paper',title:'Quiet Study Spaces',version:'Final draft',pageCount:12,pages:Array(12).fill(passage),addedAt:String(now)};
    const feedback = {accuracy:{score:4,reason:'The answer matches the reported result.'},completeness:{score:3,reason:'Explain the sampling limitation.'},clarity:{score:4,reason:'The explanation is clear.'},strengths:['Explains the main result'],gaps:['Explain the one-campus sampling limit'],improvement:'State the method, result, and limitation.',evidence:[{page:2,excerpt:passage,verified:true}],unsupported:[]};
    const round = {question:'What does your study show about quiet study spaces?',questionEvidence:{page:2,excerpt:passage,verified:true},answer:'The questionnaire found a preference for quiet study spaces.',followup:'How does the sample limit this claim?',followupAnswer:'The study covered one campus.',attempts:[{answer:'The questionnaire found a preference for quiet study spaces.',followupAnswer:'The study covered one campus.',feedback,at:new Date(now).toISOString()}]};
    const sessions = Array.from({length:4},(_,i)=>{const date=new Date(now-i*86400000*3).toISOString(); const data={id:'demo-'+i,paperId:paper.id,focus:'methodology',count:5,source:'api',provider:'gemini',model:'demo',status:i===0?'paused':'complete',phase:'question',rounds:i===0?[{...round,attempts:[]}]:Array(5).fill(round),draft:'',createdAt:date,updatedAt:date};return {id:data.id,paperId:paper.id,updatedAt:date,data};});
    window.__TAURI_INTERNALS__={invoke:async cmd=>{switch(cmd){case 'list_papers':return [paper];case 'list_sessions':return sessions;case 'has_key':return true;case 'local_status':return {available:false,message:'Local model unavailable'};case 'save_session':return null;default:return null;}}};
  });
  await page.goto('http://127.0.0.1:1420/');
  await page.getByText('Quiet Study Spaces').first().waitFor();
  await page.waitForTimeout(900); await page.screenshot({path:'docs/screenshots/overview.png'});
  await page.getByRole('button',{name:/^Practice/}).click();
  await page.waitForTimeout(900); await page.screenshot({path:'docs/screenshots/practice.png'});
  await page.getByRole('button',{name:/^History/}).click();
  await page.waitForTimeout(900); await page.screenshot({path:'docs/screenshots/history.png'});
  await page.getByRole('button',{name:/^Settings/}).click();
  await page.waitForTimeout(900); await page.screenshot({path:'docs/screenshots/settings.png'});
}



