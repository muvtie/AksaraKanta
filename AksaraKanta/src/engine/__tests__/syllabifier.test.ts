import { describe, expect, it } from 'vitest';
import {
  formatSyllabifiedText,
  syllabifyText,
  syllabifyWord,
} from '../syllabifier';

describe('syllabifier — Pemenggal Suku Kata Baku Bahasa Indonesia', () => {
  it('memenggal daftar kata acuan SD dan kata berimbuhan dengan tepat', () => {
    const cases: Array<[string, string[]]> = [
      ['memakan', ['me', 'ma', 'kan']],
      ['belajar', ['be', 'la', 'jar']],
      ['sekolah', ['se', 'ko', 'lah']],
      ['burung', ['bu', 'rung']],
      ['kelapa', ['ke', 'la', 'pa']],
      ['menyusuri', ['me', 'nyu', 'su', 'ri']],
      ['mengambil', ['meng', 'am', 'bil']],
      ['bermain', ['ber', 'ma', 'in']],
      ['penggaris', ['peng', 'ga', 'ris']],
    ];

    for (const [word, expected] of cases) {
      expect(syllabifyWord(word)).toEqual(expected);
    }
  });

  it('menjaga keutuhan digraf konsonan (ng, ny, sy, kh) tanpa terpotong di tengah', () => {
    expect(syllabifyWord('bunga')).toEqual(['bu', 'nga']);
    expect(syllabifyWord('nyamuk')).toEqual(['nya', 'muk']);
    expect(syllabifyWord('syarat')).toEqual(['sya', 'rat']);
    expect(syllabifyWord('khusus')).toEqual(['khu', 'sus']);
    expect(syllabifyWord('makhluk')).toEqual(['makh', 'luk']);
    expect(syllabifyWord('masyarakat')).toEqual(['ma', 'sya', 'ra', 'kat']);
    expect(syllabifyWord('ikhlas')).toEqual(['ikh', 'las']);
    expect(syllabifyWord('tanggung')).toEqual(['tang', 'gung']);
    expect(syllabifyWord('bangkrut')).toEqual(['bang', 'krut']);
  });

  it('membedakan diftong sejati (ai, au, oi) dari deret vokal hiatus (ma-in, da-un)', () => {
    expect(syllabifyWord('pantai')).toEqual(['pan', 'tai']);
    expect(syllabifyWord('pulau')).toEqual(['pu', 'lau']);
    expect(syllabifyWord('amboi')).toEqual(['am', 'boi']);
    expect(syllabifyWord('harimau')).toEqual(['ha', 'ri', 'mau']);
    expect(syllabifyWord('saudara')).toEqual(['sau', 'da', 'ra']);

    expect(syllabifyWord('daun')).toEqual(['da', 'un']);
    expect(syllabifyWord('laut')).toEqual(['la', 'ut']);
    expect(syllabifyWord('baik')).toEqual(['ba', 'ik']);
    expect(syllabifyWord('air')).toEqual(['a', 'ir']);
    expect(syllabifyWord('mau')).toEqual(['ma', 'u']);
    expect(syllabifyWord('menyukai')).toEqual(['me', 'nyu', 'ka', 'i']);
  });

  it('menangani pola V-KV, VK-KV, KVK-KV, kluster konsonan, dan kapitalisasi huruf', () => {
    expect(syllabifyWord('Ibu')).toEqual(['I', 'bu']);
    expect(syllabifyWord('ambil')).toEqual(['am', 'bil']);
    expect(syllabifyWord('bantu')).toEqual(['ban', 'tu']);
    expect(syllabifyWord('instrumen')).toEqual(['in', 'stru', 'men']);
    expect(syllabifyWord('ekstra')).toEqual(['eks', 'tra']);
    expect(syllabifyWord('   ')).toEqual([]);
  });

  it('mempertahankan seluruh tanda baca, huruf kapital, kata ulang, dan spasi pada syllabifyText', () => {
    const original = 'Ibu membeli kelapa, kupu-kupu, dan burung!\nApakah Dodi senang?';
    const tokens = syllabifyText(original);

    const reconstructed = tokens
      .map((token) => (token.type === 'word' ? token.syllables.join('') : token.raw))
      .join('');
    expect(reconstructed).toBe(original);

    expect(formatSyllabifiedText('Ibu membeli kelapa, ya!')).toBe(
      'I-bu mem-be-li ke-la-pa, ya!'
    );
  });
});
