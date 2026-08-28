# Déploiement DOXERA+ GED sur VPS Hostinger

## 1. Prérequis

```bash
ssh root@<IP_DE_TON_VPS>
```

## 2. Installation des dépendances

```bash
# Mise à jour
apt update && apt upgrade -y

# Node.js 24
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs

# pnpm
corepack enable
corepack prepare pnpm@latest --activate

# MySQL
apt install -y mysql-server
systemctl start mysql
systemctl enable mysql

# PM2
pnpm add -g pm2

# Nginx
apt install -y nginx certbot python3-certbot-nginx
systemctl start nginx
systemctl enable nginx

# Utilitaires
apt install -y git ufw fail2ban
```

## 3. Sécurisation MySQL

```bash
# Sécuriser l'installation
mysql_secure_installation
```

Répondre :
- `n` (VALIDATE PASSWORD component)
- `y` (Remove anonymous users)
- `y` (Disallow root login remotely)
- `y` (Remove test database)
- `y` (Reload privilege tables)

```bash
# Créer la base et un utilisateur dédié
mysql -u root
```

```sql
CREATE DATABASE doxera_plus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Créer un utilisateur dédié (pas root !)
CREATE USER 'doxera'@'localhost' IDENTIFIED BY '<TON_MOT_DE_PASSE_BDD>';  -- remplacer par un mot de passe fort
GRANT ALL PRIVILEGES ON doxera_plus.* TO 'doxera'@'localhost';
FLUSH PRIVILEGES;

-- Vérifier
SHOW DATABASES;
EXIT;
```

## 4. Sécurisation du serveur

```bash
# Firewall
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow http
ufw allow https
ufw --force enable

# Fail2ban
cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
systemctl restart fail2ban
```

## 5. Clone du projet

```bash
cd /opt
git clone https://github.com/peterlardo/doxera-plus.git
cd doxera-plus

# Installer les dépendances
pnpm install
```

## 6. Configuration environnement

```bash
cp .env.example .env
nano .env
```

Contenu du `.env` :

```
DATABASE_URL=mysql://doxera:<TON_MOT_DE_PASSE_BDD>@localhost:3306/doxera_plus
NEXTAUTH_SECRET=<GENERER_UN_SECRET>
NEXTAUTH_URL=https://doxera.votredomaine.com
```

Générer le secret NextAuth :

```bash
openssl rand -base64 32
# Copier la sortie dans NEXTAUTH_SECRET
```

## 7. Initialisation de la base de données

```bash
pnpm prisma db push
pnpm seed
```

## 8. Changer les identifiants par défaut

Après le seed, connecte-toi et change les mots de passe dans l'interface.
Ou en direct via MySQL :

```bash
mysql -u doxera -p doxera_plus
```

```sql
USE doxera_plus;

-- Changer le mot de passe admin
UPDATE users SET password = '$2a$12$...' WHERE login = 'admin';

-- Ou mieux : désactiver les comptes de démo après création de vrais utilisateurs
UPDATE users SET isActive = 0 WHERE login IN ('jdupont', 'mmartin', 'pdurand');

EXIT;
```

Ou depuis l'interface : connexion admin → **Paramétrage** → changer mots de passe.

## 9. Construction

```bash
pnpm build
```

## 10. Configuration Nginx (reverse proxy)

Créer le fichier `/etc/nginx/sites-available/doxera` :

```nginx
server {
    listen 80;
    server_name doxera.votredomaine.com;

    # Redirection HTTP → HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name doxera.votredomaine.com;

    # Certificat SSL (via Certbot après)
    ssl_certificate /etc/letsencrypt/live/doxera.votredomaine.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/doxera.votredomaine.com/privkey.pem;

    # Sécurité SSL
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;

    # Limite taille upload (50 Mo pour les documents)
    client_max_body_size 50M;

    # Proxy vers Next.js
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Uploads (fichiers statiques)
    location /uploads/ {
        alias /opt/doxera-plus/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Logs
    access_log /var/log/nginx/doxera-access.log;
    error_log /var/log/nginx/doxera-error.log;
}
```

Activer le site :

```bash
ln -s /etc/nginx/sites-available/doxera /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
```

## 11. SSL avec Certbot

```bash
# Obtenir le certificat SSL
certbot --nginx -d doxera.votredomaine.com

# Vérifier le renouvellement automatique
certbot renew --dry-run
```

## 12. Lancer avec PM2

```bash
# Démarrer
pm2 start ecosystem.config.js

# Sauvegarder la configuration PM2 (redémarrage auto après reboot)
pm2 save
pm2 startup

# Vérifier
pm2 status
pm2 logs doxera-plus
```

## 13. Backup automatique

Créer `/opt/backup-doxera.sh` :

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/backups/doxera"

mkdir -p $BACKUP_DIR

# Backup MySQL
mysqldump -u doxera -p'<TON_MOT_DE_PASSE_BDD>' doxera_plus > $BACKUP_DIR/db_$DATE.sql

# Backup des fichiers uploadés
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /opt/doxera-plus/uploads/

# Garder seulement les 7 derniers backups
find $BACKUP_DIR -name "db_*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "uploads_*.tar.gz" -mtime +7 -delete
```

Rendre exécutable et planifier :

```bash
chmod +x /opt/backup-doxera.sh
crontab -e
# Ajouter : 0 2 * * * /opt/backup-doxera.sh
```

## 14. Mise à jour (quand tu modifies le code)

```bash
cd /opt/doxera-plus

# Pull des dernières modifications
git pull

# Réinstaller si nouvelles dépendances
pnpm install

# Mettre à jour la base si nouveau schéma
pnpm prisma db push

# Rebuild
pnpm build

# Redémarrer
pm2 restart doxera-plus
```

## 15. Monitoring

```bash
# Voir les logs en temps réel
pm2 logs doxera-plus

# Voir l'utilisation mémoire/CPU
pm2 monit

# Dashboard PM2 (Web)
pm2 plus
```

---

## Identifiants par défaut (à changer immédiatement)

| Rôle | Login | Mot de passe |
|------|-------|-------------|
| **ADMIN** | `admin` | `admin123` |
| SUPERVISOR | `jdupont` | `admin123` |
| USER | `mmartin` | `admin123` |
| USER | `pdurand` | `admin123` |
