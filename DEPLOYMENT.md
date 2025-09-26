# FertilityFlow MVP - Production Deployment Guide

This guide provides comprehensive instructions for deploying the FertilityFlow MVP to production with all security, monitoring, and backup features.

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 18+ and pnpm
- PostgreSQL 15+
- SSL certificate (Let's Encrypt recommended)
- Domain name pointing to your server

### 2. Environment Setup

```bash
# Clone the repository
git clone <repository-url>
cd fertility-flow-upwork

# Install dependencies
pnpm install

# Copy production environment file
cp env.production .env

# Edit .env with your production values
nano .env
```

### 3. One-Command Deployment

```bash
# Deploy everything at once
npm run deploy:setup

# Start production server
npm run deploy:prod
```

## 📋 Detailed Setup

### Database Setup

#### Option 1: Manual Database Setup

1. Create PostgreSQL database:
```sql
CREATE DATABASE fertilityflow_prod;
CREATE USER fertilityflow_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE fertilityflow_prod TO fertilityflow_user;
```

2. Update `.env` with database credentials:
```env
DATABASE_URL=postgresql://fertilityflow_user:secure_password@localhost:5432/fertilityflow_prod
```

3. Run database initialization:
```bash
npm run db:init
npm run db:migrate
```

#### Option 2: Using Docker

```bash
# Start database with Docker Compose
docker-compose up db -d

# Wait for database to be ready, then run migrations
npm run db:migrate
```

### SSL Certificate Setup

#### Development (Self-Signed)

```bash
npm run ssl:setup
```

#### Production (Let's Encrypt)

```bash
# Install certbot
sudo apt-get install certbot

# Get SSL certificate
sudo certbot certonly --standalone -d fertilityflow.com -d www.fertilityflow.com

# Set certificate paths in .env
SSL_CERT_PATH=/etc/letsencrypt/live/fertilityflow.com/fullchain.pem
SSL_KEY_PATH=/etc/letsencrypt/live/fertilityflow.com/privkey.pem
```

### Email & SMS Integration

#### SendGrid Setup (Email)

1. Sign up at [SendGrid](https://sendgrid.com)
2. Get your API key from dashboard
3. Verify your domain
4. Update `.env`:
```env
SENDGRID_API_KEY=SG.your_sendgrid_api_key_here
SENDGRID_FROM_EMAIL=noreply@fertilityflow.com
SENDGRID_FROM_NAME=FertilityFlow
```

#### Twilio Setup (SMS)

1. Sign up at [Twilio](https://twilio.com)
2. Get Account SID and Auth Token
3. Purchase a phone number
4. Update `.env`:
```env
TWILIO_ACCOUNT_SID=AC_your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Monitoring & Logging

#### Application Monitoring

```bash
npm run monitor
```

This sets up:
- Winston logging with file rotation
- Health check endpoint (`/health`)
- Prometheus metrics (`/metrics`)
- Docker health checks
- Performance monitoring

#### Log Files

- Application logs: `./logs/app.log`
- Daily rotated logs: `./logs/app-YYYY-MM-DD.log`
- Nginx logs: `/var/log/nginx/`

### Backup Strategy

#### Automated Backups

```bash
# Create backup
npm run db:backup

# Set up cron job for daily backups
crontab -e
# Add: 0 2 * * * cd /path/to/fertilityflow && npm run db:backup
```

#### Manual Backup

```bash
# Create encrypted backup
node scripts/backup-db.js

# Backup location: ./backups/
# Retention: 30 days (configurable)
```

## 🐳 Docker Deployment

### Using Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Scale services
docker-compose up -d --scale app=3

# Update and redeploy
docker-compose down
docker-compose pull
docker-compose up -d
```

### Docker Services

- **app**: Main application (Node.js)
- **db**: PostgreSQL database
- **redis**: Session storage (optional)
- **nginx**: Reverse proxy with SSL

### Health Checks

```bash
# Check application health
curl http://localhost:3000/health

# Check database health
docker-compose exec db pg_isready -U fertilityflow_user

# Check all services
docker-compose ps
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ | - |
| `JWT_SECRET` | JWT signing secret | ✅ | - |
| `NODE_ENV` | Environment (production/development) | ❌ | production |
| `PORT` | Application port | ❌ | 3000 |
| `SSL_CERT_PATH` | SSL certificate path | ❌ | - |
| `SSL_KEY_PATH` | SSL private key path | ❌ | - |
| `SENDGRID_API_KEY` | SendGrid API key | ❌ | - |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | ❌ | - |
| `LOG_LEVEL` | Logging level | ❌ | info |
| `BACKUP_PATH` | Backup storage path | ❌ | ./backups |

### Security Configuration

#### Rate Limiting
- API endpoints: 10 requests/second
- Auth endpoints: 5 requests/minute
- Configurable via environment variables

#### CORS
- Allowed origins configured in `.env`
- Default: your domain and localhost

#### Security Headers
- HSTS (HTTP Strict Transport Security)
- XSS Protection
- Content Security Policy
- Frame Options

## 📊 Monitoring & Alerts

### Health Checks

- **Application**: `/health` endpoint
- **Database**: PostgreSQL connection
- **Memory**: Heap usage monitoring
- **Uptime**: Process uptime tracking

### Metrics (Prometheus)

Available at `/metrics`:
- HTTP request count and duration
- Database connection status
- Memory usage
- Error rates

### Log Monitoring

- **Application logs**: Winston with JSON format
- **Nginx logs**: Access and error logs
- **Log rotation**: Daily rotation with retention

### Alert Setup

Configure alerts for:
- High error rates (>5%)
- Slow response times (>2s)
- High memory usage (>90%)
- Database connection failures

## 🔒 Security Best Practices

### 1. SSL/TLS Configuration
- Force HTTPS redirects
- Secure SSL protocols (TLS 1.2+)
- Strong cipher suites
- HSTS headers

### 2. Authentication
- JWT tokens with expiration
- Password hashing (bcrypt)
- Rate limiting on auth endpoints
- Session management

### 3. Data Protection
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF protection

### 4. Audit Logging
- All user actions logged
- Database changes tracked
- Authentication attempts monitored
- HIPAA compliance features

## 🚀 Scaling & Performance

### Horizontal Scaling

```bash
# Scale application instances
docker-compose up -d --scale app=3

# Load balancing with nginx
# (automatically configured)
```

### Database Optimization

- Connection pooling
- Query optimization
- Index management
- Read replicas (for high traffic)

### Caching Strategy

- Redis for session storage
- Application-level caching
- CDN for static assets
- Database query caching

## 🔧 Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check database status
docker-compose exec db pg_isready -U fertilityflow_user

# Check database logs
docker-compose logs db

# Verify environment variables
cat .env | grep DATABASE_URL
```

#### SSL Certificate Issues
```bash
# Check certificate validity
openssl x509 -in ssl/certs/fertilityflow.crt -text -noout

# Regenerate certificate
npm run ssl:setup

# Check nginx SSL config
docker-compose logs nginx
```

#### Application Won't Start
```bash
# Check application logs
docker-compose logs app

# Verify environment
docker-compose exec app env | grep NODE_ENV

# Check port availability
netstat -tlnp | grep 3000
```

### Debug Commands

```bash
# View all logs
docker-compose logs -f

# Restart specific service
docker-compose restart app

# Rebuild and restart
docker-compose down
docker-compose up -d --build

# Database shell
docker-compose exec db psql -U fertilityflow_user fertilityflow_prod

# Redis shell
docker-compose exec redis redis-cli
```

## 📞 Support & Maintenance

### Regular Maintenance Tasks

1. **Daily**: Check logs and backup status
2. **Weekly**: Review application performance
3. **Monthly**: Update dependencies and security patches
4. **Quarterly**: Database optimization and cleanup

### Monitoring Checklist

- [ ] Health check endpoint responding
- [ ] Database backups created
- [ ] SSL certificates valid
- [ ] Application logs rotating
- [ ] Error rates below threshold
- [ ] Memory usage stable
- [ ] Disk space sufficient

### Emergency Procedures

1. **Application Down**:
   - Check health endpoint
   - Review recent logs
   - Restart application
   - Check database connectivity

2. **Database Issues**:
   - Restore from backup
   - Check connection logs
   - Verify disk space
   - Restart database service

3. **Security Incident**:
   - Review audit logs
   - Change passwords
   - Update firewall rules
   - Notify stakeholders

## 📚 Additional Resources

- [PostgreSQL Documentation](https://postgresql.org/docs/)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [SendGrid Documentation](https://docs.sendgrid.com/)
- [Twilio Documentation](https://www.twilio.com/docs)
- [Node.js Security](https://nodejs.org/en/docs/guides/security/)

## 🆘 Getting Help

For technical support:
1. Check this deployment guide
2. Review application logs
3. Check health endpoints
4. Verify environment configuration
5. Test database connectivity

If issues persist, contact the development team with:
- Environment details
- Error logs
- Steps to reproduce
- Current configuration

---

**Note**: This deployment guide is for the MVP version. Production deployments may require additional customization based on specific infrastructure requirements.
