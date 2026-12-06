const PRINCIPLES = [
  {
    number: '01',
    title: 'Gunakan Gradasi Pastel Adaptif (Bukan 1 Warna Sama Persis)',
    detail:
      'Gradasi pastel yang sama persis di Light Mode (#CFE0FF → #EED8FA) akan terasa terlalu terang saat masuk Dark Mode. Cukup turunkan kecerahannya sekitar 15–18% di Dark Mode (#99B2EE → #CDA6DF) agar nuansa pastelnya tetap konsisten tapi nyaman di mata.',
  },
  {
    number: '02',
    title: 'Pasangkan Gradasi Pastel Cerah dengan Teks Gelap (#161A2E)',
    detail:
      'Kesalahan paling sering pada tema pastel adalah menaruh teks putih di atas gradasi pastel lembut sehingga kontrasnya jatuh. Memakai teks tinta gelap (deep navy/charcoal) di atas banner pastel membuat keterbacaan tembus >8:1 di Light maupun Dark Mode.',
  },
  {
    number: '03',
    title: 'Sesuaikan Aksen Tombol & Tautan di Tiap Mode',
    detail:
      'Di Light Mode, aksen pastel perlu sedikit lebih pekat (seperti #5A67D8) supaya terbaca di atas kartu putih. Sebaliknya di Dark Mode, naikkan kecerahannya menjadi pastel lembut (#B0BCF8) agar kontras dan tidak tenggelam di latar gelap.',
  },
  {
    number: '04',
    title: 'Biarkan Latar Netral Berwarna Lembut, Bukan Hitam atau Putih Polos',
    detail:
      'Padukan gradasi pastel dengan canvas netral bertint tipis (#F6F7FC di Light Mode dan #1D2131 di Dark Mode). Hasilnya transisi antara kedua mode terasa mulus dan identitas warna tema tetap menyatu.',
  },
];

export function DesignPrinciples() {
  return (
    <section id="panduan" className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--app-text)]">
          4 Trik Membuat Tema Gradasi Pastel Balance di Light & Dark Mode
        </h2>
        <p className="text-sm text-[var(--app-muted)] mt-1 max-w-2xl">
          Pola desain yang dipakai pada 5 tema di atas supaya pengganti tema Cyber di Road to NIP
          tetap pastel, enak dilihat, dan tajam dibaca di kedua mode.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PRINCIPLES.map((item) => (
          <article
            key={item.number}
            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 space-y-2 theme-surface-transition"
          >
            <div className="text-xs font-mono text-[var(--app-accent)] tabular-nums">
              {item.number}
            </div>
            <h3 className="text-base font-semibold text-[var(--app-text)] leading-snug">
              {item.title}
            </h3>
            <p className="text-sm text-[var(--app-muted)] leading-relaxed">
              {item.detail}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
