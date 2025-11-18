// Zero-width encoding map
const Z0 = '\u200B'; // ZERO WIDTH SPACE
const Z1 = '\u200C'; // ZERO WIDTH NON-JOINER

function bytesToBits(bytes) {
    let bits = '';
    for (let b of bytes) {
        for (let i = 7; i >= 0; i--) {
            bits += ((b >> i) & 1) ? '1' : '0';
        }
    }
    return bits;
}

function bitsToBytes(bits) {
    const out = new Uint8Array(Math.floor(bits.length / 8));
    for (let i = 0; i < out.length; i++) {
        let byte = 0;
        for (let j = 0; j < 8; j++) {
            byte = (byte << 1) | (bits[i * 8 + j] === '1' ? 1 : 0);
        }
        out[i] = byte;
    }
    return out;
}

function uint32ToBytes(n) {
    const arr = new Uint8Array(4);
    arr[0] = (n >>> 24) & 0xFF;
    arr[1] = (n >>> 16) & 0xFF;
    arr[2] = (n >>> 8) & 0xFF;
    arr[3] = n & 0xFF;
    return arr;
}

function bytesToUint32(arr) {
    return (arr[0] << 24) | (arr[1] << 16) | (arr[2] << 8) | arr[3];
}

// КОДЕР
function encodeSecretIntoCarrier(carrier, secret) {
    const encoder = new TextEncoder();
    const secretBytes = encoder.encode(secret);

    const lenBytes = uint32ToBytes(secretBytes.length);
    const combined = new Uint8Array(lenBytes.length + secretBytes.length);

    combined.set(lenBytes, 0);
    combined.set(secretBytes, lenBytes.length);

    const bits = bytesToBits(combined);
    const hidden = bits.split('').map(b => (b === '1' ? Z1 : Z0)).join('');

    return carrier + hidden;
}

// ДЕКОДЕР
function decodeSecretFromCarrier(text) {
    let bits = '';
    for (let ch of text) {
        if (ch === Z0) bits += '0';
        else if (ch === Z1) bits += '1';
    }

    if (bits.length < 32) return "";

    const lenBits = bits.slice(0, 32);
    const lenBytesArr = bitsToBytes(lenBits);
    const msgLen = bytesToUint32(lenBytesArr);

    const neededBits = 32 + msgLen * 8;
    if (bits.length < neededBits) return "";

    const msgBits = bits.slice(32, neededBits);
    const msgBytes = bitsToBytes(msgBits);

    const decoder = new TextDecoder();
    return decoder.decode(msgBytes);
}

/* ------- UI HANDLERS ------- */

document.getElementById('encodeBtn').addEventListener('click', () => {
    const carrier = document.getElementById('carrier').value.trim();
    const secret = document.getElementById('secret').value;

    if (!carrier || !secret) return alert("Заповніть поля.");

    const encoded = encodeSecretIntoCarrier(carrier, secret);
    document.getElementById('output').textContent = encoded;
});

document.getElementById('decodeBtn').addEventListener('click', () => {
    const text = document.getElementById('decodeInput').value;

    if (!text) return alert("Вставте текст для декодування.");

    const decoded = decodeSecretFromCarrier(text);
    document.getElementById('decoded').textContent = decoded || "(порожньо або пошкоджено)";
});

document.getElementById('copyOutBtn').addEventListener('click', async () => {
    const txt = document.getElementById('output').textContent;
    if (!txt) return alert("Немає що копіювати.");
    await navigator.clipboard.writeText(txt);
    alert("Скопійовано!");
});

document.getElementById('copyDecodedBtn').addEventListener('click', async () => {
    const txt = document.getElementById('decoded').textContent;
    if (!txt) return alert("Немає декодованого тексту.");
    await navigator.clipboard.writeText(txt);
    alert("Скопійовано!");
});
