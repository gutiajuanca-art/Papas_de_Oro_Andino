# 🌐 Guía Cloudflare Tunnel — papasdeoroandino.rodosys.com

## ¿Qué hace Cloudflare Tunnel?
Expone tu servidor local (Pi o PC) a internet **sin abrir puertos en el router**,
con SSL automático. Cloudflare hace de intermediario seguro.

---

## PASO 1 — Instalar cloudflared en el servidor

### En Raspberry Pi (ARM64):
```bash
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64 \
  -o /usr/local/bin/cloudflared
chmod +x /usr/local/bin/cloudflared
cloudflared --version
```

### En Ubuntu/Debian x86:
```bash
wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared-linux-amd64.deb
```

---

## PASO 2 — Autenticarse con Cloudflare

```bash
cloudflared tunnel login
```
→ Se abrirá un navegador. Inicia sesión y selecciona tu zona DNS (`rodosys.com`).
→ Esto crea `~/.cloudflared/cert.pem`

---

## PASO 3 — Crear el tunnel

```bash
cloudflared tunnel create papas-oro-tunnel
```

Anota el **Tunnel ID** que aparece (ej: `abc123-def456-...`).

```bash
# Ver tunnels disponibles:
cloudflared tunnel list
```

---

## PASO 4 — Configurar el tunnel

Crea el archivo de configuración:

```bash
mkdir -p ~/.cloudflared
nano ~/.cloudflared/config.yml
```

Contenido del `config.yml`:
```yaml
tunnel: <TU_TUNNEL_ID>
credentials-file: /root/.cloudflared/<TU_TUNNEL_ID>.json

ingress:
  - hostname: papasdeoroandino.rodosys.com
    service: http://localhost:80   # Nginx local
  - service: http_status:404
```

---

## PASO 5 — Apuntar DNS en Cloudflare

```bash
cloudflared tunnel route dns papas-oro-tunnel papasdeoroandino.rodosys.com
```

Esto crea automáticamente un registro CNAME en tu DNS de Cloudflare:
```
papasdeoroandino.rodosys.com → <TUNNEL_ID>.cfargotunnel.com
```

En el dashboard de Cloudflare > DNS, verifica que el registro esté en **proxy (nube naranja)**.

---

## PASO 6 — Configurar SSL en Cloudflare

En Cloudflare Dashboard → **SSL/TLS** → modo: **Flexible**

> "Flexible" = Cloudflare ↔ cliente en HTTPS, Cloudflare ↔ servidor en HTTP.
> Tu Nginx solo escucha en el puerto 80 (sin certificado local).

---

## PASO 7 — Probar el tunnel manualmente

```bash
cloudflared tunnel run papas-oro-tunnel
```

Visita `https://papasdeoroandino.rodosys.com` — debería responder.

---

## PASO 8 — Instalar como servicio systemd (permanente)

```bash
# Instalar servicio
sudo cloudflared service install

# Habilitar e iniciar
sudo systemctl enable cloudflared
sudo systemctl start cloudflared

# Ver estado
sudo systemctl status cloudflared

# Ver logs
sudo journalctl -u cloudflared -f
```

---

## PASO 9 — Verificación final

```bash
# Desde cualquier PC con internet:
curl https://papasdeoroandino.rodosys.com/api/health

# Respuesta esperada:
# {"status":"ok","db":"connected","timestamp":"..."}
```

---

## 🔐 SSL Cloudflare Full (recomendado para producción)

Si quieres modo **Full** (más seguro), necesitas un certificado en Nginx:

```bash
# Generar certificado Cloudflare Origin
# En Cloudflare Dashboard → SSL/TLS → Origin Server → Create Certificate

# Guarda los archivos como:
# /etc/nginx/ssl/papas-oro.crt
# /etc/nginx/ssl/papas-oro.key
```

Luego agrega en `nginx/conf.d/papas.conf`:
```nginx
listen 443 ssl;
ssl_certificate     /etc/nginx/ssl/papas-oro.crt;
ssl_certificate_key /etc/nginx/ssl/papas-oro.key;
```

Y cambia el modo SSL en Cloudflare a **Full (strict)**.

---

## Troubleshooting

| Problema | Solución |
|---|---|
| `tunnel not found` | Verificar Tunnel ID en config.yml |
| `502 Bad Gateway` | Verificar que Nginx corre en puerto 80 |
| `SSL error` | Cambiar SSL mode a Flexible en Cloudflare |
| DNS no resuelve | Esperar 5 min propagación DNS |
| `cloudflared` no arranca | `sudo journalctl -u cloudflared -n 50` |

---

## Arquitectura final

```
Cliente/Celular
     │ HTTPS
     ▼
Cloudflare Edge (SSL termination)
     │ HTTP (tunnel encriptado)
     ▼
cloudflared daemon (Pi/servidor)
     │ HTTP
     ▼
Nginx :80
  ├── /api  → NestJS :3000
  └── /     → React  :80 (container)
```
