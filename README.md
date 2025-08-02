# Curia IRC Bouncer Sidecar

HTTP API bridge for Soju IRC bouncer admin operations. This service provides a REST API that proxies to `sojuctl` commands, enabling remote administration of Soju in containerized/cloud environments.

## Purpose

Soju IRC bouncer only supports Unix domain socket admin interface via `sojuctl`. In cloud deployments (like Railway), direct socket access isn't available. This sidecar service bridges that gap by:

1. **Running alongside Soju** with access to the admin socket
2. **Exposing HTTP endpoints** for common admin operations
3. **Providing authentication** and input validation
4. **Enabling remote administration** from other services

## API Endpoints

### Authentication
All endpoints require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <your-secret-token>
```

### Users

#### Create User
```http
POST /api/users
Content-Type: application/json

{
  "ircUsername": "alice123",
  "ircPassword": "secure-password",
  "nickname": "Alice",
  "realname": "Alice Smith"
}
```

#### Update User Password  
```http
PUT /api/users/:username
Content-Type: application/json

{
  "ircPassword": "new-secure-password"
}
```

### Networks

#### Create Network
```http
POST /api/networks
Content-Type: application/json

{
  "ircUsername": "alice123",
  "nickname": "Alice"
}
```

### Health Check
```http
GET /health
```

### Test Connection
```http
GET /api/test
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | HTTP server port | No | `3000` |
| `SOJU_ADMIN_API_TOKEN` | Authentication token | Yes | - |
| `SOJU_CONFIG_PATH` | Path to soju.conf | No | `/etc/soju/soju.conf` |
| `ALLOWED_ORIGINS` | CORS allowed origins (comma-separated) | No | `http://localhost:3000` |
| `NODE_ENV` | Environment (development/production) | No | `development` |

## Deployment

### Railway
This service is designed to run on Railway alongside the main Soju bouncer service.

1. Create new Railway service from this directory
2. Set environment variables:
   ```bash
   SOJU_ADMIN_API_TOKEN=your-secure-random-token
   ALLOWED_ORIGINS=https://yourdomain.com
   ```
3. Deploy

### Docker
```bash
# Build
docker build -t curia-irc-bouncer-sidecar .

# Run
docker run -p 3000:3000 \
  -e SOJU_ADMIN_API_TOKEN=your-token \
  -v /path/to/soju/admin.sock:/var/lib/soju/admin.sock \
  curia-irc-bouncer-sidecar
```

## Development

```bash
# Install dependencies
npm install

# Development mode
npm run dev

# Build
npm run build

# Production
npm start
```

## Security Considerations

- **Token Authentication**: All endpoints require a shared secret token
- **Input Validation**: All requests are validated using Joi schemas
- **Shell Escaping**: Arguments are properly escaped to prevent injection
- **CORS**: Configurable origin restrictions
- **Error Handling**: No sensitive information leaked in error responses

## Architecture

```
┌─────────────────┐    HTTP/JSON    ┌─────────────────┐    Unix Socket    ┌─────────────────┐
│                 │ ──────────────► │                 │ ────────────────► │                 │
│   Curia App     │                 │  Sidecar API    │                   │  Soju Bouncer   │
│   (Next.js)     │ ◄────────────── │  (Express.js)   │ ◄──────────────── │  (IRC Bouncer)  │
└─────────────────┘    Response     └─────────────────┘    sojuctl        └─────────────────┘
```

## Error Handling

The API returns consistent error responses:

```json
{
  "error": "Error type",
  "message": "Human readable message", 
  "details": "Additional details (development only)",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

Common status codes:
- `200` - Success
- `400` - Validation error
- `401` - Authentication error  
- `500` - Server/sojuctl error

## Monitoring

- Health check endpoint at `/health`
- Structured logging with timestamps
- Request/response logging via Morgan
- Error tracking and stack traces

## License

MIT