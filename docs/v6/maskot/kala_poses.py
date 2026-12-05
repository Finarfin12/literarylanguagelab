"""Generate Kala mascot SVG poses (hand-built vector, 6 colours, SVG 1.1)."""
import os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

G, P, K, O, R, Y = "#2FA16B", "#F6F2E9", "#1F2420", "#F0A65A", "#F2A0A0", "#F2C14E"
SW = 11  # outline width on 512 viewBox

def svg(body, title, anim=""):
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="512" height="512" viewBox="0 0 512 512">'
            f'<title>{title}</title>{anim}{body}</svg>\n')

def shadow():
    return f'<ellipse cx="256" cy="458" rx="150" ry="20" fill="{G}" fill-opacity=".28"/>'

def legs():
    leg = lambda x: (f'<path d="M{x-22} 392 L{x-26} 436 Q{x-28} 456 {x-6} 456 L{x+14} 456 Q{x+34} 456 {x+30} 436 L{x+24} 392 Z" '
                     f'fill="{P}" stroke="{K}" stroke-width="{SW}" stroke-linejoin="round"/>')
    return leg(212) + leg(300)

def body():
    cover = (f'<path d="M112 150 Q114 124 140 122 L372 122 Q398 124 400 150 L404 382 Q404 404 382 404 '
             f'L300 404 Q278 404 256 418 Q234 404 212 404 L130 404 Q108 404 108 382 Z" '
             f'fill="{G}" stroke="{K}" stroke-width="{SW}" stroke-linejoin="round"/>')
    left = (f'<path d="M136 136 Q196 112 256 140 L256 392 Q200 366 132 384 Z" fill="{P}" stroke="{K}" '
            f'stroke-width="{SW-1}" stroke-linejoin="round"/>')
    right = (f'<path d="M376 136 Q316 112 256 140 L256 392 Q312 366 380 384 Z" fill="{P}" stroke="{K}" '
             f'stroke-width="{SW-1}" stroke-linejoin="round"/>')
    lines = (f'<g stroke="{K}" stroke-opacity=".14" stroke-width="9" stroke-linecap="round" fill="none">'
             '<path d="M162 170 Q196 162 228 172"/><path d="M162 196 Q190 190 214 196"/>'
             '<path d="M284 172 Q318 162 350 170"/><path d="M298 196 Q324 190 350 196"/>'
             '<path d="M164 340 Q198 332 230 342"/><path d="M282 342 Q316 332 348 340"/></g>')
    ribbon = (f'<path d="M238 108 Q256 100 274 108 L274 178 L256 162 L238 178 Z" fill="{O}" stroke="{K}" '
              f'stroke-width="{SW-2}" stroke-linejoin="round"/>')
    return cover + left + right + lines + ribbon

def cheeks():
    return f'<ellipse cx="176" cy="286" rx="22" ry="13" fill="{R}"/><ellipse cx="336" cy="286" rx="22" ry="13" fill="{R}"/>'

def eyes(kind="open", blink=False):
    if kind == "happy":  # ^ ^
        return (f'<g fill="none" stroke="{K}" stroke-width="12" stroke-linecap="round">'
                '<path d="M182 256 Q204 230 226 256"/><path d="M286 256 Q308 230 330 256"/></g>')
    if kind == "closed":  # sleeping
        return (f'<g fill="none" stroke="{K}" stroke-width="11" stroke-linecap="round">'
                '<path d="M182 250 Q204 266 226 250"/><path d="M286 250 Q308 266 330 250"/></g>')
    if kind == "up":  # looking up (thinking)
        e = lambda x: (f'<ellipse cx="{x}" cy="250" rx="21" ry="24" fill="{K}"/>'
                       f'<circle cx="{x+6}" cy="236" r="8" fill="{P}"/>')
        return e(204) + e(308)
    if kind == "down":  # reading
        e = lambda x: (f'<ellipse cx="{x}" cy="262" rx="20" ry="18" fill="{K}"/>'
                       f'<circle cx="{x+6}" cy="257" r="6" fill="{P}"/>')
        return e(204) + e(308)
    anim = ('<animate attributeName="ry" values="24;24;3;24;24" keyTimes="0;.9;.94;.98;1" dur="4s" repeatCount="indefinite"/>'
            if blink else "")
    e = lambda x: (f'<ellipse cx="{x}" cy="254" rx="22" ry="24" fill="{K}">{anim}</ellipse>'
                   f'<circle cx="{x+7}" cy="244" r="8" fill="{P}"/>')
    return e(204) + e(308)

def mouth(kind="smile"):
    if kind == "smile":
        return (f'<path d="M226 292 Q256 300 286 292 Q284 330 256 332 Q228 330 226 292 Z" fill="{K}" stroke="{K}" stroke-width="7" stroke-linejoin="round"/>'
                f'<path d="M240 318 Q256 306 272 318 Q266 328 256 328 Q246 328 240 318 Z" fill="{R}"/>')
    if kind == "big":
        return (f'<path d="M216 288 Q256 300 296 288 Q294 342 256 344 Q218 342 216 288 Z" fill="{K}" stroke="{K}" stroke-width="7" stroke-linejoin="round"/>'
                f'<path d="M234 326 Q256 310 278 326 Q270 340 256 340 Q242 340 234 326 Z" fill="{R}"/>')
    if kind == "o":
        return f'<ellipse cx="256" cy="304" rx="12" ry="15" fill="{K}"/>'
    if kind == "wavy":  # confused
        return f'<path d="M228 306 Q240 294 252 306 Q264 318 276 306 Q284 298 290 302" fill="none" stroke="{K}" stroke-width="9" stroke-linecap="round"/>'
    if kind == "flat":
        return f'<path d="M240 304 Q256 312 272 304" fill="none" stroke="{K}" stroke-width="9" stroke-linecap="round"/>'
    return ""

def arm(path, hand_xy, hand_r=24):
    x, y = hand_xy
    return (f'<path d="{path}" fill="none" stroke="{K}" stroke-width="32" stroke-linecap="round"/>'
            f'<path d="{path}" fill="none" stroke="{P}" stroke-width="13" stroke-linecap="round"/>'
            f'<circle cx="{x}" cy="{y}" r="{hand_r}" fill="{P}" stroke="{K}" stroke-width="{SW-1}"/>')

def sparkle(x, y):
    return (f'<g stroke="{Y}" stroke-width="13" stroke-linecap="round">'
            f'<path d="M{x} {y} L{x+14} {y-28}"/><path d="M{x+26} {y+22} L{x+54} {y+8}"/></g>')

def pencil(rot="rotate(16 446 300)"):
    return (f'<g transform="{rot}"><rect x="434" y="238" width="26" height="104" rx="5" fill="{Y}" stroke="{K}" stroke-width="9"/>'
            f'<path d="M434 238 L447 206 L460 238 Z" fill="{P}" stroke="{K}" stroke-width="9" stroke-linejoin="round"/>'
            f'<path d="M442 218 L447 206 L452 218 Z" fill="{K}"/>'
            f'<rect x="434" y="326" width="26" height="18" rx="5" fill="{R}" stroke="{K}" stroke-width="9"/></g>')

WAVE = ('<animateTransform attributeName="transform" type="rotate" values="0 120 300;-16 120 300;0 120 300;-16 120 300;0 120 300" '
        'keyTimes="0;.15;.3;.45;1" dur="3s" repeatCount="indefinite"/>')

poses = {}

# 1. menyapa: waving left arm, pencil right, sparkle
poses["menyapa"] = (shadow() + legs()
    + f'<g>{WAVE}' + arm("M122 300 Q86 282 76 238", (72, 222)) + '</g>'
    + arm("M392 300 Q424 312 430 340", (432, 350)) + pencil()
    + body() + cheeks() + eyes("open", blink=True) + mouth("smile") + sparkle(404, 92))

# 2. berpikir: hand on chin, eyes up, thought dots
poses["berpikir"] = (shadow() + legs()
    + arm("M114 300 Q88 336 104 370", (108, 380), 22)
    + body() + cheeks() + eyes("up") + mouth("flat")
    + arm("M398 296 Q420 352 316 350", (304, 346), 22)
    + f'<circle cx="412" cy="100" r="12" fill="{Y}"/><circle cx="442" cy="70" r="17" fill="{Y}"/><circle cx="480" cy="34" r="22" fill="{Y}"/>')

# 3. merayakan: both arms up, happy eyes, big mouth, confetti
conf = "".join(f'<rect x="{x}" y="{y}" width="16" height="9" rx="3" fill="{c}" transform="rotate({r} {x} {y})"/>'
               for x, y, c, r in [(70, 80, Y, 20), (120, 40, O, -30), (390, 50, R, 35), (440, 110, G, -15),
                                  (60, 150, R, 50), (450, 170, Y, -40), (200, 40, G, 10), (320, 34, Y, -20)])
poses["merayakan"] = (shadow() + legs()
    + arm("M124 290 Q90 240 96 190", (96, 176))
    + arm("M388 290 Q422 240 416 190", (416, 176))
    + body() + cheeks() + eyes("happy") + mouth("big") + conf)

# 4. bingung: one hand scratching head, wavy mouth, question mark
poses["bingung"] = (shadow() + legs()
    + arm("M114 300 Q88 336 104 370", (108, 380), 22)
    + body() + cheeks() + eyes("open") + mouth("wavy")
    + arm("M400 288 Q452 220 404 128", (398, 118), 22)
    + f'<path d="M80 118 Q80 84 112 84 Q144 84 144 114 Q144 136 120 142 L120 162" fill="none" stroke="{Y}" stroke-width="15" stroke-linecap="round"/>'
    + f'<circle cx="120" cy="190" r="9" fill="{Y}"/>')

# 5. membaca: holding a small book, eyes down
book = (f'<path d="M188 352 Q222 334 256 352 Q290 334 324 352 L324 404 Q290 388 256 404 Q222 388 188 404 Z" '
        f'fill="{O}" stroke="{K}" stroke-width="9" stroke-linejoin="round"/>'
        f'<path d="M256 352 L256 404" stroke="{K}" stroke-width="7"/>')
poses["membaca"] = (shadow() + legs()
    + body() + cheeks() + eyes("down") + mouth("smile") + book
    + arm("M112 306 Q118 372 184 382", (190, 380), 20)
    + arm("M400 306 Q394 372 328 382", (322, 380), 20))

# 6. tidur: closed eyes, o mouth, Zz (arms resting at sides, in front)
poses["tidur"] = (shadow() + legs()
    + body() + cheeks() + eyes("closed") + mouth("o")
    + arm("M110 316 Q100 352 118 380", (122, 388), 20)
    + arm("M402 316 Q412 352 394 380", (390, 388), 20)
    + f'<g fill="none" stroke="{G}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">'
      '<path d="M396 104 L428 104 L396 136 L428 136"/><path d="M444 52 L468 52 L444 76 L468 76"/></g>')

sizes = {}
for name, b in poses.items():
    p = os.path.join(OUT, f"kala-{name}.svg")
    open(p, "w", encoding="utf-8").write(svg(b, f"Kala {name}"))
    sizes[name] = os.path.getsize(p)
print(sizes)
