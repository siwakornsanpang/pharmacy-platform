\getenv db_password CONFERENCE_DB_PASSWORD
SELECT format('CREATE ROLE conference_owner LOGIN PASSWORD %L', :'db_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'conference_owner')
\gexec
SELECT 'CREATE DATABASE conference_local OWNER conference_owner'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'conference_local')
\gexec
REVOKE CONNECT ON DATABASE conference_local FROM PUBLIC;
