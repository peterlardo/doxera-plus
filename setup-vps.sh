#!/bin/bash
# Script d'installation de DOXERA+ sur VPS (Ubuntu/Debian)
# À exécuter en root ou avec sudo

set -e

echo "=== Installation de DOXERA+ GED ==="

# 1. Mise à jour du système
apt update && apt upgrade -y

# 2. Installer Node.js 24
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
node -v

# 3. Installer pnpm globalement
corepack enable
corepack prepare pnpm@latest --activate

# 4. Installer MySQL
apt install -y mysql-server
systemctl start mysql
systemctl enable mysql

# 5. Créer la base de données
mysql -u root <<EOF
CREATE DATABASE IF NOT EXISTS doxera_plus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'votre-mot-de-passe';
FLUSH PRIVILEGES;
EOF

# 6. Installer PM2 globalement
pnpm add -g pm2

# 7. Cloner le projet (à remplacer par votre repo)
# git clone https://github.com/peterlardo/doxera-plus.git /opt/doxera-plus
# cd /opt/doxera-plus

# 8. Installer les dépendances
# pnpm install

# 9. Configurer l'environnement
# cp .env.example .env
# nano .env   # Éditer DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL

# 10. Pousser le schéma Prisma et seed
# pnpm prisma db push
# pnpm seed

# 11. Build
# pnpm build

# 12. Démarrer avec PM2
# pm2 start ecosystem.config.js
# pm2 save
# pm2 startup

echo ""
echo "=== Installation terminée ==="
echo "Étapes manuelles restantes :"
echo "  1. git clone https://github.com/peterlardo/doxera-plus.git"
echo "  2. cd doxera-plus && pnpm install"
echo "  3. cp .env.example .env && nano .env"
echo "  4. pnpm prisma db push && pnpm seed"
echo "  5. pnpm build && pm2 start ecosystem.config.js"
echo ""
