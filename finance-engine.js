export const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toUpperCase();
export const rules=[
 ['Mercado Mgraças','Alimentação / Supermercado',/MERCAD(?:INHO|O)\s*M\s*GRACAS|MGRACAS/],['Feira','Alimentação / Feira',/FEIRA SEMANAL|FEIRA QUINZENAL|HORTIFRUTI/],['Água José Lenine','Alimentação / Água mineral',/JOSE LENINE|JOSE L F PEREIRA/],['SulAmérica','Saúde / Plano de saúde',/SUL\s*AMERICA|SULEMERICA/],['Bradesco','Saúde / Plano de saúde',/BRADESCO/],['Farmácia','Saúde / Medicamentos',/PAGUE MENOS|DROGASIL|DULOXETINA|REMEDIOS|MEDICAMENTOS/],['Camila','Saúde / Sessões',/\bCAMILA\b/],['Clínica Florense','Saúde / Clínica',/FLORENSE/],['Exame','Saúde / Exames',/\bEXAMES?\b/],['Condomínio','Moradia / Condomínio',/CONDOMINIO/],['Claro Móvel','Moradia / Telefonia',/CLARO MOVEL/],['Claro Residencial','Moradia / Telecomunicações',/CLARO RESIDENCIAL/],['Claro','Moradia / Telecomunicações',/\bCLARO\b/],['Ultragaz','Moradia / Gás',/ULTRAGAZ|BAHIANA DISTR GAS/],['IPTU','Impostos / IPTU',/\bIPTU\b|PREFEITURA DA CIDADE DO R/],['Bombeiros','Impostos / Taxas',/BOMBEIROS/],...['Glória','Joseilma','Luciene','Luzinete','Vandise','Juliana','Michelle'].map(n=>[n,'Departamento pessoal / Cuidadoras',new RegExp('\\b'+normalize(n)+'\\b')]),['Ajuda de custo','Movimentações / Ajuda de custo',/AJUDA DE CUSTO/],['Bruna','Movimentações / Revisar finalidade',/\bBRUNA\b/],['Corte de cabelo','Despesas pessoais / Higiene',/CORTE DE CABELO/]];
export function classify(s){let hits=rules.filter(r=>r[2].test(normalize(s)));return hits.length?{description:hits[0][0],category:hits[0][1]}:{description:'',category:'A classificar'}}
const amountPattern='(?:R\\$\\s*)?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+),\\d{2}';
const cents=s=>Math.round(Number(String(s).replace(/R\$|\s|\./g,'').replace(',','.'))*100);
const iso=s=>{let m=s?.match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?`${m[3]}-${m[2]}-${m[1]}`:''};
export function parseReceipt(raw){
 const t=normalize(raw).replace(/[\x00-\x08\x0b-\x1f]/g,'').replace(/\u00a0/g,' ').split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean).join('\n');
 const flat=t.replace(/\s+/g,' '), review=(reason,state='review')=>({state,reason});
 if(/AGENDAMENTO|PAGAMENTO AGENDADO|PIX AGENDADO|QUITACAO DEPENDERA/.test(flat))return review('Agendado — aguardando quitação','scheduled');
 if(/PIX REJEITADO|NAO EFETUADO|PAGAMENTO REJEITADO|CODIGO DE BARRAS (?:INVALIDO|INCORRETO)|LIMITE DIARIO|ERRO NOS PARAMETROS/.test(flat))return review('Tentativa rejeitada ou com erro','rejected');
 if(/DEVOLUCAO PIX|PIX RECEBIDO/.test(flat))return review('Devolução ou recebimento — revisar','adjustment');
 let a,d,beneficiary,method,tx;
 const field=(label)=>t.match(new RegExp('(?:^|\\n)'+label+'\\s*:?\\s*([^\\n]+)'))?.[1]?.trim();
 const val=label=>flat.match(new RegExp(label+'\\s*:?\\s*('+amountPattern+')'))?.[1];
 const date=label=>iso(flat.match(new RegExp(label+'\\s*:?\\s*(\\d{2}/\\d{2}/\\d{4})'))?.[1]);
 let modern=flat.match(new RegExp('COMPROVANTE BB\\s+('+amountPattern+')\\s+(\\d{2}/\\d{2}/\\d{4})'));
 if(!modern){let m=flat.match(new RegExp('COMPROVANTE BB\\s+(?:PIX ENVIADO|PIX - QR CODE|PAGAMENTO DE BOLETO)\\s+('+amountPattern+')\\s+(\\d{2}/\\d{2}/\\d{4})'));if(m)modern=m;}
 if(modern&&/PAGAMENTO DE BOLETO|PIX ENVIADO|PIX - QR CODE/.test(flat)){
 method=/PAGAMENTO DE BOLETO/.test(flat)?'Boleto':'PIX';a=cents((method==='Boleto'&&val('VALOR COBRADO'))||modern[1]);d=iso(modern[2]);beneficiary=field('BENEFICIARIO FINAL')||field('RECEBEDOR')||field('BENEFICIARIO');
 }else if(/COMPROVANTE DE PAGAMENTO DE TITULOS|COMPROVANTE DE PAGAMENTO.*CODIGO DE BARRAS/.test(flat)&&/BANCO DO BRASIL|SISBB/.test(flat)){
 method='Boleto';a=cents(val('VALOR COBRADO')||val('VALOR TOTAL')||'');d=date('DATA DO PAGAMENTO');beneficiary=field('BENEFICIARIO FINAL')||field('BENEFICIARIO')||field('CONVENIO');
 }else if(/TRANSFERENCIA ENTRE CONTAS CORRENTES/.test(flat)){
 method='Transferência';a=cents(val('VALOR')||'');d=date('DATA');beneficiary=t.split('FAVORECIDO')[1]?.match(/CLIENTE:\s*([^\n]+)/)?.[1];
 }else if(/CAIXA/.test(flat)&&/PIX/.test(flat)&&/EFETIVADO|REALIZADO COM SUCESSO/.test(flat)){
 method='PIX';a=cents(val('VALOR(?: DO PIX| DA TRANSACAO)?')||'');d=iso(flat.match(/\d{2}\/\d{2}\/\d{4}/)?.[0]);beneficiary=t.match(/(?:DESTINATARIO|RECEBEDOR|FAVORECIDO)\s*:?\s*(?:NOME\s*:?\s*)?([^\n]+)/)?.[1];
 }else return review(t.length<30?'Sem texto legível — requer OCR':'Formato de pagamento não reconhecido');
 tx=flat.match(/\bID(?: DA TRANSACAO)?\s*:\s*(E[A-Z0-9]{20,})/)?.[1]||flat.match(/(?:AUTENTICACAO SISBB|NR\.?\s*AUTENTICACAO)\s*:?\s*([A-F0-9.]{12,})/)?.[1];
 const missing=[!a&&'valor',!d&&'data',!beneficiary&&'beneficiário',!tx&&'autenticação/ID'].filter(Boolean);if(missing.length)return {...review('Campo não reconhecido: '+missing.join(', ')),amount:a?a/100:null,date:d,beneficiary,method};
 let c=classify(beneficiary);return {state:'recognized',amount:a/100,date:d,method,beneficiary:beneficiary.trim(),transaction:tx,description:c.description||beneficiary.trim(),category:c.category};
}
export function requests(messages){let sorted=[...messages].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)),out=[];for(let m of sorted){if(!/BRUNA/.test(normalize(m.author))||m.hidden||m.attachment)continue;let t=normalize(m.body);if(/PROPONHO|DEVOLVEU|NAO FOI PAG|RETIREI|LIMITE DIARIO|CODIGO DA ERRO|COMPROVANTE|FALTA EU MANDAR/.test(t))continue;let vals=[...t.matchAll(new RegExp(amountPattern,'g'))];let c=classify(t);if(vals.length===1&&c.description&&t.length<200){out.push({...c,id:m.id,date:m.date.slice(0,10),amount:cents(vals[0][0])/100});}else if(vals.length===1&&!c.description&&t.length<35){let near=sorted.filter(n=>n.author===m.author&&!n.hidden&&!n.attachment&&Math.abs(new Date(n.date)-new Date(m.date))<=120000&&n.id!==m.id&&n.body.length<90).map(n=>classify(n.body)).filter(x=>x.description);let distinct=[...new Map(near.map(x=>[x.description,x])).values()];if(distinct.length===1)out.push({...distinct[0],id:m.id,date:m.date.slice(0,10),amount:cents(vals[0][0])/100});}else if(c.description&&vals.length>1){let totals=[...t.matchAll(new RegExp('TOTAL A PAGAR[\\s*:\\n]*('+amountPattern+')','g'))];if(totals.length===1)out.push({...c,id:m.id,date:m.date.slice(0,10),amount:cents(totals[0][1])/100,complex:true});}}
 return out;}
export function matchReceipt(r,req){let candidates=req.filter(q=>q.amount===r.amount&&Math.abs(new Date(q.date)-new Date(r.date))<=7*86400000);let same=candidates.filter(q=>q.description===r.description||(r.description==='Claro'&&q.description.startsWith('Claro '))); return same.length===1&&!same[0].complex?same[0]:null;}
