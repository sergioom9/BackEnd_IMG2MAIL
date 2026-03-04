# BackEnd IMG2MAIL

API para recibir imágenes, convertirlas opcionalmente a PDF y enviarlas por
correo usando SMTP.

## Estado actual

- `deno check server.ts`: OK.
- Endpoint principal operativo en `POST /api`.

## Stack

- Deno
- Express
- Nodemailer
- pdf-lib
- CORS

## Estructura

- `server.ts`: arranque del servidor y middleware.
- `routes/upload.ts`: lógica de procesado de imágenes, PDF y envío de email.

## Variables de entorno

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
```

## Ejecución

```bash
deno task start
```

Puerto por defecto: `3000`.

## Endpoint

### `POST /api`

Body JSON esperado:

```json
{
  "recipient": "destino@correo.com",
  "sendAsPDF": true,
  "img0": {
    "data": "data:image/png;base64,...",
    "name": "foto1.png",
    "type": "image/png"
  },
  "img1": {
    "data": "data:image/jpeg;base64,...",
    "name": "foto2.jpg",
    "type": "image/jpeg"
  }
}
```

Comportamiento:

- `sendAsPDF=true`: convierte todas las imágenes en un único PDF y lo envía
  adjunto.
- `sendAsPDF=false`: envía las imágenes originales como adjuntos.

Respuestas:

- `200`: envío correcto.
- `400`: faltan `recipient` o imágenes.
- `500`: error de procesamiento/envío.
