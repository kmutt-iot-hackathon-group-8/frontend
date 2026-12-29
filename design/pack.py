#!/usr/bin/env python3
"""Packs the filmed Mod and the site's font for the box. Writes film.h and fonts.h next to the firmware."""
import glob, io, os, re, struct
import numpy as np
from PIL import Image, ImageFont
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = f"{HERE}/../../backend/firmware/nfc-checkin"
W, H = 156, 150
ORDER = ["waiting", "curious", "happy", "wink", "sparkle", "sorry", "dizzy", "asleep", "petted", "laughing", "surprised", "shy", "smug", "pout"]
BITS = ["heart", "star", "zed"]
SOLID, SOFT = 200, 55  # colours that cover, and see-through ones for the edges


def small(path):
    image = np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32)
    alpha = image[..., 3:] / 255
    flat = np.concatenate([image[..., :3] * alpha, alpha * 255], axis=2)
    h, w = flat.shape[0] // 4, flat.shape[1] // 4
    return flat.reshape(h, 4, w, 4, 4).mean(axis=(1, 3))


def nearest(points, centres):
    best = np.empty(len(points), dtype=np.int32)
    size = (centres**2).sum(1)
    for i in range(0, len(points), 50000):
        part = points[i:i + 50000]
        best[i:i + 50000] = (size - 2 * part @ centres.T).argmin(1)
    return best


def cluster(points, count, rounds=24):
    random = np.random.default_rng(3)
    # Rare colours such as the eyes count as much as big areas do.
    unique, times = np.unique((points / 4).round(), axis=0, return_counts=True)
    unique, weight = unique * 4, times**0.4
    centres = unique[random.choice(len(unique), count, replace=False, p=weight / weight.sum())]
    for _ in range(rounds):
        own = nearest(unique, centres)
        total = np.bincount(own, weight, count)
        for axis in range(unique.shape[1]):
            centres[:, axis] = np.where(total > 0, np.bincount(own, weight * unique[:, axis], count) / np.maximum(total, 1e-9), centres[:, axis])
    return centres


# A frame is a list of steps through its pixels, from the top left:
#   0nnnnnnn  copy n+1 pixels from the line above
#   10nnnnnn  the next byte's colour, n+2 times
#   11nnnnnn  n+1 colours that follow
def squeeze(frame):
    data, above = frame.ravel(), np.vstack([np.zeros((1, frame.shape[1]), np.uint8), frame[:-1]]).ravel()
    same = data == above
    flat, up, n = data.tolist(), same.tolist(), len(data)
    out, plain, i = bytearray(), bytearray(), 0

    def flush():
        for j in range(0, len(plain), 64):
            out.append(0xC0 | (len(plain[j:j + 64]) - 1))
            out.extend(plain[j:j + 64])
        plain.clear()

    while i < n:
        a = i
        while a < n and up[a] and a - i < 128: a += 1
        r = i + 1
        while r < n and flat[r] == flat[i] and r - i < 65: r += 1
        if a - i >= 2 or (a - i == 1 and not plain) and a - i >= r - i - 1:
            flush(); out.append(a - i - 1); i = a
        elif r - i >= 3 or (r - i == 2 and not plain):
            flush(); out += bytes((0x80 | (r - i - 2), flat[i])); i = r
        else:
            plain.append(flat[i]); i += 1
    flush()
    return bytes(out)


def spread(steps, width, count):
    data = bytearray(width)
    i = 0
    while len(data) < width + count:
        step = steps[i]; i += 1
        if step < 0x80:
            for _ in range(step + 1): data.append(data[-width])
        elif step < 0xC0: data += bytes([steps[i]]) * ((step & 63) + 2); i += 1
        else: data += steps[i:i + (step & 63) + 1]; i += (step & 63) + 1
    assert i == len(steps)
    return bytes(data[width:])


def array(kind, name, values, each=40):
    lines = [",".join(map(str, values[i:i + each])) for i in range(0, len(values), each)]
    return f"const {kind} {name}[] = {{\n" + ",\n".join(lines) + "};\n"


def film():
    clips = {mood: [small(path) for path in sorted(glob.glob(f"{HERE}/film/{mood}-*.png"))] for mood in ORDER}
    bits = [small(f"{HERE}/film/bit-{name}.png") for name in BITS]
    frames = [frame for clip in clips.values() for frame in clip]
    points = np.concatenate([frame[::2, ::2].reshape(-1, 4) for frame in frames[::3]] + [bit.reshape(-1, 4) for bit in bits for _ in range(20)])
    solid = cluster(points[points[:, 3] > 247][:, :3], SOLID)
    edge = points[(points[:, 3] > 8) & (points[:, 3] <= 247)]
    soft = cluster(edge, SOFT)
    palette = np.zeros((256, 4))
    palette[1:1 + SOLID, :3], palette[1:1 + SOLID, 3] = solid, 255
    palette[1 + SOLID:, :3], palette[1 + SOLID:, 3] = soft[:, :3] / np.maximum(soft[:, 3:], 1) * 255, soft[:, 3]
    palette = palette.clip(0, 255)

    def index(frame):
        flat = frame.reshape(-1, 4)
        result = np.zeros(len(flat), np.uint8)
        full, part = flat[:, 3] > 247, (flat[:, 3] > 8) & (flat[:, 3] <= 247)
        result[full] = 1 + nearest(flat[full][:, :3], solid)
        result[part] = 1 + SOLID + nearest(flat[part], soft)
        return result.reshape(frame.shape[:2])

    data, starts, first = bytearray(), [], []
    for mood, clip in clips.items():
        first.append(len(starts))
        for frame in clip:
            pixels = index(frame)
            steps = squeeze(pixels)
            assert spread(steps, W, W * H) == pixels.tobytes()
            starts.append(len(data)); data += steps
    first.append(len(starts))
    r, g, b, a = palette.round().astype(int).T
    # The box's screen shows light colours almost white, so they're deepened. rgb() in mod.h does the same.
    r, g, b = (np.round((0.8 * v**2 + 0.2 * v**3) * 255).astype(np.int32) for v in (r / 255, g / 255, b / 255))
    colors = ((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3)
    text = "#pragma once\n#include <stdint.h>\n\n// Made by design/film.mjs and design/pack.py. Don't edit.\nnamespace film {\n"
    text += f"constexpr int WIDTH = {W}, HEIGHT = {H}, FPS = 12, BIT = 20;\n"
    text += "enum Clip : uint8_t { " + ", ".join(mood.capitalize() for mood in ORDER) + " };\nenum Bit : uint8_t { " + ", ".join(name.capitalize() for name in BITS) + " };\n"
    text += array("uint16_t", "COLORS", colors.tolist()) + array("uint8_t", "COVER", ((a * 32 + 127) // 255).tolist())
    text += array("uint16_t", "FIRST", first) + array("uint32_t", "STARTS", starts)
    text += "const uint8_t BITS[][400] = {" + ",\n".join("{" + ",".join(map(str, index(bit).ravel().tolist())) + "}" for bit in bits) + "};\n"
    text += array("uint8_t", "DATA", list(data), 120) + "}  // namespace film\n"
    open(f"{OUT}/film.h", "w").write(text)
    print(len(starts), "frames", len(data) // 1024, "KB,", len(data) // len(starts), "bytes a frame")
    lut = np.concatenate([palette[:, :3], palette[:, 3:]], axis=1).round().astype(np.uint8)
    lut[:, 0] &= 0xF8; lut[:, 1] &= 0xFC; lut[:, 2] &= 0xF8
    sheet = Image.new("RGB", (W * 7, H * 2), "#ffe6d2")
    for i, clip in enumerate(clips.values()):
        picture = Image.fromarray(lut[index(clip[len(clip) // 2])], "RGBA")
        sheet.paste(picture, (i % 7 * W, i // 7 * H), picture)
    sheet.resize((W * 14, H * 4), Image.NEAREST).save(f"{HERE}/film-sheet.png")


def fonts():
    files = f"{HERE}/../node_modules/@fontsource/mitr/files/mitr-%s-%d-normal.woff2"
    # The same letters letters.h accepts: Western and Central European, Vietnamese and Thai.
    letters = {"latin": [*range(32, 127), *range(161, 256), 0x131, 0x152, 0x153, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026], "latin-ext": [code for code in range(0x100, 0x17F) if code not in (0x131, 0x152, 0x153)],
               "vietnamese": [0x1A0, 0x1A1, 0x1AF, 0x1B0, *range(0x1EA0, 0x1EFA)], "thai": [*range(0xE01, 0xE3B), *range(0xE3F, 0xE5C)]}
    text = "#pragma once\n#include <stdint.h>\n\n// Mitr, the website's font (SIL Open Font License). Made by design/pack.py. Don't edit.\n"
    for name, weight, size in [("FONT_BIG", 600, 34), ("FONT_HEAD", 600, 24), ("FONT_TEXT", 500, 17), ("FONT_SMALL", 500, 14)]:
        glyphs = []
        for subset, codes in letters.items():
            source = TTFont(files % (subset, weight)); known = source.getBestCmap(); source.flavor = None
            plain = io.BytesIO(); source.save(plain)
            font = ImageFont.truetype(io.BytesIO(plain.getvalue()), size)
            for code in codes if size < 30 else [code for code in codes if code < 127]:
                if code not in known: continue
                mask, (dx, dy) = font.getmask2(chr(code), mode="L", anchor="ls")
                w, h = mask.size
                glyphs.append((code, h, w, round(font.getlength(chr(code))), -dy, dx, bytes(mask) if w and h else b""))
        glyphs.sort()
        head = struct.pack(">6i", len(glyphs), 11, size, 0, round(size * 0.74), round(size * 0.24))
        body = b"".join(struct.pack(">7i", *glyph[:6], 0) for glyph in glyphs) + b"".join(glyph[6] for glyph in glyphs)
        text += array("uint8_t", name, list(head + body), 120)
        print(name, len(glyphs), "letters", len(head + body) // 1024, "KB")
    open(f"{OUT}/fonts.h", "w").write(text)


film()
fonts()
