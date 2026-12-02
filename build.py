# Sestaví jednosouborovou appku: src/* -> index.html
import pathlib
s = pathlib.Path(__file__).parent / 'src'
html = (s / 'shell.html').read_text()
css = (s / 'style.css').read_text()
js = '\n'.join((s / f).read_text() for f in ['theory.js', 'data.js', 'audio.js', 'ui.js', 'views.js'])
js = js.replace("if (typeof module !== 'undefined') module.exports = T;", "").replace("if (typeof module !== 'undefined') module.exports = { PAT, SONGS, LESSONS, PRESETS };", "")
import datetime, json
build = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S')
js = js.replace('__BUILD__', build)
out = html.replace('/*CSS*/', css).replace('/*JS*/', '{\n' + js + '\n}')
(pathlib.Path(__file__).parent / 'version.json').write_text(json.dumps({'build': build}))
(pathlib.Path(__file__).parent / 'index.html').write_text(out)
print('index.html', len(out), 'B', 'build', build)
