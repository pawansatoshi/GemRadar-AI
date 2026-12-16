"""Observe our own Worker through authenticated Cloudflare Wrangler logs.
Never use public endpoint workarounds; never print raw logs or credentials.
"""
import json, os, queue, signal, subprocess, threading, time

def records(value):
    if isinstance(value, dict):
        if value.get("event") == "radar_native_tick":
            yield value
        for child in value.values():
            yield from records(child)
    elif isinstance(value,list):
        for child in value:
            yield from records(child)
    elif isinstance(value,str) and "radar_native_tick" in value and len(value)<20000:
        try:
            parsed=json.loads(value)
        except (ValueError, TypeError):
            return
        if not isinstance(parsed,str):
            yield from records(parsed)

def main():
    release=os.environ["GITHUB_SHA"]
    p=subprocess.Popen(["npx","--yes","wrangler@4","tail","gemradar-ai","--format","json"],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1,start_new_session=True)
    lines=queue.Queue()
    def read():
        for line in p.stdout:
            lines.put(line)
        lines.put(None)
    threading.Thread(target=read,daemon=True).start()
    deadline=time.monotonic()+210
    buffer=""
    healthy=False
    try:
        while time.monotonic()<deadline:
            try: line=lines.get(timeout=2)
            except queue.Empty: continue
            if line is None: break
            if not buffer and not line.lstrip().startswith("{"): continue
            buffer+=line
            if len(buffer)>2_000_000:
                buffer=""
                continue
            try: value=json.loads(buffer)
            except ValueError: continue
            buffer=""
            for item in records(value):
                safe={k:item.get(k) for k in ("release","objectRelease","scanRelease","releaseMatches","scanner","scanFresh","telegram","telegramFresh","stored","received","added","source","verifiedAlerts","ranking")}
                if safe["release"]!=release: continue
                print(json.dumps(safe),flush=True)
                if safe["releaseMatches"] is True and safe["scanner"]=="ok" and safe["scanFresh"] is True and safe["telegram"]=="ok" and safe["telegramFresh"] is True and isinstance(safe["stored"],int) and safe["stored"]>0 and isinstance(safe["added"],int) and safe["added"]>0:
                    healthy=True
                    break
            if healthy: break
    finally:
        if p.poll() is None:
            os.killpg(p.pid,signal.SIGTERM)
            try:p.wait(timeout=10)
            except subprocess.TimeoutExpired:
                os.killpg(p.pid,signal.SIGKILL)
                p.wait()
    if not healthy:
        raise SystemExit("Runtime acceptance not established: authenticated tail did not demonstrate fresh scan + new persisted events + Telegram polling. Check Workers Tail permission and provider status. Public access unchanged.")
    print("Authenticated native scheduler acceptance PASS. Actual token alert delivery remains separately unverified.")
if __name__=="__main__":
    main()
