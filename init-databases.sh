#!/bin/bash
set -e

# Create individual microservice databases if they do not exist
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    SELECT 'CREATE DATABASE auth_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
    SELECT 'CREATE DATABASE user_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'user_db')\gexec
    SELECT 'CREATE DATABASE requests_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'requests_db')\gexec
    SELECT 'CREATE DATABASE content_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'content_db')\gexec

    GRANT ALL PRIVILEGES ON DATABASE auth_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE user_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE requests_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE content_db TO $POSTGRES_USER;
EOSQL

echo "✅ All Fremnatos microservice databases (auth_db, user_db, requests_db, content_db) successfully initialized."
