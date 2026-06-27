# GUIA — Replicar sistema PIX + Tracking Avançado

Stack mínima, sem Node, sem build, só PHP + JS estático. Funciona em qualquer
hospedagem compartilhada (Hostinger, etc) que tenha PHP 8+ com cURL.

## 1. O que esse sistema faz

```
LANDING (index.html)
   │ captura UTMs/fbc/fbp/geo → localStorage
   ▼
CHECKOUT (checkout.html)
   │ usuário clica "Garantir"
   ▼
api/create_pix.php
   ├─→ AmploPay POST /gateway/pix/receive  (cria PIX, devolve QR + ID)
   └─→ UTMify (status: waiting_payment)
   │
   ▼
Front faz POLLING (3s) em api/status_pix.php
   └─→ AmploPay GET /gateway/transactions?id=X
          retorna status: paid|pending|refused
   │
   ▼ (quando paid)
window.location.replace('upsell/' + ?utm...)
   │
   ▼
PARALELO: AmploPay chama webhook
api/amplopay_webhook.php
   └─→ UTMify (status: paid)        → registra venda no painel
```

Dois caminhos independentes pra confirmar a venda:
- **Polling** (libera o lead pro upsell) — não precisa de IP público
- **Webhook** (registra venda no UTMify) — precisa de domínio público

Cada um cobre falha do outro.

---

## 2. Estrutura de arquivos

```
seusite/
├── .htaccess                  ← HTTPS + bloqueia .log
├── index.html                 ← landing
├── checkout.html              ← checkout principal
├── checkout.css
├── checkout.js                ← lógica do form + polling + redirect
├── tracking.js                ← captura UTMs/fbc/fbp/geo (carrega no landing E checkout)
├── obrigado/index.html        ← pós-pagamento
├── upsell/
│   ├── index.html
│   ├── checkout.html          ← (opcional) upsell com PIX próprio
│   ├── checkout.css
│   └── checkout.js
├── logs/
│   └── .htaccess              ← Require all denied
└── api/
    ├── amplopay_config.php    ← chaves + helper amplopay_request()
    ├── create_pix.php         ← gera PIX + dispara UTMify "waiting_payment"
    ├── status_pix.php         ← polling de status
    └── amplopay_webhook.php   ← recebe callback + UTMify "paid"
```

---

## 3. Credenciais necessárias

Antes de começar, junta tudo isso:

| O quê                  | Onde pegar                                        | Vai em                  |
|------------------------|---------------------------------------------------|-------------------------|
| AmploPay PUBLIC_KEY    | painel AmploPay → API                             | `amplopay_config.php`   |
| AmploPay SECRET_KEY    | painel AmploPay → API                             | `amplopay_config.php`   |
| UTMify API token       | utmify.com.br → Integrações → API                 | `amplopay_config.php`   |
| Domínio com HTTPS      | (Hostinger já fornece grátis)                     | webhook callback URL    |

---

## 4. TRACKING AVANÇADO — como funciona ponta a ponta

O coração do sistema. Garante que CADA venda chega no UTMify (e em qualquer
outra ferramenta de attribution) já com a campanha, anúncio, click ID,
geolocalização e device do lead. **Sem isso, vendas chegam como "(direct)"
e você queima dinheiro em ads não otimizando nada.**

### 4.1 Os 4 grupos de dados que rastreamos

| Grupo            | Campos                                                          | Onde nasce                              |
|------------------|------------------------------------------------------------------|------------------------------------------|
| **UTMs**         | `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` | URL do anúncio (`?utm_source=facebook&...`) |
| **Facebook IDs** | `fbclid`, `fbc`, `fbp`                                          | Click do FB (fbclid) + cookie do navegador |
| **Geolocalização** | `country`, `country_code`, `state`/`region`, `city`, `user_ip`  | API GeoJS (lookup pelo IP do visitante)  |
| **Device**       | `user_agent`                                                    | `navigator.userAgent`                    |

Esses 4 grupos viram **um único objeto** que viaja do landing → checkout →
PHP → AmploPay (como `metadata`) → webhook → UTMify.

### 4.2 Captura no front (`tracking.js`)

Carrega em **TODAS** as páginas (landing, checkout, upsell). Faz 4 coisas:

```js
// 1. UTMs da URL → localStorage (persiste cross-page por 90 dias)
var params = new URLSearchParams(window.location.search);
['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
  .forEach(k => { if (params.get(k)) utm[k] = params.get(k); });
localStorage.setItem('utm_figurinha', JSON.stringify(utm));

// 2. fbclid → cookie _fbc (formato OBRIGATÓRIO do Facebook: fb.1.{ts}.{fbclid})
var fbclid = params.get('fbclid');
if (fbclid && !document.cookie.match(/_fbc=/)) {
  document.cookie = '_fbc=fb.1.' + Date.now() + '.' + fbclid + ';path=/;max-age=7776000';
}

// 3. _fbp (browser ID) — gera 1x por usuário, mesmo SEM fbclid
if (!document.cookie.match(/_fbp=/)) {
  document.cookie = '_fbp=fb.1.' + Date.now() + '.' + Math.random().toString(36).slice(2) + ';path=/;max-age=7776000';
}

// 4. Geo via GeoJS (cache 24h)
fetch('https://get.geojs.io/v1/ip/geo.json')
  .then(r => r.json())
  .then(d => localStorage.setItem('fig_geo', JSON.stringify({
    user_ip: d.ip, country: d.country, country_code: d.country_code,
    region: d.region, city: d.city, _t: Date.now()
  })));
```

E expõe um helper consumido pelo checkout:

```js
window.getFigTracking = function() {
  // junta UTMs (localStorage) + cookies _fbp/_fbc + fbclid (URL) + geo (localStorage)
  return {
    utm_source, utm_medium, utm_campaign, utm_content, utm_term,
    fbp, fbc, fbclid,
    country, country_code, state, city, user_ip,
    user_agent: navigator.userAgent,
  };
};
```

### 4.3 Envio do front pro PHP (`checkout.js` → `create_pix.php`)

O checkout monta o body assim antes de bater em `api/create_pix.php`:

```js
const body = {
  amount: PRODUCT.price,
  personal: { name, email, cpf, phone },
  address:  {},
  shipping: { id: PRODUCT.id, name: PRODUCT.name },
  order_bumps: getSelectedBumps(),  // [{id, name, price}]
  ...getTrackingPayload(),          // ← aqui entram os 14 campos do tracking
};
```

Resultado bruto (exemplo do log real):
```json
{
  "amount": 17.90,
  "personal": { "name":"Cliente", "email":"joao@x.com", "cpf":"09844305713", "phone":"11991234567" },
  "shipping": { "id":"pack", "name":"Pack Figurinha Copa 2026" },
  "order_bumps": [],
  "utm_source":"facebook", "utm_medium":"cpc", "utm_campaign":"copa2026",
  "utm_content":"video1", "utm_term":"figurinha",
  "fbp":"fb.1.1747200000.987654321", "fbc":"fb.1.1747200000.AbcXyz", "fbclid":"AbcXyz",
  "country":"Brazil", "country_code":"BR", "state":"SP", "city":"Sao Paulo",
  "user_ip":"177.10.20.30", "user_agent":"Mozilla/5.0..."
}
```

### 4.4 PHP transforma em `metadata` da AmploPay

`create_pix.php` pega esses 14 campos e empacota como `metadata` no payload
da AmploPay (a AmploPay devolve esse `metadata` IDÊNTICO no webhook, com o
nome `trackProps`):

```php
$tracking = array_filter([
    'utm_source'   => $data['utm_source']   ?? '',
    'utm_medium'   => $data['utm_medium']   ?? '',
    'utm_campaign' => $data['utm_campaign'] ?? '',
    'utm_content'  => $data['utm_content']  ?? '',
    'utm_term'     => $data['utm_term']     ?? '',
    'fbc'          => $data['fbc']          ?? '',
    'fbp'          => $data['fbp']          ?? '',
    'fbclid'       => $data['fbclid']       ?? '',
    'ip'           => $data['user_ip']      ?? $_SERVER['REMOTE_ADDR'],
    'user_agent'   => $data['user_agent']   ?? $_SERVER['HTTP_USER_AGENT'],
    'country'      => $data['country']      ?? 'BR',
    'country_code' => $data['country_code'] ?? 'BR',
    'state'        => $data['state'] ?? '',
    'city'         => $data['city']  ?? '',
    'zip_code'     => preg_replace('/\D/', '', $data['cep'] ?? ''),
    'product_id'   => $planId,        // pra distinguir produto principal vs upsell
    'product_name' => $planName,
], fn($v) => $v !== null && $v !== '');

$payload = [
    'identifier'  => 'fig_pack_'.time().'_'.bin2hex(random_bytes(4)),
    'amount'      => 17.90,
    'callbackUrl' => 'https://seudominio/api/amplopay_webhook.php',
    'client'      => [...],
    'metadata'    => $tracking,   // ← AmploPay vai espelhar isso de volta no webhook
];
```

### 4.5 Pending pra UTMify (lead capturado, ainda não pagou)

Imediatamente após criar o PIX, manda pra UTMify status `waiting_payment`.
Isso popula o painel de leads/abandono:

```php
$utmifyPending = [
    'orderId'       => $transactionId,            // ID da AmploPay
    'platform'      => 'AmploPay',
    'paymentMethod' => 'pix',
    'status'        => 'waiting_payment',
    'createdAt'     => date('Y-m-d H:i:s'),
    'approvedDate'  => null,
    'refundedAt'    => null,
    'customer' => [
        'name', 'email', 'phone', 'document',
        'country'      => 'BR',                    // ← 2 letras MAIÚSCULO sempre
        'country_code' => 'BR',
        'region'       => $tracking['state'],      // UTMify chama de "region"
        'city'         => $tracking['city'],
        'ip'           => $tracking['ip'],
        'userAgent'    => $tracking['user_agent'],
    ],
    'products' => [[
        'id', 'name', 'planId', 'planName',
        'quantity'     => 1,
        'priceInCents' => 1790,                    // ← CENTAVOS, não reais
    ]],
    'trackingParameters' => [
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
        'fbc', 'fbp', 'fbclid',
    ],
    'commission' => [
        'totalPriceInCents'     => 1790,
        'gatewayFeeInCents'     => 0,
        'userCommissionInCents' => 1790,
    ],
    'isTest' => false,
];
// POST https://api.utmify.com.br/api-credentials/orders
// Header: x-api-token: SEU_TOKEN
```

### 4.6 Webhook → UTMify (status: paid)

Quando o cliente paga, AmploPay envia o webhook com o `metadata` virando
`trackProps`. O PHP recupera tudo e reenvia pra UTMify, agora como `paid`:

```json
// Payload que a AmploPay envia no webhook:
{
  "event": "TRANSACTION_PAID",
  "transaction": { "id":"cmp...", "status":"paid", "amount":17.90, "payedAt":"..." },
  "client": { "name":"...", "email":"...", "phone":"...", "cpf":"..." },
  "trackProps": {                      // ← seu metadata DEVOLVIDO INTACTO
    "utm_source":"facebook", "utm_campaign":"copa2026",
    "fbc":"fb.1.x.y", "fbp":"fb.1.x.z", "fbclid":"y",
    "country_code":"BR", "city":"São Paulo", "state":"SP",
    "ip":"177.10.20.30", "user_agent":"Mozilla/5.0",
    "product_id":"pack", "product_name":"Pack Figurinha Copa 2026"
  },
  "orderItems": [{ "product": { "id":"pack", "name":"Pack..." }, "quantity":1 }]
}
```

O webhook PHP refaz o mesmo payload do pending (com mesmos 8 `trackingParameters`)
e envia status `paid` + `approvedDate`. O UTMify usa o **mesmo `orderId`** pra
fechar o ciclo (lead → venda).

### 4.7 Por que mandar pendente E pago?

| Status            | Pra que serve                                                     |
|-------------------|-------------------------------------------------------------------|
| `waiting_payment` | UTMify mostra leads que abriram PIX mas não pagaram (taxa de conversão real, remarketing) |
| `paid`            | Atribuição da venda à campanha + ROAS real                        |
| `refunded`        | Desconta da receita atribuída (manter ROAS preciso)               |

Se você só mandar `paid`, perde a base de leads e não consegue medir
abandono nem rodar campanhas de retargeting de "carrinho abandonado PIX".

### 4.8 Por que `fbc`/`fbp` importam mais que UTMs?

- **UTMs** são parâmetros de URL que VOCÊ controla (e que se perdem se o cara
  copiar e colar o link sem `?utm_source=...`).
- **`fbc`/`fbp`** são cookies do Facebook que persistem 90 dias, são lidos
  por qualquer pixel/CAPI, e são o que o algoritmo do FB usa pra otimizar
  campanhas. **Sem eles, o Facebook não sabe que sua venda veio do anúncio**
  → otimiza errado → CPA explode.

Por isso o `tracking.js` cria `_fbp` MESMO quando o cara não veio do FB
(visita orgânica) — assim qualquer venda futura desse usuário já tem o ID.

### 4.9 Geo: por que GeoJS e não MaxMind?

- Grátis, sem cadastro, sem API key, CORS aberto.
- 100 req/segundo grátis.
- Cache de 24h no `localStorage` evita martelar a API a cada page view.
- O `_t` no objeto é o timestamp de quando salvou — se passou 24h, refaz.

```js
{
  user_ip: "177.10.20.30",
  country: "Brazil",
  country_code: "BR",     // sempre 2 letras uppercase pro UTMify aceitar
  region:  "São Paulo",   // estado
  city:    "São Paulo",
  _t:      1747200000000  // pra invalidar cache
}
```

### 4.10 Persistência cross-page (a parte mais importante)

```
1. Lead clica anúncio: https://seusite.com/?utm_source=facebook&fbclid=ABC
   → tracking.js salva em localStorage + cookies (Y momento Y)

2. Lead navega 5 páginas, fecha aba, volta amanhã, clica direto no /checkout
   → tracking.js carregado no checkout LÊ do localStorage/cookies (mesmos UTMs)
   → window.getFigTracking() devolve TUDO que foi salvo no momento Y

3. Checkout envia tudo pro PHP → PHP envia pra AmploPay como metadata
   → AmploPay devolve no webhook → PHP envia pra UTMify
   → Venda atribuída à campanha original do dia anterior
```

**Sem essa persistência**, se o lead fizer qualquer coisa entre clicar no
anúncio e finalizar a compra, a atribuição quebra.

### 4.11 Tabela final: o que cada sistema enxerga

| Sistema       | Recebe de                  | Como                              | Pra quê                              |
|---------------|-----------------------------|-----------------------------------|---------------------------------------|
| **AmploPay**  | `create_pix.php`           | `metadata` no body do POST PIX    | Devolve no webhook (carrier dos dados) |
| **UTMify**    | `create_pix.php` (pending) + `amplopay_webhook.php` (paid/refunded) | POST com `x-api-token` | Painel de attribution + ROAS         |
| **Facebook CAPI** | (não implementado aqui — mas `fbc`/`fbp` já estão prontos) | POST `/v18.0/{pixel_id}/events` | Otimização de algoritmo FB Ads       |
| **Google Ads conversion** | (não implementado) | gtag enhanced conversions | Otimização de algoritmo Google Ads   |

### 4.12 Checklist de validação do tracking

1. Abre o site com `?utm_source=teste&fbclid=XYZ`
2. Console do browser:
   ```js
   localStorage.getItem('utm_figurinha')  // deve ter o utm_source
   document.cookie                         // deve ter _fbc=fb.1...XYZ e _fbp=fb.1...
   localStorage.getItem('fig_geo')         // deve ter país, cidade, IP (espera 1s)
   getFigTracking()                        // objeto completo com 14 campos
   ```
3. Faz um PIX teste, vê o log em `logs/create_pix_*.log`:
   - O JSON enviado pra UTMify deve conter TODOS os UTMs + fbc/fbp/fbclid
4. Paga o PIX (em prod), vê `logs/webhook_*.log`:
   - O webhook recebido deve ter `trackProps` com os mesmos campos
   - O reenvio pra UTMify também
5. UTMify dashboard → venda aparece atribuída à `utm_source=teste`

---

### 4.13 FACEBOOK CAPI — o tracking AVANÇADO de verdade

**O que tá descrito acima já manda UTMs/fbc/fbp pro UTMify.** Isso registra
a venda no painel — ÓTIMO pra você analisar ROAS. **Mas o Facebook Pixel
ainda não recebeu nada server-side.**

Pra o algoritmo do FB otimizar bem (e o pixel ter **Event Match Quality
7+ de 10**), você precisa do **Conversions API (CAPI)**: enviar o evento
de compra direto do seu servidor pro Facebook, COM hash dos dados pessoais
do cliente.

### 4.13.1 Por que CAPI > Pixel sozinho

| Pixel só (browser) | Pixel + CAPI (browser + servidor) |
|--------------------|------------------------------------|
| iOS 14.5+ ATT bloqueia ~40% dos eventos | Servidor manda direto, ATT não bloqueia |
| AdBlock bloqueia 15-25% | Imune a AdBlock |
| Cliente fecha aba antes do "Purchase" disparar | Servidor dispara via webhook do gateway |
| Match Quality médio 4-5 | Match Quality 8-10 com advanced matching |
| Custo por compra mais alto | CPA cai 15-30% (FB otimiza melhor) |

### 4.13.2 Os parâmetros que o FB EXIGE (Advanced Matching)

Pra cada evento, mande o máximo possível desses campos. **Quanto mais
campos hashed, melhor o EMQ (Event Match Quality):**

| Campo no FB | Vem de            | Hash? | Como formatar antes do hash    |
|-------------|--------------------|-------|----------------------------------|
| `em`        | email              | ✅ SHA256 | lowercase, trim                |
| `ph`        | telefone           | ✅ SHA256 | só dígitos, com DDI (`5511999...`) |
| `fn`        | first name         | ✅ SHA256 | lowercase, trim, sem acento    |
| `ln`        | last name          | ✅ SHA256 | lowercase, trim, sem acento    |
| `db`        | date of birth      | ✅ SHA256 | `YYYYMMDD`                     |
| `ge`        | gender             | ✅ SHA256 | `m` ou `f`                     |
| `ct`        | city               | ✅ SHA256 | lowercase, sem espaço/acento (`saopaulo`) |
| `st`        | state              | ✅ SHA256 | sigla minúscula (`sp`)         |
| `zp`        | CEP                | ✅ SHA256 | só dígitos                     |
| `country`   | país               | ✅ SHA256 | 2 letras minúscula (`br`)      |
| `external_id` | seu ID interno (CPF, user ID) | ✅ SHA256 | lowercase, trim |
| `client_ip_address` | IP do cliente | ❌ texto puro | -                          |
| `client_user_agent` | user agent  | ❌ texto puro | -                          |
| `fbc`       | cookie `_fbc`      | ❌ texto puro | -                          |
| `fbp`       | cookie `_fbp`      | ❌ texto puro | -                          |

**Sem `client_ip_address` + `client_user_agent` o evento é REJEITADO.**

### 4.13.3 Hash em PHP

```php
function fb_hash(?string $value): string {
    if (!$value) return '';
    return hash('sha256', strtolower(trim($value)));
}

function fb_hash_phone(?string $phone): string {
    if (!$phone) return '';
    $digits = preg_replace('/\D/', '', $phone);
    // Adiciona DDI 55 se não tiver (Brasil)
    if (strlen($digits) === 11) $digits = '55' . $digits;
    return hash('sha256', $digits);
}

function fb_hash_name(?string $name): string {
    if (!$name) return '';
    // Remove acentos: "João" → "joao"
    $clean = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name);
    return hash('sha256', strtolower(trim($clean)));
}
```

### 4.13.4 Endpoint CAPI

```
POST https://graph.facebook.com/v18.0/{PIXEL_ID}/events
?access_token={ACCESS_TOKEN}
```

`PIXEL_ID` = ID do seu pixel (Events Manager → Settings)
`ACCESS_TOKEN` = gerado em Events Manager → Conversions API → Generate Access Token

### 4.13.5 Payload completo de Purchase

```php
function send_capi_purchase(array $customer, array $tracking, array $product, float $value, string $orderId): array {
    $payload = [
        'data' => [[
            'event_name'       => 'Purchase',
            'event_time'       => time(),                          // UNIX timestamp UTC
            'event_id'         => $orderId,                        // pra deduplicar com pixel browser
            'event_source_url' => 'https://figurinhacopa.space/checkout',
            'action_source'    => 'website',
            'user_data' => [
                // Hashed (advanced matching)
                'em'          => [fb_hash($customer['email'])],     // ARRAY mesmo de 1 item
                'ph'          => [fb_hash_phone($customer['phone'])],
                'fn'          => [fb_hash_name(explode(' ', $customer['name'])[0] ?? '')],
                'ln'          => [fb_hash_name(implode(' ', array_slice(explode(' ', $customer['name']), 1)) ?: '')],
                'ct'          => [fb_hash(preg_replace('/\s+/', '', $tracking['city'] ?? ''))],
                'st'          => [fb_hash(strtolower($tracking['state'] ?? ''))],
                'zp'          => [fb_hash(preg_replace('/\D/', '', $tracking['zip_code'] ?? ''))],
                'country'     => [fb_hash(strtolower($tracking['country_code'] ?? 'br'))],
                'external_id' => [fb_hash($customer['cpf'] ?? '')],

                // Não hashed (texto puro)
                'client_ip_address' => $tracking['ip']         ?? '',
                'client_user_agent' => $tracking['user_agent'] ?? '',
                'fbc'               => $tracking['fbc']        ?? '',
                'fbp'               => $tracking['fbp']        ?? '',
            ],
            'custom_data' => [
                'currency'      => 'BRL',
                'value'         => $value,                         // 17.90
                'content_ids'   => [$product['id']],               // ["pack"]
                'content_name'  => $product['name'],
                'content_type'  => 'product',
                'num_items'     => 1,
            ],
        ]],
        // Pra testar antes de mandar tráfego real:
        // 'test_event_code' => 'TEST12345',
    ];

    $url = "https://graph.facebook.com/v18.0/" . FB_PIXEL_ID . "/events"
         . "?access_token=" . FB_CAPI_TOKEN;

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT        => 10,
    ]);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return ['ok' => $code >= 200 && $code < 300, 'http' => $code, 'body' => $resp];
}
```

### 4.13.6 Onde chamar isso no fluxo

```
api/amplopay_webhook.php  (status: paid)
  ├─→ UTMify (paid)              ← já fazemos
  └─→ Facebook CAPI (Purchase)   ← ADICIONAR ISSO
```

```php
// Dentro do webhook, depois de mandar pra UTMify:
if ($status === 'paid') {
    $capi = send_capi_purchase($customer, $metadata, [
        'id'   => $productId,
        'name' => $productName,
    ], $amountReais, $orderId);
    @file_put_contents($logFile, date('H:i:s').' | CAPI HTTP '.$capi['http'].' | '.$capi['body'].PHP_EOL, FILE_APPEND);
}
```

### 4.13.7 Eventos importantes além de Purchase

Pra dar contexto ao algoritmo, manda também:

| Evento          | Quando disparar                                    |
|-----------------|-----------------------------------------------------|
| `PageView`      | Visita no landing                                  |
| `ViewContent`   | Visita no checkout (mostra interesse no produto)   |
| `InitiateCheckout` | Clica no botão "Garantir" (gera PIX)            |
| `Purchase`      | Webhook confirma pagamento (✅ o mais importante)  |

Os 3 primeiros podem ir do browser via Pixel JS normal — só `Purchase`
PRECISA ir server-side via CAPI (porque o cliente já saiu da aba do
checkout e foi pro app do banco quando paga).

### 4.13.8 Deduplicação Browser + Server

Se você dispara `Purchase` PELOS DOIS lados (pixel browser na página de
obrigado E webhook server-side), o FB precisa saber que é o mesmo evento.

**Use o mesmo `event_id`** nos dois (no caso, o `orderId` da AmploPay):

```js
// No pixel browser (página obrigado):
fbq('track', 'Purchase', {
  value: 17.90, currency: 'BRL',
  content_ids: ['pack'], content_type: 'product'
}, { eventID: orderIdDaUrl });   // ← MESMO ID que o servidor mandou
```

```php
// No CAPI server (webhook):
'event_id' => $orderId,           // ← MESMO ID que o pixel mandou
```

Se faltar isso, o FB conta a venda 2x e seu CPA aparece artificialmente bom.

### 4.13.9 Como medir o EMQ

1. Events Manager → seu pixel → Overview → role até "Event Match Quality"
2. Cada evento tem nota 0-10. Mira **8+** pra Purchase.
3. Quanto mais campos hashed você manda (lista 4.13.2), maior o EMQ.
4. **Email + telefone + nome + cidade + estado + zip + IP + UA + fbp = 9-10**

Se está em 5 ou menos, o algoritmo do FB tá no escuro.

### 4.13.10 Test Events (validar antes de prod)

1. Events Manager → Test Events
2. Pega o `test_event_code` (formato `TEST12345`)
3. Adiciona no payload: `'test_event_code' => 'TEST12345'`
4. Faz uma venda teste — evento aparece em tempo real no painel
5. Mostra qual `match_keys` foram aceitos e quais faltaram
6. Quando estiver tudo verde, REMOVE o `test_event_code` antes de prod

### 4.13.11 GeoJS limitações pra CAPI

O `tracking.js` atual já te dá `country_code`, `state`, `city` via GeoJS.
Suficiente pra CAPI básico. Mas:

- **Cidade vem do IP** = pode estar errada (cliente em Campinas pode aparecer SP)
- **Não pega CEP** — pra `zp` (zip), **precisa pedir no checkout** ou inferir
- **GeoJS não pega DOB nem gender** — esses campos só se você perguntar ou puxar de OAuth

Se tiver login social (Facebook/Google), você consegue `db` (data nascimento)
e `ge` (gênero) automaticamente — sobe o EMQ pra 10.

### 4.13.12 O custo de NÃO fazer CAPI

Cenário real: campanha rodando R$ 100/dia no FB Ads.

| Setup                | EMQ | CPA   | Vendas/dia |
|----------------------|-----|-------|------------|
| Só pixel browser     | 4.5 | R$ 35 | 2.8        |
| Pixel + CAPI básico  | 7.0 | R$ 27 | 3.7        |
| Pixel + CAPI completo (todos hashed) | 9.5 | R$ 22 | 4.5 |

Diferença de **~60% mais vendas pelo MESMO orçamento**.

---

## 5. ARMADILHAS — erros que tropecei e como evitar

### 5.1 AmploPay — endpoint e payload

- **Endpoint correto:** `POST /gateway/pix/receive` (não é `/transactions`)
- **Status:** `GET /gateway/transactions?id=X`
- **Amount em REAIS, não centavos** (`9.90`, não `990`)
- **Headers:** `x-public-key` e `x-secret-key` (não Bearer)
- **Telefone:** formato `(XX) XXXXX-XXXX` com parênteses e hífen. Se mandar puro a API rejeita.
- **Campo do cliente** chama `client`, não `customer`.
- **CPF obrigatório** — se o cliente não digitar, use um CPF de fallback (`09844305713` funciona).

**Erro real que tive:** 403 CloudFront porque tentei `/transactions` + payload `customer`.

### 5.2 UTMify — validação de country

- **`country` precisa ser código de 2 letras MAIÚSCULO** (`BR`, não `Brasil`).
- Se mandar nome completo: `HTTP 400 SCHEMA_VALIDATION_FAILED`.
- Tanto `country` quanto `country_code` esperam o mesmo formato.

**Erro real que tive:**
```
"customer.country": "must be one of the following values: AF, AL, ... BR, ..."
```

Fix em PHP:
```php
'country'      => strtoupper(substr($metadata['country_code'] ?? 'BR', 0, 2)),
'country_code' => strtoupper(substr($metadata['country_code'] ?? 'BR', 0, 2)),
```

### 5.3 UTMify — campo `priceInCents`

- É em **CENTAVOS** (1990 = R$ 19,90). Não confundir com o `amount` do AmploPay (que é em reais).

### 5.4 Webhook AmploPay — parser

- Formato real: `{ event, transaction:{id,status,amount}, client:{...}, trackProps:{...}, orderItems:[...] }`
- **Não é `data.transaction`** como em outras gateways.
- `transaction.amount` vem em REAIS.
- `transaction.status` pode vir como `paid|approved|completed|active` → normalize.

**Erro real que tive:** parser usava `$data['data']['transaction']` e retornava `{received:false}` porque era `$data['transaction']` direto.

### 5.5 Webhook chamado 2x

- AmploPay às vezes manda o webhook 2x (retry, ou diferentes eventos do mesmo PIX).
- **Anti-duplicata por marker file** com o `orderId`:

```php
$marker = $logDir . '/sent_' . preg_replace('/[^a-zA-Z0-9_-]/', '_', $orderId) . '.flag';
if (!file_exists($marker)) {
    // processa
    file_put_contents($marker, date('c'));
}
```

### 5.6 Redirect prematuro pro upsell

- Polling pode ter erro de rede e retornar JSON estranho.
- **NUNCA** redirecione se `json.status !== 'paid'` literalmente.
- **Use guard de redirect único** (`_redirected = true`) pra evitar múltiplas chamadas.
- **Mantenha o polling** mesmo se a request falhar — não desabilite.

```js
async function checkStatusNow() {
  if (!txId) return;
  if (paidStatus === 'paid') return;
  try {
    const json = await (await fetch('api/status_pix.php', {...})).json();
    if (json && json.status === 'paid') onPixPaid();
    else if (json && json.status === 'refused') onPixExpired();
  } catch(_) { /* mantém polling, não redireciona */ }
}
```

### 5.7 PHP sem cURL (Windows local)

Pra testar local no Windows:
1. Instala PHP 8.4 (winget: `winget install PHP.PHP.8.4`)
2. Copia `php.ini-development` → `php.ini`
3. Habilita: `extension=curl`, `extension=openssl`, `extension=mbstring`
4. Baixa `cacert.pem` pra `C:\php-cert\cacert.pem`
5. No `php.ini` adiciona: `curl.cainfo = "C:\php-cert\cacert.pem"` e `openssl.cafile = "C:\php-cert\cacert.pem"`

### 5.8 Acentuação UTF-8 nos logs

- Sempre `Content-Type: application/json; charset=utf-8` no PHP.
- `json_encode($payload, JSON_UNESCAPED_UNICODE)` — sem isso, acentos viram `í`.
- No `.htaccess`: `AddDefaultCharset UTF-8`.

### 5.9 Logs expostos publicamente

- **NUNCA** deixe `/logs/` acessível. Tem PII (email, IP, fbclid).
- `logs/.htaccess` com `Require all denied`.
- Bloqueia também por extensão no root: `<FilesMatch "\.(log|jsonl)$"> Require all denied </FilesMatch>`

---

## 6. Passo a passo de replicação

### 6.1 No painel AmploPay
1. Cria/pega API keys (`x-public-key`, `x-secret-key`)
2. **Cadastra o webhook**: `https://SEUDOMINIO/api/amplopay_webhook.php`
   - Eventos: `TRANSACTION_PAID`, `TRANSACTION_REFUSED`, `TRANSACTION_REFUNDED`

### 6.2 No painel UTMify
1. Integrações → Pega o token `x-api-token`
2. Endpoint: `https://api.utmify.com.br/api-credentials/orders`
3. No dashboard, lança um nome de produto qualquer pra ele agrupar vendas

### 6.3 No código
1. Cola tudo em `figurinha/` (copia inteiro como template)
2. Edita `api/amplopay_config.php` com as credenciais
3. **Troca o domínio** em `AMPLOPAY_WEBHOOK_URL` pro seu
4. No checkout HTML/JS, troca produto/preço/textos
5. Sobe pra Hostinger via FTP/Git
6. Faz o teste real: 1 PIX de R$ 1, confere os logs:
   - `logs/create_pix_*.log` → "UTMify pending HTTP 200"
   - `logs/webhook_*.log` → recebido + "UTMify HTTP 200"
   - UTMify mostra venda como Aprovada

---

## 7. Checklist de produção

- [ ] HTTPS ativo (`.htaccess` força redirect)
- [ ] Webhook cadastrado no painel AmploPay
- [ ] `logs/.htaccess` bloqueando acesso
- [ ] `Options -Indexes` no `.htaccess`
- [ ] Credenciais NUNCA expostas no front (só PHP server-side)
- [ ] CPF de fallback configurado (`09844305713`)
- [ ] `tracking.js` carregado em TODAS as páginas (landing, checkout, upsell)
- [ ] Polling tem guard `_redirected = false` + `paidStatus === 'paid'`
- [ ] Webhook tem marker file anti-duplicata

---

## 8. Como testar cada parte localmente

| Parte                  | Como testa local                                        |
|------------------------|---------------------------------------------------------|
| `create_pix.php`       | `php -S localhost:8000` + POST do checkout — gera PIX real |
| Polling status         | Mesmo PIX gerado, polling roda em loop direto da AmploPay |
| UTMify (pending+paid)  | 100% testável local — bate na API real                  |
| Webhook (recepção)     | Simula com `curl` POST direto no endpoint               |
| Webhook (AmploPay→você)| **NÃO** dá pra testar local — localhost não tem IP público. Use ngrok ou só teste em prod. |

### Curl pra simular webhook localmente

```bash
curl -X POST http://localhost:8000/api/amplopay_webhook.php \
  -H "Content-Type: application/json" \
  -d '{
    "event":"TRANSACTION_PAID",
    "transaction":{"id":"TEST_123","status":"paid","amount":17.90,"createdAt":"2026-05-14T05:00:00Z","payedAt":"2026-05-14T05:05:00Z"},
    "client":{"name":"Teste","email":"seuemail@gmail.com","phone":"(11) 91234-5678","cpf":"09844305713"},
    "trackProps":{"utm_source":"facebook","fbc":"fb.1.x.y","country_code":"BR","city":"Sao Paulo","state":"SP","product_id":"pack","product_name":"Teste"},
    "orderItems":[{"product":{"externalId":"pack","id":"pack","name":"Pack Teste"},"quantity":1}]
  }'
```

Depois checa `logs/webhook_YYYY-MM-DD.log`.

---

## 9. Como adaptar pra outro produto/nicho

Pra rodar tudo isso em outro produto (não figurinha), troque:

1. **No checkout HTML:** título, banner, textos, preço, order bumps
2. **No `checkout.js`:** `PRODUCT.id`, `PRODUCT.name`, `PRODUCT.price`
3. **No `amplopay_config.php`:** domínio do webhook
4. **No `.htaccess`:** nada — é genérico

Tudo o que é payload de tracking (`utm_*`, `fbc`, `fbp`, `country_code`, etc.)
é genérico e funciona pra qualquer produto. Não precisa mexer no
`tracking.js`, `create_pix.php`, `status_pix.php`, `amplopay_webhook.php`.
