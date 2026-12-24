# Põe em index.html a versão de cada arquivo (?v=...), para o navegador nunca misturar arquivos velhos e novos.
# Rode antes de enviar qualquer mudança: python3 ferramentas/versao.py
import hashlib, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
s = open('index.html', encoding='utf-8').read()
def v(m): return f'{m[1]}{m[2]}?v={hashlib.sha256(open(m[2], "rb").read()).hexdigest()[:8]}"'
open('index.html', 'w', encoding='utf-8').write(re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))(?:\?v=\w+)?"', v, s))
