interface ZipEntry {
    name: string;
    bytes: Uint8Array;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
});

const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
};

const header = (size: number, write: (view: DataView) => void) => {
    const bytes = new Uint8Array(size);
    write(new DataView(bytes.buffer));
    return bytes;
};

export const zipOf = (entries: readonly ZipEntry[]) => {
    const encoder = new TextEncoder();
    const parts: Uint8Array[] = [];
    const central: Uint8Array[] = [];
    let offset = 0;
    entries.forEach((entry) => {
        const name = encoder.encode(entry.name);
        const crc = crc32(entry.bytes);
        const fields = (view: DataView, at: number) => {
            view.setUint16(at, 20, true);
            view.setUint16(at + 2, 0x0800, true);
            view.setUint32(at + 10, crc, true);
            view.setUint32(at + 14, entry.bytes.length, true);
            view.setUint32(at + 18, entry.bytes.length, true);
            view.setUint16(at + 22, name.length, true);
        };
        const local = header(30, (view) => {
            view.setUint32(0, 0x04034b50, true);
            fields(view, 4);
        });
        central.push(
            header(46, (view) => {
                view.setUint32(0, 0x02014b50, true);
                view.setUint16(4, 20, true);
                fields(view, 6);
                view.setUint32(42, offset, true);
            }),
            name,
        );
        parts.push(local, name, entry.bytes);
        offset += local.length + name.length + entry.bytes.length;
    });
    const directorySize = central.reduce((sum, part) => sum + part.length, 0);
    const end = header(22, (view) => {
        view.setUint32(0, 0x06054b50, true);
        view.setUint16(8, entries.length, true);
        view.setUint16(10, entries.length, true);
        view.setUint32(12, directorySize, true);
        view.setUint32(16, offset, true);
    });
    const all = [...parts, ...central, end];
    const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of all) {
        out.set(part, at);
        at += part.length;
    }
    return out;
};
