import subprocess, sys, time

try:
    import paramiko
except ImportError:
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'paramiko', '-q'])
    import paramiko

host = '195.210.47.213'
user = 'ubuntu'
password = 'xagau7kFxrtepfdm@vdu'
project = '/home/ubuntu/BQ_CRM'

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(host, username=user, password=password, timeout=10)
print('Connected!')

def run(cmd, timeout=60):
    print(f'\n>>> {cmd}')
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout)
    code = stdout.channel.recv_exit_status()
    out = stdout.read().decode()
    err = stderr.read().decode()
    if out: print(out[-2000:])
    if err: print(f'STDERR: {err[-500:]}')
    print(f'[exit: {code}]')
    return code

# Fix: NEXT_PUBLIC_REVERB_SCHEME should be https (for browser via Nginx SSL)
run(f"sed -i 's/NEXT_PUBLIC_REVERB_SCHEME=http$/NEXT_PUBLIC_REVERB_SCHEME=https/' {project}/.env.prod")

# Verify
run(f"grep -i scheme {project}/.env.prod")

# Frontend was built with NEXT_PUBLIC vars baked in at build time
# So changing .env.prod won't affect it unless we rebuild
# But the frontend connects via ws.service.ttml.ru which goes through Nginx
# Let's check if the frontend was built with correct values
run('docker exec bq_frontend env | grep -i REVERB 2>&1')

# Also restart WhatsApp to pick up fresh connection
run('docker restart bq_whatsapp 2>&1')
time.sleep(15)
run('docker logs bq_whatsapp --tail 10 2>&1')

# Check if Instagram now works
run('docker logs bq_instagram --tail 10 2>&1')

# Test Instagram connect endpoint directly
run("docker exec bq_backend php artisan tinker --execute=\"echo \\App\\Models\\InstagramAccount::count() . ' IG accounts';\" 2>&1")

ssh.close()
print('\nDone!')
