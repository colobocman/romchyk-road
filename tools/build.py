# -*- coding: utf-8 -*-
"""Збирає js/voice-data.js і js/art.js із сусідніх ігор. Потрібно лише коли там щось змінилось.
   python3 tools/build.py   (поруч мають лежати romchyk-racing і romchyk-game)"""
import json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = open('../romchyk-racing/js/voice-data.js', encoding='utf-8').read()
data = json.JSONDecoder().raw_decode(src[src.index('root.voiceData = ') + 17:])[0]
new = json.load(open('../romchyk-racing/tools/voice/extra.json', encoding='utf-8'))
core, main, missions, jobs = [open('js/' + f, encoding='utf-8').read() for f in ('core.js', 'main.js', 'missions.js', 'jobs.js')]
words = re.findall(r"\['([А-ЯІЇЄҐ]+)', '[^']+'(?:, ('[^']*'))?\]", core[core.index('core.WORDS'):core.index('core.wordKey')])
keys = list('АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЮЯЬ') + [f'{i}!' for i in range(1, 11)] + [f'{i}?' for i in range(1, 10)] + [
    f'{i} плюс' for i in range(1, 10)] + [f'{i} мінус' for i in range(2, 11)] + ['Скільки буде', 'Це буква', 'Це', 'Знайди пару!'] + [
    w[0] + w[1:].lower() + '!' if not k else k.strip("'") for w, k in words if k != "''"] + re.findall(r"'([А-ЯІЇЄҐ][а-яіїєґ]+ хоче\.\.\.)'", core) + re.findall(r"label: '([^']+)'", core) + re.findall(r"title: '([^']+)'", missions + jobs) + [
    w[0] + w[1:].lower() + '!' for w in re.findall(r"word: '([^']+)'", jobs)]
keys += re.findall(r"'([А-ЯІЇЄҐ][а-яіїєґ ][^']*(?:!|\?|\.\.\.))'", main)
SAME = {'Мотоцикл': 'Мотоцикл!', 'Чорний бус': 'Чорний бус!', 'Самокат': 'Самокат!'}  # записано лише зі знаком оклику
out, miss = {}, []
for k in dict.fromkeys(keys):
    q = SAME.get(k, k)
    if q in data: out[k] = data[q]
    elif q in new: out[k] = new[q]
    else: miss.append(k)
if miss: print('ще не начитано:', ' | '.join(miss))
print('фраз', len(out))
open('js/voice-data.js', 'w', encoding='utf-8').write(
    '// Згенеровано tools/build.py: записи голосу з «Ромчика-Гонщика».\n(function (root) {\n  root.voiceData = '
    + json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    + ";\n  if (typeof module !== 'undefined' && module.exports) module.exports = root.voiceData;\n"
      "})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});\n")
game = open('../romchyk-game/index.html', encoding='utf-8').read()
names = ['rr', 'star', 'drawWheel', 'drawCar', 'drawMoto', 'drawFireTruck', 'drawTractor', 'drawPolice', 'drawTruck',
         'drawVan', 'drawBus', 'drawScooter', 'drawHusky']
fns = [re.search(r'^function ' + n + r'\(.*?^}\n', game, re.S | re.M).group(0) for n in names]
open('js/art.js', 'w', encoding='utf-8').write(
    "// Згенеровано tools/build.py: малюнки техніки й хаскі з «Великих Перегонів».\n(function (root) {\n'use strict';\nlet ctx = null;\n"
    + '\n'.join(fns) + "\nroot.art = { use: function (c) { ctx = c; }, rr: rr, star: star, husky: drawHusky, cars: {\n"
    "  car: drawCar, moto: drawMoto, firetruck: drawFireTruck, tractor: drawTractor, police: drawPolice,\n"
    "  truck: drawTruck, van: drawVan, bus: drawBus, scooter: drawScooter } };\n"
    "})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});\n")
