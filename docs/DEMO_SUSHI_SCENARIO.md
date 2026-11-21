# Cenário Demo — Sakura Sushi Lyon SAS (França, EUR · €40.000,00 TTC)

## 1. Premissa do Cenário
- **Empresa fictícia**: `Sakura Sushi Lyon SAS` (Lyon, França — Moeda base `EUR`).
- **Mês de referência**: `2026-11`.
- **Meta de faturamento mensal líquido**: **€40.000,00 TTC** após deduções de cancelamento/nota de crédito.
- **Finalidade**: Permitir explorar painel de tesouraria/arrecadação, faturas multi-canal, conciliação SEPA parcial, lotes de estoque com validade, e simulação interativa de compras e vendas por receita **100% em memória na sessão demo** (sem gravar no Firebase e sem consumir tokens de IA).

## 2. Composição do Faturamento Mensal (`2026-11`)
O cálculo `computeMonthlySalesChannelBreakdown(invoices, '2026-11', 'EUR')` soma todas as faturas `income` emitidas no mês de referência e subtrai notas de crédito (`documentKind === 'credit_note'` / valor negativo):

| Canal / Documento | Peças | Estado / Caixa | Valor TTC (EUR) |
|---|---|---|---:|
| **Salão / Sur place** (`dine_in`) | `VTE-2026-1101` (€10.560,00) + `VTE-2026-1102` (€9.900,00) | Conciliadas SEPA (`04/11` e `15/11`) | **€20.460,00** |
| **Retirada / À emporter** (`takeaway`) | `VTE-2026-1103` (€6.600,00) + `VTE-2026-1104` (€3.290,00) | Q1 conciliada (`07/11`); Part-Dieu em aberto | **€9.890,00** |
| **Entrega / Livraison** (`delivery`) | `VTE-2026-1105` (€7.150,00) + `VTE-2026-1106` (€3.350,00) | Q1 conciliada (`12/11`); Confluence em aberto | **€10.500,00** |
| **Subtotal bruto positivo (`2026-11`)** | 6 faturas de venda | — | **€40.850,00** |
| **Nota de crédito cliente (`AV-2026-110`)** | Devolução parcial entrega (`2026-11-13`) | Paga (`paidAt: 2026-11-13`) | **-€850,00** |
| **Faturamento mensal líquido (`2026-11`)** | Soma líquida final | **Fecha em €40.000,00 TTC** | **€40.000,00** |

### Separação rigorosa sem dupla contagem
- **Faturado líquido do mês (`2026-11`)**: `€40.000,00`
- **Efetivamente recebido em caixa (`2026-11`)**: `€33.360,00` (`€10.560 + €9.900 + €6.600 + €7.150 − €850`)
- **Em aberto (pendente de recebimento)**: `€6.640,00` (`€3.290 + €3.350`)
- Os movimentos bancários SEPA **nunca são somados sobre as faturas** (`computeExpenseVsCollectedHistory` consulta `matchedInvoiceId` apenas para atribuir a data confirmada de recebimento à fatura correspondente).

## 3. Compras, Fornecedores, Notas de Crédito e Extrato SEPA
- **Despesas `2026-11` (líquido €8.136,39 TTC)**:
  - `MA-2026-1102`: Marée Atlantique Boulogne SAS — 180 kg Salmão Fresco (`€3.703,05` TTC, TVA 5,5% ilustrativa, conciliada SEPA).
  - `KI-2026-408`: Koshihikari Imports Marseille — 240 kg Arroz Shari + 80 pct Algas Nori (`€1.527,64` TTC, TVA 5,5% ilustrativa, paga em `06/11`).
  - `EP-2026-771`: EcoPack Lyon SARL — 1.200 un Embalagens Kraft (`€648,00` TTC, TVA 20% ilustrativa, pendente).
  - `AV-MA-2026-09`: Nota de crédito fornecedor Marée Atlantique (`-€211,00` TTC, devolução cadeia fria).
  - `MA-2026-1189`: Marée Atlantique Boulogne SAS — 120 kg Salmão (`€2.468,70` TTC, pendente aguardando conciliação com `tx-sushi-06`).
- **Despesa `2026-10`**: `LEF-2026-1028` Lyon Énergie & Froid (`€1.080,00` TTC, conciliada em `28/10`).
- **Extrato SEPA parcial (`createDemoBankTransactions`)**: 6 linhas já conciliadas + 3 por conciliar (`tx-sushi-07` `+€3.290,00` vs `VTE-2026-1104`, `tx-sushi-06` `-€2.468,70` vs `MA-2026-1189`, `tx-sushi-08` `-€42,50` comissão bancária sem fatura).

## 4. Lotes de Inventário & Simulador de Compras / Receitas
- `SKU-SALMON-01` (Salmão Fresco): `12 kg` (`min 10 / max 40`), `LOT-SAL-2611A`, validade `2026-11-21` (alerta de vencimento próximo).
- `SKU-RICE-02` (Arroz Shari): `45 kg` (`min 20 / max 120`), `LOT-RIZ-2609B`, validade `2027-06-30`.
- `SKU-NORI-03` (Algas Nori): `8 pct` (`min 12 / max 40`), `LOT-NOR-2610C`, validade `2027-03-15` (alerta de estoque baixo).
- `SKU-PACK-04` (Embalagens Kraft): `180 un` (`min 100 / max 600`), `LOT-EMB-2611D`, validade `2028-01-31`.
- **Receitas (`SUSHI_DEMO_RECIPES`)**:
  - `Plateau Saumon Signature (18 pcs)` (`€22,00` TTC): `0,25 kg` salmão + `0,20 kg` arroz + `0,06 pct` nori + `1 un` embalagem.
  - `Menu Maki & Nigiri Duo (14 pcs)` (`€16,00` TTC): `0,15 kg` salmão + `0,18 kg` arroz + `0,08 pct` nori + `1 un` embalagem.
  - `Grand Plateau Traiteur (60 pcs)` (`€78,00` TTC): `0,90 kg` salmão + `0,75 kg` arroz + `0,24 pct` nori + `2 un` embalagens.
- **Proteção de estoque insuficiente**: vendas que excedam qualquer ingrediente exibem o défice exato e bloqueiam o botão de registo (`applySimulatedSaleToDemoState` lança `insufficient_stock`).
- **Reset reversível**: botão **Repor Cenário Demo** restaura instantaneamente as faturas (`€40.000,00` TTC), lotes e extrato bancário iniciais.

## 5. Isenção Fiscal
Todas as alíquotas de TVA apresentadas (`10%`, `5,5%`, `20%`) são **estritamente ilustrativas** para simulação contábil na demonstração e **não constituem validação fiscal ou declaração legal oficial**.
