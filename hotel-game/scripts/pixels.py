"""Small deterministic RGBA raster library. Python standard library only."""
from __future__ import annotations
import math
import struct
import zlib
from pathlib import Path


def rgba(value):
    if isinstance(value, tuple):
        return value if len(value) == 4 else (*value, 255)
    value = value.lstrip('#')
    return tuple(bytes.fromhex(value)) + (() if len(value) == 8 else (255,))


class Image:
    def __init__(self, width, height, color=(0, 0, 0, 0)):
        self.width, self.height = width, height
        self.data = bytearray(bytes(rgba(color)) * (width * height))

    @classmethod
    def read(cls, path):
        raw = Path(path).read_bytes()
        if raw[:8] != b'\x89PNG\r\n\x1a\n':
            raise ValueError('Expected PNG')
        offset, compressed, header = 8, bytearray(), None
        while offset < len(raw):
            length = struct.unpack_from('>I', raw, offset)[0]
            tag, payload = raw[offset + 4:offset + 8], raw[offset + 8:offset + 8 + length]
            if tag == b'IHDR':
                header = struct.unpack('>IIBBBBB', payload)
            elif tag == b'IDAT':
                compressed.extend(payload)
            offset += length + 12
        if not header:
            raise ValueError('Missing IHDR')
        w, h, depth, mode, _, _, interlace = header
        if depth != 8 or mode not in (2, 6) or interlace:
            raise ValueError('Source must be non-interlaced 8-bit RGB/RGBA PNG')
        channels = 4 if mode == 6 else 3
        stride = w * channels
        unpacked, previous, result = zlib.decompress(compressed), bytearray(stride), cls(w, h)
        if len(unpacked) != (stride + 1) * h:
            raise ValueError('Unexpected PNG scanline size')
        for y in range(h):
            start = y * (stride + 1)
            kind = unpacked[start]
            row = bytearray(unpacked[start + 1:start + stride + 1])
            if kind not in range(5):
                raise ValueError('Invalid PNG filter')
            for i in range(stride):
                a = row[i - channels] if i >= channels else 0
                b = previous[i]
                c = previous[i - channels] if i >= channels else 0
                if kind == 1:
                    predict = a
                elif kind == 2:
                    predict = b
                elif kind == 3:
                    predict = (a + b) // 2
                elif kind == 4:
                    p = a + b - c
                    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                    predict = a if pa <= pb and pa <= pc else b if pb <= pc else c
                else:
                    predict = 0
                row[i] = (row[i] + predict) & 255
            if channels == 4:
                result.data[y * w * 4:(y + 1) * w * 4] = row
            else:
                for x in range(w):
                    result.data[(y * w + x) * 4:(y * w + x + 1) * 4] = row[x * 3:x * 3 + 3] + b'\xff'
            previous = row
        return result

    def save(self, path):
        def chunk(tag, data):
            return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
        stride = self.width * 4
        rows = b''.join(b'\0' + self.data[y * stride:(y + 1) * stride] for y in range(self.height))
        header = struct.pack('>IIBBBBB', self.width, self.height, 8, 6, 0, 0, 0)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        Path(path).write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b''))

    def pixel(self, x, y, color):
        x, y = int(x), int(y)
        if not (0 <= x < self.width and 0 <= y < self.height):
            return
        r, g, b, a = rgba(color)
        if not a:
            return
        i = (y * self.width + x) * 4
        if a == 255:
            self.data[i:i + 4] = bytes((r, g, b, a))
        else:
            old = self.data[i:i + 4]
            out_a = a + old[3] * (255 - a) // 255
            self.data[i:i + 4] = bytes([int((v * a + old[k] * old[3] * (255 - a) / 255) / out_a) for k, v in enumerate((r, g, b))] + [out_a])

    def rect(self, x, y, w, h, color):
        for yy in range(max(0, int(y)), min(self.height, int(y + h))):
            for xx in range(max(0, int(x)), min(self.width, int(x + w))):
                self.pixel(xx, yy, color)

    def line(self, x, y, x2, y2, color):
        n = max(1, math.ceil(max(abs(x2 - x), abs(y2 - y))))
        for i in range(n + 1):
            self.pixel(round(x + (x2 - x) * i / n), round(y + (y2 - y) * i / n), color)

    def polygon(self, points, color):
        for y in range(max(0, int(min(p[1] for p in points))), min(self.height, math.ceil(max(p[1] for p in points)) + 1)):
            intersections = []
            for i, (x1, y1) in enumerate(points):
                x2, y2 = points[(i + 1) % len(points)]
                if min(y1, y2) <= y + .5 < max(y1, y2):
                    intersections.append(x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1))
            intersections.sort()
            for left, right in zip(intersections[::2], intersections[1::2]):
                self.rect(math.ceil(left), y, max(0, math.ceil(right) - math.ceil(left)), 1, color)

    def ellipse(self, x, y, rx, ry, color):
        for yy in range(math.floor(y - ry), math.ceil(y + ry) + 1):
            dy = (yy - y) / max(.1, ry)
            if abs(dy) <= 1:
                span = rx * math.sqrt(1 - dy * dy)
                self.rect(math.ceil(x - span), yy, math.floor(2 * span) + 1, 1, color)

    def crop(self, x, y, w, h):
        result = Image(w, h)
        for yy in range(h):
            result.data[yy * w * 4:(yy + 1) * w * 4] = self.data[((y + yy) * self.width + x) * 4:((y + yy) * self.width + x + w) * 4]
        return result

    def resize(self, w, h):
        result = Image(w, h)
        for y in range(h):
            for x in range(w):
                source = (min(self.height - 1, int((y + .5) * self.height / h)) * self.width + min(self.width - 1, int((x + .5) * self.width / w))) * 4
                target = (y * w + x) * 4
                result.data[target:target + 4] = self.data[source:source + 4]
        return result

    def paste(self, source, x, y, opacity=1):
        for yy in range(source.height):
            for xx in range(source.width):
                i = (yy * source.width + xx) * 4
                r, g, b, a = source.data[i:i + 4]
                if a:
                    self.pixel(x + xx, y + yy, (r, g, b, round(a * opacity)))

    def tint(self, color, amount):
        r, g, b, _ = rgba(color)
        for i in range(0, len(self.data), 4):
            for k, value in enumerate((r, g, b)):
                self.data[i + k] = round(self.data[i + k] * (1 - amount) + value * amount)
