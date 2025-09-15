
# 📩 Message Microservice – Escola & Responsáveis

Microserviço de mensagens no estilo **email/thread** para comunicação entre **instituições escolares** e **responsáveis**.  

- A **instituição** cria mensagens raiz (avisos).  
- Os **responsáveis** podem responder a esses avisos (replies).  
- As conversas são agrupadas em **threads** (raiz + respostas).  

---

## 🚀 Stack
- **Node.js + Express**
- **MySQL (InnoDB / UTF8MB4)**
- **JWT** para autenticação
- **Jest** para testes

---

## ⚙️ Setup

1. Clone o projeto:
```bash
git clone https://github.com/seu-repo/message-service.git
cd message-service
````

2. Instale dependências:

```bash
npm install
```

3. Configure o arquivo `.env`:

```env
DB_HOST=127.0.0.1
DB_USER=root
DB_PASS=secret
DB_NAME=messages_db

JWT_SECRET=seusegredoaqui
```

4. Rode a migration:

```bash
node src/migrations/005_create_messages_table.js
```

5. Inicie o servidor:

```bash
npm start
```

---

## 🔑 Autenticação

Todas as rotas de **mensagens** exigem JWT no header:

```
Authorization: Bearer {{token}}
```

Você obtém esse token no **login**.

---

## 📖 Endpoints Principais

### 1) Cadastro de Usuário

**POST** `{{baseUrlDev}}/api/auth/register`

**Headers**

```
Content-Type: application/json
```

**Body**

```json
{
  "name": "Bruno Santana",
  "email": "bruno@example.com",
  "password": "123456",
  "permission": "admin"
}
```

**Response**

```json
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "name": "Bruno Santana",
    "email": "bruno@example.com",
    "permission": "admin",
    "created_at": "2025-08-21T21:30:00.000Z",
    "updated_at": "2025-08-21T21:30:00.000Z"
  }
}
```

---

### 2) Login

**POST** `{{baseUrlDev}}/api/auth/login`

**Body**

```json
{
  "email": "bruno@example.com",
  "password": "123456"
}
```

**Response**

```json
{ "token": "eyJhbGciOi..." }
```

> Salve este `token` e use em `Authorization: Bearer {{token}}`.

---

### 3) Criar Mensagem Raiz (Instituição → Responsáveis)

**POST** `{{baseUrlDev}}/api/messages`

**Headers**

```
Content-Type: application/json
Authorization: Bearer {{token}}
```

**Body**

```json
{
  "account_id": "1",
  "sender_type": "institution",
  "subject": "Aviso de reunião",
  "body": "Senhores pais, lembramos que amanhã haverá reunião às 19h no auditório.",
  "channel": "app",
  "status": "sent"
}
```

**Response**

```json
{
  "message": "Data created successfully",
  "data": {
    "id": 1,
    "uuid": "391284c5-6aed-43be-b67f-265ad266c06b",
    "account_id": "1",
    "sender_type": "institution",
    "subject": "Aviso de reunião",
    "body": "Senhores pais, lembramos que amanhã haverá reunião às 19h no auditório.",
    "channel": "app",
    "status": "sent",
    "created_at": "2025-08-21T21:20:51.000Z",
    "updated_at": "2025-08-21T21:20:51.000Z"
  }
}
```

---

### 4) Criar Resposta (Responsável → Instituição)

**POST** `{{baseUrlDev}}/api/messages`

**Headers**

```
Content-Type: application/json
Authorization: Bearer {{token}}
```

**Body**

```json
{
  "account_id": "1",
  "responsible_id": "3",
  "sender_type": "responsible",
  "reply_to_id": "391284c5-6aed-43be-b67f-265ad266c06b",
  "subject": "Re: Aviso de reunião",
  "body": "Confirmo minha presença na reunião de amanhã.",
  "channel": "app",
  "status": "sent"
}
```

**Response**

```json
{
  "message": "Data created successfully",
  "data": {
    "id": 3,
    "account_id": "1",
    "responsible_id": "3",
    "sender_type": "responsible",
    "subject": "Re: Aviso de reunião",
    "body": "Confirmo minha presença na reunião de amanhã.",
    "reply_to_id": "391284c5-6aed-43be-b67f-265ad266c06b",
    "channel": "app",
    "status": "sent",
    "uuid": "e52d8cf6-0101-4f04-b3be-7add8753af0d",
    "created_at": "2025-08-21T21:36:22.690Z",
    "updated_at": "2025-08-21T21:36:22.690Z"
  }
}
```

---

### 5) Listar Threads (Raiz + Respostas)

**GET** `{{baseUrlDev}}/api/messages?account_id=1`

**Response**

```json
[
  {
    "root": {
      "id": 1,
      "uuid": "391284c5-6aed-43be-b67f-265ad266c06b",
      "account_id": "1",
      "sender_type": "institution",
      "subject": "Aviso de reunião",
      "body": "Senhores pais, lembramos que amanhã haverá reunião às 19h no auditório.",
      "channel": "app",
      "status": "sent",
      "created_at": "2025-08-21T21:20:51.000Z"
    },
    "replies": [
      {
        "id": 3,
        "uuid": "e52d8cf6-0101-4f04-b3be-7add8753af0d",
        "account_id": "1",
        "responsible_id": "3",
        "sender_type": "responsible",
        "subject": "Re: Aviso de reunião",
        "body": "Confirmo minha presença na reunião de amanhã.",
        "reply_to_id": "391284c5-6aed-43be-b67f-265ad266c06b",
        "channel": "app",
        "status": "sent",
        "created_at": "2025-08-21T21:36:23.000Z"
      }
    ]
  }
]
```

---

## 🧪 Testes

```bash
npm test
```

---

## 📝 Observações

* Use sempre o `uuid` da **mensagem raiz** em `reply_to_id` quando criar uma resposta.
* O retorno de `GET /messages` é no formato de **threads**.
* O retorno de `GET /api/messages/:id` traz apenas as **respostas** daquela mensagem.
* Tokens JWT devem ser enviados em `Authorization: Bearer {{token}}`.

---

```

---

```
