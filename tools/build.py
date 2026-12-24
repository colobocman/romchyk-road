# -*- coding: utf-8 -*-
"""Збирає js/voice-data.js і js/art.js із сусідніх ігор. Потрібно лише коли там щось змінилось.
   python3 tools/build.py   (поруч мають лежати romchyk-racing і romchyk-game)"""
import json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = open('../romchyk-racing/js/voice-data.js', encoding='utf-8').read()
data = json.JSONDecoder().raw_decode(src[src.index('root.voiceData = ') + 17:])[0]
keys = list('АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЮЯЬ') + [f'{i}!' for i in range(1, 11)] + [
    'Це буква', 'Це', 'Молодець!', 'Супер!', 'Чудово!', 'Так тримати!', 'Оце швидкість!', 'Ой, спробуй ще!',
    'Майже! Спробуй ще раз!', 'Я готовий! Поїхали!', 'Руш!', 'Червона гоночна', 'Поліцейська машина',
    'Пожежна машина', 'Трактор', 'Автобус', 'Вантажівка']
out = {k: data[k] for k in keys}
new = json.load(open('../romchyk-racing/tools/voice/extra.json', encoding='utf-8'))
sys.dont_write_bytecode = True
sys.path.insert(0, '../romchyk-racing/tools/voice')
import extra
for k in extra.TAKES['T1'][26:] + extra.TAKES['T2'][:21]:
    out[k[:-1] if k in ('Мотоцикл!', 'Чорний бус!', 'Самокат!') else k] = new[k]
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
