"""Integração opt-in: containers descartáveis, sem ler .env ou alterar Supabase Cloud."""
import os
from pathlib import Path
import socket
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
NETWORK = 'bemproximo-249-integration'
DATABASE = 'bemproximo-249-db'
MAIL = 'bemproximo-249-mail'
AUTH = 'bemproximo-249-auth'
SECRET = 'chave-somente-testes-locais-descartaveis-249'
created = []
network_created = False


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def ready(url):
    for _ in range(100):
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return
        except OSError:
            pass
        time.sleep(.2)
    raise RuntimeError('Serviço descartável não ficou pronto: ' + url)


def container(name, image, *args):
    result = subprocess.check_output(['docker', 'run', '-d', '--name', name,
                                      '--network', NETWORK, *args, image], text=True)
    created.append(result.strip())


def sql(content):
    result = subprocess.run(['docker', 'exec', '-e', 'PGOPTIONS=-c search_path=public',
                             '-i', DATABASE, 'psql', '-X', '-U', 'postgres',
                             '-d', 'bemproximo_ci', '-v', 'ON_ERROR_STOP=1'],
                            input=content, capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.decode())


# Nunca reutiliza ou apaga um ambiente preexistente.
for port in (5549, 9998, 8026, 9094):
    with socket.socket() as sock:
        if sock.connect_ex(('127.0.0.1', port)) == 0:
            raise SystemExit(f'Porta {port} ocupada. Encerre o teste anterior antes de repetir.')
for name in (DATABASE, MAIL, AUTH):
    if subprocess.run(['docker', 'inspect', name], capture_output=True).returncode == 0:
        raise SystemExit(f'Container {name} já existe; não será alterado.')

try:
    run('docker', 'network', 'create', NETWORK, stdout=subprocess.DEVNULL)
    network_created = True
    container(DATABASE, 'postgis/postgis:17-3.6', '--platform', 'linux/amd64',
              '--memory', '512m', '--cpus', '1', '-e', 'POSTGRES_PASSWORD=postgres',
              '-e', 'POSTGRES_DB=bemproximo_ci', '-p', '127.0.0.1:5549:5432')
    for _ in range(100):
        if subprocess.run(['docker', 'exec', DATABASE, 'psql', '-h', '127.0.0.1', '-U', 'postgres',
                           '-d', 'bemproximo_ci', '-c', 'SELECT 1'], capture_output=True).returncode == 0:
            break
        time.sleep(.2)
    else:
        raise RuntimeError('PostgreSQL descartável não ficou pronto')
    sql(b'CREATE SCHEMA auth; CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; '
        b'ALTER ROLE postgres SET search_path TO auth, public; DROP EXTENSION IF EXISTS postgis CASCADE;')
    container(MAIL, 'axllent/mailpit:v1.27.4', '-p', '127.0.0.1:8026:8025')
    settings = {
        'GOTRUE_API_HOST': '0.0.0.0', 'GOTRUE_API_PORT': '9999',
        'API_EXTERNAL_URL': 'http://127.0.0.1:9998', 'GOTRUE_DB_DRIVER': 'postgres',
        'GOTRUE_DB_DATABASE_URL': f'postgres://postgres:postgres@{DATABASE}:5432/bemproximo_ci',
        'DB_NAMESPACE': 'auth', 'GOTRUE_SITE_URL': 'http://localhost:3000',
        'GOTRUE_JWT_SECRET': SECRET, 'GOTRUE_JWT_ADMIN_ROLES': 'service_role',
        'GOTRUE_JWT_AUD': 'authenticated', 'GOTRUE_JWT_DEFAULT_GROUP_NAME': 'authenticated',
        'GOTRUE_EXTERNAL_EMAIL_ENABLED': 'true', 'GOTRUE_MAILER_AUTOCONFIRM': 'false',
        'GOTRUE_SMTP_HOST': MAIL, 'GOTRUE_SMTP_PORT': '1025',
        'GOTRUE_SMTP_ADMIN_EMAIL': 'teste@example.test', 'GOTRUE_SMTP_SENDER_NAME': 'Teste249',
        'GOTRUE_SMTP_MAX_FREQUENCY': '1s', 'GOTRUE_RATE_LIMIT_EMAIL_SENT': '100',
        'GOTRUE_MAILER_TEMPLATES_CONFIRMATION': 'http://host.docker.internal:9094',
    }
    args = ['-p', '127.0.0.1:9998:9999']
    for key, value in settings.items():
        args.extend(['-e', f'{key}={value}'])
    container(AUTH, 'supabase/gotrue:v2.197.0', *args)
    ready('http://127.0.0.1:9998/health')
    ready('http://127.0.0.1:8026/api/v1/messages')
    migrations = sorted((ROOT.parent / 'supabase/migrations').glob('*.sql'))
    if not migrations:
        raise RuntimeError('Migrations não encontradas')
    for migration in migrations:
        sql(migration.read_bytes())
    print(f'{len(migrations)} migrations aplicadas somente no banco descartável.', flush=True)
    env = os.environ.copy()
    env['BEMPROXIMO_CADASTRO_INTEGRACAO'] = 'sim'
    run('go', 'test', '-race', './internal/httpapi', '-run', '^TestIntegracaoCadastroAuth$',
        '-count=1', '-v', '-timeout=120s', cwd=ROOT, env=env)
finally:
    # Remove somente os IDs criados nesta execução, inclusive em falha.
    for container_id in reversed(created):
        subprocess.run(['docker', 'rm', '-f', container_id], capture_output=True)
    if network_created:
        subprocess.run(['docker', 'network', 'rm', NETWORK], capture_output=True)
