from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs
import csv, re, threading, os, json, smtplib, ssl
from email.message import EmailMessage
from datetime import datetime, timezone
ROOT=Path(__file__).resolve().parent
DATA=Path(os.environ.get('REMINDER_FILE',str(ROOT.parent/'bbb-private'/'reminders.csv'))).resolve()
LOCK=threading.Lock()
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def do_GET(self):
        if self.path.split('?')[0] not in ['/', '/index.html','/style.css','/script.js'] and not re.fullmatch(r'/[a-zA-Z0-9_-]+\.(jpg|png)',self.path.split('?')[0]): self.send_error(404); return
        super().do_GET()
    def do_POST(self):
        if self.path=='/api/contact': return self.contact()
        if self.path!='/api/reminder': self.send_error(404); return
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<4096: raise ValueError()
            fields=parse_qs(self.rfile.read(n).decode()); email=fields['email'][0].strip().lower()
            if len(email)>254 or not re.fullmatch(r'[a-z0-9][a-z0-9._+\-]*@[a-z0-9.-]+\.[a-z]{2,}',email) or fields.get('consent')!=['on']: raise ValueError()
        except (ValueError,KeyError,UnicodeError): self.send_error(400); return
        with LOCK:
            DATA.parent.mkdir(parents=True,exist_ok=True)
            existing=set()
            if DATA.exists():
                with DATA.open(newline='') as f: existing={r['email'] for r in csv.DictReader(f)}
            if email not in existing:
                new=not DATA.exists()
                with DATA.open('a',newline='') as f:
                    writer=csv.writer(f)
                    if new: writer.writerow(['email','consent_utc'])
                    writer.writerow([email,datetime.now(timezone.utc).isoformat()])
                DATA.chmod(0o600)
        self.send_response(200); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(b'{"ok":true}')
    def contact(self):
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<40000: raise ValueError()
            f=parse_qs(self.rfile.read(n).decode())
            name,email,subject,message=[f[k][0].strip() for k in ('name','email','subject','message')]
            if f.get('website') or not all((name,email,subject,message)) or any(len(v)>m for v,m in zip((name,email,subject,message),(100,254,150,5000))) or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email) or any(c in name+email+subject for c in '\r\n'): raise ValueError()
        except (ValueError,KeyError,UnicodeError): self.send_error(400); return
        try:
            host=os.environ['SMTP_HOST']; sender=os.environ['SMTP_FROM']; port=int(os.environ.get('SMTP_PORT','587'))
            mail=EmailMessage(); mail['From']=sender; mail['To']='management@floriandd.com'; mail['Reply-To']=email; mail['Subject']='Website Brazilië Buiten Beeld: '+subject
            mail.set_content(f'Naam: {name}\nE-mail: {email}\n\n{message}')
            ctx=ssl.create_default_context()
            with (smtplib.SMTP_SSL(host,port,timeout=15,context=ctx) if port==465 else smtplib.SMTP(host,port,timeout=15)) as smtp:
                if port!=465: smtp.starttls(context=ctx)
                if os.environ.get('SMTP_USER'): smtp.login(os.environ['SMTP_USER'],os.environ['SMTP_PASSWORD'])
                smtp.send_message(mail)
        except (KeyError,ValueError,OSError,smtplib.SMTPException): self.send_error(503); return
        self.send_response(200); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(b'{"ok":true}')
if __name__=='__main__': ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT','8000'))),Handler).serve_forever()
