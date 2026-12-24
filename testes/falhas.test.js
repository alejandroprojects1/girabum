// falhas que já aconteceram e não podem voltar: node testes/falhas.test.js
const {chromium}=require('playwright');const D = require('path').join(__dirname, '..'); let ruins = 0
const ok = (c, m) => { console.log(c ? 'ok    ' : 'FALHOU', m); if (!c) ruins++ }
;(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']})
const nova=async(cfg)=>{const c=await b.newContext({viewport:{width:1280,height:720}});const p=await c.newPage();p.e=[];p.on('pageerror',x=>p.e.push(x.message))
await p.addInitScript(cfg=>{if(cfg)localStorage.setItem('girabum',cfg);window.pad=Array(10).fill(false);window.tem=true;navigator.getGamepads=()=>tem?[{index:0,id:'x',connected:true,buttons:pad.map(v=>({pressed:v,value:+v}))}]:[null]},cfg)
await p.goto('file://'+D+'/index.html');await p.waitForTimeout(700);return p}
const T=p=>p.evaluate(()=>Girabum.tela),L=p=>p.evaluate(()=>document.querySelector('#virar').dataset.lado)
await Promise.all([
async()=>{const p=await nova();await p.click('.b-controle');await p.click('#comecar');await p.click('#ajuste .b-casa');await p.waitForTimeout(700);await p.keyboard.press('1');await p.waitForTimeout(100);ok(await T(p)==='discos','sair no meio do ajuste não prende os botões')},
async()=>{const p=await nova();await p.keyboard.press('1');await p.waitForTimeout(700);await p.keyboard.down('2');await p.waitForTimeout(400);await p.click('#virar');await p.waitForTimeout(1000);ok(await L(p)==='1','virar na tela com um botão seguro vira uma vez só');await p.keyboard.up('2')},
async()=>{const p=await nova();await p.keyboard.press('1');await p.waitForTimeout(700);await p.evaluate(()=>{pad[1]=true});await p.waitForTimeout(200);await p.evaluate(()=>{tem=false});await p.waitForTimeout(1200);ok(await L(p)==='0','cabo solto com botão apertado não vira o disco')},
async()=>{const p=await nova('{"cores":["x","amarelo"],"ritmo":9,"pad":null,"teclas":null}');await p.keyboard.press('1');await p.waitForTimeout(700);await p.keyboard.press('1');await p.waitForTimeout(500);ok(await T(p)==='jogo'&&!p.e.length,'dados guardados estragados não travam o jogo')},
async()=>{const p=await nova('{"ritmo":1}');await p.keyboard.press('1');await p.waitForTimeout(700);await p.keyboard.press('1');await p.waitForFunction(()=>Girabum.J&&Girabum.J.fase==='joga');await p.evaluate(()=>{Girabum.J.voltas=11});await p.waitForFunction(()=>Girabum.J.fase==='festa',null,{timeout:25000});await p.waitForTimeout(300);const n=await p.evaluate(()=>document.querySelectorAll('.perso.espera').length);ok(!n,'na festa a banda inteira aparece')},
async()=>{const p=await nova();await p.keyboard.press('1');await p.waitForTimeout(700);const r=await p.evaluate(()=>{const e=new MouseEvent('contextmenu',{cancelable:true,bubbles:true});document.querySelector('#estante button').dispatchEvent(e);return e.defaultPrevented});ok(r,'dedo parado não abre o menu do navegador')},
].map(f=>f()));await b.close(); console.log(ruins ? ruins + ' falha(s)' : 'tudo certo'); process.exit(ruins ? 1 : 0)})()
