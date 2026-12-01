"""
Downloads the scanned assets the desk scene is built from. All of them are CC0:
photographed textures, an environment and a handful of scanned props from
Poly Haven (polyhaven.com) and ambientCG (ambientcg.com).

    python scripts/studio/fetch_assets.py <assets-dir>

Files already on disk are skipped, so it can be run again after a failure.
Nothing it downloads is committed: the renders are what the page ships.
"""

import io
import json
import os
import sys
import time
import urllib.request
import zipfile

ASSETS = os.path.abspath(sys.argv[1])
RES = '2k'

# The room the desk stands in, for reflections and the last of the daylight.
HDRIS = ['small_empty_room_1', 'lythwood_room']

# name -> the maps wanted
TEXTURES = {
    'fine_grained_wood': ('Diffuse', 'nor_gl', 'Rough', 'Displacement'),
    'smoked_walnut_veneer': ('Diffuse', 'nor_gl', 'Rough'),
    'walnut_veneer': ('Diffuse', 'nor_gl', 'Rough'),
    'lacquered_cherry_wood': ('Diffuse', 'nor_gl', 'Rough'),
    'white_maple_veneer': ('Diffuse', 'nor_gl', 'Rough'),
    'black_walnut_veneer_01': ('Diffuse', 'nor_gl', 'Rough'),
    'scuba_suede': ('Diffuse', 'nor_gl', 'Rough'),
    'fabric_leather_02': ('Diffuse', 'nor_gl', 'Rough'),
    'brown_leather': ('Diffuse', 'nor_gl', 'Rough'),
    'rough_linen': ('Diffuse', 'nor_gl', 'Rough'),
    'book_pattern': ('Diffuse', 'nor_gl', 'Rough'),
    'hessian_230': ('Diffuse', 'nor_gl', 'Rough'),
    'plastered_wall_04': ('Diffuse', 'nor_gl', 'Rough'),
    'beige_wall_001': ('Diffuse', 'nor_gl', 'Rough'),
}

# Scanned props, as .blend files with their textures beside them.
MODELS = ['alarm_clock_01', 'chess_set', 'stationery_supplies', 'office_notepads', 'vintage_wooden_drawer_01']

# ambientCG: paper, and the fingerprints, smears and scratches that stop a surface looking new.
AMBIENTCG = ['Paper001', 'Paper005', 'Paper006', 'Cardboard004', 'Fingerprints004', 'Fingerprints008', 'Scratches003', 'Smear002',
             'SurfaceImperfections003', 'SurfaceImperfections013']


def fetch(url, target, tries=5):
    if os.path.exists(target) and os.path.getsize(target) > 0:
        return
    os.makedirs(os.path.dirname(target), exist_ok=True)
    for attempt in range(tries):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'studio-asset-fetch'})
            with urllib.request.urlopen(request, timeout=180) as response:
                data = response.read()
            with open(target + '.part', 'wb') as handle:
                handle.write(data)
            os.replace(target + '.part', target)
            print(f'  {os.path.relpath(target, ASSETS)} ({len(data) // 1024} kB)', flush=True)
            return
        except Exception as error:  # noqa: BLE001 - a flaky connection is retried whatever it raised
            print(f'  retry {attempt + 1}: {url}: {error}', flush=True)
            time.sleep(2 ** attempt)
    raise SystemExit(f'could not download {url}')


def files(asset):
    request = urllib.request.Request(f'https://api.polyhaven.com/files/{asset}', headers={'User-Agent': 'studio-asset-fetch'})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


for name in HDRIS:
    print(name)
    fetch(files(name)['hdri'][RES]['hdr']['url'], os.path.join(ASSETS, 'hdri', f'{name}.hdr'))

for name, maps in TEXTURES.items():
    print(name)
    listing = files(name)
    for kind in maps:
        if kind not in listing:
            continue  # not every scan ships every map
        ext = 'png' if kind == 'Displacement' else 'jpg'
        fetch(listing[kind][RES][ext]['url'], os.path.join(ASSETS, 'tex', name, f'{kind.lower()}.{ext}'))

for name in MODELS:
    print(name)
    entry = files(name)['blend'][RES]['blend']
    fetch(entry['url'], os.path.join(ASSETS, 'models', name, f'{name}.blend'))
    for path, include in entry.get('include', {}).items():
        fetch(include['url'], os.path.join(ASSETS, 'models', name, path))

for name in AMBIENTCG:
    print(name)
    folder = os.path.join(ASSETS, 'acg', name)
    if os.path.isdir(folder) and os.listdir(folder):
        continue
    archive = os.path.join(ASSETS, 'acg', f'{name}.zip')
    fetch(f'https://ambientcg.com/get?file={name}_2K-JPG.zip', archive)
    with zipfile.ZipFile(io.BytesIO(open(archive, 'rb').read())) as bundle:
        bundle.extractall(folder)
    os.remove(archive)

print('done')
