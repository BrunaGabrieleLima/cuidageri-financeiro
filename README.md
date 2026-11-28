# CuidaGeri Financeiro — versão web 0.5

## 1. Supabase (mesmo projeto do CuidaGeri)
Faça backup e revise as políticas existentes de storage.objects: políticas permissivas genéricas podem permitir acesso ao novo bucket. Confirme que fin-private não existe ou é privado. Execute schema.sql no SQL Editor. Em Authentication > Users copie o UUID da sua conta administrativa (não a senha). Execute separadamente o INSERT comentado no final do SQL, substituindo UUID-DO-ADMIN. Não conceda acesso financeiro às cuidadoras. Nesta versão os papéis curadora e pagador têm leitura integral; habilite somente administrador até definir acessos granulares. O login usa Google OAuth, com a identidade existente vinculada ao usuário administrativo. Não crie outro usuário. Não altere configurações globais do Auth do CuidaGeri. O projeto usa a URL e chave publicável já presentes no código original; nunca use service_role no navegador.

## 2. GitHub e Vercel
Crie repositório privado cuidageri-financeiro. Extraia o ZIP e envie os arquivos da pasta (incluindo package.json, vercel.json, schema.sql e .gitignore) para a raiz. Não envie documentos privados. Na Vercel: Add New Project > Import repositório > framework Vite > Deploy. Build npm run build, saída dist. Não requer Python. Teste login e acesso negado com usuário sem papel. Antes de importar documentos, verifique RLS de tabelas e Storage com duas contas distintas e confirme que nenhuma política anterior permite acesso ao bucket. Não use documentos reais antes desses testes.

## 3. Importação
Importe a planilha primeiro; só abas mensais com nomes reconhecidos, exclui cópias; linhas entre DESPESAS FIXAS e DESPESAS TOTAIS; valor da coluna C, inclusive vazios. Reimportação ignora mesma aba/linha, não atualiza correções. Depois ZIP WhatsApp; o navegador processa localmente e envia registros e anexos ao Supabase separadamente. Limite local de ZIP 120 MB; limite expandido 500 MB (checagem preliminar pelos metadados JSZip); limites do Supabase podem ser menores por arquivo. Use apenas exportações próprias confiáveis. Importação não é atômica: pode parar parcialmente; reenvie o mesmo ZIP para completar. Arquivos deduplicados por SHA-256; nomes alternativos preservados. Mídia oculta não necessariamente é comprovante. Horários do WhatsApp preservados sem fuso. Não há OCR, transcrição, Google Drive, IA, conciliação automática ou auditoria completa. Consulta de plantões é somente leitura, últimos 100, depende das políticas care_* existentes. Não há sincronização de pagamentos. Não há PWA ainda.

## 4. Validação
Código JS verificado sintaticamente. Build e integração com Supabase/Vercel precisam ser testados em ambiente autorizado. Não foram feitas alterações no banco existente. Não inclua dados reais até confirmar segurança. A interface ainda não passou por teste visual em navegador.

## Identidade visual v0.3
Paleta verde-petroleo, dourado suave e neutros; marca financeira propria em SVG, login e navegacao responsiva. Sem alteracoes no schema ou nas regras de negocio.

## Identidade final v0.4
Símbolo aprovado com três barras alinhadas, subtítulo com espaçamento moderado, linha próxima e slogan afastado. Ícones em public/ para inclusão no build Vite. Sem alteração no SQL ou nas funcionalidades.

## Login Google v0.5
O schema e as permissões já instaladas não precisam ser executados novamente. Após publicar na Vercel, adicione a URL exata do novo site (com barra final) em Supabase > Authentication > URL Configuration > Redirect URLs. Preserve Site URL e todos os redirecionamentos anteriores. Use a conta Google já vinculada. Teste com a administradora e, com autorização, com conta sem papel financeiro. Não importe dados reais até validar acesso negado ao banco e Storage.
