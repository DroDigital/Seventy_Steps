# temporary: has the page say when each step of its opening begins and ends, and the shell print it
import sys
def sub(p, pairs):
    s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, s.count(a), a)
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
SAY = "console.log('PROBE ' + (performance.now() / 1000).toFixed(1) + ' ' + %s)"
sub('src/boot.ts', [('installCrashLog();\n', 'installCrashLog();\n' + SAY % "'boot'" + ";\nnew PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 1500) " + SAY % "'held ' + (e.duration / 1000).toFixed(1) + ' s from ' + (e.startTime / 1000).toFixed(1)" + "; }).observe({ type: 'longtask', buffered: true });\n")])
sub('src/core/jobs.ts', [
    ('      const from = now();\n', '      const from = now();\n      ' + SAY % "'begins ' + job.name" + ';\n'),
    ('      times.set(job.name, { from, to: now() });\n', '      times.set(job.name, { from, to: now() });\n      ' + SAY % "'done ' + job.name" + ';\n')])
sub('src/ui/ready.ts', [
    ('      while (!layoutStep()) await breathe();\n', '      while (!layoutStep()) await breathe();\n      ' + SAY % "'the sites are planned'" + ';\n'),
    ('        regionPlan(region);\n', '        regionPlan(region);\n        ' + SAY % "'planned ' + region.id" + ';\n'),
   ('      behind = true;\n', '      behind = true;\n      ' + SAY % "'ready, or the limit'" + ';\n')])
sub('src/ui/titleFlow.ts', [
    ('  const byItself = stands.then(() => after(HOLD)).then(() => {\n', '  const byItself = stands.then(() => (' + SAY % "'every light is down'" + ', after(HOLD))).then(() => {\n    ' + SAY % "'held a breath'" + ';\n'),
    ('      opened = true;\n', '      opened = true;\n      ' + SAY % "'the menu opens'" + ';\n      requestAnimationFrame(() => setTimeout(() => ' + SAY % "'its first frame'" + '));\n')])
sub('desktop/main.js', [('  if (SMOKE) smoke(win);\n', "  if (SMOKE) {\n    const t0 = Date.now();\n    win.webContents.on('console-message', (/** @type {any} */ e, /** @type {any} */ _l, /** @type {any} */ m) => { const s = String(e.message ?? m); if (s.startsWith('PROBE')) console.log(`${Math.round((Date.now() - t0) / 1000)} s: ${s}`); });\n    smoke(win);\n  }\n")])
