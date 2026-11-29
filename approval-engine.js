import {normalize, classify, matchReceipt} from './finance-engine.js';
const clean=s=>normalize(s).replace(/[^A-Z0-9]/g,'');
const cents=v=>Math.round(Number(v)*100);
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const trusted=/^(Mercado Mgraças|Água José Lenine|SulAmérica|Bradesco|Farmácia|Clínica Florense|Condomínio|Claro Móvel|Claro Residencial|Claro|Ultragaz|IPTU|Bombeiros)$/;
export function assessApprovals(records,req,eligibleIds){
 const recognized=records.filter(x=>x.result.state==='recognized');
 const out=new Map(), matches=new Map(), txs=new Map(), fingerprints=new Map();
 const fp=r=>[r.date,cents(r.amount),clean(r.beneficiary)].join('|');
 for(const row of recognized){const r=row.result,k=clean(r.transaction);if(k)txs.set(k,(txs.get(k)||0)+1);const f=fp(r);fingerprints.set(f,(fingerprints.get(f)||0)+1);const q=matchReceipt(r,req);if(q)matches.set(q.id,(matches.get(q.id)||0)+1);}
 for(const row of recognized){const r=row.result,q=matchReceipt(r,req),c=classify(r.beneficiary),reasons=[];
 if(!eligibleIds.has(row.document_id))reasons.push('Origem do documento não confirmada');
 if(!['PIX','Boleto'].includes(r.method)||r.ocr)reasons.push('Modalidade especial ou OCR');
 if(!Number.isFinite(r.amount)||r.amount<=0||!validDate(r.date)||!r.beneficiary||! /^(?:E[A-Z0-9]{20,}|[A-F0-9]{16})$/.test(clean(r.transaction)))reasons.push('Dados bancários incompletos');
 if((txs.get(clean(r.transaction))||0)>1||fingerprints.get(fp(r))>1)reasons.push('Possível duplicidade');
 if(r.excluded||/MOVIMENTACOES|AJUDA DE CUSTO|REEMBOLSO|COMPLEMENTO|CARTAO|OUROCARD/.test(normalize([r.category,r.description,r.beneficiary].join(' '))))reasons.push('Finalidade ou movimentação especial');
 const nearby=req.filter(s=>Math.abs(Date.parse(s.date)-Date.parse(r.date))<=7*86400000&&(s.description===r.description||(r.description==='Claro'&&s.description.startsWith('Claro '))));
 if(q&&matches.get(q.id)!==1)reasons.push('Solicitação associada a mais de um pagamento');
 if(nearby.some(s=>s.complex)||(!q&&nearby.some(s=>cents(s.amount)!==cents(r.amount)))||(!q&&nearby.length>1))reasons.push('Solicitações divergentes ou ambíguas');
 if(!trusted.test(c.description)||c.category!==r.category||c.description!==r.description)reasons.push('Finalidade não reconhecida com segurança');
 if(r.description==='Claro'||r.description==='IPTU')reasons.push('Serviço ou parcela a distinguir');
 const duplicate=reasons.includes('Possível duplicidade');
 const manual=row.reviewed&&r.approval_type!=='automatic';
 const status=manual?'manual':reasons.length?'pending':'automatic';
 out.set(row.document_id,{status,reasons,duplicate,match:q&&matches.get(q.id)===1&&!reasons.length?q:null});
 }
 return out;
}
