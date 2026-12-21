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
    deadline=time.monotonic()+390
    buffer=""
    healthy=False
    last_seen=None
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
                infra=item.get("infrastructure") if isinstance(item.get("infrastructure"),dict) else {}
                infra_mode=infra.get("mode")
                safe={k:item.get(k) for k in ("release","objectRelease","scanRelease","releaseMatches","scanner","scanFresh","telegram","telegramFresh","stored","received","added","source","verifiedAlerts","ranking")}
                safe["mode"]=infra_mode
                usage=infra.get("bitget") or {}
                safe["bitget"]={k:usage.get(k) for k in ("charged","reserved","limit","provisional")}
                safe["writeUnits"]=infra.get("spentUnits")
                if safe["release"]!=release: continue
                last_seen=safe
                print(json.dumps(safe),flush=True)
                normal_ok=(
                    safe["releaseMatches"] is True
                    and safe["scanner"]=="ok"
                    and safe["scanFresh"] is True
                    and safe["telegram"]=="ok"
                    and safe["telegramFresh"] is True
                    and isinstance(safe["stored"],int) and safe["stored"]>0
                    and isinstance(safe["added"],int) and safe["added"]>0
                )
                recovery_ok=(
                    infra_mode in ("recovery-only","paced")
                    and (safe["releaseMatches"] is True or safe["objectRelease"]==release)
                    and safe["scanner"] in ("ok","degraded")
                    and safe["telegram"]=="ok"
                    and isinstance(safe["stored"],int) and safe["stored"]>0
                )
                if normal_ok or recovery_ok:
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
        diag=json.dumps(last_seen) if last_seen else "no radar_native_tick received for release within 390s"
        raise SystemExit("Runtime acceptance not established ("+diag+"). Check Workers Tail permission, cron schedule, and provider status. Public access unchanged.")
    print("Authenticated native scheduler acceptance PASS (mode="+str(last_seen.get("mode") if last_seen else "unknown")+"). Actual token alert delivery remains separately unverified.")
if __name__=="__main__":
    main()
